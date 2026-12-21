param([Parameter(Mandatory)][string]$Installer)
$ErrorActionPreference = 'Stop'
$secret = Get-Content -LiteralPath "$env:LOCALAPPDATA\LuupSigning\update.dpapi" | ConvertTo-SecureString
[Net.NetworkCredential]::new('', $secret).Password | node scripts/sign-update.cjs $Installer
if ($LASTEXITCODE) { throw 'Windows update signing failed' }
