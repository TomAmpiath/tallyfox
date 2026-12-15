#!/usr/bin/python3
"""Serve the desktop app on loopback, with a native file-selection bridge."""
import argparse
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import json
from pathlib import Path
import subprocess
import sys
import threading
from urllib.parse import unquote, urlsplit

PICKER_LOCK = threading.Lock()


def pick_file() -> str | None:
    result = subprocess.run(
        [sys.executable, str(Path(__file__).with_name("file-picker.py"))],
        capture_output=True, text=True, timeout=300, check=False,
    )
    if result.returncode == 1:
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


class Handler(SimpleHTTPRequestHandler):
    def do_GET(self):
        self.serve_spa()

    def do_HEAD(self):
        self.serve_spa(head=True)

    def do_POST(self):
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
        target = Path(self.translate_path(path))
        if not target.exists() and "." not in Path(path).name:
            self.path = "/index.html"
        if head:
            super().do_HEAD()
        else:
            super().do_GET()

    def end_headers(self):
        self.send_header("Cache-Control", "no-cache")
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
