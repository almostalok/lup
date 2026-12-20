# Luup for Windows and Android

Both apps bundle the same planner. Each keeps a local copy, so planning works without a network connection. You need your own Cloudflare Worker and D1 database to sync. Downloading an app alone does not activate sync.

## Install Luup

Download the installer or APK from [GitHub Releases](https://github.com/almostalok/lup/releases/latest). Check the SHA-256 digest against the release checksum file before installing.

- **Windows x64** — Run the per-user installer and open Luup from Start. There is no Windows publisher signature.
- **Android** — Export your data before upgrading from an old debug APK. The release signing certificate is different, so you may need to uninstall the previous build. Uninstalling erases local data. Keep Play Protect enabled. The release certificate SHA-256 fingerprint is 2FA426E68DD73DAC954EBD12B166C43987CB2729658C5EB0135667C28A71C47C.

## Connect your planner

1. Start on the device with your existing plan. If that is the web version, use **Me → Export backup** there. Open a personal planner in Windows, then choose **Me → Restore a backup** and review the summary. Browser storage is separate from desktop and phone storage.
2. On Windows, open **Me → Device sync**. If your computer is already paired, choose **Show QR code**. Otherwise connect the computer first with your private pairing code. Each deployment only needs one Worker. If you operate your own server, update it to 0.7.0 or newer before using QR pairing.
3. On Android, choose **Already using Luup? Sync a device** on the welcome screen or **Me → Device sync**. Tap **Scan QR code** and point the phone at your own computer. A blank phone connects automatically. If you have a local planner, check the server address against your computer and confirm before syncing. Export both copies before resolving conflicting versions. An already paired phone needs no new scan.
4. Make an edit and wait for **Synced** before closing the app. The other device can be switched off. It checks for changes on reopening, when connectivity returns, and about every 15 seconds while visible. Choose **Sync now** to check immediately. No background process runs while the app is closed.

QR codes expire after two minutes and work once. A new code replaces the previous one. Close the dialog to request cancellation. Do not share screenshots. Anyone who redeems an active QR can access the planner until you rotate its private pairing code. Android uses [Google Code Scanner](https://developers.google.com/ml-kit/vision/barcode-scanning/code-scanner) through Google Play services. It may download a module the first time. If scanning is unavailable, paste your private pairing code instead.

Offline edits stay on the device until a successful upload. Independent edits merge by field and item ID. If edits conflict, **Me → Device sync** lets you export both complete copies and confirm which one to keep. Choosing a copy replaces the other planner as a whole. Equal counter values are treated as the same edit. Use one device at a time for counters. Appearance finish stays local. Accent, goals, notes, tasks, reading, habits, years and daily records sync.

Disconnect removes the pairing code from the current device and keeps your local planner. The remote copy remains until you remove the database. Export private backups regularly.

## Set up Cloudflare

On Windows open **Set up Luup Cloud.cmd** from the project folder. Alternatively run the following in the repository root with Node 24 and an active Cloudflare account. If prompted, register your workers.dev subdomain in the Cloudflare dashboard first.

```powershell
npm ci
node scripts/deploy.mjs --login
```

If the browser callback times out, run `node scripts/deploy.mjs --device`. Open the displayed Cloudflare URL in your preferred browser and enter the temporary code from the terminal. Keep the terminal open until approval completes.

Authorize Wrangler in the browser. The script creates a dedicated database and Worker, applies the schema and checks a read from the deployed endpoint. On Windows the code is saved in **%LOCALAPPDATA%\LuupSync\pairing-code.txt**. Keep this file and deployment.json private. Use a password manager to transfer the code. The script never needs to embed it in the apps.

A deployment serves one personal planner. Anyone who has the code can read and replace that planner. The code stays in local app storage and the server checks its SHA-256 digest. Only pair trusted devices. D1 stores readable planner content. This is not end-to-end encryption. After a device loss, run `node scripts/deploy.mjs --rotate` on the original setup PC and reconnect your remaining devices. Running the script with no options reuses the saved deployment. Keep a secure copy of deployment.json.

D1 writes a revision and 512 KiB chunks in one transaction. The application accepts up to 4 MiB per planner before local storage and provider limits. Save backups before clearing any device or rotating keys.

## Check a live deployment

Run `npm run test:cloud` from the setup computer. This checks anonymous access rejection, an authenticated planner read and a follow-up revision request. It reads the local pairing file and never prints planner contents or writes to D1. It does not test device-to-device updates.

To publish the optional web version, build the frontend and run `node scripts/deploy.mjs --web` on the deployment computer. This registers the web origin with the Worker.

## Rebuild

Use Node 24 and `npm ci`. Run `npm run windows` on Windows to produce build/Luup-win32-x64. Run `npm run test:windows` to launch the packaged executable in an isolated profile twice. For Android use JDK 21 and Android SDK 36. Run `npm run apk` on Windows, or run `npm run android` followed by `bash gradlew assembleDebug` from the android directory on Linux. The release workflow produces an unsigned release APK and a Windows installer. The Windows installer uses Inno Setup 6. Android signing is local. Place a JDK 21 under build/signing/jdk-*/bin and Google apksig 8.13.0 at build/signing/apksig.jar. Run scripts/sign-android.ps1 with -Apk and -Output. Keep the signing key in %LOCALAPPDATA%\LuupSigning private and securely back it up with its password. The password file uses Windows user protection and is not portable. Losing access prevents future in-place upgrades. Run `npm run test:db` to check the Worker with Miniflare and local D1. The Playwright sync test uses isolated profiles. On Windows set LUUP_NATIVE=1 after packaging to use Luup.exe as the desktop client. Set LUUP_APK_ASSETS to the extracted APK assets/public directory to test the Android bundle in the phone-sized browser.
