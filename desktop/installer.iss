[Setup]
AppId=app.luup.planner
AppName=Luup
AppVersion=0.12.0
AppPublisher=almostalok
AppPublisherURL=https://github.com/almostalok/lup
DefaultDirName={localappdata}\Programs\Luup
PrivilegesRequired=lowest
ArchitecturesAllowed=x64compatible
ArchitecturesInstallIn64BitMode=x64compatible
UninstallDisplayIcon={app}\Luup.exe
SetupIconFile=luup.ico
OutputDir=..\build
OutputBaseFilename=Luup-Setup-0.12.0
Compression=lzma2/fast
SolidCompression=yes
WizardStyle=modern
DisableProgramGroupPage=yes
[Files]
Source: "..\build\Luup-win32-x64\*"; DestDir: "{app}"; Flags: recursesubdirs ignoreversion
[Icons]
Name: "{autoprograms}\Luup"; Filename: "{app}\Luup.exe"; WorkingDir: "{app}"; Comment: "Luup"; AppUserModelID: "app.luup.planner"
Name: "{autodesktop}\Luup"; Filename: "{app}\Luup.exe"; WorkingDir: "{app}"; Comment: "Luup"; AppUserModelID: "app.luup.planner"
[Run]
Filename: "{app}\Luup.exe"; Description: "Open Luup"; Flags: postinstall nowait skipifsilent

[Code]
function InitializeSetup(): Boolean;
begin
  if ExpandConstant('{param:LuupUpdate|0}') = '1' then Sleep(2500);
  Result := True;
end;
