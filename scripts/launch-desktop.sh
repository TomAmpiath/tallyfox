#!/bin/bash
set -euo pipefail

tallyfox_data="${XDG_DATA_HOME:-$HOME/.local/share}/tallyfox"
if [[ ! -e "$tallyfox_data/chrome-profile" && -d "${tallyfox_data%/*}/nanoboard/chrome-profile" ]]; then
    tallyfox_data="${tallyfox_data%/*}/nanoboard"
fi
tallyfox_browser="${TALLYFOX_BROWSER:-/usr/bin/google-chrome}"
tallyfox_wmctrl="${TALLYFOX_WMCTRL:-$tallyfox_data/bin/wmctrl}"
if [[ ! -x "$tallyfox_wmctrl" ]]; then
    tallyfox_wmctrl="$(command -v wmctrl || true)"
fi

# Prepare initial restored bounds before launch. Chrome size/position flags
# override the native maximized state, so use its profile placement instead.
tallyfox_window_bounds=()
if [[ -n "${DISPLAY:-}" ]] && command -v xrandr >/dev/null; then
    tallyfox_geometry=""
    while read -r index flags geometry rest; do
        if [[ "$geometry" =~ ^[0-9]+/[0-9]+x[0-9]+/[0-9]+[+-] ]]; then
            if [[ -z "$tallyfox_geometry" || "$flags" == *\** ]]; then
                tallyfox_geometry="$geometry"
            fi
            [[ "$flags" == *\** ]] && break
        fi
    done < <(xrandr --listactivemonitors 2>/dev/null || true)
    if [[ "$tallyfox_geometry" =~ ^([0-9]+)/[0-9]+x([0-9]+)/[0-9]+([+-][0-9]+)([+-][0-9]+)$ ]]; then
        width="${BASH_REMATCH[1]}" height="${BASH_REMATCH[2]}"
        left="${BASH_REMATCH[3]}" top="${BASH_REMATCH[4]}"
        right=$((left + width)) bottom=$((top + height))
        # Intersect the primary monitor with the desktop's usable work area.
        if [[ -x "$tallyfox_wmctrl" ]]; then
            while read -r desktop selected dg dimensions vp viewport wa origin size rest; do
                if [[ "$selected" == "*" && "$origin" =~ ^([0-9]+),([0-9]+)$ ]]; then
                    work_left="${BASH_REMATCH[1]}" work_top="${BASH_REMATCH[2]}"
                    if [[ "$size" =~ ^([0-9]+)x([0-9]+)$ ]]; then
                        work_right=$((work_left + BASH_REMATCH[1]))
                        work_bottom=$((work_top + BASH_REMATCH[2]))
                        ((work_left > left)) && left=$work_left
                        ((work_top > top)) && top=$work_top
                        ((work_right < right)) && right=$work_right
                        ((work_bottom < bottom)) && bottom=$work_bottom
                    fi
                    break
                fi
            done < <("$tallyfox_wmctrl" -d 2>/dev/null || true)
        fi
        if ((right > left && bottom > top)); then
            tallyfox_window_bounds=("$((left))" "$((top))"
                "$((right - left))" "$((bottom - top))")
        fi
    fi
fi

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

profile_running() {
    local owner pid arg
    owner="$(readlink "$tallyfox_data/chrome-profile/SingletonLock" 2>/dev/null || true)"
    pid="${owner##*-}"
    [[ "$pid" =~ ^[0-9]+$ && -r "/proc/$pid/cmdline" ]] || return 1
    # Ignore stale locks and unrelated processes that have reused the PID.
    while IFS= read -r -d '' arg; do
        if [[ "$arg" == "--user-data-dir=$tallyfox_data/chrome-profile" ]]; then
            return 0
        fi
    done < "/proc/$pid/cmdline"
    return 1
}

tallyfox_pid=""
tallyfox_previous=""
# Wait for the old profile process to finish closing before launching Chrome.
# Forwarding to it can lose the request or ignore the initial window options.
# Retry until a stable window actually exists.
for ((attempt = 0; attempt < 100; attempt++)); do
    tallyfox_window="$(find_window)"
    if [[ -n "$tallyfox_window" && "$tallyfox_window" == "$tallyfox_previous" ]]; then
        if "$tallyfox_wmctrl" -i -a "$tallyfox_window"; then
            sleep 0.2
            if [[ "$(find_window)" == "$tallyfox_window" ]]; then
                exit 0
            fi
        fi
    elif [[ -z "$tallyfox_window" ]] &&
        { [[ -z "$tallyfox_pid" ]] || ! kill -0 "$tallyfox_pid" 2>/dev/null; } &&
        ! profile_running; then
        if [[ -n "$tallyfox_pid" ]]; then
            wait "$tallyfox_pid" || true
        fi
        if ((${#tallyfox_window_bounds[@]})); then
            python3 "$(dirname -- "${BASH_SOURCE[0]}")/prepare-desktop-window.py" \
                "$tallyfox_data/chrome-profile" "${tallyfox_window_bounds[@]}"
        fi
        launch_browser 9>&- >>"$tallyfox_data/launch.log" 2>&1 &
        tallyfox_pid=$!
    fi
    tallyfox_previous="$tallyfox_window"
    sleep 0.1
done

printf 'Tallyfox did not open a stable window; see %s/launch.log\n' "$tallyfox_data" >&2
exit 1
