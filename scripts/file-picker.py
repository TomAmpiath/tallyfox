#!/usr/bin/python3
"""Show Nanoboard's native, taskbar-visible local file chooser."""
from pathlib import Path
import sys

if sys.platform == "win32":
    from tkinter import Tk, filedialog

    root = Tk()
    root.withdraw()
    root.attributes("-topmost", True)
    selected = filedialog.askopenfilename(parent=root, title="Link a file in Nanoboard")
    root.destroy()
    if selected:
        sys.stdout.reconfigure(encoding="utf-8")
        print(selected)
    sys.exit(0 if selected else 1)

import gi

gi.require_version("Gtk", "3.0")
gi.require_version("Gdk", "3.0")
gi.require_version("GdkX11", "3.0")
from gi.repository import Gdk, GdkX11, GLib, Gtk  # noqa: E402


def choose_file() -> str | None:
    # A normal top-level window keeps its own icon and taskbar entry, unlike
    # a transient toolkit dialog which may be hidden by the window manager.
    window = Gtk.Window(title="Link a file in Nanoboard")
    window.set_wmclass("nanoboard-file-picker", "nanoboard-file-picker")
    window.set_skip_taskbar_hint(False)
    window.set_keep_above(True)
    window.set_modal(True)
    window.set_focus_on_map(True)
    window.set_position(Gtk.WindowPosition.CENTER)
    window.set_default_size(900, 600)
    icon = Path(__file__).resolve().parent.parent / "apps/web/public/pwa-512x512.png"
    if icon.is_file():
        window.set_icon_from_file(str(icon))
    else:
        window.set_icon_name("folder")

    chooser = Gtk.FileChooserWidget(action=Gtk.FileChooserAction.OPEN)
    chooser.set_local_only(True)
    chooser.set_select_multiple(False)
    chooser.set_create_folders(False)
    layout = Gtk.Box(orientation=Gtk.Orientation.VERTICAL)
    layout.pack_start(chooser, True, True, 0)
    buttons = Gtk.ButtonBox(orientation=Gtk.Orientation.HORIZONTAL)
    buttons.set_layout(Gtk.ButtonBoxStyle.END)
    buttons.set_spacing(8)
    buttons.set_border_width(12)
    cancel = Gtk.Button(label="Cancel")
    select = Gtk.Button(label="Link file")
    select.get_style_context().add_class("suggested-action")
    select.set_sensitive(False)
    buttons.add(cancel)
    buttons.add(select)
    layout.pack_end(buttons, False, False, 0)
    window.add(layout)
    loop = GLib.MainLoop()
    selected = None

    def selection_changed(_chooser):
        filename = chooser.get_filename()
        select.set_sensitive(bool(filename and Path(filename).is_file()))

    def accept(*_args):
        nonlocal selected
        filename = chooser.get_filename()
        if filename and Path(filename).is_file():
            selected = filename
            loop.quit()

    def close(*_args):
        loop.quit()
        return False

    def key_pressed(_window, event):
        if event.keyval == Gdk.KEY_Escape:
            close()
            return True
        return False

    cancel.connect("clicked", close)
    select.connect("clicked", accept)
    chooser.connect("file-activated", accept)
    chooser.connect("selection-changed", selection_changed)
    window.connect("delete-event", close)
    window.connect("key-press-event", key_pressed)
    try:
        window.show_all()
        native = window.get_window()
        timestamp = GdkX11.x11_get_server_time(native) if isinstance(native, GdkX11.X11Window) else Gdk.CURRENT_TIME
        window.present_with_time(timestamp)
        loop.run()
        return selected
    finally:
        window.destroy()


if __name__ == "__main__":
    try:
        selected = choose_file()
        if selected is None:
            sys.exit(1)
        print(selected, flush=True)
    except Exception as error:
        print(f"Nanoboard file chooser: {error}", file=sys.stderr)
        sys.exit(2)
