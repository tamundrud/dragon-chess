# Phase 8C · PR 3 · Lossless artwork delivery

[Approved scope](../../plans/2026-12-20-1915-perf-mobile-startup-plan.md) · [Baseline](../phase-8c-investigation.md) · [Preparation](../phase-8c-preparation.md)

## Conversion

Use Python 3.12.14 with Pillow 12.3.0 (libwebp 1.6.0). From the repo root in a fresh virtual environment:

```sh
python -m pip install Pillow==12.3.0
python scripts/lossless_art.py
python scripts/lossless_art.py --check
```

The explicit allowlist excludes rig.png. The converter uses straight RGBA, lossless mode, exact transparent RGB, method 4 and quality 100 (lossless compression effort). It rejects unexpected PNG chunks, size regressions, profile or dimension changes and any decoded byte difference before publishing the set. Check mode also requires byte-identical regeneration. Both formats are untagged. The embedded caBX credentials stay with the unchanged source PNGs. The derivatives have no independent credentials. See [Fireworm](../../../public/art/fireworm/PROVENANCE.md) and [knight](../../../public/art/knights/PROVENANCE.md) provenance.

| Source in public/art | Pixels | PNG bytes | WebP bytes | Differing RGBA pixels |
|---|---:|---:|---:|---:|
| fireworm/cove.png | 1448×1086 | 2706061 | 2163952 | 0 |
| fireworm/ready.png | 1254×1254 | 1934325 | 1503278 | 0 |
| fireworm/breath.png | 1254×1254 | 1907407 | 1493410 | 0 |
| fireworm/proud.png | 1254×1254 | 1777528 | 1392112 | 0 |
| fireworm/flamehuffer.png | 1254×1254 | 2220515 | 1577678 | 0 |
| knights/driller_dragon.png | 2172×724 | 2056989 | 1524896 | 0 |
| knights/hooligan.png | 1214×1295 | 2159659 | 1512562 | 0 |
| knights/one_eye.png | 2172×724 | 1864993 | 1347718 | 0 |
| knights/piffle-release.png | 1402×1122 | 1238157 | 946028 | 0 |
| knights/poisonous_piffleworm.png | 1881×836 | 1405736 | 1059778 | 0 |
| knights/windwalker.png | 2167×725 | 1902430 | 1392616 | 0 |

Gameplay keeps the same twelve eager requests, texture keys and extraction coordinates. The standalone benchmark keeps all PNGs. Retaining originals increases the static build by 15,914,028 bytes before documentation. To roll back delivery, revert the URL selection commit including its two browser test paths. No cache migration or scheduling change is required.

## Matched gameplay frames

Chromium touch viewport 390 × 844, DPR 1, Playwright clock paused before boot as in e2e/helpers.js, seeded Math.random (LCG seed 42, multiplier 1664525, increment 1013904223, modulus 2³²). Advance 32 ms after readiness and each tapped square. Sample the Phaser canvas at the following offsets after the final tick. Rotate to 844 × 390 before advancing to 1488 ms and back before advancing to 1664 ms. Each pair reached preparing, attacking, impact, impact and recovering respectively, then idle after another 2000 ms. Both builds issued twelve distinct eager requests. Each standalone preview loaded six PNGs.

| Attacker and moves | 416 | 1088 | 1488 | 1664 | 2320 |
|---|---:|---:|---:|---:|---:|
| Fireworm arena · a4 a5 Ra3 Ra6 Rb3 Rb6 Rxb6 | 0 | 0 | 0 | 0 | 0 |
| Windwalker · Nc3 Nc6 Nd5 Nb4 Nxb4 | 0 | 13249 | 24175 | 14244 | 16963 |
| One Eye · Nf3 e5 Nxe5 | 0 | 14495 | 25191 | 14774 | 18573 |
| Driller Dragon arena · a3 Nc6 d4 Nxd4 | 0 | 0 | 0 | 0 | 0 |
| Poisonous Piffleworm · a3 Nf6 e4 Nxe4 | 0 | 0 | 0 | 0 | 0 |

