# Local file links on Windows and Linux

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
requires updating its link. Another computer needs the same path to open it.

## Desktop setup

The [Windows and Debian installers](../README.md#install) register the
`tallyfox-file:` protocol and start the local service when you open Tallyfox.
Windows uses a native Tk file dialog and asks for confirmation before opening
the selected path. Linux uses GTK for selection and `xdg-open` to launch the
associated app. Check the path before accepting any browser or system prompt.

For a [source checkout](../README.md#build-from-source), run
`scripts/install-windows.ps1` on Windows. On Linux, run
`python3 scripts/install-local-file-handler.py` once per user and start
`python3 scripts/serve-local.py apps/web/dist` before the desktop launcher.
The Linux chooser needs `python3-gi` and `gir1.2-gtk-3.0`.

A static web host supports manual paths. Browsing requires the desktop service,
and opening links requires the protocol handler on the current computer.
