"""Exercise the desktop browser bridge without opening a real browser."""
from functools import partial
from http.client import HTTPConnection
import json
from pathlib import Path
import runpy
import subprocess
import sys
import threading
import unittest
from unittest.mock import patch
from http.server import ThreadingHTTPServer


class BrowserTest(unittest.TestCase):
    def test_new_install_ignores_previous_build_timestamp(self):
        connection = HTTPConnection(self.address, timeout=5)
        self.addCleanup(connection.close)
        connection.request("GET", "/test_browser.py", headers={
            "If-Modified-Since": "Thu, 01 Jan 2099 00:00:00 GMT",
        })
        response = connection.getresponse()
        self.assertEqual(response.status, 200)
        self.assertEqual(response.getheader("Cache-Control"), "no-store")
        self.assertEqual(response.read(), Path(__file__).read_bytes())

    def test_desktop_retires_cached_web_build(self):
        connection = HTTPConnection(self.address)
        self.addCleanup(connection.close)
        connection.request("GET", "/sw.js")
        response = connection.getresponse()
        self.assertEqual(response.status, 200)
        self.assertEqual(response.getheader("Content-Type"), "application/javascript")
        self.assertIn(b"registration.unregister()", response.read())

    def setUp(self):
        handler = runpy.run_path(str(Path(__file__).with_name("serve-local.py")))["Handler"]
        server = ThreadingHTTPServer(("127.0.0.1", 0), partial(handler, directory=str(Path(__file__).parent)))
        self.addCleanup(server.server_close)
        threading.Thread(target=server.serve_forever, daemon=True).start()
        self.addCleanup(server.shutdown)
        self.address = f"127.0.0.1:{server.server_port}"

    def post(self, url):
        connection = HTTPConnection(self.address, timeout=5)
        self.addCleanup(connection.close)
        connection.request("POST", "/api/browser/open", json.dumps({"url": url}),
                           {"Origin": f"http://{self.address}", "Content-Type": "application/json"})
        return connection.getresponse().status

    def test_macos_file_picker(self):
        pick = runpy.run_path(str(Path(__file__).with_name("serve-local.py")))["pick_file"]
        selected = str(Path(__file__).resolve())
        with patch.object(sys, "platform", "darwin"), patch("subprocess.run") as run:
            run.return_value = subprocess.CompletedProcess([], 0, selected + "\n")
            self.assertEqual(pick(), selected)
            self.assertEqual(run.call_args.args[0][:2], ["/usr/bin/osascript", "-e"])
            run.return_value = subprocess.CompletedProcess([], 0, "\n")
            self.assertIsNone(pick())
            run.return_value = subprocess.CompletedProcess([], 1, "")
            with self.assertRaises(RuntimeError):
                pick()
            run.return_value = subprocess.CompletedProcess([], 0, "relative.txt\n")
            with self.assertRaises(RuntimeError):
                pick()

    def test_default_browser(self):
        url = "https://github.com/example/project/pull/42"
        with patch("os.startfile", create=True) as start, patch("subprocess.run") as run:
            self.assertEqual(self.post("https://example.org/"), 400)
            start.assert_not_called()
            run.assert_not_called()
            self.assertEqual(self.post(url), 200)
            if sys.platform == "win32":
                start.assert_called_once_with(url)
                run.assert_not_called()
            else:
                opener = "/usr/bin/open" if sys.platform == "darwin" else "xdg-open"
                self.assertEqual(run.call_args.args[0], [opener, url])


if __name__ == "__main__":
    unittest.main()
