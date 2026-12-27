# O1 — Can Dragon Chess play from local storage?

**Yes in the restarted Chromium fixture. Release stays on hold.** All 40 primary captures showed their expected illustrated pair, including the cove in all ten arena attempts. All 180 plies matched chess.js. Time to the pair and time to complete the animation tell different stories. The former was 67–362 ms. The latter was 4.72–8.10 s. Software rendering and Phaser startup timing require device measurements before accepting motion quality.

See the [reproduction protocol and raw data guide](reproduce.md), [original engineering reference](../../plans/offline-first.md), [owner amendments](../../plans/phase-8d-o1.md) and [current roadmap](../../ROADMAP.md). This is an offline experiment on the historical candidate, not a shipped installer or a qualification of main.

## Evidence recovered

Main was fetched at `a1f6340175a183664ed34e2fd50f738131c5a03d` (PR #30). The [historical draft](https://github.com/tamundrud/dragon-chess/pull/31) was open at `c05bc8e48d49b0cd7068221162492b86dd372f5b`. The Markdown plan and PDF handoff supplied the eight openings and preliminary numbers. The previous ignored build, persistent profile and inline runner were absent. No original offline trace exists here to diagnose those exact outliers.

The [network investigation](https://github.com/tamundrud/dragon-chess/tree/c05bc8e48d49b0cd7068221162492b86dd372f5b/docs/reviews/phase-8c-scheduling) stands. Startup passed, yet 15 of 135 illustrations failed under throttling. Meathead was missing in all five slow trials on each stage and Common or Garden in all five slow pawn trials. Fireworm against Flamehuffer took a median 14,904 ms at 4 Mbps. Visibility handlers rose from 2 to 11 over ten games on both builds. Preserve that failure for R1. Offline results cannot waive any network or lifecycle gate.

## Installation boundary

[Inventory and exclusions](inventory.json) cover the full fixture build. The entry shell totals 1,873,979 bytes. The other 94 files total 31,655,054 bytes and matched the public tree. They include 56 WebPs, the Fireworm rig PNG, board metadata and 36 MP3s (369,745 bytes). The standalone preview pair, 11 redundant PNGs (21,173,800 bytes), provenance and checksum files stay out. System fonts and bundled icons require no remote service.

| Quantity | Bytes |
|---|---:|
| Encoded HTTP bodies, 97 files | 33,529,033 |
| Estimated transfer, text gzip level 6 | 32,111,036 |
| Estimated transfer, text gzip level 9 | 32,108,225 |
| Chromium Cache Storage estimate | 33,601,792 |
| Theoretical decoded battle sources | 327,145,868 |
| Including generated cuts | 336,435,104 |

The [primary preparation record](primary/setup.json) shows 771 ms for addAll over loopback. The first restarted menu appeared after 683 ms. The origin refused connections, the browser was offline and the worker controlled the page. All hashes matched, all 57 images decoded, all 36 MP3s decoded with positive durations and the stored volume survived. Browser accounting was 3,072 bytes above the exploratory cache estimate. These measurements exclude production metadata, manifest, icons, verification UI and real download overhead. Budget approximately 33 MB to download, with 40–50 MB free for one version or 80–100 MB during replacement pending device tests.

For decoded art use four bytes per pixel, omitting environment and board sources. Add a 545 × 515 raider, One Eye cuts of combined width 1,416 at height 724 and Windwalker cuts of combined width 1,402 at height 725. Retaining all of it would cost about 321 MiB before GPU overhead. The observed initial texture total was 8,459,296 bytes, within the 10 MiB proposal. The largest end-of-capture total was 46,198,184 bytes. Median and maximum end JS heap were 12.34 and 15.13 MB. Neither endpoint establishes peak residency or long-game stability.

## Five trials per opening

[Individual rows](primary/rows.jsonl) and [scenario definitions](primary/config.json) include frame traces, FENs and expected texture keys. Times below are median / maximum ms. The opening starts at New Game. Ready and first move use that origin. Pair and idle use the destination tap. Preparation is the residual asset wait on demand. Playback spans the illustrated presenter itself.

| Opening | Ready | First move | Preparation | Pair | Intended | Playback | Idle |
|---|---:|---:|---:|---:|---:|---:|---:|
| Hooligan vs Meathead | 674/1176 | 1458/2207 | 251/269 | 317/362 | 1900 | 5398/5667 | 5701/5997 |
| Hooligan vs Common or Garden | 682/744 | 1444/1670 | 177/216 | 254/296 | 1900 | 4547/5213 | 4809/5480 |
| One Eye | 612/733 | 1324/1525 | 0.2/0.6 | 84/104 | 3350 | 7089/7446 | 7163/7508 |
| Windwalker | 709/798 | 1508/1592 | 0.2/0.3 | 100/138 | 3350 | 6873/7842 | 6937/7914 |
| Driller arena | 630/737 | 1492/1688 | 0.1/1 | 95/102 | 3350 | 7410/8032 | 7505/8101 |
| Piffleworm | 712/811 | 1514/1618 | 0.1/0.3 | 92/104 | 3350 | 6551/7022 | 6645/7132 |
| Fireworm | 716/768 | 1479/1611 | 0.1/0.2 | 107/120 | 3350 | 5310/5525 | 5404/5618 |
| Fireworm vs Flamehuffer arena | 681/786 | 1540/1630 | 0.1/0.1 | 109/116 | 3350 | 5537/5858 | 5645/5953 |

Feedback and interactive Skip both measured 34/85 ms. The observed board, immediate e4, feedback, Skip and pair timings meet section 9's proposed median and maximum thresholds here. There were zero missing pairs, observed substitutions, page errors, failed gameplay requests or extra commits. The probe checks that Skip was available. This experiment uses natural completion and does not exercise a Skip tap. One cold launch, five attempts per opening and one browser cannot satisfy O7/O8.

## Where the extra seconds went

The default renderer was ANGLE Vulkan SwiftShader, software WebGL in headless Chromium, with a 382 × 588 game canvas on a 390 × 844 DPR 2 viewport. This Cloud cgroup had two CPU equivalents. In the primary pages 3,540 of 4,025 cgroup periods reported throttling. Those counters include other work and do not assign cost to one browser thread. No artificial CPU throttle or virtual clock was applied.

- Of 3,845 PRE_STEP samples, 2,564 raw deltas exceeded 50 ms and ten exceeded 200 ms. The largest was 350 ms. Median per-capture throughput was 16.1 frames/s. No sampled step reported loss of focus or visibility. Date.now and performance.now playback durations differed by at most 0.8 ms.
- Phaser 3.90.0 `src/core/TimeStep.js` starts a 120-frame cooldown. During it smoothDelta limits each input to the 60 Hz target (16.67 ms). It also replaces deltas over 200 ms with history after cooldown and averages ten entries. The first sampled post-decrement counters were 38–78. Slow real frames therefore advanced a much shorter game interval during early play. Longer openings tended to leave fewer capped frames.
- In `src/time/Clock.js`, Clock.now receives the frame timestamp but delayed events accumulate the processed delta. Across the 40 captures raw minus processed time totaled 128.82 s. Summing max(raw − 1000/60, 0) over the first counter + 1 frames of each trace accounts for 120.08 s (93.2%) before rolling averages and other boundary effects. Processed time reached the requested delay with 2–97 ms of final-frame overshoot. This is a game-clock effect under slow rendering.
- Median tap to impact was 4,101 ms. After presenter completion, both input locks were released within 2.3/5.7 ms, followed by successful commit at 3.2/6.7 ms from finish. React's idle observation followed commit by 52/101 ms. Asset readiness and UI observation cannot explain seconds of extra playback. The old 7–10.5 s observations are consistent with the mechanism. Their exact environment and causal breakdown remain unavailable.

## Instrumentation and rendering controls

[Paired observations](controls/rows.jsonl) alternate order across two trials for each of three openings under the same SwiftShader setup. Tap-to-idle medians in ms follow. Light retains touch timing, FEN comparison and idle observation. It omits the frame probe and lifecycle wrappers, so it cannot certify art.

| Opening | Full | Light |
|---|---:|---:|
| Meathead | 5783 | 5517 |
| One Eye | 6643 | 6603 |
| Fireworm arena | 5397 | 5869 |

Individual full-minus-light differences ranged from −603 to +749 ms with median −224 ms. These six pairs show substantial variation in both directions. They do not give a precise overhead estimate. The light runs still took 5.45–6.67 seconds. The probe is insufficient to explain the delay.

Single-run diagnostic **presenter** times in ms, in the same row order as above:

- [DPR 1](dpr/rows.jsonl) with SwiftShader gave 5339, 6527, 5263. Phaser still used a 382 × 588 canvas. Lower device scale alone did not restore real time.
- [Canvas](canvas/rows.jsonl) at DPR 2 gave 1976, 3357, 3607. Frame interval p95 was 18–19 ms. All expected actors appeared. The same headless browser can approach intended timings with less expensive rendering. This does not demonstrate pixel parity or justify a production renderer change.
- [Natural cooldown expiry](steady/rows.jsonl) on the original DPR 2 SwiftShader renderer gave 1803, 3391, 3292. The only extra wait was **before the opening**, so these first-move timings are excluded from budget comparisons. Frame interval p95 remained 73–84 ms. Processed totals were 1925, 3377, 3363 ms. Frame boundaries can include elapsed time from before presenter entry. Slow frames persisted while the multi-second stretch largely disappeared. That supports the startup clamp explanation without ever changing game timing.

## Scheduling and architecture

[One observation per variant per opening](scheduling/rows.jsonl), pair time in ms. A is the five-trial primary median for orientation. B and C ran in that fixed order on separate pages. This small comparison cannot establish median gates or eliminate order effects.

| Opening | A draft | B demand only | C selected capture |
|---|---:|---:|---:|
| Meathead | 317 | 294 | 430 |
| Common or Garden | 254 | 291 | 246 |
| One Eye | 84 | 509 | 75 |
| Windwalker | 100 | 318 | 85 |
| Driller arena | 95 | 524 | 299 |
| Piffleworm | 92 | 416 | 249 |
| Fireworm | 107 | 488 | 283 |
| Fireworm arena | 109 | 818 | 453 |

All 16 showed the required keys and legal positions. Demand only was slower than the proposed median targets in every knight and Fireworm example. Selection warming helped those cases but the pawn atlas still loaded on demand. The single Meathead C sample exceeded its median target. No scheduler is qualified here. At O5 start with B and compare C under repeated installed conditions before retaining any broader prediction. Avoid building a network scheduler for local data. Preserve rig-only loading, texture validation and ownership, request deduplication, cancellation, Skip and exactly-once completion. Leave the 1 s optional defender and 4 s pawn attacker deadlines alone.

For O6, use immutable complete version caches and a small durable active-version reference. Keep serving the working version while preparing a separate candidate. Check free space first. On quota failure, cancellation, lost connectivity or a digest mismatch, leave the reference alone. Only discard the incomplete candidate. Verify all candidate bodies and mark it ready before offering restart. Wait for existing clients to close and use a single transactional pointer change on controlled startup. Bind an entire session to one resource version, including its shell. Keep settings outside version caches on the same origin. Retain the prior cache until the new boot is confirmed and no old clients depend on it. On a failed boot offer an explicit previous-version or repair choice. Test crashes on either side of activation and worker compatibility. Whole downloads and explicit recovery avoid a patch graph and automatic rollback loops. Origin eviction can still remove both versions and settings.

A dedicated origin, distribution permissions and repository privacy remain undecided. No hosting, deployment or visibility change. After O3 test actual Android installation and Apple Home Screen storage separately from Safari, including interrupted preparation and airplane-mode restart. Exercise audio hardware, hardware-accelerated rendering, smoothness, battery and memory on real devices. No headed display or hardware GPU was available in this test environment. Do not retime approved motion on this evidence.

## Review and limits

Compound Engineering plan and document review moved the cold-menu observation ahead of the body audit, required a truly light observer and separated the scene timestamp from timer advancement. Two independent same-model code reviewers checked lifecycle hooks, the experiment controls and integrity. No independent cross-model CLI was available. Both caught the stale-build risk and gaps in interrupted-attempt recording. They independently compared all 94 public bodies with source. The correction pins all 97 URL/hash pairs before use, observes the first restarted page, journals attempts before creating pages and records setup and teardown failures. A disposable one-byte change to menu.mp3 failed before launch and wrote failure.json. Negative checks rejected a missing row, duplicate, wrong FEN, absent pair, failure marker and unmatched journal. Independent follow-up confirmed the primary and paired calculations and the retained pilot failure. See [reproduction](reproduce.md) for the differences between harness revisions.

Local checks passed 370 Vitest cases, typecheck, lint and production build (existing chunk warning). The application entry and stylesheet matched main byte for byte in the local build. The Cloud wrapper initially could not start Vite under sandbox restrictions. With loopback access it passed the first desktop case. The duplicate local suite was interrupted during case two to isolate CPU measurements, leaving 463 unrun locally. The [branch CI matrix](https://github.com/tamundrud/dragon-chess/actions/runs/52154068432) runs all five existing projects with unchanged thresholds, retries and flaky-test policy. Consult the PR checks for the final revision.
