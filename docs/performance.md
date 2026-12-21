# Luup rendering and usability audit

Compared the v0.9.0 source with the performance branch using an isolated Windows Electron package and the production frontend in Edge emulating a 390 × 844 Android viewport at 2× pixel density. Both use sample data. The browser test simulates the Android bridge. It does not measure a handset, native WebView, GPU power, process RAM or physical display refresh.

## What changed

The previous frame limiter discarded fractional refresh time and kept drawing indefinitely on an untouched planner. The renderer now tracks the next deadline. It targets up to 60 Hz during motion responses and transitions, then 30 Hz for slow ambient motion. After roughly nine seconds without input, WebGL and the orbit animations rest. Interaction resumes the scene. Reduced motion, manual pause, offscreen suspension, still artwork and Solid mode remain available.

Each compact frame uses 19,200 triangles instead of 48,768 across one loop and five spheres. The vertex shader uses an analytic tangent, and the new canvas limits reduce render targets. Panels retain stable hit targets. Hidden clocks and hidden or offline sync polling stop scheduling timers. Restoring visibility updates the clock and checks sync. Saving and conflict resolution remain active as before.

Notes skips scanning all note bodies for an empty query and reuses journal filtering while typing. Unmatched notes now offer Clear search. Compact layouts give task labels, habit names, delete buttons and quick add more touch space.

## Measurements

The same eight pointer events ran over 3.2 seconds on Today. Times are intervals between WebGL clear calls in one run, not displayed frame rates. Idle draw calls were counted for 1.5 seconds after a 12-second wait. Heap readings are JavaScript only, collected after ten view changes and forced garbage collection.

| Profile | Median interval | 95th percentile | Idle draw calls | Canvas side | JS heap after navigation |
| --- | --- | --- | --- | --- | --- |
| Windows | 41.7 → 32.2 ms | 42.1 → 41.0 ms | 216 → 0 | 298 → 257 px | 4151 → 4090 KiB |
| Android layout | 41.6 → 16.7 ms | 41.9 → 33.4 ms | 216 → 0 | 269 → 229 px | 4140 → 4176 KiB |

A separate 300-switch run kept one canvas at every 50-switch checkpoint. Windows JS heap rose from 4403 to 4786 KiB between switches 50 and 300. The Android layout went from 4458 to 4836 KiB. Growth slowed to 39 and 35 KiB respectively in the last 50 switches. This short run cannot rule out longer-term growth. Append --stress to either profiling command to repeat it.

The Windows slow frames still warrant testing on low-end hardware. The small heap differences go in opposite directions and do not demonstrate general RAM savings. The strongest evidence for reduced idle work is zero measured idle draws on both profiles. Power savings have not been quantified.

## Reproduce

On Windows with Edge installed, run npm ci, npm run windows and npm run test:windows. Then run node scripts/profile-rendering.mjs and node scripts/profile-rendering.mjs android separately. The harness uses fresh profiles, allows software WebGL for automation and checks wake-up. The Android mode serves local dist assets to an isolated browser. Run the production Playwright suite with LUP_BROWSER=msedge and LUP_PRODUCTION=1.

All 35 production checks passed, covering the five views, accessibility, compact layouts, onboarding, note editing, pause and resume, task management, backup, QR pairing and offline reconciliation. The Windows startup and restart test passed separately.

For physical validation, compare identical screen brightness, data, refresh rate and session length on the same phone. Record frame timelines, memory and energy for active navigation, idle foreground and background sessions. Include a warm device and a low-memory device before drawing conclusions about battery life or sustained smoothness.
