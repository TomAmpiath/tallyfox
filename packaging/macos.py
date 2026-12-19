"""macOS app delegate for the dedicated Tallyfox browser session."""
from functools import partial
from http.server import ThreadingHTTPServer
from pathlib import Path
import subprocess
import sys
import threading
from urllib.request import urlopen

from AppKit import (NSAlert, NSAlertSecondButtonReturn, NSApplication,
                    NSApplicationActivationPolicyAccessory, NSWorkspace)
from Foundation import NSObject, NSTimer, NSURL
from desktop_server import Handler
from file_links import resolve_file

WEB = Path(__file__).resolve().parent / "web"
PROFILE = Path.home() / "Library/Application Support/Tallyfox/profile"
ORIGIN = "http://127.0.0.1:47831"


def server(port):
    return ThreadingHTTPServer(("127.0.0.1", port), partial(Handler, directory=str(WEB)))


def browser():
    for name in ("Google Chrome", "Microsoft Edge", "Chromium"):
        for root in (Path("/Applications"), Path.home() / "Applications"):
            path = root / f"{name}.app/Contents/MacOS" / name
            if path.is_file():
                return path
    raise FileNotFoundError("Install Google Chrome, Microsoft Edge or Chromium.")


def alert(message, path=None):
    dialog = NSAlert.alloc().init()
    dialog.setMessageText_("Tallyfox")
    dialog.setInformativeText_(message)
    if path:
        dialog.addButtonWithTitle_("Cancel")
        dialog.addButtonWithTitle_("Open")
    return dialog.runModal() == NSAlertSecondButtonReturn


class Session(NSObject):
    process = None
    service = None
    received_link = False

    def applicationDidFinishLaunching_(self, notification):
        if self.received_link:
            NSApplication.sharedApplication().terminate_(None)
            return
        try:
            executable = browser()
            PROFILE.mkdir(parents=True, exist_ok=True)
            self.service = server(47831)
            threading.Thread(target=self.service.serve_forever, daemon=True).start()
            self.process = subprocess.Popen([
                executable, f"--user-data-dir={PROFILE}", "--no-first-run",
                "--no-default-browser-check", "--disable-background-mode", f"--app={ORIGIN}/",
            ])
            NSTimer.scheduledTimerWithTimeInterval_target_selector_userInfo_repeats_(
                1.0, self, b"checkBrowser:", None, True)
        except OSError as error:
            alert(str(error))
            NSApplication.sharedApplication().terminate_(None)

    def checkBrowser_(self, timer):
        if self.process.poll() is not None:
            timer.invalidate()
            NSApplication.sharedApplication().terminate_(None)

    def applicationShouldHandleReopen_hasVisibleWindows_(self, app, visible):
        if self.process and self.process.poll() is None:
            subprocess.Popen([self.process.args[0], self.process.args[1], f"--app={ORIGIN}/"])
        return False

    def application_openURLs_(self, app, urls):
        # Other apps and websites can also invoke this scheme.
        self.received_link = True
        for url in urls:
            try:
                path = resolve_file(str(url.absoluteString()))
                if alert(f"Open with the default application?\n\n{path}", path):
                    NSWorkspace.sharedWorkspace().openURL_(NSURL.fileURLWithPath_(str(path)))
            except (ValueError, OSError) as error:
                alert(str(error))

    def applicationWillTerminate_(self, notification):
        if self.service:
            self.service.shutdown()
            self.service.server_close()


def smoke_test():
    with server(0) as service:
        threading.Thread(target=service.serve_forever, daemon=True).start()
        try:
            for route, marker in [("/project/demo/board", b"Tallyfox"), ("/aurora.svg", b"<svg")]:
                with urlopen(f"http://127.0.0.1:{service.server_port}{route}", timeout=10) as response:
                    if marker not in response.read():
                        raise RuntimeError(f"Missing packaged asset at {route}")
        finally:
            service.shutdown()


if __name__ == "__main__":
    if sys.argv[1:] == ["--smoke-test"]:
        smoke_test()
    else:
        application = NSApplication.sharedApplication()
        application.setActivationPolicy_(NSApplicationActivationPolicyAccessory)
        delegate = Session.alloc().init()
        application.setDelegate_(delegate)
        application.run()
