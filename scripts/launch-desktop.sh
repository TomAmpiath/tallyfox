#!/bin/bash
set -euo pipefail

tallyfox_data="${XDG_DATA_HOME:-$HOME/.local/share}/tallyfox"
tallyfox_browser="${TALLYFOX_BROWSER:-/usr/bin/google-chrome}"
tallyfox_wmctrl="${TALLYFOX_WMCTRL:-$tallyfox_data/bin/wmctrl}"
if [[ ! -x "$tallyfox_wmctrl" ]]; then
    tallyfox_wmctrl="$(command -v wmctrl || true)"
fi

"$tallyfox_browser" \
    --user-data-dir="$tallyfox_data/chrome-profile" \
    --class=tallyfox --start-maximized \
    --no-first-run --no-default-browser-check \
    --app=http://127.0.0.1:47831/ &
tallyfox_pid=$!

# Chrome app mode restores its own saved bounds and can ignore the startup
# flag. Keep the launcher alive while finding the mapped X11 window, even
# when Chrome hands the request to an already-running browser and exits.
if [[ -n "${DISPLAY:-}" && -x "$tallyfox_wmctrl" ]]; then
    for attempt in {1..25}; do
        while read -r window desktop wm_class rest; do
            if [[ "${wm_class##*.}" == "tallyfox" ]]; then
                "$tallyfox_wmctrl" -i -r "$window" \
                    -b add,maximized_vert,maximized_horz || true
            fi
        done < <("$tallyfox_wmctrl" -lx 2>/dev/null || true)
        sleep 0.2
    done
fi

wait "$tallyfox_pid"
