#!/usr/bin/python3
"""Serve the desktop app on loopback, with a native file-selection bridge."""
import argparse
from urllib.error import HTTPError, URLError
from urllib.request import Request, build_opener, HTTPRedirectHandler
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import json
import os
from pathlib import Path
import subprocess
import sys
import threading
from urllib.parse import unquote, urlsplit

PICKER_LOCK = threading.Lock()


def pick_file() -> str | None:
    windows = sys.platform == "win32"
    executable = Path(sys.executable)
    if windows:
        executable = executable.with_name("python.exe")
    command = [executable, Path(__file__).with_name("file-picker.py")]
    if sys.platform == "darwin":
        command = ["/usr/bin/osascript", "-e", """
            try
                return POSIX path of (choose file with prompt "Link a file in Tallyfox")
            on error number -128
                return ""
            end try
        """]
    result = subprocess.run(
        command,
        creationflags=subprocess.CREATE_NO_WINDOW if windows else 0,
        encoding="utf-8" if windows or sys.platform == "darwin" else None,
        capture_output=True, text=True, timeout=300, check=False,
    )
    if sys.platform == "darwin":
        if result.returncode == 0 and result.stdout == "\n":
            return None
    elif result.returncode == 1:
        return None
    if result.returncode != 0:
        raise RuntimeError("Could not open the file browser.")
    # The chooser appends one newline; preserve spaces in the actual filename.
    path = Path(result.stdout.removesuffix("\n"))
    if not path.is_absolute() or not path.is_file():
        raise RuntimeError("Select an existing local file.")
    if any(ord(char) < 32 or ord(char) == 127 for char in str(path)):
        raise RuntimeError("This filename contains unsupported characters.")
    return str(path)


