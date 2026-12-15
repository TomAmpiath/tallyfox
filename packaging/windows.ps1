param([Parameter(Mandatory)][string]$Version)
$ErrorActionPreference = 'Stop'
$png = [IO.File]::ReadAllBytes("$PWD/apps/web/public/pwa-192x192.png")
[byte[]]$header = 0,0,1,0,1,0,192,192,0,0,1,0,32,0
[IO.File]::WriteAllBytes("$PSScriptRoot/Tallyfox.ico", ($header + [BitConverter]::GetBytes($png.Length) + @(22,0,0,0)))

$compiler = "${env:ProgramFiles(x86)}\Inno Setup 6\ISCC.exe"
& $compiler /Qp "/DVersion=$Version" "$PSScriptRoot/windows.iss"
if ($LASTEXITCODE) { throw "Installer compilation failed" }

# Install only on the disposable Actions runner.
if ($env:GITHUB_ACTIONS -ne 'true') { return }
$setup = Start-Process "out/Tallyfox-$Version-windows-x64-setup.exe" -ArgumentList '/VERYSILENT','/NORESTART','/SUPPRESSMSGBOXES' -WindowStyle Hidden -Wait -PassThru
if ($setup.ExitCode) { throw "Installation failed" }
$app = "$env:LOCALAPPDATA\Programs\Tallyfox"
foreach ($file in @("$app/apps/web/dist/index.html", "$app/runtime/pythonw.exe",
    "$([Environment]::GetFolderPath('Programs'))/Tallyfox.lnk",
    'HKCU:\Software\Classes\tallyfox-file\shell\open\command')) {
    if (!(Test-Path $file)) { throw "Missing $file" }
}
Push-Location $app
& ./runtime/python.exe -I -c "import tkinter, runpy; tkinter.Tk().destroy(); runpy.run_path('scripts/launch-windows.py'); runpy.run_path('scripts/serve-local.py')"
if ($LASTEXITCODE) { throw "Bundled runtime failed" }
Pop-Location
