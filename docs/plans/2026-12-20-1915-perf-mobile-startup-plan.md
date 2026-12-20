---
title: Reduce mobile New Game latency while preserving illustrated captures
type: perf
status: approved
date: 2026-12-20
---

# Phase 8C — Mobile startup performance

**Release remains on hold.** Each numbered change requires a separate draft PR against current main and an owner stop before starting the next. Only evidence collection is authorized in PR 1. See [Phase 8A](../reviews/phase-8a-qualification.md), the [original investigation](../reviews/phase-8c-investigation.md), [Phase 8B](../solutions/logic-errors/chess-terminal-state.md) and [qualification gates](../TEST_PLAN.md).

## Decision and constraints

Use Option D. Retain the approximately 2.93 MB table, board atlas and original rig configuration plus existing audio. Keep the presenter safety gate. A delayed rig must keep input locked, and abandoning startup must never register a presenter in the next game. Keep the established board marker fallback. Readiness requires usable geometry, controller subscriptions, presenter registration, a populated board and working legal input. Preserve the standalone Fireworm proof.

Preserve approved pixels, staging, origins, facing, motion, effects, labels, audio and timing. Keep chess.js authoritative, persistent identities, promotions, en passant, terminal locks and all settings. Keep every CI assertion, snapshot tolerance, deadline, retry policy and flaky failure rule. No required timing threshold in CI without owner approval.

## Delivery order

1. **Reproducible evidence.** Persist this plan and investigation. Measure the unchanged production build serially using real time. Collect five or more cold trials per profile and per capture case, with repeat games separate. Keep compact attempts, medians, maxima, failures, tool versions and reproduction instructions. Use matching scenarios for future deltas. Keep recordings outside Git. Complete independent review.
2. **Preparation and lifecycle.** Keep eager loading. Extract a scene-owned coordinator with internal resolveCaptureAssets, prefetch, ensureReady, cancel and destroy operations. Resolve from actual identity, piece, faction, mode and arena. Deduplicate pending work and reuse scene textures. Prepare frames per sheet, retaining measured cuts, One Eye and Windwalker canvas extraction and the rig's flame and raider. Cover cancellation, caching, dependency resolution and callbacks after destruction. No chess, settings or public API migration.
3. **Lossless delivery.** Before deferral, generate lossless WebP alternatives for the eleven optional PNGs. Keep originals and provenance. Verify dimensions and exact decoded RGBA including transparency, browser frame comparisons and phone appearance. Keep rig.png and preview contract unchanged. Do not downsample or introduce lossy art. Measure decode, memory and eager transfer again. Revert URL selection independently on mismatch.
4. **Minimal preload and prioritized loading.** Only the rig gates gameplay AttackScene creation. Keep board and audio independent. Start with no other speculative battle requests before play. Resolve selected legal captures via existing controller APIs. Warm a moved knight or Fireworm and warm the shared Hooligan defender after white pawn movement. Permit one speculative group at a time. Promote or preempt for actual capture. Avoid speculative work in Instant or disabled modes. Load cove for arena only. Keep pawn atlases cold until needed. Preserve existing bounded pawn, bishop and Batch 4–5 loaders.
5. **Qualification.** Rebuild a single candidate, run ten or more matched trials per profile and capture case, full automation, 100-ply touch play targeting 15 captures, hardware listening, frame pacing, memory, interruption, family review and [physical phone checks](../reviews/phase-8a-physical-phone.md). Preserve failed first attempts, traces and isolated and matrix reruns. Request owner review and keep the release hold.

## Capture contract for PRs 2–4

