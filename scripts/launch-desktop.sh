#!/bin/bash
set -euo pipefail

nanoboard_data="${XDG_DATA_HOME:-$HOME/.local/share}/nanoboard"
nanoboard_browser="${NANOBOARD_BROWSER:-/usr/bin/google-chrome}"
nanoboard_wmctrl="${NANOBOARD_WMCTRL:-$nanoboard_data/bin/wmctrl}"
if [[ ! -x "$nanoboard_wmctrl" ]]; then
    nanoboard_wmctrl="$(command -v wmctrl || true)"
fi

systemctl --user start nanoboard-window-rules.service || true

launch_browser() {
    "$nanoboard_browser" \
        --user-data-dir="$nanoboard_data/chrome-profile" \
        --class=nanoboard --start-maximized --disable-background-mode \
        --no-first-run --no-default-browser-check \
        --app=http://127.0.0.1:47831/ "$@"
}

# Other desktops still use Chrome's native launch behavior.
if [[ -z "${DISPLAY:-}" || ! -x "$nanoboard_wmctrl" ]]; then
    launch_browser
    exit $?
fi

mkdir -p "$nanoboard_data"
# Serialize rapid taskbar clicks, but never pass the lock to Chrome.
exec 9>"$nanoboard_data/launch.lock"
flock -w 20 9

find_window() {
    local window desktop wm_class rest
    while read -r window desktop wm_class rest; do
        if [[ "${wm_class##*.}" == "nanoboard" ]]; then
            printf '%s\n' "$window"
            return
        fi
    done < <("$nanoboard_wmctrl" -lx 2>/dev/null || true)
}

nanoboard_pid=""
nanoboard_previous=""
# Chrome can accept a launch request while its last window is shutting down,
# then exit without opening one. Retry until a stable window actually exists.
for ((attempt = 0; attempt < 100; attempt++)); do
    nanoboard_window="$(find_window)"
    if [[ -n "$nanoboard_window" && "$nanoboard_window" == "$nanoboard_previous" ]]; then
        if "$nanoboard_wmctrl" -i -r "$nanoboard_window" \
                -b add,maximized_vert,maximized_horz &&
            "$nanoboard_wmctrl" -i -a "$nanoboard_window"; then
            sleep 0.2
            if [[ "$(find_window)" == "$nanoboard_window" ]]; then
                exit 0
            fi
        fi
    elif [[ -z "$nanoboard_window" ]] &&
        { [[ -z "$nanoboard_pid" ]] || ! kill -0 "$nanoboard_pid" 2>/dev/null; }; then
        if [[ -n "$nanoboard_pid" ]]; then
            wait "$nanoboard_pid" || true
        fi
        launch_browser 9>&- >>"$nanoboard_data/launch.log" 2>&1 &
        nanoboard_pid=$!
    fi
    nanoboard_previous="$nanoboard_window"
    sleep 0.1
done

printf 'Nanoboard did not open a stable window; see %s/launch.log\n' "$nanoboard_data" >&2
exit 1
