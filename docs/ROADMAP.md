# Roadmap

## Current offline-first sequence — release on hold

The [O1 contract](plans/phase-8d-o1.md) governs the [original engineering plan](plans/offline-first.md). Earlier milestones below are historical.

- **O1** [Reproduce offline behavior and investigate timing](reviews/phase-8d-o1/README.md). Stop for owner review.
- **R1** [Correct visibility listener growth independently](reviews/phase-8d-r1/README.md).
- **O2** Generate production inventory and installation metadata.
- **O3** [Implement offline storage and verified foreground preparation](reviews/phase-8d-o3/README.md). Stop for owner review.
- **R2** Owner accepted the [illustrated defenders and Mogadon’s charge](reviews/r2/README.md) in PR #38.
- **R3** Owner accepted both [full-screen victory celebrations](reviews/r3/README.md) in PR #38. [Physical-device and real-time audio checks](reviews/r2-r3/README.md#private-distribution-checkpoint) remain open before private distribution.
- **Early device checkpoint after O3** Install, quit, relaunch offline and interrupt preparation on physical Android and Apple devices. Check Apple standalone storage separately from Safari before building the installation UI.
- **O4** Storybook installation and repair interface.
- **O5** Compare local demand loading and bounded selection preparation against the draft baseline. Defer network pawn deadline changes.
- **O6** Safe updates. Start with complete active and candidate versions and controlled activation.
- **O7** Automated offline qualification alongside unchanged regression gates.
- **O8** Physical-device and family acceptance.

Repository privacy and distribution are undecided. No deployment is approved.

## Phase 8A — Qualification record, release on hold

The candidate through PR #25 includes the illustrated battle scenes, board pieces, Viking environment and audio. The [qualification record](reviews/phase-8a-qualification.md) separates technical results from pending acceptance. Fireworm retains its [owner approval](FIREWORM_BENCHMARK.md) for that showcase alone.

The original investigation reported a 100-ply touch game with 15 captures and no uncaught page errors. Two readiness timeouts passed on isolated reruns. The [test plan](TEST_PLAN.md) carries both checks into requalification. Phase 8C still requires separate approval.

## Phase 8B — Chess terminal-state correctness

The [Phase 8B fix and regression record](solutions/logic-errors/chess-terminal-state.md) covers controller and board input after all five endings, including the threefold draw reported in Phase 8A. Restart and New Game have separate recovery tests. Release remains on hold.

## Phase 8C — Mobile startup performance optimization

New Game requested about 24 MB of artwork before play. Reported median startup rose from 1.25 seconds locally under phone emulation to 26.5 seconds under throttling. A slower trial exceeded 30 seconds. Reduce the cost of reaching a playable board and verify first-capture behavior on comparable network profiles.

## Release requalification and physical device/family acceptance

After both phases, requalify the same candidate across the full automated matrix, long touch play and cold starts. Complete the [physical-phone checklist](reviews/phase-8a-physical-phone.md) on iPhone Safari and Android Chrome, including child usability, sustained performance, visual comfort and listening feedback. Review exceptions with the owner. **Release remains on hold pending explicit owner approval.** Merging documentation does not lift the hold.

## Historical milestones

The original development phases describe implementation milestones. They do not establish completed visual, performance, physical-device, or child acceptance. See [TEST_PLAN.md](TEST_PLAN.md) for those gates and [final recovery qualification](reviews/final-recovery-qualification.md) for integrated evidence and merge readiness. Earlier phase records remain historical.

## Original Phases 1-4: implemented vertical slice

- Foundation: TypeScript/Vite, Phaser, React, `chess.js`, Vitest, settings persistence, and architectural boundaries.
- Playable chess: local pass-and-play, legal moves, promotion, Undo/Restart, status, and responsive board.
- Attack framework: lifecycle, input lock, Skip, speed/reduced-motion preferences, cleanup, and duplicate-move coverage.
- Fire Dragon: dedicated procedural presenter and effects. Other characters retain generic temporary presentation. HTML Audio playback handles optional cues, but no sound pack is shipped.

The original claims of completed phone validation, visual-quality verification, and mobile performance tuning are not acceptance evidence. Frame-rate/memory measurements and broader human visual assessment remain outstanding; Fireworm’s later prototype acceptance is recorded below.

## Recovery milestones

- Phase 1: capture input and cancellation/lifecycle recovery with regression coverage.
- Phase 2: responsive menus, settings, resize/orientation behavior, production-build browser coverage, and retained CI artifacts. See [Phase 2 evidence](reviews/recovery-phase2.md).
- Phase 3: npm/runtime/configuration consolidation and documentation reconciliation. See [the Phase 3 plan](plans/2026-10-23-0500-chore-recovery-tooling-docs-plan.md) and [verification record](reviews/recovery-phase3.md).

## Open acceptance after recovery

Physical iOS Safari/Android Chrome, safe areas/browser bars, high-density readability, thumb comfort, child usability, promotion/status overlays, and animation aesthetics remain open. Capture artwork now fits the canvas during rotation using a shared logical space; composition and readability still need physical-device acceptance. Audible behavior requires real sound assets and hardware acceptance. These are not closed by Chromium emulation or passing unit tests.

## Work deferred during recovery

Illustrated sprites and sound packs, dedicated Viking/other character presenters, and a single-player opponent require separate scope and acceptance. No roster expansion, gameplay changes, or bundle optimization is part of Recovery Phase 3.

## Book-first visual development

Before the Fireworm work, owner phone testing confirmed the game was broadly functional as chess but its animation quality and *How to Train Your Dragon* **book** setting were far below the target. Treat functional stability as a foundation, **not product/visual acceptance**. This is a change of priority, not a claim that the original visual vertical slice passed.

1. **Phase 5 — Rich-colour book visual concept and approval:** the broad creative direction and **complete starting-piece roster plus standard promotion with reused same-class artwork are selected**. Fireworm’s later showcase choreography is accepted; full-roster appearances and phone-scale board/menu and token designs remain open. [Plan](plans/2026-10-25-book-visual-reset.md).
2. **Phase 6 — One outstanding showcase capture:** Fireworm’s illustrated, expressive choreography is accepted after physical-phone viewing. Chess/lifecycle regression gates remain mandatory. Sound was absent at this milestone.
3. **Phase 7 — Complete the themed experience:** board tokens, other character attacks, menu/setting treatment, book-setting environment, and cohesive audio, using the Phase 6 quality benchmark.
4. **Phase 8 — Family and device refinement:** assess clarity, repetition fatigue, comfort, child usability and performance across physical phones and play sessions.

**Status on 2026-10-26** Fireworm’s showcase choreography is [owner-approved as the battle-scene benchmark](FIREWORM_BENCHMARK.md), resolving its earlier visual objections. One signature capture is now accepted. This does not approve all character designs, audio or release readiness. Additional character development requires separate scope and character-specific acceptance; it is not part of integration. Automated regression testing continues for every application change. Dedicated performance measurements and physical-device acceptance are still required.

This sequence supersedes the earlier implied visual-completion claims. Previous recovery documents remain an accurate historical technical record.
