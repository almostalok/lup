# Luup for Windows and Android

Both apps bundle the same planner. Each keeps a local copy, so planning works without a network connection. You need a configured Supabase project and an account to sync. Downloading an app alone does not activate sync.

## Install these test builds

- **Windows x64** — Extract the complete ZIP into a folder. Open Luup.exe inside it. Keep the files together. This portable build has no publisher signature.
- **Android** — Transfer the APK to your phone and open it. This is a sideloaded test build signed with the build runner's temporary debug key. It is not a Play Store release. Export a backup before changing builds. A different signing key can require uninstalling the previous build, which clears its local data. Use a stable private release key before wider distribution.

## Connect your planner

1. Start on the device with your existing plan. If that is the web version, use **Me → Export backup** there. Open a personal planner in Windows, then choose **Me → Restore a backup** and review the summary. Browser storage is separate from desktop and phone storage.
2. Open **Me → Device sync**. If you see **Connect server**, enter the project URL and publishable key from your trusted Luup operator. A build configured at compile time skips this step.
3. Create an account, confirm your email if prompted, then sign in. Signing in uploads your personal planner if the account has no planner yet. Wait for **Synced**. Do not use a shared computer for private entries.
4. On a new device, choose **Already using Luup? Sync a device** on the welcome screen. Connect to the same server and sign in with the same account. A blank planner receives your existing data. If both copies already contain different data, export both and choose the one you want to keep.
5. Make an edit and wait for **Synced** before closing the app. The other device can be switched off. It checks for changes on reopening, when connectivity returns, and about every 15 seconds while visible. Choose **Sync now** to check immediately. No background process runs while the app is closed.

Offline edits stay on the device until a successful upload. Independent edits merge by field and item ID. If edits conflict, **Me → Device sync** lets you export both complete copies and confirm which one to keep. Choosing a copy replaces the other planner as a whole. Equal counter values are treated as the same edit. Use one device at a time for counters. Appearance finish stays local. Accent, goals, notes, tasks, reading, habits, years and daily records sync.

Disconnecting signs this device out and leaves readable local entries on it. It does not erase the cloud account. Keep backups private. Sync stores the latest planner, not a history of past versions.

## Provision one hosted project

The operator does this once. A fresh Supabase project with email and password sign-in enabled is required.

1. Run [the migration](../supabase/migrations/202612200001_luup.sql) once in the project's SQL editor. It sets up a planner table, account-specific row policies and two revision-checked RPCs.
2. Set a valid confirmation redirect and configure email delivery for the intended users. The app uses password sign-in after email confirmation.
3. Use only the project URL and **publishable** key with the apps. Never put a secret or service role key into a client build. To preconfigure both builds, supply VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY in the build environment. The Android workflow uses matching GitHub Actions repository variables. Without those variables the same binaries can be configured from **Me**.
4. Verify a personal entry on two devices, then test with an unrelated account on a clean profile. The second account must not see the first account's entries.

The database limits a planner to 4 MiB of JSON text. Local capacity also depends on available device storage and includes a second copy for merging. A signed-in user can access their own cloud data. The database administrator can read it as well. There is no end-to-end encryption. Export before clearing app storage.

## Rebuild

Use Node 24 and `npm ci`. Run `npm run windows` on Windows to produce build/Luup-win32-x64. Run `npm run test:windows` to launch the packaged executable in an isolated profile twice. For Android use JDK 21 and Android SDK 36. Run `npm run apk` on Windows, or run `npm run android` followed by `bash gradlew assembleDebug` from the android directory on Linux. The Android APK workflow verifies the APK signature. Run `npm run test:db` to exercise the migration on temporary PostgreSQL data with simulated account IDs. The Playwright sync test uses two isolated browser contexts and mocked HTTP responses.