- Fireworm attacks need ready, breath and proud. Defending Fireworm needs ready. Knights need their sheet and opposing knight frame zero where applicable. Piffleworm also needs release. Resolve the illustrated Hooligan, Flamehuffer and raider defenders across all presenter families, plus shared Batch 4 flame effects. Arena adds cove.
- Show preparation and usable Skip while loading. Only show combat status with the intended combatants. Begin the full timeline when drawable. Never catch up by shortening choreography. Keep existing cue ownership. Preserve Skip during preparation and strike, Undo and Restart behavior, rotation and all animation settings.
- Completion or Skip commits exactly once. Abort commits nothing. Invalidate callbacks before teardown. Clean up timers, tweens, requests, subscriptions and audio. Never unlock a terminal board on completion. Avoid reliance on animation-frame-driven queue refills during boot.
- Guard invalid textures and exhausted failures before framing. Keep stalled rig startup locked with recoverable feedback and Back. Preserve existing deadlines including pawn attacker 4 s, optional pawn defender 1 s and established 15 s loaders. **Four seconds for newly deferred preparation is provisional.** Measure the actual request-to-draw distribution, rapid Fireworm and arena tails and failure recovery before choosing a bound. On genuine failure follow existing safe completion and optional defender fallbacks. Any missing healthy-network animation fails acceptance. Escalate infeasible latency or visual tradeoffs to the owner.

## Approved budgets

| Metric | Local | 8 Mbps | 4 Mbps |
|---|---:|---:|---:|
| Median ready, seconds | 1.5 | 5 | 9 |
| Stretch ready, seconds | 1 | 4 | 7 |
| Additional median wait for both actors, ms | 150 | 500 | 1,000 |
| Maximum additional wait, ms | 500 | 1,500 | 2,000 |

Count all startup image requests including outstanding work against 5,000,000 bytes, stretch 3,000,000. Report actual bytes by ready, plus ten seconds and through completion. Record elapsed time and matched additional latency per character and profile. Inspect slow wall-clock results even when deltas pass. Do not infer an owner-approved wall-clock capture threshold. Require 100% immediate legal moves, zero incorrect results, uncaught errors or healthy-network omissions. Target at least 75% less initial battle pixel storage, no monotonic retained scene, listener or texture growth over ten new games and verified cache reuse.

## Regression and rollback

Run npm test, typecheck, lint, build and all five Playwright projects. Retain paused-clock coverage separately, including held rig, failed portraits, shared defenders, pawn failure, stale callbacks, rotated and transient narrow views, combatant pixel checks, audio, Skip, replay, promotion and all five endings. Add held optional artwork with a playable opening move, active capture promotion of a pending load, duplicate loads, interruptions and failures. Review on iPhone Safari and Android Chrome. No cross-device or release claim from emulation.

If capture correctness, CI, visuals or latency regress, stop. Revert the scheduling PR to eager loading independently of the lossless asset PR. Revert the delivery PR separately if needed. Preserve source artwork and benchmark evidence. Do not substitute extra preloads, changed deadlines or reduced art without renewed review.

## Measurement decisions from independent plan review

Run five fresh contexts per profile for an isolated e4 start and each rapid opening, with no think time beyond confirming legal moves.

| Case | Presentation | Moves | Intended defender |
|---|---|---|---|
| Hooligan | Board | e4 d5 exd5 | Meathead atlas |
| One Eye | Board | Nf3 e5 Nxe5 | Raider |
| Fireworm | Board | a4 b5 Ra3 b4 Rb3 h6 Rxb4 | Raider |
| Driller Dragon | Arena | a3 Nc6 d4 Nxd4 | Shared Hooligan plus cove |

Measure from destination pointer-down to visible preparation, enabled visible Skip, both intended rendered actors and confirmed completion. Record choreography duration separately. Verify Skip by a separate real touch replay. Label render and interactivity proxies explicitly. Record fallback textures, missing intended pairs and failed attempts. Never substitute a lifecycle phase for a missing frame. Report valid sample counts and null missing latencies. Compare each valid observation to the median valid baseline for that exact profile, opening and presentation. Report signed median and maximum differences alongside observed durations. Without valid reference observations mark comparison unavailable. Preserve failures as failures regardless of the statistics.
