#!/usr/bin/python3 -I
"""Keep the loopback service alive for the desktop browser session."""
from functools import partial
from http.server import ThreadingHTTPServer
import os
from pathlib import Path
import runpy
import shutil
import subprocess
import sys
import threading

ROOT = Path("/usr/lib/tallyfox")


def retire_legacy_service():
    """The old source install starts a server at login on the workspace port."""
    if not shutil.which("systemctl"):
        return
    unit = "nanoboard.service"
    ctl = ["systemctl", "--user"]
    service = subprocess.run(
        [*ctl, "show", "--property=ExecStart", "--value", unit],
        stdout=subprocess.PIPE, stderr=subprocess.DEVNULL, text=True)
    if service.returncode == 0 and "/nanoboard/scripts/serve-local.py " in service.stdout:
        subprocess.run([*ctl, "disable", "--now", unit], check=True)


if len(sys.argv) > 1:
    runpy.run_path(str(ROOT / "scripts/open-local-file.py"), run_name="__main__")
    sys.exit(0)

browser = os.getenv("TALLYFOX_BROWSER") or next(
    (path for name in ("google-chrome", "chromium", "chromium-browser")
     if (path := shutil.which(name))), None)
if not browser:
    sys.exit("Install Chrome or Chromium to run Tallyfox.")

data = Path(os.getenv("XDG_DATA_HOME") or Path.home() / ".local/share") / "tallyfox"
legacy = data.with_name("nanoboard")
if not (data / "chrome-profile").exists() and (legacy / "chrome-profile").is_dir():
    data = legacy
data.mkdir(parents=True, exist_ok=True)
profile = data / "chrome-profile"
command = [browser, f"--user-data-dir={profile}", "--class=tallyfox",
           "--start-maximized", "--disable-background-mode", "--no-first-run",
           "--no-default-browser-check", "--app=http://127.0.0.1:47831/"]

# A second launch forwards to the browser that already owns this profile.
import fcntl
with (data / "desktop.lock").open("a") as lock:
    try:
        fcntl.flock(lock, fcntl.LOCK_EX | fcntl.LOCK_NB)
    except BlockingIOError:
        sys.exit(subprocess.call(command))
    if (legacy / "chrome-profile").is_dir():
        retire_legacy_service()
    handler = runpy.run_path(str(ROOT / "scripts/serve-local.py"))["Handler"]
    with ThreadingHTTPServer(("127.0.0.1", 47831),
                             partial(handler, directory=str(ROOT / "apps/web/dist"))) as server:
        threading.Thread(target=server.serve_forever, daemon=True).start()
        sys.exit(subprocess.call(command))
