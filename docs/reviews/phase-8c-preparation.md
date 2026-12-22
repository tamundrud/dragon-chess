# Phase 8C PR 2 — Battle asset preparation

**Release remains on hold.** The [approved plan](../plans/2026-12-20-1915-perf-mobile-startup-plan.md) keeps startup eager for this step. See the [scene lifecycle](../ATTACK_SYSTEM.md#capture-preparation-and-cancellation) and [PR #28 baseline](phase-8c-baseline/README.md).

## Focused reproduction

Compare merged PR #28 (`1b0fdd8`) and the reviewed application (`4fb7ab4`). Use a fresh production build for each revision, the same host and system Chromium, and the [baseline protocol](phase-8c-baseline/README.md#reproduce). Run serially with port 4198 free.

~~~sh
npm run build
out=test-results/pr2-$(git rev-parse --short HEAD)-$(date +%s)
TRIALS=1 PROFILES=local CASES=pawn,oneEye,fireworm,drillerArena node scripts/performance/run.mjs "$out"
TRIALS=3 PROFILES=local CASES=start node scripts/performance/run.mjs "$out-start"
TRIALS=1 PROFILES=slower CASES=pawn node scripts/performance/run.mjs "$out-slow"
for folder in "$out" "$out-start" "$out-slow"; do
  mkdir "$folder/audited"
  cp "$folder/config.json" "$folder/audited/"
  node scripts/performance/audit.mjs "$folder" > "$folder/audited/attempts.jsonl" &&
    node scripts/performance/report.mjs "$folder/audited" docs/reviews/phase-8c-baseline > "$folder/comparison.json"
done
~~~

The report uses the five-trial PR #28 reference per scenario. The table below compares the two fresh builds directly. Each capture has one observation per build. Readiness medians use only the three cold e4 trials. Two warm games per build are separate. The measurements check transfer volume, visual presence, legal positions and Skip. Timing variation in these small samples cannot establish performance equivalence or physical phone acceptance.

## Fresh comparison

Milliseconds from capture destination touch. The pair requires the intended artwork, including cove for arena. Completion requires the expected position.

| Scenario | Pair on main | Pair on PR 2 | Completion on main | Completion on PR 2 |
|---|---:|---:|---:|---:|
| Local Hooligan | 265 | 273 | 5054 | 5113 |
| Local One Eye | 86 | 75 | 6346 | 6448 |
| Local Fireworm | 102 | 93 | 5524 | 5314 |
| Local Driller arena | 89 | 65 | 7243 | 6496 |
| Slower Hooligan | Missing | Missing | 4024 | 4317 |

All 16 cold starts had 25 requests by readiness, none outstanding. Both builds used 24,100,210 encoded image bytes and 24,104,410 transferred image bytes (Resource Timing), 42 texture keys and an estimated 85,811,484 source RGBA bytes. Total Resource Timing transfer was 24,144,194 bytes. Local CDP byte totals at ready +10 seconds and completion were identical between builds for each capture. The slower pawn totals differed (24,692,607 vs 24,717,631) with partial aborted transfers. All measured moves matched the expected positions. All ten capture Skip replays passed.

Cold local e4 readiness was 2074, 1500, 1460 ms on main and 1983, 1638, 1808 ms on PR 2. The median increased by 308 ms to 1808 ms, within the fresh main range and below PR #28’s 1855 ms median. The 1500 ms local target remains unmet. Warm readiness was 1998 and 1818 ms on main, 2174 and 1978 ms on PR 2. Slower pawn readiness was 50,338 vs 51,123 ms. Startup volume is unchanged. These samples do not exclude a timing regression.

**Missing intended defender remains an acceptance blocker.** At 4 Mbps, e4 d5 exd5 showed Hooligan and the raider on both builds. The Meathead requests aborted at 1198 and 1197 ms respectively. The 1000 ms defender deadline is unchanged. Pair latency and its delta are unavailable. The action still needs attention in the scheduling PR.

An earlier smoke comparison spanned a workspace restart and preceded the shared knight pose change. The local e4 observations were 1892 ms on main and 2693 ms on `00342c4`. All four local pairs appeared in each build, and both slower pawn attempts missed Meathead. These results prompted the separate same-host comparison above. Raw observations and audit output stay outside Git.

## Review and regression coverage

Independent local Compound Engineering review used nine perspectives, including adversarial review on the same model family. The first pass found dependency and test gaps. The coordinator now requires the fallback raider only when the Meathead atlas fails, omits unused reduced-motion flame effects and handles invalid cached sheets. Bishop tests exercise the real coordinator. A second pass validated three findings. One pose definition now drives knight readiness and rendering, the preload test checks the actual scene queue and capacity, and the held pawn test checks Skip before releasing either request or advancing time.

The browser regressions also cover an exhausted One Eye sheet followed by Undo and a Windwalker capture, locked Undo and Restart while loading, navigation and a fresh game. Run the five Playwright projects with the existing CI policy. Automated checks do not replace device or owner acceptance.
