@echo off
setlocal
cd /d "%~dp0"
echo Luup Cloud setup for one personal planner
echo Approve Cloudflare in your browser to create the Worker and D1 database.
echo Keep the pairing code private. You will need it in both apps.
if exist "%APPDATA%\fnm\node-versions\v24.22.1\installation\node.exe" set "PATH=%APPDATA%\fnm\node-versions\v24.22.1\installation;%PATH%"
where node >nul 2>&1
if errorlevel 1 (
  echo Node.js 24 is required. Install it and reopen this file.
  pause
  exit /b 1
)
if not exist "node_modules\wrangler\bin\wrangler.js" (
  call npm ci
  if errorlevel 1 exit /b 1
)
node scripts\deploy.mjs --login
if errorlevel 1 (
  echo Setup incomplete. Check the message above and retry.
  pause
  exit /b 1
)
echo In each app open Me, then Device sync, and paste the code from the selected file.
explorer.exe /select,"%LOCALAPPDATA%\LuupSync\pairing-code.txt"
pause
