[Setup]
AppId=TomAmpiath.Nanoboard
AppName=Nanoboard
AppVersion={#Version}
DefaultDirName={localappdata}\Programs\Nanoboard
PrivilegesRequired=lowest
ArchitecturesAllowed=x64compatible
OutputDir=..\out
OutputBaseFilename=Nanoboard-{#Version}-windows-x64-setup
SetupIconFile=Nanoboard.ico
UninstallDisplayIcon={app}\Nanoboard.ico
DisableProgramGroupPage=yes
Compression=lzma2/fast
SolidCompression=yes

[Files]
Source: "Nanoboard.ico"; DestDir: "{app}"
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

[Icons]
Name: "{userprograms}\Nanoboard"; Filename: "{app}\runtime\pythonw.exe"; Parameters: "-I ""{app}\scripts\launch-windows.py"""; IconFilename: "{app}\Nanoboard.ico"
Name: "{userdesktop}\Nanoboard"; Filename: "{app}\runtime\pythonw.exe"; Parameters: "-I ""{app}\scripts\launch-windows.py"""; IconFilename: "{app}\Nanoboard.ico"

[Registry]
Root: HKCU; Subkey: "Software\Classes\nanoboard-file"; ValueType: string; ValueData: "URL:Nanoboard file"; Flags: uninsdeletekey
Root: HKCU; Subkey: "Software\Classes\nanoboard-file"; ValueType: string; ValueName: "URL Protocol"; ValueData: ""
Root: HKCU; Subkey: "Software\Classes\nanoboard-file\shell\open\command"; ValueType: string; ValueData: """{app}\runtime\pythonw.exe"" -I ""{app}\scripts\open-local-file.py"" ""%1"""
