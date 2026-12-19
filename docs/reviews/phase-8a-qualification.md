# Phase 8A qualification

**Decision — HOLD RELEASE.** This review covers the integrated game at `9d582b4d53c35e06b07d7d0a903811cba51278c6` on main through PR #25. It records technical checks and the acceptance work still needed. Documentation approval leaves the release decision unchanged.

## Original Phase 8A findings reported against 9d582b4

The original investigation reported the following results. The original traces, per-trial measurements, move log and timeout reports were unavailable during reconstruction. The observations below come from the supplied investigation summary.

| Area | Previously reported result | Follow-up |
| --- | --- | --- |
| Terminal state | Threefold repetition declared a draw and disabled Undo, but the board continued to accept moves. | Phase 8B release blocker |
| New Game | The game requested approximately 24 MB of artwork before the board became playable. Median startup was 1.25 seconds under local phone emulation and 26.5 seconds under throttling. A slower network trial exceeded 30 seconds. | Phase 8C release blocker |
| Sustained play | An emulated touch game completed 100 plies with 15 captures and no uncaught page errors. | Repeat during requalification and assess real phones separately. |
| Browser readiness | Two readiness timeouts passed on isolated reruns. | Retain the initial failures as a reliability concern. Their cause remains unknown. |

## Independent recheck for the PR #26 update

A fresh production build at `15c4278` had the same application tree as `9d582b4`. The only changes were four Markdown files. The following observations come from a single local Playwright run in Chromium 154.0.8037.57 with touch and a 390 × 844 viewport.

- **Phase 8B — Chess terminal-state correctness.** From New Game, play `Nf3 Nf6 Ng1 Ng8` twice. After ply eight the banner read Draw and Undo was disabled. Tapping e2 then e4 changed the banner to Black to move and enabled Undo. This reproduces play continuing after the declared draw.
- **Phase 8C — Mobile startup performance optimization.** In a fresh browser context, clear Resource Timing entries on the menu, tap New Game and read completed image entries when `#game-ui[data-game-ready=true]` appears. Fourteen images totaled 24,100,210 encoded body bytes (24,104,410 transfer bytes) across environment, board pieces, Fireworm and knight art. This corroborates the artwork volume. The ready flag alone does not measure first successful input.

The startup timing trials, 100-ply session and isolated timeout reruns were not repeated in this check. The original network profiles and sample counts are unknown. No causal link between startup cost and the timeouts has been established.

## Earlier PR #26 verification at 15c4278

The [PR workflow](https://github.com/tamundrud/dragon-chess/actions/runs/50412934468) and [push workflow](https://github.com/tamundrud/dragon-chess/actions/runs/50412912500) passed on the initial documentation revision. These results cover the existing suite. The two blockers above remain open.

| Check | Local result | Limits |
| --- | --- | --- |
| `npm test` | 336 tests passed across 19 files | Covers automated assertions only. |
| `npm run typecheck` and `npm run lint` | Both passed | Runtime behavior requires browser coverage. |
| `npm run build` | Passed with a Vite chunk-size warning. The main JavaScript chunk was 1,845.68 kB minified and 449.87 kB gzip. | Measure startup and sustained performance on phones before judging impact. |
| Browser regression | All five Playwright projects passed in both linked workflows. | Chromium touch emulation cannot verify Safari or physical-device behavior. |

The candidate includes illustrated captures, faction board pieces, the Viking environment and the [audio pack](../../public/assets/audio/PROVENANCE.md). The owner's [Fireworm approval](../FIREWORM_BENCHMARK.md) applies to that showcase. Prior [recovery results](recovery-post-pr11-reassessment.md) describe an earlier build.

## Release requalification and physical device/family acceptance

Keep release on hold through Phase 8B and Phase 8C. After separately approved fixes, run the [test plan](../TEST_PLAN.md) on one identified release candidate. Review terminal-state regressions, comparable startup measurements, sustained play and any readiness failures before the owner considers release.

- **Phone interaction** — Verify reachability, safe areas, rotation during captures, promotion, status text and recovery from interruptions on iPhone Safari and Android Chrome.
- **Family acceptance** — Observe independent play, piece recognition, visual comfort and fatigue over repeated games. Obtain owner feedback on the full roster and audio mix.
- **Performance** — Record load time, responsiveness, frame pacing and memory over repeated captures and restarts. Keep missing measurements explicit.

No physical runs or new owner approvals are claimed here. Complete the [physical-phone checklist](phase-8a-physical-phone.md) against an identified build. Review failures and evidence gaps with the owner before scheduling fixes or reconsidering release. The [roadmap](../ROADMAP.md) keeps implementation separate from this review.
