$ErrorActionPreference = "Stop"
$root = Split-Path $PSScriptRoot
if (!(Test-Path "$root\apps\web\dist\index.html")) {
    throw "Run pnpm --filter web build first."
}
$python = python -c "import sys, tkinter; assert sys.version_info >= (3,10); print(sys.executable)"
if ($LASTEXITCODE) { throw "Install Python 3.10+ with Tk." }
$pythonw = Join-Path (Split-Path $python) "pythonw.exe"
if (!(Test-Path $pythonw)) { throw "Missing $pythonw" }

$data = Join-Path $env:LOCALAPPDATA Nanoboard
New-Item -ItemType Directory -Force $data | Out-Null
# ICO can wrap the existing 192px PNG directly.
$png = [IO.File]::ReadAllBytes("$root\apps\web\public\pwa-192x192.png")
$icon = "$data\Nanoboard.ico"
[byte[]]$header = 0,0,1,0,1,0,192,192,0,0,1,0,32,0
[IO.File]::WriteAllBytes($icon, ($header + [BitConverter]::GetBytes($png.Length) + @(22,0,0,0) + $png))

$shell = New-Object -ComObject WScript.Shell
foreach ($folder in "Desktop", "Programs") {
    $shortcut = $shell.CreateShortcut("$($shell.SpecialFolders.Item($folder))\Nanoboard.lnk")
    $shortcut.TargetPath = $pythonw
    $shortcut.Arguments = '"{0}\launch-windows.py"' -f $PSScriptRoot
    $shortcut.WorkingDirectory = $root
    $shortcut.IconLocation = "$icon,0"
    $shortcut.Save()
}

$key = "HKCU\Software\Classes\nanoboard-file\"
$shell.RegWrite($key, "URL:Nanoboard file")
$shell.RegWrite($key + "URL Protocol", "")
$shell.RegWrite($key + "shell\open\command\", ('"{0}" -I "{1}\open-local-file.py" "%1"' -f $pythonw, $PSScriptRoot))
