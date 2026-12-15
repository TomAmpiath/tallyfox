# Local file links (Linux desktop)

Use **Link local file** (the file-link icon in the page toolbar), or type
`/file` and choose **Local file**. Paste an absolute path such as
`/home/tom/Documents/report.pdf`, optionally give it a label, and save.
You can copy a file's location from your file manager. `file:///…` URLs
are also accepted; spaces and Unicode filenames are supported.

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
open the file. No extra network service or file-reading endpoint is added.
