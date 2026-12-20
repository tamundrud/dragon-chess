# Phase 8C — Initial investigation before PR 1

Historical observations at main cf09fbce2dfa5dfadad268863ad5c11777bf44f6 (PR #27). The [approved plan](../plans/2026-12-20-1915-perf-mobile-startup-plan.md) governs follow-up. These initial observations predate the retained harness. The original ad hoc script and full traces were not saved.

Production Vite 6.4.3, Node 24.19.0, Linux two-core quota, headless Chromium 154.0.8037.57, touch mobile 390 × 844 DPR 2, fresh context each trial, default settings. Wait for menu network idle then apply CDP profiles, clear Resource Timing and time New Game pointer-down to ready and confirmed e2–e4. Local loopback CPU 1×, mobile 8/2 Mbps 100 ms CPU 4×, slower 4/1 Mbps 200 ms CPU 4×. Five alternating rounds, no failures or retries. A low-priority compression experiment overlapped part of this run.

| Ready / confirmed move, ms | Local | Mobile | Slower |
|---|---:|---:|---:|
| 1 | 1936 / 2404 | 25932 / 26713 | 51046 / 52219 |
| 2 | 2903 / 3415 | 27240 / 28094 | 51797 / 53386 |
| 3 | 3098 / 3965 | 28482 / 29694 | 51035 / 51727 |
| 4 | 1302 / 1796 | 26262 / 26919 | 50246 / 50868 |
| 5 | 1301 / 1777 | 27194 / 28267 | 50674 / 51555 |
| Median | 1936 / 2404 | 27194 / 28094 | 51035 / 51727 |

First mobile board atlas completed at 1,863 ms, rig at 16,220 and final attack image at 24,813. Slower equivalents were 3,537, 32,210 and 49,251. BoardScene.create loads portraits asynchronously. AttackScene.preload starts twelve PNGs competing with those portraits. Phaser waits before create, frame extraction and registration. PhaserGameManager.setupScenes locks input until CREATE and connects subscriptions before readiness. Prior invisible captures explain the safety gate and held-rig regressions. No causal attribution for historical CI timeouts.

## Startup inventory

Chromium Resource Timing transfer bytes, including reported overhead. The table and portraits serve board visuals, rig serves the presenter gate. Remaining battle images are unnecessary for a quiet move. Audio unlocks on interaction and never gates input.

| Resource group in listed order | Transfer bytes in same order |
|---|---|
| environment/timber-table-portrait.webp, board-pieces/pieces.webp, pieces.json | 103730, 222284, 626 |
| fireworm PNGs rig, cove, ready, breath, proud, flamehuffer | 2601296, 2706361, 1934625, 1907707, 1777828, 2220815 |
| knights PNGs piffle-release, hooligan, windwalker, one_eye, driller_dragon, poisonous_piffleworm | 1238457, 2159959, 1902730, 1865293, 2057289, 1406036 |
| MP3 select, select_alt, move, move_alt, capture, menu, undo, check, mate, victory | 1596, 1596, 1805, 1805, 1805, 2432, 1805, 4522, 7448, 14344 |
| Separate menu HTML, JS, CSS, harbor-portrait.webp, favicon | 698, 450185, 6758, 136914, 300 |

14 images, 24,100,210 encoded and 24,104,410 transferred bytes. 25 New Game resources, 24,144,194 transferred bytes. Separate menu 594,855 bytes. Two repeat games with revalidation transferred 4,200 bytes for images and metadata, ready at 1,572 and 1,312 ms. Local diagnostic pawn, One Eye and Fireworm preparation at 49/17/12 ms, attacking at 2343/2960/2817 and completion at 6593/6941/5899. Attacking includes anticipation and cannot establish first visible combatants.

## Alternatives

- Compression alone is simple. In-memory libwebp 1.6.0 method 4 exact lossless RGBA round trips cut twelve PNGs from 23,774,796 to 17,821,496 bytes, leaving about 72 MiB source pixel storage. Quality 90 still totals 5,354,768 bytes with board art and lacks approval.
- Deferring everything leaves about 0.33 MB but breaks held-rig assertions. Moving the whole queue after readiness retains bandwidth and eventual memory costs. Cache revalidation helps repeat games only.
- Approved selective loading retains 2,926,410 encoded image bytes, saving 87.9%. It adds cancellation and scheduling complexity. Pure cold lossless Fireworm poses alone require at least 4.39/8.78 seconds on the two mobile links, One Eye 1.35/2.69, Hooligan defender 1.51/3.03, arena 2.17/4.34. Both existing pawn atlases require 0.59/1.18. These exclude contention, latency and decode. Warm likely attacks and measure the actual tradeoff before accepting deferral.