Cells count rendered pixels with any channel difference. 17 of 25 pairs match exactly. The other eight differ by at most **1/255 per RGB channel**, with identical alpha, on the two knights whose later poses pass through Phaser canvas extraction. A separate Chromium 2D canvas draw and readback found RGB differences limited to partially transparent pixels, consistent with rounding during premultiplication and readback. No opaque RGB or alpha changes were found. Raw RGBA verification above precedes compositing. No snapshot or tolerance changed.

Inspected representative frames for sprite boundaries, facing, placement, shared defenders, the cove, flame alignment and rotation. No visible displacement or new seams observed. Physical phone and owner acceptance remain open.

| Frame | Main PNG delivery | WebP delivery |
|---|---|---|
| fireworm-416 | ![Main fireworm-416](frames/main/fireworm-416.png) | ![WebP fireworm-416](frames/webp/fireworm-416.png) |
| fireworm-1488 | ![Main fireworm-1488](frames/main/fireworm-1488.png) | ![WebP fireworm-1488](frames/webp/fireworm-1488.png) |
| windwalker-1088 | ![Main windwalker-1088](frames/main/windwalker-1088.png) | ![WebP windwalker-1088](frames/webp/windwalker-1088.png) |
| oneEye-1488 | ![Main oneEye-1488](frames/main/oneEye-1488.png) | ![WebP oneEye-1488](frames/webp/oneEye-1488.png) |
| driller-1488 | ![Main driller-1488](frames/main/driller-1488.png) | ![WebP driller-1488](frames/webp/driller-1488.png) |
| piffle-1088 | ![Main piffle-1088](frames/main/piffle-1088.png) | ![WebP piffle-1088](frames/webp/piffle-1088.png) |

[Chromium straight RGBA readback](straight-rgba.txt) also matched all eleven pairs exactly. Decode each blob with createImageBitmap (premultiplyAlpha and colorSpaceConversion both none), upload to a WebGL2 RGBA texture, attach to a framebuffer and compare every readPixels byte.

Repeating all ten One Eye and Windwalker captures on main produced byte-identical screenshots to the original main run.

## Production measurements

