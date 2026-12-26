# Phase 8C PR 4 — Rig-only gameplay preload

**Blocked. Keep the draft open and release on hold.** All three startup budgets passed. Rapid mobile captures missed the latency limits, 15 of 135 cold captures lacked intended artwork, and the browser listener count increased on both builds. No owner waiver, merge, deployment or qualification work.

## What changed

The manager still waits for presenter registration, board input and controller subscriptions. Gameplay preloads rig.png and cuts the flame and raider. The standalone benchmark keeps its PNG queue. Move selection and execution share the same persistent identities, en passant square and attack definition. The coordinator promotes an overlapping request by adding a subscriber before releasing the old one. A subscriber owns its deadline. The scene owns the cache and cancels abandoned work. One speculative group may cover a moved knight or Fireworm, a likely shared defender or a selected legal capture. Arena alone adds the cove. Audio changes leave image requests alone. Instant and disabled modes skip speculation.

While the board is locked, the centered message and Skip are visible. The presenter starts the unchanged timeline after required sources and measured cuts are ready. Optional failures retain the existing fallback. Skip and normal completion pass through the director once. Navigation aborts without a commit. No change to artwork, audio, move legality or terminal checks.

## Startup

Times are median/worst milliseconds. Five cold e4 games per profile. Local uses native loopback. Mobile uses 8/2 Mbps and 100 ms latency. Slower uses 4/1 Mbps and 200 ms. Both mobile profiles use 4× CPU slowdown. Ready limits are 1500, 5000 and 9000 ms. Only local met the timing stretch goal.

| Profile | #28 ready | Main ready | PR ready | Main e4 | PR e4 |
|---|---|---|---|---|---|
| local | 1855/3949 | 1692/1830 | 561/741 | 2265/2456 | 996/1273 |
| mobile | 27646/28073 | 21204/22794 | 4583/4851 | 21877/24082 | 5206/5576 |
| slower | 50838/51476 | 40266/41163 | 7506/7849 | 41130/41765 | 8113/8489 |

