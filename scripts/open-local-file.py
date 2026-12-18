#!/usr/bin/python3
"""Desktop protocol handler for links to existing local Tallyfox files."""
from pathlib import Path
import os
import subprocess
import sys
from urllib.parse import parse_qs, urlsplit


def resolve_file(uri: str) -> Path:
    url = urlsplit(uri)
    if (url.scheme not in ("tallyfox-file", "nanoboard-file") or url.netloc != "open"
            or url.path or url.fragment):
        raise ValueError("Invalid Tallyfox file link.")
    query = parse_qs(url.query, strict_parsing=True)
    if set(query) != {"path"} or len(query["path"]) != 1:
        raise ValueError("Invalid Tallyfox file path.")
    raw = query["path"][0]
    path = Path(raw)
    if not path.is_absolute() or any(ord(c) < 32 or ord(c) == 127 for c in raw):
        raise ValueError("Choose an absolute local file path.")
    if os.name == "nt" and (len(path.drive) != 2 or ":" in raw[2:]):
        raise ValueError("Choose a local drive path.")
    if not path.exists():
        raise ValueError(f"File no longer exists: {path}")
    return path


def main() -> int:
    try:
        if len(sys.argv) != 2:
            raise ValueError("Expected one Tallyfox file link.")
        path = resolve_file(sys.argv[1])
        if os.name == "nt":
            from tkinter import messagebox

            # Any website can invoke the registered protocol.
            if messagebox.askyesno("Tallyfox", f"Open with the default application?\n\n{path}", default="no"):
                os.startfile(path)
            return 0
        # A URI avoids option parsing and preserves spaces, #, %, and Unicode.
        return subprocess.call(["xdg-open", path.as_uri()])
    except (ValueError, OSError) as error:
        if os.name == "nt":
            from tkinter import messagebox

            messagebox.showerror("Tallyfox", str(error))
            return 1
        subprocess.run(["notify-send", "Tallyfox", str(error)], check=False)
        return 1


if __name__ == "__main__":
    sys.exit(main())
