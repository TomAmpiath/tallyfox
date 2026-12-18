"""Regression tests for Edge handing an app window to another process."""
from pathlib import Path
import runpy
import sys
import unittest
from unittest.mock import Mock, patch


@unittest.skipUnless(sys.platform == "win32", "Windows desktop launcher")
class WindowOwnerTest(unittest.TestCase):
    def setUp(self):
        launcher = runpy.run_path(str(Path(__file__).with_name("launch-windows.py")))
        self.open_window = launcher["open_window"]
        browser = patch.dict(self.open_window.__globals__, browser_path=lambda: "msedge.exe")
        browser.start()
        self.addCleanup(browser.stop)

    def test_window_id_matches_installer_and_is_stable(self):
        import ctypes
        import os
        import tkinter

        launcher = self.open_window.__globals__
        installer = Path(__file__).resolve().parents[1] / "packaging/windows.iss"
        self.assertEqual(installer.read_text().count(
            f'AppUserModelID: "{launcher["APP_ID"]}"'), 2)
        ctypes.oledll.ole32.CoInitialize(None)
        self.addCleanup(ctypes.windll.ole32.CoUninitialize)
        window = tkinter.Tk()
        window.withdraw()
        self.addCleanup(window.destroy)
        hwnd = window.winfo_id()
        with patch.dict(launcher, set_app_id=Mock()):
            launcher["group_window"](os.getpid() + 1, hwnd)
            launcher["set_app_id"].assert_not_called()
        launcher["group_window"](os.getpid(), hwnd)
        self.assertFalse(launcher["set_app_id"](hwnd=hwnd))

    def test_handoff_after_initial_process_exits(self):
        process = Mock(pid=10)
        process.poll.return_value = 0
        owner = Mock(side_effect=[None, None, (20, 31)])
        with patch.dict(self.open_window.__globals__, profile_window=owner,
                        find_window=Mock(return_value=None)), patch("time.sleep"), \
                patch("subprocess.Popen", return_value=process):
            self.assertEqual(self.open_window(), (20, 31))

    def test_existing_profile_window_is_reused(self):
        with patch.dict(self.open_window.__globals__, profile_window=lambda: (20, 31)), \
                patch("subprocess.Popen") as spawn:
            self.assertEqual(self.open_window(), (20, 31))
            spawn.assert_not_called()

    def test_failure_when_no_window_appears(self):
        process = Mock(pid=10)
        process.poll.return_value = 1
        with patch.dict(self.open_window.__globals__, profile_window=lambda: None,
                        find_window=Mock(return_value=None)), patch("time.sleep"), \
                patch("subprocess.Popen", return_value=process):
            with self.assertRaises(RuntimeError):
                self.open_window()


if __name__ == "__main__":
    unittest.main()
