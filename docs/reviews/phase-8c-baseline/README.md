# Phase 8C — New Game and first capture baseline

**Hold release.** All 75 cold games accepted the opening move. All 60 captures finished with the expected position, and 60 touch Skip replays succeeded. Only 55 rendered both intended actors. All five slower Hooligan captures used the raider fallback. A correct chess result alone would have missed this existing visual failure.

This is evidence PR 1 of the [approved plan](../../plans/2026-12-20-1915-perf-mobile-startup-plan.md). No loading optimization is enabled. The [earlier investigation](../phase-8c-investigation.md) contains the asset inventory and alternatives.

## Reproduce

Use a clean checkout, Node 24, npm 11 and the lockfile. In the managed workspace use the dependency refresh helper from AGENTS.md instead of reinstalling over matching dependencies. Set CHROMIUM to the full executable path if system Chromium differs. For exact original collection use d497c533f984b20642fb4c22153a4df3176da8c8 and run the audit and report scripts from this PR against its artifacts.

~~~sh
npm ci --include=dev
npm run build
out=test-results/phase8c-$(date +%s)
node scripts/performance/run.mjs "$out"
mkdir "$out/audited"
cp "$out/config.json" "$out/audited/"
node scripts/performance/audit.mjs "$out" > "$out/audited/attempts.jsonl" &&
  node scripts/performance/report.mjs "$out/audited" docs/reviews/phase-8c-baseline > "$out/comparison.json"
node scripts/performance/report.mjs docs/reviews/phase-8c-baseline
~~~

Run from the repo root with loopback port 4198 free. Keep one browser at a time with no builds, other tests or heavy work alongside. The serial baseline took about 51 minutes on this host. Use a new directory each run. The runner refuses to overwrite attempts. For a smoke run prefix the runner with `TRIALS=1 PROFILES=local CASES=pawn`. For qualification set `TRIALS=10` and leave all profiles and scenarios enabled. The real-time harness is opt-in. It uses no paused clock, retries or CI timing gates. A completed process can contain failed trials. Inspect errors, missing counts and failed requests.

[Configuration](config.json) and [individual observations](attempts.jsonl) retain version, settings, script digests and observations. The audit checks raw timing calculations and all legal positions using chess.js, then emits the same rows with position verification and compact pawn request timings. The original collector predates the movesVerified field. Use its audited rows when reporting that version. Later probe hardening continues checking for a late Skip affordance and avoids repeated fallback bounds queries. No recorded timing was rewritten.

Raw files under `/workspace/dragon-chess-artifacts/phase8c-baseline/` on the collecting machine include one JSON per attempt with browser marks, FENs, frame gaps, Resource Timing entries and CDP request chunks. Copy this directory before disposing of the machine. No raw traces, video or large archives in Git. Reproduce to regenerate equivalent evidence. The local probe1 pilot timed out after the first move because the observer read the inactive faction. It was stopped and corrected to follow the active banner. The separate probe2 smoke passed four local cases. Neither pilot is a baseline trial.

## Protocol

