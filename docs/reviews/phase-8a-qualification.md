# Phase 8A qualification

**Decision — HOLD RELEASE.** This review covers the integrated game at `9d582b4d53c35e06b07d7d0a903811cba51278c6` on main through PR #25. It records technical checks and the acceptance work still needed. Documentation approval leaves the release decision unchanged.

## Candidate evidence

| Check | Local result | Limits |
| --- | --- | --- |
| `npm test` | 336 tests passed across 19 files | Covers automated assertions only. |
| `npm run typecheck` and `npm run lint` | Both passed | Runtime behavior requires browser coverage. |
| `npm run build` | Passed with a Vite chunk-size warning. The main JavaScript chunk was 1,845.68 kB minified and 449.87 kB gzip. | Measure startup and sustained performance on phones before judging impact. |
| Browser regression | See the Phase 8A PR checks for the reviewed revision. | Confirm the checks job and all five [Playwright projects](../TEST_PLAN.md) before merge. Chromium touch emulation cannot verify Safari or physical-device behavior. |

The candidate includes illustrated captures, faction board pieces, the Viking environment and the [audio pack](../../public/assets/audio/PROVENANCE.md). The owner's [Fireworm approval](../FIREWORM_BENCHMARK.md) applies to that showcase. Prior [recovery results](recovery-post-pr11-reassessment.md) describe an earlier build.

## Open release gates

- **Phone interaction** — Verify reachability, safe areas, rotation during captures, promotion, status text and recovery from interruptions on iPhone Safari and Android Chrome.
- **Family acceptance** — Observe independent play, piece recognition, visual comfort and fatigue over repeated games. Obtain owner feedback on the full roster and audio mix.
- **Performance** — Record load time, responsiveness, frame pacing and memory over repeated captures and restarts. Keep missing measurements explicit.

No physical runs or new owner approvals are claimed here. Complete the [physical-phone checklist](phase-8a-physical-phone.md) against an identified build. Review failures and evidence gaps with the owner before scheduling fixes or reconsidering release. The [roadmap](../ROADMAP.md) keeps implementation separate from this review.
