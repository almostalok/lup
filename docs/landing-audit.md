# Landing page performance and UX audit

The original page was commit a051d6d. The updated page is cf2af25. The same Windows computer ran Edge against a local production preview in a 1366 × 800 desktop window and a 390 × 844 mobile profile with touch and a device scale factor of two.

## What changed

- The Today, Week and Year tour follows the hero. The navigation, scroll link and primary preview link follow the same order. The sculpture accepts taps, swipes and arrow keys. The header can pause motion on every section.
- The Idea Board demonstrates a photo walk with movable paper notes, custom vector artwork and live connectors. The local QR simulation shows the phone scanning, then confirms a completed task on both devices. No pairing credentials or camera access are involved.
- The renderer sleeps after 4.6 seconds of inactivity. Scrolling away no longer wakes it. The landing canvas has its own resolution limits. The planner keeps its existing limits.
- The browser handles motion paths and scroll timelines where supported. Only the visible preview needs per-frame geometry reads. Section illustrations settle after their entrance. The film waits for a click, enlarged screenshots wait for the dialog, and the tour preview loads as it approaches the viewport.

## How to reproduce

Run the following from the repository root with dependencies installed and Edge available.

```powershell
npm run build:web
$env:LUP_BROWSER='msedge'
node scripts/audit-landing.mjs
$env:LUP_PRODUCTION='1'
npm test -- tests/landing.spec.ts
```

Each run samples the hero at two and 10.5 seconds, scrolls the page over 5.7 seconds, then waits another 5.5 seconds. The intervals measure browser animation callbacks. They can vary with machine load, display refresh rate and browser scheduling. The automated run measures neither physical battery drain nor total process or GPU memory. The mobile profile uses the host computer’s hardware.

## Results

| Measurement | Desktop before | Desktop after | Mobile before | Mobile after |
| --- | ---: | ---: | ---: | ---: |
| WebGL draw calls through 10.5 s | 1,512 | 750 | 1,614 | 642 |
| Additional WebGL draws while scrolling and settling | 108 | 0 | 150 | 0 |
| Running animations after settling at the bottom | 2 | 0 | 2 | 0 |
| Initial resource transfer in bytes | 672,499 | 679,303 | 672,499 | 679,303 |
| Final JS heap in KiB | 4,119 | 3,774 | 4,163 | 4,053 |
| Median callback interval in ms | 8.3 | 8.4 | 8.3 | 8.3 |
| 95th percentile interval in ms | 16.8 | 91.7 | 16.7 | 8.6 |
| Intervals longer than 50 ms | 3 | 18 | 1 | 4 |

Each column is one run. The new assets and interactions added about 6.6 KiB to the initial transfer. Both profiles stopped submitting WebGL draws during the scroll after the idle period. The mobile run had a better 95th percentile but more isolated stalls. Desktop scrolling showed inconsistent long frames. The heap snapshots include garbage collection effects and cannot establish a sustained reduction in RAM.

## Follow-up checks

A second desktop run at cf2af25 reached 116.4 ms at the 95th percentile. The final version drops parallax and decorative transitions after two animation frame requests wait over 45 ms within 1.1 seconds. The subsequent desktop run recorded a median of 8.3 ms and a 95th percentile of 66.6 ms with 21 intervals over 50 ms. This remains a source of visible stutter under load. The variation between runs makes it difficult to isolate the effect of this change.

Layout and demo checks included 320, 390, 774 and 1280 pixel widths, with WebKit for iPhone emulation. Browser profiles do not measure physical battery drain, GPU memory or thermal throttling. Repeat on physical phones and lower power desktops before drawing conclusions about battery life or sustained frame rates.
