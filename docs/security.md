# Luup 0.6.0 release security review

Scope included the shipped planner, Electron shell, Android manifest and sharing provider, Cloudflare Worker and D1 access, deployment, signing and distribution. This is a source and configuration review with defensive tests. It cannot establish the absence of all risks.

| Area | Finding and action |
| --- | --- |
| Android | Replaced ephemeral debug signing with a locally managed release key. Verified APK signature schemes v2 and v3 and rejected debuggable builds during signing. Restricted shared files to the backup export cache folder. Android backup and cleartext traffic are disabled in the application manifest. |
| Windows | Release packaging disables Node mode, Node environment configuration and inspector switches. Loads the app from ASAR with isolation, sandboxing, denied permission requests, restricted navigation and no Node integration in page scripts. The installer uses a per-user directory. No Authenticode certificate was available. |
| Browser | Added an embedded content security policy for static hosts. Download links target the versioned release in this repository. The site has no bundled pairing secrets. |
| Sync | Replaced wildcard CORS with allowed app origins, bounded request bodies before JSON parsing, and applied the planner schema before storage. The Worker checks the pairing digest before database access and uses revision checks for writes. A bearer code grants full access to one planner. Disconnecting a device does not revoke its code. Rotate the code if exposed. |
| Dependencies and builds | npm audit reported no known advisories in the dependency tree at review time. The Android wrapper checks the Gradle distribution digest. The build workflow has read-only repository permissions and receives no Android signing key. |
| Artifacts | Microsoft Defender reported no threats scanning the APK and Windows installer. SHA256SUMS.txt records both hashes. This does not guarantee the outcome of other scanners. |

## Remaining risks and validation

The pairing code and local planner are accessible to the device user and to software with access to the app profile. Cloudflare holds readable planner data. This release provides neither end-to-end encryption nor per-device revocation. Use a private device and keep backup files private. Authenticated clients can replace the entire planner. High traffic can exhaust free-tier quotas. The app is designed for one personal planner per deployment.

The desktop and mobile sync test uses an isolated Windows test package and the Android APK's web assets in a mobile browser. Physical Android installation and the Windows installer wizard require separate device testing. Keep platform protections enabled. Android may request a scan or present an installation prompt for an APK from outside Google Play. Windows may warn about an unsigned publisher.

Run npm audit, npm run test:db, npm test and npm run test:cloud to repeat dependency, database, UI and live read-only checks. Report security problems privately to the maintainer. Never include pairing codes, private backups or signing credentials in public issues.