Production build d497c53, parent application from cf09fbc (merged #27). The built dist tree compared byte for byte equal to a clean archive build of cf09fbc. Linux cloud host with two-core quota, headless Debian Chromium 154.0.8037.57, Vite 6.4.3, Node 24.19.0. Touch mobile viewport 390 × 844, DPR 2. Fresh browser context with normal HTTP cache for every cold game. One Chromium process, no disk or operating system cache purge. Two repeat games per profile via Back and New Game in the first start context. Default normal animation and audio, arena selected before navigation for Driller only.

Wait for menu network idle. Apply CDP latency, throughput and CPU slowdown before New Game. Local uses loopback and 1×. Mobile uses 8/2 Mbps, 100 ms, 4×. Slower uses 4/1 Mbps, 200 ms, 4×. Mbps is decimal. Alternate profiles within each scenario for five rounds. Navigate by touch with no inserted think time, checking each full FEN after the active turn banner changes. The [plan](../../plans/2026-12-20-1915-perf-mobile-startup-plan.md#measurement-decisions-from-independent-plan-review) lists legal openings. The start case stops at e4. Opening moves in capture cases are additional checks, excluded from the dedicated start distribution.

## Cold startup results

Milliseconds, median / worst of five. From New Game pointer-down to the ready attribute and separately to the confirmed e4 turn change. The latter includes both touch events and automation scheduling. Each observed state is verified against the expected position.

| Profile | Ready | Confirmed move | Earlier median ready | Change |
|---|---:|---:|---:|---:|
| Local | 1855 / 3949 | 2363 / 4531 | 1936 | −81 |
| Mobile | 27646 / 28073 | 28340 / 29183 | 27194 | +452 |
| Slower | 50838 / 51476 | 51661 / 52161 | 51035 | −197 |

No startup timeout or uncaught application error. All three medians exceed the approved budgets. The small differences from the ad hoc investigation are within observed host variation. The new run is serial, verifies FENs, records all requests and separates ten-second windows. Phase 8A network settings were unknown.

## First capture

Elapsed milliseconds from final destination pointer-down. Each entry is median / worst of five. Visual preparation and enabled Skip occurred on the same observed frame in these trials. They are recorded separately. The intended pair column also requires the cove for arena. Choreography runs from the first attacker frame to idle with committed turn. It includes rendering delays.

| Profile | Attacker | Prep visible | Skip enabled | Intended pair | Choreography | Complete |
|---|---|---:|---:|---:|---:|---:|
| Local | Hooligan | 37/53 | 37/53 | 435/455 | 5416/6287 | 5801/6692 |
| Local | One Eye | 34/38 | 34/38 | 88/96 | 7307/7987 | 7388/8083 |
| Local | Fireworm | 45/67 | 45/67 | 108/120 | 5451/6022 | 5552/6141 |
| Local | Driller arena | 30/51 | 30/51 | 89/113 | 6814/8630 | 6898/8743 |
| Mobile | Hooligan | 94/154 | 94/154 | 1956/2573 | 2014/2172 | 3903/4745 |
| Mobile | One Eye | 135/183 | 135/183 | 212/316 | 3392/3504 | 3629/3820 |
| Mobile | Fireworm | 138/192 | 138/192 | 241/329 | 3421/3484 | 3699/3750 |
| Mobile | Driller arena | 135/183 | 135/183 | 243/327 | 3443/3591 | 3660/3858 |
| Slower | Hooligan | 121/218 | 121/218 | **0/5 rendered** | 1914/2283 | 4033/4984 |
| Slower | One Eye | 128/144 | 128/144 | 201/220 | 3455/3558 | 3642/3754 |
| Slower | Fireworm | 145/370 | 145/370 | 211/565 | 3330/3588 | 3510/4153 |
| Slower | Driller arena | 119/147 | 119/147 | 209/256 | 3484/3515 | 3693/3753 |

The slower Hooligan attacker appeared at 2120/2701 ms with the fallback. The requested Meathead defender took 1117–1272 ms to settle. Four requests aborted and one completed too late. This agrees with the 1000 ms optional defender budget. The board did not show the expected pair on any attempt. Do not assign zero latency or claim a relative pass. The 8 Mbps pawn median of 1956 ms already merits owner attention.

The report compares each valid destination-to-pair observation to the median for the same profile, case and presentation. It returns signed per-attempt differences, median, worst, counts and failed IDs. Missing reference pairs yield null. Within the baseline each defined median difference is zero by construction. No candidate delta exists yet. The original phase-only diagnostics cannot supply a comparable visual reference.

## Transfer, reuse and resource cost

The 75 cold starts each completed 25 HTTP requests by readiness with no outstanding requests. Resource Timing reported 24,100,210 encoded image bytes, 24,104,410 transferred image bytes and 24,144,194 total, identical to the investigation. CDP reported 24,104,002 image bytes and 24,143,467 total. Resource Timing adds standardized header overhead. Keep the two accounting methods separate.

Cumulative CDP bytes from New Game. Median values at ready + 10 seconds and at capture completion coincided for each capture group. No requests were outstanding at either cut in this run.

| Scenario | Through +10 s | Through capture |
|---|---:|---:|
| e4 only | 24,143,624 | — |
| Hooligan local and mobile | 24,741,281 | 24,741,281 |
| Hooligan slower | 24,694,107 | 24,694,107 |
| One Eye | 24,152,490 | 24,152,490 |
| Fireworm | 24,164,909 | 24,164,909 |
| Driller arena | 24,153,117 | 24,153,117 |

All cold runs included a 157-byte favicon 404 after readiness. Retain this unrelated request in the totals. For pending or failed requests the harness uses delivered CDP chunk and response bytes through the cut, lists pending paths and reports the eventual size of artwork begun by that cut when known. Failed or unfinished artwork gives an unknown eventual total. This is browser accounting, excluding transport overhead. Revalidation and aborted transfers can be approximate.

Warm Resource Timing transfer fell to 4200 bytes (1778 by CDP). Repeat ready times in ms were 3353 and 2047 local, 7574 and 7341 mobile, 7411 and 8199 slower. This small sample confirms reuse, with considerable remaining scene work. It does not establish a cache speedup locally.

At readiness all 81 observations had 42 Phaser texture keys, estimated 85,811,484 source RGBA bytes. Completed pawn captures had 44 keys and 98,394,396 bytes, or 43 keys and 92,102,940 with the fallback. Other measured captures stayed at 42. This sums source dimensions at four bytes per pixel across the texture manager. It excludes GPU copies, mipmaps, decoder overhead and canvas backing stores. The heap field samples CDP JavaScript heap after both windows, before replay. Garbage collection is uncontrolled. Neither figure measures process peak or proves lack of leaks.

## Measurement boundaries and next decision

- A page-only observer reads the mounted React manager ref and Phaser camera render list after rendering. The probe uses enabled listeners, hit geometry, visible Skip text and intersecting nontransparent image objects with the expected texture keys. It measures a submitted frame, with no compositor or human recognition guarantee. It does not verify individual alpha pixels, occlusion or pose quality. Review the existing pixel assertions and physical-device evidence separately. Manager and texture names are version-sensitive.
- Visual preparation uses the rendered stage's Skip text as its first visible affordance. Skip timing is an enabled-target proxy. A separate touch replay after Undo verifies the same resulting position before impact, outside the natural trial. It cannot prove a tap at the very first cold frame would work. No production instrumentation or timer overrides.
- Frame gaps cover attack post-render callbacks through commitment, including preparation. Per-trial p95 and maximum are in milliseconds. The worst gap reached 1141 ms during slower pawn preparation. Software rendering, CDP throttling, host load and Phaser frame smoothing affect choreography. Longer local animations than throttled runs must not be read as hardware predictions.
- Keep Option D and the approved order. Test the existing pawn omission explicitly with unchanged deadlines. A four-second new preparation deadline remains unproven because Fireworm and knight images were already loaded. Measure rapid captures again after lossless conversion and before judging deferral. No automatic waiver for healthy-network omissions, no changes to loading, CI or release status in this PR.
