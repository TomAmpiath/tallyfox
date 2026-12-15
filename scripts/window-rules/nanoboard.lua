-- Apply once when the window is created; never resize unrelated apps/dialogs.
if get_window_class() == "nanoboard" and get_window_type() == "WINDOW_TYPE_NORMAL" then
    maximize()
    print("Applied Nanoboard maximize rule")
    io.stdout:flush()
end
