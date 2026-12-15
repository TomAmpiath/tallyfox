# Local file links (Linux desktop)

Use **Link local file** (the file-link icon in the page toolbar), or type
`/file` and choose **Local file**, then click **Browse files**. Select a file
in the native desktop chooser; the link is inserted immediately. You can
set an optional label before choosing. When editing a link, use **Choose
another file** to replace its target or **Save label** to rename it.

**Enter a path manually** is an optional fallback. Absolute paths and
`file:///…` URLs are accepted, including spaces and Unicode filenames.

Click the chip to open the file in its normal desktop app. Use the pencil
to change the path or label, or × to remove the link. Removing a link does
not touch the file. Locked pages keep links usable but disable editing.

Only the path and label are saved: files are never copied, uploaded, or
included in backups. Page duplication and workspace backup/restore retain
the link. Markdown export writes a standard `file://` link. Moving a file
requires updating its link; another computer needs the same path to open it.

Browsers block direct `file://` navigation from web apps. Install the
per-user Linux desktop handler once from the repository root:

```sh
python3 scripts/install-local-file-handler.py
```

The handler uses `nanoboard-file://open?path=…` to open existing absolute
local paths through `xdg-open`, without a shell. On the first click, Chrome
may ask you to allow **Nanoboard Local File** to open. Accept that prompt to
open the file. The desktop app is served with the local helper:

```sh
python3 scripts/serve-local.py apps/web/dist
```

Its same-origin, loopback-only file-selection endpoint opens the bundled GTK
file chooser and returns only the file you choose. It never reads or uploads
file contents.
The chooser is shown above Nanoboard with its own taskbar icon.
Install `python3-gi` and `gir1.2-gtk-3.0` on the desktop host. Normal web
hosting still supports manual paths, but the native chooser requires this
local desktop service.

## Desktop window

The personal launcher calls `scripts/launch-desktop.sh`. Chrome receives the
native `--start-maximized` request. Before starting the dedicated Chrome profile,
the launcher saves initial maximized placement using the primary monitor's usable
work area (`xrandr` and `wmctrl`). Chrome size/position flags are avoided because
they force a normal window state. This avoids mapping Chrome's smaller default
app window before maximization. The launcher never
resizes a visible window, and an already-open window is only activated.

The former Devilspie2 window rule and `nanoboard-window-rules.service` have been
removed. Disable any previously installed copy with
`systemctl --user disable --now nanoboard-window-rules.service`.

On X11, launches are serialized to prevent duplicate windows from rapid taskbar
clicks. The launcher waits for the previous profile process to finish closing
before preparing placement and starting Chrome again. It waits briefly for a
stable app window and retries failed launches for up to about 10 seconds.
Chrome output is saved in `~/.local/share/nanoboard/launch.log` (under
`$XDG_DATA_HOME` when set). Chrome background mode is disabled so closing the
last window closes the app. The dedicated Chrome profile and local address
are preserved. Only the app window placement in profile preferences is updated,
while Chrome is stopped; other settings and app data are preserved.
