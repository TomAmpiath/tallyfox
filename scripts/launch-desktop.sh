#!/bin/bash
set -euo pipefail

nanoboard_data="${XDG_DATA_HOME:-$HOME/.local/share}/nanoboard"
nanoboard_browser="${NANOBOARD_BROWSER:-/usr/bin/google-chrome}"
nanoboard_wmctrl="${NANOBOARD_WMCTRL:-$nanoboard_data/bin/wmctrl}"
if [[ ! -x "$nanoboard_wmctrl" ]]; then
    nanoboard_wmctrl="$(command -v wmctrl || true)"
fi

"$nanoboard_browser" \
    --user-data-dir="$nanoboard_data/chrome-profile" \
    --class=nanoboard --start-maximized \
    --no-first-run --no-default-browser-check \
    --app=http://127.0.0.1:47831/ &
nanoboard_pid=$!

# Chrome app mode restores its own saved bounds and can ignore the startup
# flag. Keep the launcher alive while finding the mapped X11 window, even
# when Chrome hands the request to an already-running browser and exits.
if [[ -n "${DISPLAY:-}" && -x "$nanoboard_wmctrl" ]]; then
    for attempt in {1..25}; do
        while read -r window desktop wm_class rest; do
            if [[ "${wm_class##*.}" == "nanoboard" ]]; then
                "$nanoboard_wmctrl" -i -r "$window" \
                    -b add,maximized_vert,maximized_horz || true
            fi
        done < <("$nanoboard_wmctrl" -lx 2>/dev/null || true)
        sleep 0.2
    done
fi

wait "$nanoboard_pid"
