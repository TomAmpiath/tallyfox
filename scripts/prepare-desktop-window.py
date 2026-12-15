#!/usr/bin/python3
"""Set the dedicated Chrome profile's initial app bounds while it is closed."""
import json
import os
from pathlib import Path
import sys
import tempfile


def profile_running(profile: Path) -> bool:
    lock = profile / "SingletonLock"
    try:
        pid = int(os.readlink(lock).rsplit("-", 1)[1])
        os.kill(pid, 0)
        return True
    except ProcessLookupError:
        return False
    except FileNotFoundError:
        return False
    except (OSError, ValueError, IndexError):
        # Leave a profile alone if its lock cannot be interpreted safely.
        return lock.is_symlink() or lock.exists()


def prepare(profile: Path) -> None:
    if profile_running(profile):
        return
    prefs = profile / "Default/Preferences"
    content = json.loads(prefs.read_text()) if prefs.exists() else {}
    browser = content.setdefault("browser", {})
    placement = browser.setdefault("app_window_placement", {})
    # Chrome splits the app name 127.0.0.1_/ into nested preference keys.
    bounds = placement
    for key in ("127", "0", "0", "1_/"):
        bounds = bounds.setdefault(key, {})
    bounds["maximized"] = True
    prefs.parent.mkdir(parents=True, exist_ok=True)
    temporary = None
    try:
        with tempfile.NamedTemporaryFile(mode="w", dir=prefs.parent, delete=False) as output:
            temporary = Path(output.name)
            json.dump(content, output, separators=(",", ":"))
        if not profile_running(profile):
            os.replace(temporary, prefs)
    finally:
        if temporary is not None:
            temporary.unlink(missing_ok=True)


if __name__ == "__main__":
    try:
        prepare(Path(sys.argv[1]))
    except (OSError, ValueError, TypeError, AttributeError):
        # Preserve the original preferences on any failure and let Chrome run.
        print("Nanoboard: could not prepare saved window bounds.", file=sys.stderr)
