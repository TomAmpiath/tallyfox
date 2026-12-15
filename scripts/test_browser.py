"""Exercise the desktop browser bridge without opening a real browser."""
from http.client import HTTPConnection
import json
from pathlib import Path
import runpy
import sys
import threading
import unittest
from unittest.mock import patch
from http.server import ThreadingHTTPServer


class BrowserTest(unittest.TestCase):
    def setUp(self):
        handler = runpy.run_path(str(Path(__file__).with_name("serve-local.py")))["Handler"]
        server = ThreadingHTTPServer(("127.0.0.1", 0), handler)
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
                self.assertEqual(run.call_args.args[0], ["xdg-open", url])


if __name__ == "__main__":
    unittest.main()