class SafeRedirectHandler(HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        target = urlsplit(newurl)
        if target.scheme not in ("http", "https") or target.username or target.password:
            raise ValueError("Redirect must use an HTTP or HTTPS URL without credentials.")
        redirected = super().redirect_request(req, fp, code, msg, headers, newurl)
        if redirected and urlsplit(req.full_url).netloc != target.netloc:
            redirected.remove_header("Authorization")
            redirected.remove_header("Cookie")
        return redirected


class Handler(SimpleHTTPRequestHandler):
    def do_GET(self):
        self.serve_spa()

    def do_HEAD(self):
        self.serve_spa(head=True)

    def do_POST(self):
        if self.path == "/api/browser/open":
            self.open_browser()
            return
        if self.path == "/api/http/send":
            self.send_api_request()
            return
        if self.path != "/api/local-files/pick":
            self.send_error(404)
            return
        address = f"127.0.0.1:{self.server.server_port}"
        if (self.headers.get("Host") != address
                or self.headers.get("Origin") != f"http://{address}"
                or self.headers.get("Content-Type") != "application/json"):
            self.send_error(403)
            return
        try:
            length = int(self.headers.get("Content-Length", "0"))
        except ValueError:
            self.send_error(400)
            return
        if length < 0 or length > 1024 or self.headers.get("Transfer-Encoding"):
            self.send_error(400)
            return
        self.rfile.read(length)
        if not PICKER_LOCK.acquire(blocking=False):
            self.send_json(409, {"error": "A file browser is already open."})
            return
        try:
            self.send_json(200, {"path": pick_file()})
        except (OSError, RuntimeError, subprocess.TimeoutExpired):
            self.send_json(503, {"error": "Could not open the file browser. Try again or enter a path."})
        finally:
            PICKER_LOCK.release()

    def open_browser(self):
        address = f"127.0.0.1:{self.server.server_port}"
        if (self.headers.get("Host") != address
                or self.headers.get("Origin") != f"http://{address}"
                or self.headers.get("Content-Type") != "application/json"):
            self.send_error(403)
            return
        try:
            length = int(self.headers.get("Content-Length", "0"))
            if not 0 < length <= 4096 or self.headers.get("Transfer-Encoding"):
                raise ValueError("Invalid request size.")
            payload = json.loads(self.rfile.read(length))
            url = payload["url"]
            if not isinstance(url, str) or any(ord(c) < 32 or ord(c) == 127 for c in url):
                raise ValueError("Invalid URL.")
            target = urlsplit(url)
            if (target.scheme != "https" or target.hostname != "github.com"
                    or target.username or target.password or target.port not in (None, 443)):
                raise ValueError("Only GitHub HTTPS links may be opened.")
        except (ValueError, KeyError, TypeError, AttributeError):
            self.send_json(400, {"error": "Use a GitHub HTTPS URL."})
            return
        try:
            # No app --user-data-dir: let the OS use the user's normal browser.
            if sys.platform == "win32":
                os.startfile(url)
            else:
                subprocess.run(
                    ["/usr/bin/open" if sys.platform == "darwin" else "xdg-open", url],
                    check=True, timeout=15,
                    stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL,
                )
            self.send_json(200, {"opened": True})
        except (OSError, subprocess.SubprocessError):
            self.send_json(503, {"error": "Could not open the default browser."})

    def send_api_request(self):
        # Only the loopback app may use this bridge, never another website.
        address = f"127.0.0.1:{self.server.server_port}"
        if (self.headers.get("Host") != address
                or self.headers.get("Origin") != f"http://{address}"
                or self.headers.get("Content-Type") != "application/json"):
            self.send_error(403)
            return
        try:
            length = int(self.headers.get("Content-Length", "0"))
            if not 0 < length <= 10 * 1024 * 1024 or self.headers.get("Transfer-Encoding"):
                raise ValueError("Request must be smaller than 10 MB.")
            payload = json.loads(self.rfile.read(length))
            target = urlsplit(payload["url"])
            if target.scheme not in ("http", "https") or not target.hostname or target.username or target.password:
                raise ValueError("Use an HTTP or HTTPS URL without embedded credentials.")
            method = payload["method"]
            if method not in ("GET", "HEAD", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"):
                raise ValueError("Unsupported HTTP method.")
            headers = payload.get("headers", {})
            if not isinstance(headers, dict) or any(
                not isinstance(k, str) or not isinstance(v, str)
                or any(c in k + v for c in "\r\n") for k, v in headers.items()
            ):
                raise ValueError("Invalid request headers.")
            excluded = {"host", "connection", "content-length", "transfer-encoding",
                        "origin", "referer", "cookie", "accept-encoding", "proxy-authorization"}
            headers = {k: v for k, v in headers.items() if k.lower() not in excluded}
            body = payload.get("body")
            if body is not None and not isinstance(body, str):
                raise ValueError("Request body must be text.")
            data = body.encode("utf-8") if body is not None and method not in ("GET", "HEAD") else None
            outgoing = Request(payload["url"], data=data, headers=headers, method=method)
        except (ValueError, KeyError, TypeError, AttributeError):
            self.send_json(400, {"error": "Invalid HTTP request. Check the URL, headers and body (maximum 10 MB)."})
            return
        try:
            try:
                upstream = build_opener(SafeRedirectHandler()).open(outgoing, timeout=25)
            except HTTPError as error:
                upstream = error  # HTTP errors are responses, not connection failures.
            with upstream:
                raw = upstream.read(1024 * 1024 + 1)
                size = min(len(raw), 1024 * 1024)
                self.send_json(200, {
                    "status": upstream.code,
                    "statusText": str(upstream.reason),
                    "headers": [{"name": k, "value": v, "enabled": True} for k, v in upstream.headers.items()],
                    "body": raw[:size].decode("utf-8", errors="replace"),
                    "size": size,
                    "truncated": len(raw) > size,
                })
        except (OSError, URLError, ValueError):
            self.send_json(502, {"error": "Could not reach the API. Check its URL, connection and TLS certificate."})

    def send_json(self, status, value):
        body = json.dumps(value).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        try:
            self.wfile.write(body)
        except (BrokenPipeError, ConnectionResetError):
            pass

    def serve_spa(self, head=False):
        path = unquote(urlsplit(self.path).path)
        if path == "/sw.js":
            # Replace legacy desktop workers without touching workspace data.
            worker = b"""
self.addEventListener("install", event => event.waitUntil(self.skipWaiting()));
self.addEventListener("activate", event => event.waitUntil((async () => {
  await self.clients.claim();
  const windows = await self.clients.matchAll({type: "window"});
  const names = await caches.keys();
  await Promise.all(names
    .filter(name => name.startsWith("workbox-precache-") || name === "lazy-chunks")
    .map(name => caches.delete(name)));
  await self.registration.unregister();
  await Promise.allSettled(windows.map(client => client.navigate(client.url)));
})()));
"""
            self.send_response(200)
            self.send_header("Content-Type", "application/javascript")
            self.send_header("Content-Length", str(len(worker)))
            self.end_headers()
            if not head:
                self.wfile.write(worker)
            return
        # An installer can preserve timestamps or roll back to an older build.
        # Never return 304 for a previous installation's cached entry point.
        del self.headers["If-Modified-Since"]
        target = Path(self.translate_path(path))
        if not target.exists() and "." not in Path(path).name:
            self.path = "/index.html"
        if head:
            super().do_HEAD()
        else:
            super().do_GET()

    def end_headers(self):
        self.send_header("Cache-Control", "no-store")
        super().end_headers()


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("directory", type=Path)
    parser.add_argument("--port", type=int, default=47831)
    args = parser.parse_args()
    server = ThreadingHTTPServer(
        ("127.0.0.1", args.port),
        partial(Handler, directory=str(args.directory.resolve())),
    )
    server.serve_forever()


if __name__ == "__main__":
    main()