Every final cold game started three images by readiness, including outstanding requests. None remained pending at that cut. Encoded bodies fell from 18,840,438 to **2,926,410 bytes**, below the 3 MB stretch threshold. Corresponding CDP totals were 18,844,239 and 2,927,221 bytes. Resource Timing including reported overhead was 18,844,638 and 2,927,310. Main started 14 images. [PR #28](../phase-8c-baseline/README.md) used 24,100,210 encoded bytes. Menu and audio are separate from image totals.

All 150 cold candidate openings and six repeats verified every FEN, including all 15 immediate e4 trials. No uncaught application errors. All 135 separate touch Skip replays passed. Main also verified all positions and replays. The visual failures below count even with correct moves.

## First capture

Five cold games per row per build, no added think time. Each pair requires the expected visible image keys on a submitted Phaser frame, including the cove in arena. This is a render proxy. The attacker and completion columns are absolute from the capture destination tap, even on fallback. Pairs shows valid main → candidate samples. Each signed delta subtracts the matched **main median** from the observed candidate latency. The maximum is the worst such difference. Missing pairs have no latency. Limits for median/maximum additional milliseconds are 150/500 local, 500/1500 mobile and 1000/2000 slower. A dash in the historical column can also mean an opening was added later.

| Profile | Opening | #28 pair | Main pair | PR pair | Pairs of 5 | Δ pair | Latency | PR attacker | PR completion |
|---|---|---|---|---|---|---|---|---|---|
| local | pawn | 435/455 | 355/387 | 279/355 | 5 → 5 | -76/+0 | Within | 279/355 | 4752/5188 |
| local | oneEye | 88/96 | 100/117 | 84/119 | 5 → 5 | -16/+19 | Within | 84/119 | 6276/6601 |
| local | fireworm | 108/120 | 105/146 | 88/108 | 5 → 5 | -17/+3 | Within | 88/108 | 5000/5291 |
| local | drillerArena | 89/113 | 87/88 | 77/89 | 5 → 5 | -10/+2 | Within | 77/89 | 6275/6681 |
| local | pawnArena | — | 326/423 | 245/370 | 5 → 5 | -81/+44 | Within | 245/370 | 5430/7568 |
| local | oneEyeArena | — | 89/194 | 77/95 | 5 → 5 | -12/+6 | Within | 77/95 | 6692/6783 |
| local | firewormArena | — | 89/111 | 91/110 | 5 → 5 | +2/+21 | Within | 91/110 | 5423/6713 |
| local | rook | — | 322/456 | 237/432 | 5 → 5 | -85/+110 | Within | 237/432 | 4385/4610 |
| local | rooksArena | — | 68/82 | 77/94 | 5 → 5 | +9/+26 | Within | 77/94 | 5774/6022 |
| mobile | pawn | 1956/2573 | 1734/1928 | 1613/1865 | 5 → 5 | -121/+131 | Within | 1613/1865 | 4745/6302 |
| mobile | oneEye | 212/316 | 269/366 | 1341/1861 | 5 → 5 | +1072/+1592 | Over | 1341/1861 | 5747/7725 |
| mobile | fireworm | 241/329 | 236/303 | 3811/4414 | 5 → 5 | +3575/+4178 | Over | 3811/4414 | 7124/7690 |
| mobile | drillerArena | 243/327 | 226/237 | 4574/4763 | 5 → 5 | +4348/+4537 | Over | 4574/4763 | 7982/8194 |
| mobile | pawnArena | — | 1516/1936 | 3149/3273 | 5 → 5 | +1633/+1757 | Over | 3149/3273 | 5879/7830 |
| mobile | oneEyeArena | — | 222/263 | 3565/3601 | 5 → 5 | +3343/+3379 | Over | 3565/3601 | 7065/7153 |
| mobile | firewormArena | — | 233/270 | 5591/5807 | 5 → 5 | +5358/+5574 | Over | 5591/5807 | 8841/9110 |
| mobile | rook | — | 1909/2263 | 1218/2020 | 3 → 5 | -691/+111 | Within | 1218/2020 | 4410/7223 |
| mobile | rooksArena | — | 225/316 | 6998/7500 | 5 → 5 | +6773/+7275 | Over | 6998/7500 | 10294/10793 |
| slower | pawn | — | — | — | 0 → 0 | — | No reference | 1813/2107 | 3674/4286 |
| slower | oneEye | 201/220 | 256/347 | 2887/3004 | 5 → 5 | +2631/+2748 | Over | 2887/3004 | 6224/6241 |
| slower | fireworm | 211/565 | 229/340 | 8217/8304 | 5 → 5 | +7988/+8075 | Over | 8217/8304 | 11579/11664 |
| slower | drillerArena | 209/256 | 251/312 | 9844/10185 | 5 → 5 | +9593/+9934 | Over | 9844/10185 | 13260/13511 |
| slower | pawnArena | — | — | — | 0 → 0 | — | No reference | 5645/5772 | 7699/7803 |
| slower | oneEyeArena | — | 200/259 | 7231/7451 | 5 → 5 | +7031/+7251 | Over | 7231/7451 | 10568/10683 |
| slower | firewormArena | — | 204/254 | 11832/11955 | 5 → 5 | +11628/+11751 | Over | 11832/11955 | 15180/15310 |
| slower | rook | — | — | — | 0 → 0 | — | No reference | 1962/2021 | 3913/3985 |
| slower | rooksArena | — | 212/229 | 14904/15070 | 5 → 5 | +14692/+14858 | Over | 14904/15070 | 18253/18399 |

The first four captures per profile use the approved [PR #28 openings](../../plans/2026-12-20-1915-perf-mobile-startup-plan.md). Additional arena trials repeat the board lines. The rook case is g4 h5 g5 Rh6 gxh6 against Common or Garden Dragon. The rooksArena case is a4 a5 Ra3 Ra6 Rb3 Rb6 Rxb6 against Flamehuffer. See the [exact moves and expected keys](candidate-extra/config.json).

## Blockers and decision for the owner

- **Pawn atlases.** In e4 d5 exd5 the shared white pawn portrait in knights/hooligan.webp does not supply either Batch 6 atlas. Both atlases stay cold until capture. The optional 265,222-byte Meathead request starts first with a high browser priority hint alongside the 323,656-byte required Hooligan sheet. At 4 Mbps both payloads alone take 1178 ms in aggregate. The hint did not isolate bandwidth. Meathead aborted after 1146, 1066, 1009, 1210 and 1110 ms on the board. All five displayed the rig raider. All five arena trials did too. Main missed both groups as well. The 1813/2107 ms board attacker and 5645/5772 ms arena attacker timings are absolute fallback observations only.
- **Shared rook defender.** The controller identified an exposed rook before selection. At 8 Mbps this improved intended pairs from 3/5 to 5/5. At 4 Mbps requests began 335–378 ms before the tap and completed 1131–1219 ms after it, too late in all five cases. An HTTP 200 alone does not establish that the portrait appeared.
- **Smallest proposed exception for review.** Test letting an optional pawn defender keep loading while the required attacker is still pending, bounded by its existing four seconds. Keep the one-second fallback when the attacker is already ready. This changes the optional deadline and needs approval. It preserves simultaneous cold requests and could avoid added wall time. It is unproven, particularly with arena contention. No such change is in this branch. With both deadlines fixed, an alternative is explicit approval to warm only the opposing atlas when a legal pawn capture first becomes available, retaining a separately forced cold regression.
- **Larger illustrations.** Fireworm's three approved poses alone total 4,388,800 bytes. They need 8778 ms of exclusive 4 Mbps throughput before latency and decode. In [slower Fireworm trial 1](final-raw/waterfalls.jsonl) the first pose began only 1479 ms before capture. Faster scheduling alone cannot cover that gap in this opening. Keep main's eager delivery for release unless the owner authorizes a different startup/first-capture tradeoff or a separately reviewed smaller asset format. A longer timeout does not satisfy a latency target.
- **Failure ceiling.** Four seconds would drop healthy animations. For the heaviest measured combination the five source bodies total 8,130,430 bytes. Slower arena Fireworm versus Flamehuffer took 17,864, 17,914, 17,562, 17,577 and 17,347 ms from first retained source request through the intended frame, including speculation. Worst tap-to-frame was 15,070 ms. A 20 s per-subscriber ceiling on the eleven newly deferred images gives about two seconds beyond this measured request-to-draw tail. It is a recovery bound, not an accepted wait. Existing 1, 4 and 15 s loaders remain unchanged. The stalled-source test verifies expiration and retry. Skip stays available throughout.

## Waterfalls and additional transfer

For the first 4 Mbps e4 trial, main started the board atlas at 702 ms and the rig at 758 ms. Eleven other battle requests followed by 787 ms. The rig finished at 31,663 ms and the last knight at 38,547 ms, with readiness at 40,266 ms. The candidate started the atlas at 871 ms and the rig at 941 ms. The rig finished at 6866 ms and readiness followed at 7372 ms. Only after e4 did the shared portrait start, at 7891 ms.

Median **additional** CDP artwork MB since readiness at ready +10 seconds and through first completion. Partial and canceled transfers include delivered chunks. The two windows can end in either order. Exact total bytes, failed paths, pending requests, preparation, choreography, frame gaps and individual timings are in the attempts below. Feedback and Skip use the first rendered visible label and enabled hit area respectively, median/worst ms after the tap. The former observes Skip text as the presentation proxy.

| Profile | Opening | Main +10 | PR +10 | Main finish | PR finish | PR feedback ms | PR Skip ms |
|---|---|---|---|---|---|---|---|
| local | start | 0.0 | 1.513 | — | — | — | — |
| local | pawn | 0.589 | 2.102 | 0.589 | 2.102 | 39/59 | 39/59 |
| local | oneEye | 0.0 | 1.348 | 0.0 | 1.348 | 47/74 | 47/74 |
| local | fireworm | 0.0 | 5.902 | 0.0 | 5.902 | 29/64 | 29/64 |
| local | drillerArena | 0.0 | 5.202 | 0.0 | 5.202 | 35/52 | 35/52 |
| local | pawnArena | 0.589 | 4.266 | 0.589 | 4.266 | 19/52 | 19/52 |
| local | oneEyeArena | 0.0 | 3.512 | 0.0 | 3.512 | 31/60 | 31/60 |
| local | firewormArena | 0.0 | 8.067 | 0.0 | 8.067 | 37/53 | 37/53 |
| local | rook | 0.737 | 2.25 | 0.737 | 2.25 | 17/47 | 17/47 |
| local | rooksArena | 0.0 | 9.645 | 0.0 | 9.645 | 38/57 | 38/57 |
| mobile | start | 0.0 | 1.513 | — | — | — | — |
| mobile | pawn | 0.589 | 1.45 | 0.589 | 1.45 | 98/150 | 98/150 |
| mobile | oneEye | 0.0 | 1.348 | 0.0 | 1.348 | 61/96 | 61/96 |
| mobile | fireworm | 0.0 | 5.218 | 0.0 | 5.218 | 86/96 | 86/96 |
| mobile | drillerArena | 0.0 | 5.202 | 0.0 | 5.202 | 73/143 | 73/143 |
| mobile | pawnArena | 0.589 | 3.147 | 0.589 | 3.147 | 82/94 | 82/94 |
| mobile | oneEyeArena | 0.0 | 3.512 | 0.0 | 3.512 | 81/95 | 81/95 |
| mobile | firewormArena | 0.0 | 6.996 | 0.0 | 6.996 | 95/150 | 95/150 |
| mobile | rook | 0.737 | 2.073 | 0.737 | 2.073 | 75/112 | 75/112 |
| mobile | rooksArena | 0.0 | 8.506 | 0.0 | 8.518 | 92/125 | 92/125 |
| slower | start | 0.0 | 1.513 | — | — | — | — |
| slower | pawn | 0.554 | 0.891 | 0.554 | 0.891 | 81/93 | 81/93 |
| slower | oneEye | 0.0 | 1.348 | 0.0 | 1.348 | 72/84 | 72/84 |
| slower | fireworm | 0.0 | 4.414 | 0.0 | 4.704 | 81/274 | 81/274 |
| slower | drillerArena | 0.0 | 4.448 | 0.0 | 5.202 | 97/136 | 97/136 |
| slower | pawnArena | 0.56 | 2.834 | 0.56 | 2.834 | 74/112 | 74/112 |
| slower | oneEyeArena | 0.0 | 3.512 | 0.0 | 3.512 | 72/116 | 72/116 |
| slower | firewormArena | 0.0 | 4.507 | 0.0 | 6.723 | 88/125 | 88/125 |
| slower | rook | 0.552 | 1.243 | 0.552 | 1.243 | 83/88 | 83/88 |
| slower | rooksArena | 0.0 | 4.491 | 0.0 | 8.302 | 79/87 | 79/87 |

## Memory and repeated games

The source RGBA estimate uses four bytes per pixel. Initial battle storage fell **91.25%**, from 84,766,344 bytes across 17 keys to 7,414,156 across two. All texture-manager sources at cold readiness fell from 85,811,484 to 8,459,296 bytes. These estimates exclude GPU copies, backing stores, decoder buffers and peak process memory.

Ten consecutive One Eye games per build had two active scenes and stable counts of 2 controller, 1 selection, 1 move, 6 resize and 1 Escape listeners. After Back and forced GC, weak references found zero retained managers, boards, attack scenes or texture managers. The One Eye body transferred once (1,348,018 bytes including reported overhead), with 300 bytes on later games. Primary warm e4 readiness was 634/771 ms local, 1594/2085 mobile and 1448/1867 slower (two individual observations each).

**Listener gate remains open.** Browser-wide listener counts rose from 181 to 190 on both builds. Document visibilitychange handlers rose from 2 to 11 on each build, accounting for the entire increase. Phaser 3's core VisibilityHandler registers one per game and the handler captures the event emitter. Do not infer a scheduling-specific leak or claim zero overall growth. Review Phaser teardown separately before release. [First main probe](main-handles.jsonl) retained Playwright element handles, increasing DOM nodes. Locator waits removed that confounder. See [main](main-memory-final.jsonl), [candidate](candidate-memory.jsonl) and the follow-up [main](main-visibility.jsonl) and [candidate](candidate-visibility.jsonl) probes. The listener array and weak reference order are in [repeat.mjs](../../../scripts/performance/repeat.mjs).

## Reproduction and records

Use the [baseline protocol](../phase-8c-baseline/README.md#reproduce), Node 24.19, Chromium 154.0.8037.57, touch 390 × 844 DPR 2 and one production preview at a time. The matched build is main a1f6340 against candidate 22a073d. The supplemental candidate records 8e2a10e with the identical src tree, public tree and production bundle digest. Use this branch's performance scripts on each build. Run each command with a fresh output directory.

```sh
npm run build
node scripts/performance/run.mjs "$out"
EXTRA_CASES=1 CASES=pawnArena,oneEyeArena,firewormArena,rook,rooksArena node scripts/performance/run.mjs "$extra"
node scripts/performance/repeat.mjs
node scripts/performance/audit.mjs "$out"
node scripts/performance/audit.mjs "$extra"
node scripts/performance/report.mjs docs/reviews/phase-8c-scheduling/final-raw docs/reviews/phase-8c-scheduling/main-raw
node scripts/performance/report.mjs docs/reviews/phase-8c-scheduling/candidate-extra docs/reviews/phase-8c-scheduling/main-extra
```

The raw directories in this repository hold compact audited rows and configs. Full CDP chunk streams are in the measurement workspace. Each waterfall lists image path, start and end ms relative to New Game, final bytes when known, and status or failure. Attempt IDs match the timings. Config files are adjacent.

| Build | Primary attempts | Primary waterfalls | Extra attempts | Extra waterfalls |
|---|---|---|---|---|
| Main | [81](main-raw/attempts.jsonl) | [Images](main-raw/waterfalls.jsonl) | [75](main-extra/attempts.jsonl) | [Images](main-extra/waterfalls.jsonl) |
| Candidate | [81](final-raw/attempts.jsonl) | [Images](final-raw/waterfalls.jsonl) | [75](candidate-extra/attempts.jsonl) | [Images](candidate-extra/waterfalls.jsonl) |
| Earlier 708031c | [81](first-candidate/attempts.jsonl) | [Images](first-candidate/waterfalls.jsonl) | — | — |

An earlier Cloud session ended mid-main run and lost temporary raw files. [Surviving console timings](interrupted.csv) are separate from the fully restarted comparison. No failed run was substituted into a matched group. The earlier candidate canceled the Fireworm poses on b5 selection and restarted them later. Preserving those transfers reduced median board pair times from 4534 to 3811 ms mobile and 9021 to 8217 ms slower. All attempts remain in the linked records.

## Review, checks and rollback

Independent same-model Compound Engineering plan, adversarial, reliability, correctness, performance, race, test and standards reviews found invalid partial canvases, audio-only cancellation, missed shared portraits, a feedback/actor race, speculative deadline and request handoff issues. Corrections included retryable texture failures, separate feedback, retaining useful work and a paused-clock strike assertion. The peer CLI was unavailable. No cross-model review is claimed.

Local checks passed 381 Vitest tests, typecheck, lint and production build with the existing chunk-size warning. Eight targeted system Chromium phone tests passed before the final assertion refinement. Initial CI on bdecd73 failed the new held test's resource timing check. One desktop job on 22a073d failed while advancing the paused clock inside polling. The revised test checks delivery and canvas installation, advances to 1088 ms and asserts the active strike with unchanged assertion timeout. Both full five-project CI matrices passed on 8e2a10e before the explicit canvas installation check. See the PR for final head checks.

Inspected a [rotated phone during a held transfer](held-rotated.png) and [One Eye after release](one-eye-after-hold.png). Preparation and Skip were visible, and both illustrated actors appeared after rotation. These emulated screenshots predate the last scheduling fix. They do not establish physical phone, audio or family acceptance.

Keep this draft unmerged. To roll back after integration, revert the PR 4 squash commit alone, or revert the merge with main as parent 1. Rebuild and verify the eager twelve-image queue and unchanged PR #30 WebPs. Keep the rig, approved artwork and standalone preview intact.
