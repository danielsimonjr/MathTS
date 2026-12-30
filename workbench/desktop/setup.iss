; Build on a native x64 Windows runner with Inno Setup 6.
[Setup]
AppId={{0513DE92-D9BC-45FE-BF6E-08F5C6977D0B}
AppName=MathTS Workbench
AppVersion={#WorkbenchVersion}
AppPublisher=Daniel Simon Jr.
AppPublisherURL=https://github.com/danielsimonjr/MathTS
DefaultDirName={localappdata}\Programs\MathTS Workbench
DefaultGroupName=MathTS Workbench
DisableProgramGroupPage=yes
PrivilegesRequired=lowest
ArchitecturesAllowed=x64compatible
ArchitecturesInstallIn64BitMode=x64compatible
OutputDir=release
OutputBaseFilename=MathTS-Workbench-Setup-x64
Compression=lzma2
SolidCompression=yes
WizardStyle=modern
UninstallDisplayIcon={app}\MathTS Workbench.exe

[Files]
Source: "stage\MathTS Workbench\*"; DestDir: "{app}"; Flags: ignoreversion recursesubdirs createallsubdirs

[Icons]
Name: "{group}\MathTS Workbench"; Filename: "{app}\MathTS Workbench.exe"

[Run]
Filename: "{app}\MathTS Workbench.exe"; Description: "Launch MathTS Workbench"; Flags: nowait postinstall skipifsilent
