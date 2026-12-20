# Luup 0.4.0 release audit

The review covered three onboarding steps, the five planner views, the sample and personal data flows, and the static build. The browser test fixtures use fictional entries on December 15, 2026. The live app uses local dates.

## Findings and changes

| Area | Finding in 0.1 | Change in 0.2 |
| --- | --- | --- |
| Visual identity | The sparkle mark, glow effects, gradients and generic icon library competed with the data. | Custom SVG wordmark, favicon and symbols. Liquid glass with accent lighting and a solid alternative. The surface preference is independent of planner entries. Dial marks, glass levels, bars and book lettering come from data. |
| Type | Three families and twelve emitted font files. | One local Archivo variable font, plus system monospace for times. The font license ships in the build. |
| First visit | A reset was needed to remove sample entries, risking personal edits. | Personalize the first day in three steps or explore a separate sample planner. Existing saved entries remain in their original storage slot. |
| Daily planning | An overdue appointment could be labeled as upcoming. The ring and year bar repeated the same progress. | The next item and highlighted row use one selection rule. The dial shows day elapsed. The bar tracks year progress. |
| Rescheduling | A task had to be recreated to change its date. | Date picker, day arrows, edit-in-place rescheduling and optional carryover of yesterday’s unfinished one-off tasks. |
| Recovery | Destructive changes had little recourse. Exported data could not be loaded. | Temporary undo for removals, moves, quick capture and restore. Backup validation, restore preview, confirmation and a warning when storage fails. |
| Discovery | Finding an older task meant opening days individually. | Planner search, a keyboard shortcut, quick-entry examples and weekly totals. |
| Routines | Repeat days were only available through text parsing. | Individual weekdays can be selected in the habit editor. |
| Annual goals | Planning relied on copying personal information into an external assistant. | A local form creates a goal and schedules the first related task. |
| Accessibility | Unclear date names and hundreds of keyboard stops on the year view. | Descriptive labels, keyboard navigation for the day grid and one Tab stop per rating. |
| Hosting | Absolute asset paths depended on the root of a domain. | Relative paths tested at a nested URL. The static build includes the license and a host-specific headers file. |

## Verification

- TypeScript and Vite production build.
- Playwright on desktop Edge, including all five views at 320, 390, 720, 781, 880, 981, 1021, 1151 and 1440 pixels. The width checks detect horizontal overflow in the body, navigation and key panels.
- Automated axe-core checks using the WCAG 2.0 and 2.1 A and AA tags on the five default views and all three setup screens. Setup layout checks cover 320, 390, 760, 781, 960 and 1360 pixels.
- Functional tests for scheduling, routine completion, tracker updates, journals, goals, search, undo, setup, reloads, backup recovery, earlier local data and separate tabs.
- Release checks for asset failures, page errors, off-origin requests, animation names and panel backgrounds. Separate tests cover appearance persistence and mobile dialog sizing.

## Limits and launch checks

Each app has separate local storage. Optional Cloudflare sync is described in [Device setup](devices.md). Browser tests exercise two isolated clients against a local Worker and D1 database. A separate database test checks access controls. A live Cloudflare test sent an edit from the packaged Windows app to the Android APK’s web assets in a mobile browser, then synced an offline edit back to Windows after reconnection. The test used isolated profiles on an empty deployment. Test entries were cleared. Physical Android testing remains outstanding. Voice entry depends on the browser’s recognition service and microphone permission. Live audio was not tested.

Automated checks cover selected states. Physical iOS and Android testing, Safari and Firefox testing, and screen-reader review remain useful before wider distribution. After choosing a host, verify HTTPS, response headers and the final site address. The private sync service and the public web frontend are deployed separately.
