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
import uuid

DATA = Path(os.environ["LOCALAPPDATA"]) / "Tallyfox"
# Reuse the existing browser profile, including its origin-bound IndexedDB.
legacy = DATA.with_name("Nanoboard")
if not (DATA / "profile").exists() and (legacy / "profile").is_dir():
    DATA = legacy
WEB = Path(__file__).resolve().parents[1] / "apps/web/dist"
user = ctypes.windll.user32
callback = ctypes.WINFUNCTYPE(wintypes.BOOL, wintypes.HWND, wintypes.LPARAM)


APP_ID = "Tallyfox.Desktop"
SHELL = ctypes.oledll.shell32
IID_PROPERTY_STORE = uuid.UUID("886d8eeb-8cf2-4446-8d02-cdba1dbdcf99").bytes_le
# PKEY_AppUserModel_ID
APP_KEY = uuid.UUID("9f4c2855-9f79-4b39-a8d0-e1d42de1d5f3").bytes_le + (5).to_bytes(4, "little")


class PropVariant(ctypes.Structure):
    # VT_LPWSTR uses the first pointer of the PROPVARIANT union.
    _fields_ = [("vt", wintypes.WORD), ("reserved", wintypes.WORD * 3),
                ("text", ctypes.c_wchar_p), ("padding", ctypes.c_void_p)]


def set_app_id(*, hwnd=None, shortcut=None):
    """Group this profile's Chromium window with the Python launcher shortcut."""
    ptr = ctypes.c_void_p
    store = ptr()
    if shortcut is not None:
        SHELL.SHGetPropertyStoreFromParsingName(str(shortcut), None, 2,  # GPS_READWRITE
                                               IID_PROPERTY_STORE, ctypes.byref(store))
    else:
        SHELL.SHGetPropertyStoreForWindow(wintypes.HWND(hwnd), IID_PROPERTY_STORE,
                                          ctypes.byref(store))
    # IPropertyStore follows IUnknown, GetCount and GetAt in the COM vtable.
    methods = ctypes.cast(store, ctypes.POINTER(ctypes.POINTER(ptr))).contents
    access = ctypes.WINFUNCTYPE(ctypes.HRESULT, ptr, ptr, ptr)
    value = PropVariant()
    try:
        access(methods[5])(store, APP_KEY, ctypes.byref(value))  # GetValue
        if value.vt == 31 and value.text == APP_ID:
            return False
        updated = PropVariant(vt=31, text=APP_ID)
        access(methods[6])(store, APP_KEY, ctypes.byref(updated))  # SetValue
        if shortcut is not None:
            ctypes.WINFUNCTYPE(ctypes.HRESULT, ptr)(methods[7])(store)  # Commit
        return True
    finally:
        ctypes.windll.ole32.PropVariantClear(ctypes.byref(value))
        ctypes.WINFUNCTYPE(wintypes.ULONG, ptr)(methods[2])(store)  # Release


def group_window(pid, hwnd):
    owner = wintypes.DWORD()
    user.GetWindowThreadProcessId(hwnd, ctypes.byref(owner))
    if owner.value == pid:
        try:
            set_app_id(hwnd=hwnd)
        except OSError:
            # The browser can replace its window while it starts or closes.
            pass


def browser_path():
    if os.getenv("TALLYFOX_BROWSER"):
        return Path(os.environ["TALLYFOX_BROWSER"])
    for exe in ("Microsoft/Edge/Application/msedge.exe", "Google/Chrome/Application/chrome.exe"):
        for base in ("ProgramFiles(x86)", "ProgramFiles", "LOCALAPPDATA"):
            path = Path(os.environ.get(base, "")) / exe
            if path.is_file():
                return path
    raise RuntimeError("Install Edge or Chrome, or set TALLYFOX_BROWSER.")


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


def profile_window():
    # Chromium can relaunch itself with a new PID. Match the exact profile,
    # never a window from the user's normal browser or a renderer process.
    query = r"""
    $path = [regex]::Escape($env:TALLYFOX_PROFILE)
    $profileArg = '(?:^|\s)(?:"--user-data-dir=' + $path + '"|--user-data-dir=(?:"' + $path + '"|' + $path + '))(?=\s|$)'
    Get-CimInstance Win32_Process -Filter "Name = 'msedge.exe' OR Name = 'chrome.exe'" |
        Where-Object {
            $_.CommandLine -notmatch ' --type=' -and
            $_.CommandLine -match $profileArg
        } | ForEach-Object { $_.ProcessId }
    """
    result = subprocess.run(
        [os.path.join(os.environ["SystemRoot"], "System32", "WindowsPowerShell",
                      "v1.0", "powershell.exe"), "-NoProfile", "-NonInteractive",
         "-Command", query],
        env={**os.environ, "TALLYFOX_PROFILE": str(DATA / "profile")},
        creationflags=subprocess.CREATE_NO_WINDOW, capture_output=True, timeout=5,
    )
    for line in result.stdout.splitlines():
        if line.isdigit():
            pid = int(line)
            hwnd = find_window(pid)
            if hwnd:
                return pid, hwnd
    return None


def open_window():
    existing = profile_window()
    if existing:
        return existing
    browser = subprocess.Popen([
        browser_path(), f"--user-data-dir={DATA / 'profile'}",
        "--start-maximized", "--disable-background-mode", "--no-first-run",
        "--no-default-browser-check", "--app=http://127.0.0.1:47831/",
    ])
    for attempt in range(150):
        hwnd = find_window(browser.pid)
        if hwnd:
            return browser.pid, hwnd
        if attempt % 5 == 0 and browser.poll() is not None:
            owner = profile_window()
            if owner:
                return owner
        time.sleep(0.1)
    raise RuntimeError("No Tallyfox window appeared. Check your browser and try again.")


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
        raise RuntimeError("Tallyfox is still starting or closing.")

    lock.seek(1)
    lock.truncate()
    if not (WEB / "index.html").is_file():
        raise RuntimeError("Build the web app with pnpm --filter web build first.")
    handler = runpy.run_path(str(Path(__file__).with_name("serve-local.py")))["Handler"]
    with ThreadingHTTPServer(("127.0.0.1", 47831), partial(handler, directory=str(WEB))) as server:
        threading.Thread(target=server.serve_forever, daemon=True).start()
        pid, hwnd = open_window()
        lock.write(str(pid).encode())
        lock.flush()
        group_window(pid, hwnd)
        user.ShowWindow(hwnd, 3)
        while True:
            time.sleep(0.5)
            current = find_window(pid)
            if current:
                # Chromium can reset the ID after navigation or profile handoff.
                group_window(pid, current)
                continue
            owner = profile_window()
            if not owner:
                return
            pid, hwnd = owner
            lock.seek(1)
            lock.truncate()
            lock.write(str(pid).encode())
            lock.flush()


if __name__ == "__main__":
    ctypes.oledll.ole32.CoInitialize(None)
    if len(sys.argv) == 3 and sys.argv[1] == "--identify-shortcut":
        set_app_id(shortcut=sys.argv[2])
        sys.exit(0)
    DATA.mkdir(exist_ok=True)
    try:
        SHELL.SetCurrentProcessExplicitAppUserModelID(APP_ID)
        with (DATA / "launch.lock").open("a+b", buffering=0) as lock:
            # pythonw has no stderr for the HTTP request logger.
            sys.stderr = open(os.devnull, "w")
            launch(lock)
    except Exception as error:
        (DATA / "launch.log").write_text(traceback.format_exc(), encoding="utf-8")
        user.MessageBoxW(None, str(error), "Tallyfox", 16)
