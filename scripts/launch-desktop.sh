#!/bin/bash
set -euo pipefail

tallyfox_data="${XDG_DATA_HOME:-$HOME/.local/share}/tallyfox"
tallyfox_browser="${TALLYFOX_BROWSER:-/usr/bin/google-chrome}"
tallyfox_wmctrl="${TALLYFOX_WMCTRL:-$tallyfox_data/bin/wmctrl}"
if [[ ! -x "$tallyfox_wmctrl" ]]; then
    tallyfox_wmctrl="$(command -v wmctrl || true)"
fi

# Let the window manager handle new windows as they are created.
systemctl --user start tallyfox-window-rules.service || true

# Reuse an already-open app immediately, without spawning another window.
if [[ -n "${DISPLAY:-}" && -x "$tallyfox_wmctrl" ]]; then
    while read -r window desktop wm_class rest; do
        if [[ "${wm_class##*.}" == "tallyfox" ]]; then
            "$tallyfox_wmctrl" -i -r "$window" \
                -b add,maximized_vert,maximized_horz || true
            "$tallyfox_wmctrl" -i -a "$window" || true
            exit 0
        fi
    done < <("$tallyfox_wmctrl" -lx 2>/dev/null || true)
fi

# Replace the launcher process. No polling, background shell, or close delay.
exec "$tallyfox_browser" \
    --user-data-dir="$tallyfox_data/chrome-profile" \
    --class=tallyfox --start-maximized --disable-background-mode \
    --no-first-run --no-default-browser-check \
    --app=http://127.0.0.1:47831/
