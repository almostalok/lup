# Luup

[Visit Luup](https://luup-web-e4da1c022b.alokisstudying.workers.dev/) · [Open the planner](https://luup-web-e4da1c022b.alokisstudying.workers.dev/?app)

Luup is a planner for Windows, Android and the web for a daily schedule, three priorities, routines, notes and yearly goals. On first visit, choose your look, daily goals and habits, then add a priority or a timed task. Each step has its own animated glass sculpture that takes on your chosen accent. Use the motion button to pause the scene. Existing users can choose **Me → Preview setup** to replay the three steps without changing their planner.

![Luup setup with an animated glass loop and live preview](docs/Welcome.png)

**Start with a blank day** keeps your name and appearance and skips the remaining steps. **Explore sample** opens a separate example planner without saving the setup draft. Choose **Sample → Set up** to start again. After setup, Luup opens your personal planner directly.

Today, Week, Year, Projects, Notes and Me share a single 3D scene. It pauses when you focus a field or open a dialog. Under **Appearance**, choose **Pause motion** for still artwork or **Solid** for opaque panels without artwork. The motion setting stays on this device.

![Today in Luup with sample plans and daily trackers](docs/Today.png)

## Take a project from idea to launch

Choose **Projects → New project**. A **One-day build** starts with four steps and a target date of today. A **Startup experiment** starts with an assumption, interviews, a test and a decision. **Blank** gives you an empty list. Use **Track a number** for a measurable outcome such as five paid pilots. You can change the goal or enter a new total in **Edit project**.

Use **+ Today** on a step to schedule it. Check it off in either view. If you move the task, the project follows its new date. Removing a project or step keeps scheduled tasks in the calendar. Record customer feedback, decisions and launches in the project log. **Park project** takes work out of the open list. **Mark shipped** adds a dated launch entry and **Reopen** brings it back. Search finds projects by name, outcome, metric, step or log text.

For cloud sync, update the sync Worker and each client before creating projects. A client with projects keeps them local if the server cannot save them. Once the cloud planner contains projects, the updated Worker rejects writes from old clients that omit the projects field.

## Make Today your own

Choose **Edit dashboard**. Drag a title handle to reorder widgets or use the arrow keys while the handle is focused. Drag the lower corner to change the minimum height and desktop width. Phones keep a single column. Use **Edit** to swap, hide or resize a widget with sliders. **New card** creates a persistent text pad, checklist or counter in one of six colors. **Reset** restores the default layout and keeps custom cards in **Add widget**.

In **Notes → Idea board**, place sticky notes and text, sketch with **Draw**, or copy a note onto the canvas. Drag the top of a card to move it and its lower corner to resize. Select an item, choose **Connect**, then select another item. Repeat to remove the connection. Drag empty space to pan and tap the zoom percentage to reset the view.

## Install and sync

[Install on iPhone](https://luup-web-e4da1c022b.alokisstudying.workers.dev/?ios) · [Platform downloads, pairing and home screen setup](docs/platforms.md)

[Windows installer](https://github.com/almostalok/lup/releases/download/v0.12.0/Luup-Setup-0.12.0.exe) · [Android APK](https://github.com/almostalok/lup/releases/download/v0.12.0/Luup-Android-0.12.0.apk) · [Security review](docs/security.md)

In **Me → Device sync**, choose **Show QR code** on a connected device. On Android choose **Scan QR code**. In the iPhone Home Screen app choose **Scan QR with camera** and take a photo of the QR, or choose a saved image. Each code works once and expires in two minutes. Generate a fresh code for each device.

Update every device before customizing a shared planner. Layouts, cards and the idea board travel with backups and sync. Older builds cannot upload changes once the cloud planner contains a custom workspace.

See [Windows and Android setup](docs/devices.md) for installation, migration, cloud configuration, offline behavior and builds. Cloud sync needs a deployed Cloudflare Worker and D1 database.

## Web experience

Tap the glass sculpture or swipe across the hero to change scenes. The Today, Week and Year tour leads into an editable dashboard, a photo walk on the Idea Board and a QR pairing simulation. Try the demos with touch, mouse or keyboard. Changes stay on the page until you reset or reload it. The QR simulation has no pairing credentials and never uses a camera. Pause animation from the header. The site respects reduced motion preferences. Browsers without WebGL use still renders of the same scenes. The planner at `?app` and both native apps load directly into the planner without opening the marketing page.

See the [landing page performance and UX audit](docs/landing-audit.md) for the before and after measurements and how to repeat them.

## Run locally

Use Node.js 24 and npm.

```sh
git clone https://github.com/almostalok/lup.git
cd lup
npm ci
npm run dev
```

Open the local address Vite prints. The planner uses your device's local time. Visit **Me** to set your name, book, daily targets and manage backups.

## Appearance

Use the split-circle icon at the top right to choose **Liquid glass** or **Solid** and an accent color. Luup remembers your finish in this browser. Glass is the default unless the browser reports a preference for reduced transparency or forced colors.

## Plan the day

Type one entry per line in **Clear your head**. Select **Sort it** or press Ctrl/⌘ + Enter. Sorting uses local rules for English time and weekday patterns.

| Entry | Result |
| --- | --- |
| `Lunch with Sam 1pm` | Task on the selected day at 1 pm |
| `Dentist tue 4pm` | Next Tuesday at 4 pm |
| `Gym every mon wed fri 7am` | Habit and timed task on three weekdays |
| `Read every day` | Daily habit |
| `Buy flowers` | Item on the ongoing list |

- Click the date to jump to any day. Use the arrows to step one day at a time.
- Click a task to edit its title, date, time and details. A repeating habit can be completed from either the schedule or Habits.
- When yesterday has unfinished tasks, you can move them into today. **Undo change** reverses the last move, deletion, restore or quick capture for up to eight seconds, until your next edit.
- Open **Week** to add tasks on any date and review the week’s totals.
- Press `/` outside a text field to search tasks, priorities, journal entries, notes, list items and annual goals. Press Escape to dismiss a dialog.
- Select the year to set an intention, review eight areas of life, and schedule the first task for an annual goal. Use the arrow keys on the ratings and day grid. The grid shows the year leading up to the plan.

![Annual planning and an interactive life wheel](docs/2027.png)

## Data and privacy

Luup saves on this device. Pairing with a private code syncs the personal planner across your devices. The sample stays local. Cloud sync is optional. Clearing local app data removes any edits that have not yet uploaded.

Choose **Me → Export backup** for a JSON file. The file contains readable personal data. Store it privately. To migrate to a new device or domain, first open your personal planner there, then choose **Me → Restore a backup**. Review the summary and export the existing version before confirming replacement.

Voice entry is optional. Browser support varies and the browser’s speech recognition service may process audio remotely. Fonts and icons are served locally.

## Build and host

Run `npm run build` and serve the **contents** of `dist/` over HTTPS. The build uses relative asset paths for root and subdirectory hosting. Use `npm run preview` for local verification. The `_headers` file is provided for compatible static hosts. Configure equivalent headers with your host if it ignores that file. Keep the site origin stable so returning users can access existing local data.

## Test

```sh
npx playwright install chromium
npm test
```

In PowerShell, use `$env:LUP_BROWSER='msedge'` before running tests to use an installed Edge browser. Set `$env:LUP_PRODUCTION='1'` after building to run against a preview at `/lup/` on port 4180. Set `$env:LUP_SCREENSHOTS='1'` to refresh the sample screenshots during testing.

[Design, UX and release audit](docs/audit.md) · [Archivo font license](public/Archivo-OFL.txt)

## Automatic updates

Install 0.12.0 or later once over your existing copy. Windows checks on launch and every six hours and installs on normal quit. Android checks on launch or resume after six hours and can restart during installation. Android may require granting Luup installation access or confirming an update. Downloads use the current connection, including mobile data. No background service runs when Luup is closed.

### Publishing stable updates

1. Increment all app versions and the Android versionCode. Build release candidates from the same commit. Run `node --test scripts/updater.test.cjs`.
2. Sign the APK with the existing Android release key via scripts/sign-android.ps1. Keep the name Luup-Android-X.Y.Z.apk.
3. On the signing PC run `./scripts/sign-update.ps1 -Installer ./build/Luup-Setup-X.Y.Z.exe` against the final installer. This creates a detached .exe.sig using the Windows user-protected key in %LOCALAPPDATA%/LuupSigning/update.dpapi. Keep the signing keys backed up securely outside Git. The updater signature is independent of Windows Authenticode.
4. Upload the installer, its .exe.sig, the signed APK and checksums to a draft GitHub release tagged vX.Y.Z. Verify GitHub asset SHA-256 digests before publishing as latest. Branch pushes and prereleases do not trigger client installs. A missing signature prevents Windows installation.
