"""Run the Windows desktop service for the lifetime of its browser profile."""
import ctypes
from ctypes import wintypes
from functools import partial
from http.server import ThreadingHTTPServer
import msvcrt
import os
from pathlib import Path
import runpy
import subprocess
import sys
import threading
import time
import traceback

DATA = Path(os.environ["LOCALAPPDATA"]) / "Nanoboard"
WEB = Path(__file__).resolve().parents[1] / "apps/web/dist"
user = ctypes.windll.user32
callback = ctypes.WINFUNCTYPE(wintypes.BOOL, wintypes.HWND, wintypes.LPARAM)


def browser_path():
    if os.getenv("NANOBOARD_BROWSER"):
        return Path(os.environ["NANOBOARD_BROWSER"])
    for exe in ("Microsoft/Edge/Application/msedge.exe", "Google/Chrome/Application/chrome.exe"):
        for base in ("ProgramFiles(x86)", "ProgramFiles", "LOCALAPPDATA"):
            path = Path(os.environ.get(base, "")) / exe
            if path.is_file():
                return path
    raise RuntimeError("Install Edge or Chrome, or set NANOBOARD_BROWSER.")


def find_window(pid):
    windows = []

    @callback
    def visit(hwnd, _):
        owner = wintypes.DWORD()
        user.GetWindowThreadProcessId(hwnd, ctypes.byref(owner))
        if owner.value == pid and user.IsWindowVisible(hwnd) and user.GetWindowTextLengthW(hwnd):
            windows.append(hwnd)
        return True

    user.EnumWindows(visit, 0)
    return windows[0] if windows else None


def launch(lock):
    # A second shortcut click waits through both startup and profile shutdown.
    for _ in range(150):
        lock.seek(0)
        try:
            msvcrt.locking(lock.fileno(), msvcrt.LK_NBLCK, 1)
            break
        except OSError:
            lock.seek(1)
            pid = lock.read()
            hwnd = find_window(int(pid)) if pid.isdigit() else None
            if hwnd:
                if user.IsIconic(hwnd):
                    user.ShowWindow(hwnd, 9)
                user.SetForegroundWindow(hwnd)
                time.sleep(0.2)
                if find_window(int(pid)) == hwnd:
                    return
            time.sleep(0.1)
    else:
        raise RuntimeError("Nanoboard is still starting or closing.")

    lock.seek(1)
    lock.truncate()
    if not (WEB / "index.html").is_file():
        raise RuntimeError("Build the web app with pnpm --filter web build first.")
    handler = runpy.run_path(str(Path(__file__).with_name("serve-local.py")))["Handler"]
    with ThreadingHTTPServer(("127.0.0.1", 47831), partial(handler, directory=str(WEB))) as server:
        threading.Thread(target=server.serve_forever, daemon=True).start()
        browser = subprocess.Popen([
            browser_path(), f"--user-data-dir={DATA / 'profile'}",
            "--start-maximized", "--disable-background-mode", "--no-first-run",
            "--no-default-browser-check", "--app=http://127.0.0.1:47831/",
        ])
        lock.write(str(browser.pid).encode())
        lock.flush()
        for _ in range(150):
            hwnd = find_window(browser.pid)
            if hwnd:
                user.ShowWindow(hwnd, 3)
                break
            if browser.poll() is not None:
                raise RuntimeError("The browser exited before opening Nanoboard.")
            time.sleep(0.1)
        browser.wait()


if __name__ == "__main__":
    DATA.mkdir(exist_ok=True)
    try:
        with (DATA / "launch.lock").open("a+b", buffering=0) as lock:
            # pythonw has no stderr for the HTTP request logger.
            sys.stderr = open(os.devnull, "w")
            launch(lock)
    except Exception as error:
        (DATA / "launch.log").write_text(traceback.format_exc(), encoding="utf-8")
        user.MessageBoxW(None, str(error), "Nanoboard", 16)