Same host, two CPU quota, Chromium 154.0.8037.57, Node 24.19.0, Vite 6.4.3. Compare bfb909a (merged #29) and a194e23 (delivery commit). The remaining changes are evidence only. Use the [PR #28 setup](../phase-8c-baseline/README.md) and a new output directory per command on each build:

```sh
npm run build
CASES=start TRIALS=5 node scripts/performance/run.mjs "$out"
TRIALS=1 PROFILES=local CASES=pawn,oneEye,fireworm,drillerArena node scripts/performance/run.mjs "$out-cap"
TRIALS=1 PROFILES=mobile,slower CASES=pawn node scripts/performance/run.mjs "$out-pawn"
```

For each raw directory run `node scripts/performance/audit.mjs "$raw"` to regenerate the retained attempts. Run `node scripts/performance/report.mjs webp main` with paths to the corresponding retained directories (also -cap and -pawn). See [main](main/attempts.jsonl) and [WebP](webp/attempts.jsonl) for all startup attempts and adjacent configs for build, script and browser details. Real-time trials ran serially, main before WebP. A low-priority conversion overlapped the first main round. The first sandbox server launch was denied before any trials. All measured attempts used loopback.

### Decode and preparation diagnostics

Separate local microbenchmark on the candidate server, five rounds in alternating order, fresh page per format. Fetch each of the eleven bodies to a blob before timing. Sum serial elapsed times for setting a fresh object URL on an Image through decode(), then creating a native-sized 2D canvas with willReadFrequently, drawing and reading one pixel. [Individual measurements](decode.jsonl) contain path, decode ms and draw/read ms. These are diagnostic costs, not additive startup phases. Phaser can overlap work. The harness cannot isolate texture upload, driver memory or peak decode allocations.

| Format | Decode median / worst ms | Canvas preparation median / worst ms |
|---|---:|---:|
| PNG | 290.7 / 375.0 | 280.2 / 380.5 |
| WebP | 550.9 / 599.4 | 505.0 / 888.7 |

WebP increased both isolated costs. Startup held 42 texture keys and an estimated 85,811,484 RGBA source bytes in both builds. There is no decoded memory saving.

### Startup and repeat games

Cold New Game artwork fell from 24,100,210 to 18,840,438 encoded bytes. Resource Timing image transfer including overhead fell from **24,104,410 to 18,844,638 bytes (−5,259,772, 21.82%)**. Includes rig.png (2,600,996 encoded), table and board pieces (326,014 combined). Total resource transfer fell from 24,144,194 to 18,884,422 bytes. Menu excluded. All 30 cold starts had 25 requests by readiness, none outstanding. All 12 repeat games revalidated cached assets and transferred 3,900 image bytes, 4,200 resource bytes total. Local repeat readiness was slower on WebP, with just two samples per profile.

Median / worst ms from New Game to ready or confirmed e2–e4. Five cold contexts per profile plus two new games in the first context. Mobile uses 8/2 Mbps, 100 ms latency, slower 4/1 Mbps, 200 ms, both with 4× CPU slowdown. Local uses native CPU. Cold tail (postImageMs) measures readiness minus the last image responseEnd observed between start and readiness. This includes remaining decode, texture and unrelated startup work.

| Profile | Build | Cold ready | Cold move | Cold tail | Repeat ready | Repeat move |
|---|---|---:|---:|---:|---:|---:|
| local | main | 1765 / 2379 | 2243 / 2945 | 1028 / 1178 | 1623.5 / 1775 | 2059 / 2187 |
| local | webp | 1625 / 2113 | 2086 / 2654 | 1162 / 1627 | 2009.5 / 2225 | 2456 / 2687 |
| mobile | main | 26517 / 26701 | 27182 / 27652 | 1485 / 1837 | 7831 / 7884 | 8505 / 8607 |
| mobile | webp | 21563 / 21698 | 22322 / 22390 | 1855 / 1912 | 7482.5 / 8492 | 8142.5 / 9070 |
| slower | main | 50298 / 52199 | 50861 / 53294 | 1200 / 2794 | 8494.5 / 10399 | 9526.5 / 11907 |
| slower | webp | 40664 / 41277 | 41407 / 42296 | 1913 / 2582 | 7025.5 / 7222 | 7727.5 / 7980 |

### First capture and blocker

One sample per cell in ms from capture tap, main → WebP. See [local main](main-cap/attempts.jsonl), [local WebP](webp-cap/attempts.jsonl), [mobile profiles main](main-pawn/attempts.jsonl) and [mobile profiles WebP](webp-pawn/attempts.jsonl) for actual rendered keys, frame gaps and transfers. All twelve position audits and touch Skip replays passed. Single captures cannot establish a latency trend.

| Capture | First attacker | Intended pair | Impact | Complete | p95 frame gap |
|---|---:|---:|---:|---:|---:|
| Local Hooligan | 440 → 413 | 440 → 413 | 2998 → 3227 | 5205 → 5391 | 83 → 89 |
| Local One Eye | 85 → 89 | 85 → 89 | 4520 → 4240 | 6782 → 6464 | 78 → 71 |
| Local Fireworm | 99 → 102 | 99 → 102 | 3446 → 3159 | 5285 → 5144 | 91 → 76 |
| Local Driller arena | 90 → 80 | 90 → 80 | 4382 → 4671 | 6427 → 6712 | 77 → 80 |
| 8 Mbps Hooligan | 1896 → 2057 | 1896 → 2057 | 2688 → 2949 | 3764 → 3976 | 497 → 584 |
| 4 Mbps Hooligan | 2187 → 2083 | missing on both | 3083 → 3013 | 4156 → 4006 | 275 → 110 |

**Acceptance blocked.** At 4 Mbps, e4 d5 exd5 used fireworm-raider on both builds. The Meathead transfer completed after 1255 ms on main and aborted at 1169 ms on WebP. Both missed the unchanged 1000 ms defender deadline. Retain both “Missing both” failures. Local cold median readiness still exceeds 1500 ms. Scheduling, physical testing and release remain out of scope.

## Review and rollback

Independent Compound Engineering correctness, testing, project standards, performance and adversarial reviewers examined the staged implementation. No findings required validation or fixes. The adversarial reviewer used the same model family because the peer CLI was unavailable. Revert a194e23 to switch back to PNGs independently. The measured changes include no new loading policy.
