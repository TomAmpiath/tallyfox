#!/bin/bash
set -euo pipefail

nanoboard_data="${XDG_DATA_HOME:-$HOME/.local/share}/nanoboard"
nanoboard_browser="${NANOBOARD_BROWSER:-/usr/bin/google-chrome}"
nanoboard_wmctrl="${NANOBOARD_WMCTRL:-$nanoboard_data/bin/wmctrl}"
nanoboard_scripts="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)"
if [[ ! -x "$nanoboard_wmctrl" ]]; then
    nanoboard_wmctrl="$(command -v wmctrl || true)"
fi

# Reuse an already-open app immediately, without spawning another window.
if [[ -n "${DISPLAY:-}" && -x "$nanoboard_wmctrl" ]]; then
    while read -r window desktop wm_class rest; do
        if [[ "${wm_class##*.}" == "nanoboard" ]]; then
            "$nanoboard_wmctrl" -i -r "$window" \
                -b add,maximized_vert,maximized_horz || true
            "$nanoboard_wmctrl" -i -a "$window" || true
            exit 0
        fi
    done < <("$nanoboard_wmctrl" -lx 2>/dev/null || true)
fi

/usr/bin/python3 "$nanoboard_scripts/prepare-desktop-window.py" \
    "$nanoboard_data/chrome-profile"

# Replace the launcher process. No polling, background shell, or close delay.
exec "$nanoboard_browser" \
    --user-data-dir="$nanoboard_data/chrome-profile" \
    --class=nanoboard --start-maximized --disable-background-mode \
    --no-first-run --no-default-browser-check \
    --app=http://127.0.0.1:47831/
