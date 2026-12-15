param([Parameter(Mandatory)][string]$icon)
$root = Split-Path $PSScriptRoot
# ICO can wrap the existing 192px PNG directly.
$png = [IO.File]::ReadAllBytes("$root\apps\web\public\pwa-192x192.png")
[byte[]]$header = 0,0,1,0,1,0,192,192,0,0,1,0,32,0
[IO.File]::WriteAllBytes($icon, ($header + [BitConverter]::GetBytes($png.Length) + @(22,0,0,0) + $png))
