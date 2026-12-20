param([Parameter(Mandatory)][string]$Apk,[Parameter(Mandatory)][string]$Output)
$ErrorActionPreference = 'Stop'
$root = Join-Path $env:LOCALAPPDATA 'LuupSigning'
$store = Join-Path $root 'release.p12'
$secret = Join-Path $root 'password.dpapi'
$jdk = (Resolve-Path 'build/signing/jdk-*/bin').Path
if (!(Test-Path $Apk) -or (Test-Path $Output)) {throw 'Check source or existing output'}
if (!(Test-Path $root)) {
  New-Item -ItemType Directory -Path $root | Out-Null
  $random = New-Object byte[] 32
  $rng = [Security.Cryptography.RandomNumberGenerator]::Create()
  $rng.GetBytes($random)
  $rng.Dispose()
  ConvertTo-SecureString ([Convert]::ToBase64String($random)) -AsPlainText -Force | ConvertFrom-SecureString | Set-Content $secret
}
$cred = New-Object System.Management.Automation.PSCredential('luup', (Get-Content $secret | ConvertTo-SecureString))
try {
  $env:LUUP_STORE_PASSWORD = $cred.GetNetworkCredential().Password
  if (!(Test-Path $store)) {
    & "$jdk/keytool.exe" -genkeypair -keystore $store -storetype PKCS12 -storepass:env LUUP_STORE_PASSWORD -alias luup -keyalg RSA -keysize 3072 -validity 12000 -dname "CN=Luup, O=almostalok"
    if ($LASTEXITCODE) {throw 'Key generation failed'}
  }
  & "$jdk/java.exe" -cp build/signing/apksig.jar scripts/SignAndroid.java $store $Apk $Output
  if ($LASTEXITCODE) {throw 'APK signing or verification failed'}
} finally { Remove-Item Env:LUUP_STORE_PASSWORD }
