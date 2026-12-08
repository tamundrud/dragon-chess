---
title: Dragon Chess Batch 6 Barbarian Pawn Attacks - Plan
type: feat
date: 2026-12-06
artifact_contract: ce-unified-plan/v1
product_contract_source: ce-plan-bootstrap
execution: code
---

# Dragon Chess Batch 6 Barbarian Pawn Attacks - Plan

## Goal Capsule

**Objective** Allow players to recognize each faction's pawn and enjoy a quick, characterful capture before play resumes.

**Means** Illustrated pawn poses played through the existing capture lifecycle (KTD1).

**Authority and stop conditions** The owner's request, approved roster and Fireworm benchmark govern this batch. Obtain explicit owner approval of both character designs and storyboards before starting production animation work. After approval, complete CE implementation, verification, review, recording and draft PR delivery. Merge and deployment require explicit authorization.

## Product Contract

### Summary

Give the eight Hairy Hooligan pawns one shared capture and the eight Meathead pawns their own shared capture. Both scenes should be brisk, expressive and easy to follow on a phone.

### Problem Frame

The approved pawn archetypes still use temporary capture presentations. Pawns capture frequently, so they need a distinct faction identity and a short gag that keeps the board readable and gets the player back to the next move.

### Requirements

- R1. Create original, richly painted fantasy Viking studies and pose-by-pose boards for both factions. Show the Hooligan as scrappy, enthusiastic and slightly chaotic, and the Meathead as rougher, intimidating and comically imperfect. Obtain owner approval before implementation.
- R2. Share one animation across all eight pawns per faction. Keep both Normal timelines shorter than the approved major-character attacks.
- R3. Match the Fireworm standard for board-backed staging, connected silhouettes, clear facing, visible contact, comic reaction and return. Keep the action child-friendly and readable on phones.
- R4. Preserve approved scenes, chess legality, capture and promotion logic, undo and restart, input locking, rotation, Normal/Fast/Instant/off, reduced motion, Skip and cleanup.
- R5. After art approval, use CE implementation and code review, verify the game, record both scenes, and deliver a draft PR against main. Merge and deployment each require authorization.

### Scope Boundaries

Capture presentation for the two existing pawn attacker identities is the feature scope. The existing roster, board tokens, chess engine, promotion UI, audio policy and previously approved presentations retain their current behavior. Keep concept art in review documentation and keep production art provenance with the shipped assets.

### Acceptance Examples

- AE1. Given any white or black pawn, a legal capture shows its faction's shared animation and finishes on the engine's destination with the defender gone.
- AE2. Given en passant, the defender emerges from its actual square, the attacker returns to the distinct destination, and the normal chess result follows.
- AE3. Given a legal capture-promotion, the choice appears first, the pawn performs the capture, and the chosen queen, rook, bishop or knight occupies the destination after completion or Skip.
- AE4. Given an active capture, rotation preserves the current beat. Skip commits once, while abort leaves the move uncommitted. Fast, Instant, off and reduced motion preserve the same chess result.

## Planning Contract

### Key Technical Decisions

- KTD1. Reuse the existing identity and presentation path. The registry already maps white pawns to `viking_warrior` and black pawns to `rival_generic`. Match the attack definition and pawn identity when routing, since `rival_generic` also serves a dark-piece fallback. Leave the existing presenter and defender-art routes intact. For pawn attacks use the existing defender appearance policies and character-specific illustrated defenders where available, checking role and faction before using a fallback.
- KTD2. Carry the captured square through the existing capture context for pawn staging. `PhaserGameManager` already resolves en passant defender identity from the captured square. `AttackScene` currently uses the destination for defender emergence, which would misstage en passant. Carry the manager's resolved square forward to the new route and keep the destination distinct. The chess engine retains move authority.
- KTD3. Use the board-backed foreground layout and cancellable asset-loading pattern from Batch 5. Register both pawn timelines through dedicated attack definitions, track and destroy all temporary work, and use the existing completion and abort paths. Scale Fast through `durationScale`, use readable contact holds for reduced motion, and retain the existing arena preference.

### Assumptions

- The review proposes a roughly 1.9-second Hooligan scene and 2.0-second Meathead scene in Normal before any asset-loading latency. Batch 5 runs to 4.2 seconds. Keep the contact and joke readable when tuning the pawn timings.
- The Hooligan's shield and the Meathead's helmet gag are creative proposals. The owner may revise either before production.

### High-Level Technical Design

```mermaid
flowchart LR
    A["Legal capture and promotion choice if needed"] --> B["Manager supplies attacker, defender and captured square"]
    B --> C["Director holds the pending move"]
    C --> D["AttackScene routes and loads pawn presentation"]
    D --> E["Prepare → attack → impact → recover"]
    E --> F["Cleanup and commit once"]
    D -->|Skip| F
    E -->|Skip| F
    D -->|Abort| G["Cleanup and unlock"]
    E -->|Abort| G
    C -->|Instant or off| F
```

### Sources and Research

