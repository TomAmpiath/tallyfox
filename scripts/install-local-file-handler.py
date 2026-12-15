#!/usr/bin/python3
"""Install Tallyfox's per-user local-file protocol handler on Linux."""
import os
from pathlib import Path
import shutil
import subprocess
import sys


def desktop_quote(value: str) -> str:
    value = value.replace("%", "%%")
    for char in ('\\', '"', '`', '$'):
        value = value.replace(char, '\\' + char)
    return '"' + value + '"'


def main() -> None:
    data = Path(os.environ.get("XDG_DATA_HOME", Path.home() / ".local/share"))
    target = data / "tallyfox/open-local-file.py"
    target.parent.mkdir(parents=True, exist_ok=True)
    shutil.copyfile(Path(__file__).with_name("open-local-file.py"), target)
    apps = data / "applications"
    apps.mkdir(parents=True, exist_ok=True)
    (apps / "tallyfox-local-file.desktop").write_text(
        "[Desktop Entry]\nType=Application\nName=Tallyfox Local File\n"
        f"Exec={desktop_quote(sys.executable)} {desktop_quote(str(target))} %u\n"
        "Terminal=false\nNoDisplay=true\nMimeType=x-scheme-handler/tallyfox-file;\n"
    )
    picker = Path(__file__).resolve().with_name("file-picker.py")
    icon = picker.parent.parent / "apps/web/public/pwa-512x512.png"
    (apps / "tallyfox-file-picker.desktop").write_text(
        "[Desktop Entry]\nType=Application\nName=Tallyfox File Browser\n"
        f"Exec={desktop_quote(sys.executable)} {desktop_quote(str(picker))}\n"
        f"Icon={icon}\n"
        "StartupWMClass=tallyfox-file-picker\nTerminal=false\nNoDisplay=true\n"
    )
    subprocess.run(["update-desktop-database", str(apps)], check=True)
    subprocess.run(["xdg-mime", "default", "tallyfox-local-file.desktop",
                    "x-scheme-handler/tallyfox-file"], check=True)
    print("Installed Tallyfox local-file handler and file-browser desktop entry.")


if __name__ == "__main__":
    main()
