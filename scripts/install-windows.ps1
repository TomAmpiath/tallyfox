$ErrorActionPreference = "Stop"
$root = Split-Path $PSScriptRoot
if (!(Test-Path "$root\apps\web\dist\index.html")) {
    throw "Run pnpm --filter web build first."
}
$python = python -c "import sys, tkinter; assert sys.version_info >= (3,10); print(sys.executable)"
if ($LASTEXITCODE) { throw "Install Python 3.10+ with Tk." }
$pythonw = Join-Path (Split-Path $python) "pythonw.exe"
if (!(Test-Path $pythonw)) { throw "Missing $pythonw" }

$data = Join-Path $env:LOCALAPPDATA Tallyfox
New-Item -ItemType Directory -Force $data | Out-Null
$icon = "$data\Tallyfox.ico"
& "$PSScriptRoot/windows-icon.ps1" -icon $icon

$shell = New-Object -ComObject WScript.Shell
foreach ($folder in "Desktop", "Programs") {
    $shortcut = $shell.CreateShortcut("$($shell.SpecialFolders.Item($folder))\Tallyfox.lnk")
    $shortcut.TargetPath = $pythonw
    $shortcut.Arguments = '"{0}\launch-windows.py"' -f $PSScriptRoot
    $shortcut.WorkingDirectory = $root
    $shortcut.IconLocation = "$icon,0"
    $shortcut.Save()
    & $python -I "$PSScriptRoot\launch-windows.py" --identify-shortcut $shortcut.FullName
    if ($LASTEXITCODE) { throw "Could not set the Tallyfox taskbar identity." }
}

$key = "HKCU\Software\Classes\tallyfox-file\"
$shell.RegWrite($key, "URL:Tallyfox file")
$shell.RegWrite($key + "URL Protocol", "")
$shell.RegWrite($key + "shell\open\command\", ('"{0}" -I "{1}\open-local-file.py" "%1"' -f $pythonw, $PSScriptRoot))
