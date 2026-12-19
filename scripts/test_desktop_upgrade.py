"""Exercise a desktop upgrade in a disposable Chromium profile."""
from functools import partial
from http.server import ThreadingHTTPServer
import os
from pathlib import Path
import runpy
import shutil
import subprocess
import tempfile
import threading
import unittest

Handler = runpy.run_path(str(Path(__file__).with_name("serve-local.py")))["Handler"]
browser = next((shutil.which(name) for name in (
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
    "google-chrome", "chromium", "msedge",
    str(Path(os.environ.get("ProgramFiles(x86)", "")) / "Microsoft/Edge/Application/msedge.exe"),
    str(Path(os.environ.get("ProgramFiles", "")) / "Google/Chrome/Application/chrome.exe"),
) if shutil.which(name)), None)


@unittest.skipUnless(browser, "Requires a Chromium browser")
class UpgradeTest(unittest.TestCase):
    def test_first_launch_replaces_cached_app_and_keeps_data(self):
        upgraded = threading.Event()
        passed = threading.Event()

        class Desktop(Handler):
            def handle(self):
                try:
                    super().handle()
                except ConnectionResetError:
                    # Chromium drops speculative connections on shutdown.
                    pass

            def do_GET(self):
                if self.path == "/upgrade":
                    upgraded.set()
                elif self.path == "/passed":
                    passed.set()
                elif self.path == "/sw.js" and not upgraded.is_set():
                    self.path = "/old.js"
                super().do_GET()

            def log_message(self, *args):
                pass

        with tempfile.TemporaryDirectory(ignore_cleanup_errors=True) as folder:
            root = Path(folder)
            (root / "old.js").write_text("""
self.onfetch = event => {
  if (event.request.mode === 'navigate')
    event.respondWith(caches.match('/old.html'));
};
""")
            (root / "old.html").write_text("Old cached UI")
            (root / "index.html").write_text("""
<script type="module">
const db = await new Promise(resolve => {
  const req = indexedDB.open("workspace");
  req.onupgradeneeded = () => req.result.createObjectStore("tasks");
  req.onsuccess = () => resolve(req.result);
});
if (!localStorage.theme) {
  localStorage.theme = "dark";
  db.transaction("tasks","readwrite").objectStore("tasks").put("keep", 1);
  for (const key of ["workbox-precache-v2-test", "lazy-chunks", "other"]) {
    await (await caches.open(key)).add("/old.html");
  }
  await navigator.serviceWorker.register("/sw.js");
  await navigator.serviceWorker.ready;
  await fetch("/upgrade");
  location.reload();
} else {
  const read = db.transaction("tasks").objectStore("tasks").get(1);
  read.onsuccess = async () => {
    if (read.result === "keep" && localStorage.theme === "dark" &&
        (await caches.keys()).join() === "other" &&
        !(await navigator.serviceWorker.getRegistration()))
      await fetch("/passed");
  };
}
</script>""")
            with ThreadingHTTPServer(("127.0.0.1", 0), partial(Desktop, directory=folder)) as server:
                threading.Thread(target=server.serve_forever, daemon=True).start()
                with subprocess.Popen([
                    browser, "--headless=new", "--no-first-run", "--disable-gpu",
                    "--disable-background-networking", f"--user-data-dir={root / 'profile'}",
                    f"http://127.0.0.1:{server.server_port}/",
                ]) as process:
                    try:
                        # Cold browser startup on shared runners can exceed ten seconds.
                        # Keep the upgrade deadline separate from profile initialization.
                        self.assertTrue(upgraded.wait(45), "Legacy worker failed to install")
                        self.assertTrue(passed.wait(30), "New UI did not load with preserved data")
                    finally:
                        if process.poll() is None:
                            process.terminate()
                        server.shutdown()


if __name__ == "__main__":
    unittest.main()
