[Setup]
; Preserve the installation identity for in-place upgrades.
AppId=TomAmpiath.Nanoboard
AppName=Tallyfox
AppVersion={#Version}
DefaultDirName={localappdata}\Programs\Tallyfox
PrivilegesRequired=lowest
ArchitecturesAllowed=x64compatible
OutputDir=..\out
OutputBaseFilename=Tallyfox-{#Version}-windows-x64-setup
SetupIconFile=Tallyfox.ico
UninstallDisplayIcon={app}\Tallyfox.ico
DisableProgramGroupPage=yes
Compression=lzma2/fast
SolidCompression=yes

[Files]
Source: "Tallyfox.ico"; DestDir: "{app}"
Source: "..\LICENSE"; DestDir: "{app}"
Source: "..\apps\web\dist\*"; DestDir: "{app}\apps\web\dist"; Flags: recursesubdirs
Source: "..\scripts\launch-windows.py"; DestDir: "{app}\scripts"
Source: "..\scripts\serve-local.py"; DestDir: "{app}\scripts"
Source: "..\scripts\file-picker.py"; DestDir: "{app}\scripts"
Source: "..\scripts\open-local-file.py"; DestDir: "{app}\scripts"
Source: "{#GetEnv("pythonLocation")}\python*.exe"; DestDir: "{app}\runtime"
Source: "{#GetEnv("pythonLocation")}\*.dll"; DestDir: "{app}\runtime"
Source: "{#GetEnv("pythonLocation")}\LICENSE.txt"; DestDir: "{app}\runtime"
Source: "{#GetEnv("pythonLocation")}\DLLs\*"; DestDir: "{app}\runtime\DLLs"; Flags: recursesubdirs
Source: "{#GetEnv("pythonLocation")}\tcl\*"; DestDir: "{app}\runtime\tcl"; Flags: recursesubdirs
Source: "{#GetEnv("pythonLocation")}\Lib\*"; Excludes: "site-packages\*,test\*,__pycache__\*,*.pyc"; DestDir: "{app}\runtime\Lib"; Flags: recursesubdirs

[InstallDelete]
Type: files; Name: "{userprograms}\Nanoboard.lnk"
Type: files; Name: "{userdesktop}\Nanoboard.lnk"
Type: files; Name: "{app}\Nanoboard.ico"

[Icons]
Name: "{userprograms}\Tallyfox"; Filename: "{app}\runtime\pythonw.exe"; Parameters: "-I ""{app}\scripts\launch-windows.py"""; IconFilename: "{app}\Tallyfox.ico"; AppUserModelID: "Tallyfox.Desktop"
Name: "{userdesktop}\Tallyfox"; Filename: "{app}\runtime\pythonw.exe"; Parameters: "-I ""{app}\scripts\launch-windows.py"""; IconFilename: "{app}\Tallyfox.ico"; AppUserModelID: "Tallyfox.Desktop"

[Registry]
Root: HKCU; Subkey: "Software\Classes\tallyfox-file"; ValueType: string; ValueData: "URL:Tallyfox file"; Flags: uninsdeletekey
Root: HKCU; Subkey: "Software\Classes\tallyfox-file"; ValueType: string; ValueName: "URL Protocol"; ValueData: ""
Root: HKCU; Subkey: "Software\Classes\tallyfox-file\shell\open\command"; ValueType: string; ValueData: """{app}\runtime\pythonw.exe"" -I ""{app}\scripts\open-local-file.py"" ""%1"""
