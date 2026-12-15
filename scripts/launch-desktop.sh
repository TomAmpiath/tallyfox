#!/bin/bash
set -euo pipefail

tallyfox_data="${XDG_DATA_HOME:-$HOME/.local/share}/tallyfox"
tallyfox_browser="${TALLYFOX_BROWSER:-/usr/bin/google-chrome}"
tallyfox_wmctrl="${TALLYFOX_WMCTRL:-$tallyfox_data/bin/wmctrl}"
if [[ ! -x "$tallyfox_wmctrl" ]]; then
    tallyfox_wmctrl="$(command -v wmctrl || true)"
fi

systemctl --user start tallyfox-window-rules.service || true

launch_browser() {
    "$tallyfox_browser" \
        --user-data-dir="$tallyfox_data/chrome-profile" \
        --class=tallyfox --start-maximized --disable-background-mode \
        --no-first-run --no-default-browser-check \
        --app=http://127.0.0.1:47831/ "$@"
}

# Other desktops still use Chrome's native launch behavior.
if [[ -z "${DISPLAY:-}" || ! -x "$tallyfox_wmctrl" ]]; then
    launch_browser
    exit $?
fi

mkdir -p "$tallyfox_data"
# Serialize rapid taskbar clicks, but never pass the lock to Chrome.
exec 9>"$tallyfox_data/launch.lock"
flock -w 20 9

find_window() {
    local window desktop wm_class rest
    while read -r window desktop wm_class rest; do
        if [[ "${wm_class##*.}" == "tallyfox" ]]; then
            printf '%s\n' "$window"
            return
        fi
    done < <("$tallyfox_wmctrl" -lx 2>/dev/null || true)
}

tallyfox_pid=""
tallyfox_previous=""
# Chrome can accept a launch request while its last window is shutting down,
# then exit without opening one. Retry until a stable window actually exists.
for ((attempt = 0; attempt < 100; attempt++)); do
    tallyfox_window="$(find_window)"
    if [[ -n "$tallyfox_window" && "$tallyfox_window" == "$tallyfox_previous" ]]; then
        if "$tallyfox_wmctrl" -i -r "$tallyfox_window" \
                -b add,maximized_vert,maximized_horz &&
            "$tallyfox_wmctrl" -i -a "$tallyfox_window"; then
            sleep 0.2
            if [[ "$(find_window)" == "$tallyfox_window" ]]; then
                exit 0
            fi
        fi
    elif [[ -z "$tallyfox_window" ]] &&
        { [[ -z "$tallyfox_pid" ]] || ! kill -0 "$tallyfox_pid" 2>/dev/null; }; then
        if [[ -n "$tallyfox_pid" ]]; then
            wait "$tallyfox_pid" || true
        fi
        launch_browser 9>&- >>"$tallyfox_data/launch.log" 2>&1 &
        tallyfox_pid=$!
    fi
    tallyfox_previous="$tallyfox_window"
    sleep 0.1
done

printf 'Tallyfox did not open a stable window; see %s/launch.log\n' "$tallyfox_data" >&2
exit 1