- [Approved design and roster](../ART_DIRECTION.md), [character assignments](../CHARACTER_ROSTER.md), [benchmark](../FIREWORM_BENCHMARK.md), [attack architecture](../ATTACK_SYSTEM.md), and [verification matrix](../TEST_PLAN.md).
- [Batch 6 concept art and storyboards](../reviews/batch6-artwork-gate.md) are the owner decision for U1.
- [Batch 5 foreground corrections](../reviews/batch5-foreground-corrections.md) document missed-contact and reduced-motion issues worth checking before recording pawn scenes.
- Verified baseline is `2879c541bb6a4f6f3b04122e185848ac7bc33f95`, the merged Batch 5 commit. Established local presenters and tests cover the technical patterns used here.

## Implementation Units

### U1. Review original character studies and pose boards

**Goal** Give the owner enough visual information to approve each silhouette, contact, gag and pacing.

**Requirements** R1, R2, R3.

**Dependencies** Verified main and Fireworm reference.

**Files** `docs/reviews/batch6-artwork-gate.md` and `docs/reviews/artifacts/batch6-artwork/`.

**Approach** Show full-body faction designs and ordered capture poses. Annotate timing, facing, occlusion, defender reaction and return. Record visual discrepancies as production notes and record the owner's decision before U2.

**Verification** Inspect the studies at full size and scaled to phone widths. Check that the contact point and physical gag read in order for both factions.

### U2. Build capture presentations after approval

**Goal** Route legal pawn captures to original, polished presentations without changing the engine or existing scenes.

**Requirements** R2, R3, R4.

**Dependencies** U1 and explicit owner approval.

**Files** `public/art/batch6/`, `docs/ASSET_MANIFEST.md`, `src/game/animation/PawnPresenter.ts`, `src/game/animation/pawnAssets.ts`, `src/game/animation/AttackRegistry.ts`, `src/game/animation/AttackDirector.ts`, `src/game/animation/attackTypes.ts`, `src/game/scenes/AttackScene.ts`, `src/game/PhaserGameManager.ts`, `src/game/characters/CharacterRegistry.ts`, `src/tests/pawn_presenter.test.ts` and `e2e/pawns.spec.js`.

**Approach** Apply KTD1–KTD3. Build aligned transparent poses with consistent prop placement and visible silhouettes. Keep pawn asset loading isolated so delays and failures cannot disturb other attacks. Check contact against short and tall illustrated and fallback defenders. Preserve the distinct pawn attacker and promoted destination roles.

**Test scenarios**

- Resolve every starting file and each moved pawn identity to the same presentation within its faction. Check that a non-pawn with a fallback identity stays on its prior path.
- Exercise real captures for both sides and verify phase progression, reach/contact, one completion, scene cleanup and destination. Skip after artwork starts and during cold loading. Deliver late, missing or failed assets and verify cleanup, no restart and successful next capture.
- Exercise en passant in both directions with actual defender-square origin. Cover capture-promotion with queen and underpromotion choices, including both colors across the cases, and quiet promotion through its current UI path. Verify undo restores the pawn and defender.
- Rotate during entry and recovery. Cover Fast, reduced motion, Instant and disabled animations, plus abort/restart with no pending commit. Compare representative previously approved scenes against baseline.

**Verification** Pass the Verification Contract and capture consecutive in-engine contact frames against representative defender shapes.

### U3. Record evidence, review and open a draft PR

**Goal** Give the owner and reviewers playable evidence and a scoped draft against main.

**Requirements** R3, R4, R5.

**Dependencies** U2.

**Files** `scripts/pawns_record.js`, `scripts/pawns-record.config.mjs`, `docs/reviews/batch6-scenes.md` and `docs/reviews/artifacts/batch6-videos/`.

**Approach** Follow the Batch 5 recorder, using legal gameplay and the production presenter. Record each faction in 360 × 800 portrait and 800 × 360 landscape. Review consecutive impact frames, including alignment with the actual defender. Run CE code review, address findings and rerun affected checks. Record review coverage and accessible evidence. Push the task branch and verify that the PR is a draft against main with only the intended changed files.

**Verification** Read back all four recordings and confirm that entry, contact, reaction and return are visible. Distinguish emulated Chromium evidence, CI and owner phone acceptance.

## Verification Contract

Before approval, check documentation, internal links, scope and still artwork. After approval, follow AGENTS.md for the dependency refresh, `npm run test`, `npm run typecheck`, `npm run lint`, `npm run build` and runtime verification through `npm run dev` or `npm run preview`. Build before Playwright and run the pawn scenarios plus existing capture and phone regressions in desktop, phone portrait and phone landscape. Use the saved Cloud Playwright wrapper where supported. Compare presentation and duration with `/?preview=fireworm` and Batch 5. Inspect clips and consecutive contact frames for orientation, motion continuity, readability and return. Record physical-phone acceptance separately.

## Definition of Done

- Review-stage completion requires two original faction studies, two annotated storyboards and a documented request for explicit approval.
- After approval, both pawn captures meet the art, timing and lifecycle requirements. Verification, review findings and recordings are linked in a draft PR. Remove abandoned experiments and keep the diff scoped to Batch 6.
