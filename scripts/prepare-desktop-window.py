#!/usr/bin/env python3
"""Prepare Chrome's initial app placement while its dedicated profile is closed."""

import json
import os
from pathlib import Path
import sys
import tempfile


def main():
    profile = Path(sys.argv[1])
    left, top, width, height = map(int, sys.argv[2:])
    preferences = profile / "Default" / "Preferences"
    preferences.parent.mkdir(parents=True, exist_ok=True)
    data = json.loads(preferences.read_text()) if preferences.exists() else {}
    placement = {
        "left": left,
        "top": top,
        "right": left + width,
        "bottom": top + height,
        "maximized": True,
        "work_area_left": left,
        "work_area_top": top,
        "work_area_right": left + width,
        "work_area_bottom": top + height,
    }
    app_windows = data.setdefault("browser", {}).setdefault("app_window_placement", {})
    # Chrome reads the literal app name but also writes it as a dotted path.
    # Populate both representations so either reader gets the initial bounds.
    app_windows["127.0.0.1_/"] = placement
    nested = app_windows
    for key in ("127", "0", "0"):
        nested = nested.setdefault(key, {})
    nested["1_/"] = placement

    # Preserve all other profile settings and replace the file atomically.
    fd, temporary = tempfile.mkstemp(prefix="Preferences.nanoboard-", dir=preferences.parent)
    try:
        with os.fdopen(fd, "w") as handle:
            json.dump(data, handle, separators=(",", ":"))
        os.replace(temporary, preferences)
    finally:
        if os.path.exists(temporary):
            os.unlink(temporary)


if __name__ == "__main__":
    main()
