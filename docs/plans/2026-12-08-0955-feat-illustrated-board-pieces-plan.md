---
title: Illustrated Board Pieces - Plan
type: feat
date: 2026-12-08
artifact_contract: ce-unified-plan/v1
product_contract_source: ce-plan-bootstrap
execution: code
---

# Illustrated Board Pieces - Plan

## Goal Capsule

**Objective.** A player can identify what each token does and which faction it belongs to at a glance on a phone, while recognizing the characters from their capture scenes.

**Means.** Portrait crops from the existing game art, paired with a familiar chess silhouette and a faction-shaped frame (KTD1).

**Authority and stop condition.** The approved roster and standard chess behavior govern the work. The owner reviews both phone mockups before any game implementation. Record the approved crops, shapes, palette and layout in this plan before beginning U1. The owner gives final device acceptance and controls merge and deployment.

---

## Product Contract

### Summary

Give both factions a complete illustrated starting board, with 18 distinct token designs across 32 pieces. The mockups use the same opening position, with White's e2 pawn selected and e3 and e4 marked as legal destinations. [360 × 800 portrait](../reviews/artifacts/illustrated-board-pieces/portrait.png) · [800 × 360 landscape](../reviews/artifacts/illustrated-board-pieces/landscape.png)

### Problem Frame

The current board uses lettered placeholders and does not show the character on each square. The same dragon species can fill different chess roles, and a human character can be a bishop or the Black Queen. Players need a clear chess role even before they recognize a character.

### Requirements

**Board readability**

- R1. Show the complete approved roster in its current starting positions. Reuse existing book-inspired character artwork for board portraits where it reads at phone size.
- R2. Preserve the visual hierarchy of chess role, faction, board feedback and then portrait detail. Distinguish factions through shape and lightness as well as hue. Keep portraits inside their squares and retain visible selection, legal targets, last move and check.
- R3. Obtain owner approval of both complete phone layouts before implementing changes to the game.

**Gameplay continuity**

- R4. Preserve current chess rules and controls, including standard promotion with consistent same-faction, same-class board art, Undo, Restart and castling.
- R5. Preserve every existing capture animation and route, its settings and lifecycle, and the committed chess result. Retain board and arena staging, rotation and resize, Normal/Fast/Instant, reduced motion, Skip and abort behavior.

### Acceptance Examples

- AE1. Covers R1–R3. On both mockups, count 64 squares and 32 starting pieces. Identify a rook, bishop and knight by their chess symbols before looking at the portrait. Find e3 and e4 as the available moves for the selected e2 pawn.
- AE2. Covers R1, R4 and R5. Move Fireworm from a1 and later capture with it. Its portrait follows it, its existing scene plays, and Undo restores both pieces with their original art.
- AE3. Covers R4 and R5. Promote a Black pawn to rook. It receives the Flamehuffer board portrait and keeps the baseline attack behavior for a promoted Black rook. The original a8 and h8 rook identities retain their respective capture scenes.

### Scope Boundaries

The proposal covers the board tokens, square styling and the placement and faction labels of existing game controls. Existing capture assets, presenters, chess rules, menus, settings, and promotion choices remain as shipped. Promotion controls retain their labels and current actions. Audio, new choreography, new casting and new game modes are outside this pass.

---

## Planning Contract

### Key Technical Decisions

- KTD1. **Pair portraits with chess silhouettes.** Use a cross-topped king, crowned queen, crenellated rook, mitred bishop, horse-head knight and round-headed pawn. Use outlined rounded amber frames for Hairy Hooligans and angular blue-green shields for Meatheads. Reuse the same role symbol across factions. Source portraits are cropped independently of attack assets. The mockups use a neutral checkerboard, a simple wood frame, and 41 px and 40 px cells respectively.
- KTD2. **Read persistent board identities.** The manager supplies square IDs from the controller with each committed board update. The renderer gets its role and faction directly from the chess piece. A compatible persistent ID selects a portrait. Missing or incompatible IDs use a same-faction, same-role display default. In particular, the current registry uses `rival_generic` for a Black rook when it has no compatible home-square assignment, including promotion. Resolve that case to Flamehuffer in the board catalog only, preserving the identity used by attack routing.
- KTD3. **Load compact, board-owned assets.** Bake portraits into a small transparent atlas with named frames, and use separate high-contrast role and faction cues. Keep the game playable with class/faction symbols if artwork is unavailable or slow. Keep the existing scene lifecycle and input mapping. Compare startup transfer and decoded footprint on the target phone against the baseline.
- KTD4. **Keep a single board geometry.** Use the same square centers for tokens, input and attack anchors. Fit the board and its existing controls within the short landscape viewport using side space. Preserve readable hit areas and check the responsive layout with system bars and the promotion and capture overlays.

### High-Level Technical Design

The following is directional. The renderer uses one committed state update and one geometry source.

```mermaid
flowchart LR
  C["Chess controller: board and persistent IDs"] --> M["Game manager: committed board update"]
  M --> B["BoardScene: square and token rendering"]
  T["Board-only portrait catalog"] --> B
  B --> A["Existing attack scene: live square centers"]
  B --> I["Existing input: same square geometry"]
```

### Roster and artwork sources

Paths below are relative to `public/art/`. Use a single warrior portrait eight times per faction. The knight crops use the first (ready) frame from `src/game/animation/knightAssets.ts`. The pawn crops use the top-left 512 px frame from each atlas. Review each crop at final display size.

| Role | Hairy Hooligans (White) | Meatheads (Black) |
| --- | --- | --- |
| King | e1 Stoick the Vast · `batch4/stoick-proud.webp` | e8 Mogadon the Meathead · `batch5/mogadon-ready.webp` |
| Queen | d1 Valhallarama · `batch5/valhallarama-ready.webp` | d8 Hairy Scary Librarian · `batch5/hairy_scary_librarian-ready.webp` |
| Bishop | c1 Hiccup · `bishops/hiccup-ready.webp` · f1 Toothless · `bishops/toothless-ready.webp` | c8 Thuggory · `bishops/thuggory-ready.webp` · f8 Killer · `bishops/killer-ready.webp` |
| Knight | b1 Windwalker · `knights/windwalker.png` · g1 One Eye · `knights/one_eye.png` | b8 Driller-Dragon · `knights/driller_dragon.png` · g8 Poisonous Piffleworm · `knights/poisonous_piffleworm.png` |
| Rook | a1 Fireworm · `fireworm/ready.png` · h1 Hookfang · `batch4/hookfang-ready.webp` | a8 Flamehuffer · `batch4/flamehuffer-ready.webp` · h8 Common or Garden Dragon · `batch4/common_or_garden-ready.webp` |
| Pawn | a2–h2 Hooligan warriors · `batch6/hooligan.webp` | a7–h7 Meathead warriors · `batch6/meathead.webp` |

For promotion, use Valhallarama, Fireworm, Hiccup and Windwalker for White, and the Librarian, Flamehuffer, Thuggory and Driller-Dragon for Black. Repeat appearances are expected. Preserve small, book-style Toothless and the rugged male Librarian. Keep Fireworm and Hookfang distinct through Fireworm's red wing and Hookfang's pale horns. Keep the Piffleworm's face and frill large enough to read beside the knight symbol. See [approved roster](../CHARACTER_ROSTER.md), [art direction](../ART_DIRECTION.md) and [asset manifest](../ASSET_MANIFEST.md).

### Assumptions to review

- The amber and blue-green frames, checker colors and positions of the existing controls are proposed. Review them at native phone scale before approving.
- The two images are static design composites. They establish target dimensions and visual hierarchy. App screenshots and physical-phone testing will establish input, resize, safe-area and overlay behavior.

---

## Implementation Units

### U1. Prepare the board portrait pack

- **Goal** Produce the 18 approved board designs using the pose sources above. Covers R1–R3.
- **Dependency** Owner approval of both views.
- **Files** Add `public/art/board-pieces/` and `src/game/characters/boardPieceArt.ts`. Document source frames, crops and provenance in `docs/ASSET_MANIFEST.md`. Add coverage in `src/tests/board_piece_art.test.ts`.
- **Approach** Export trimmed board thumbnails. Register one display entry per approved identity. Define a role/faction fallback that works even without the atlas. Keep source portraits and capture textures separate from the new atlas.
- **Test scenarios** The complete opening roster resolves to the expected 18 designs. Every faction and role pair has a fallback. Missing textures leave the correct silhouette and faction cue visible. Inspect both rooks and all four knights at 40 px, including grayscale.
- **Verification** Validate the atlas manifest and all frame bounds. Inspect each finished thumbnail in both board views.

### U2. Render the approved board through the existing game

- **Goal** Show the right token on each square throughout play and implement the approved phone layout. Covers R1–R5 and AE2–AE3. Depends on U1.
- **Files** `src/game/scenes/BoardScene.ts`, `src/game/PhaserGameManager.ts`, `src/ui/GameUI.tsx`, and `src/index.css` if shared responsive styles are needed. Extend `src/tests/piece_identity.test.ts` or `src/tests/board_piece_art.test.ts` for gaps and add `e2e/board_pieces.spec.js`.
- **Approach** Pass current presentation IDs through the existing board subscription. Keep role/faction authoritative and use the board-only fallback from KTD2. Preserve hit zones and capture anchors when resizing. Choose highlight depth and placement so outlines remain visible around occupied squares. Reuse existing control handlers and preserve `#phaser-container` and the pause, overlay, and promotion behavior expected by existing callers.
- **Test scenarios** Both orientations show correct starting tokens and reachable controls. Named portraits survive quiet moves, captures, castling, Undo and Restart. En passant removes the pawn from its actual square. For both factions, each promotion choice shows the correct role and faction, including the Black rook fallback. Capture-promotion cancellation leaves pieces and identities intact. Check, capture rings and selection stay readable over portraits and on both square colors.
- **Verification** Capture fresh opening and active-selection screenshots at 360 × 800, 390 × 844, 800 × 360 and desktop. Exercise blocked board-art loading, rotation during play and full-square taps.

### U3. Qualify the capture and chess regressions

- **Goal** Demonstrate that the new visuals preserve the current game and capture experience. Covers R4–R5. Depends on U2.
- **Files** Run `src/tests/chess_rules.test.ts`, `src/tests/game_manager_lifecycle.test.ts`, and existing presenter and identity tests. Run `e2e/game.spec.js`, `e2e/mobile.spec.js`, `e2e/attack_resize.spec.js` and the existing `e2e/` specs for Fireworm, knights, bishops, Batch 4, Batch 5 and pawns. Add focused checks to `e2e/board_pieces.spec.js` only for interactions the existing suites miss.
- **Approach** Compare representative captures against main. Check emergence and return against the live square centers, with the new board underneath the existing dimmer. Preserve presenter files, attack art, routing and lifecycle. Check existing image assertions for board background differences while preserving the actor and contact assertions.
- **Test scenarios** Compare final FEN, turn, move count and restored IDs after natural completion, Skip, Fast, Instant, reduced motion and variations of board/arena. Abort or leave during loading or a running capture and check zero commits and clean reentry. Rotate during emergence and return. Confirm en passant origins and capture promotion continue to resolve once.
- **Verification** Record fresh capture comparisons and all suite outcomes, then confirm readability and handling on a physical phone with the owner.

---

## Verification Contract

- **Before implementation** Verify the mockups show the same legal opening board and document owner approval for both orientations.
- **For application changes** Refresh Cloud dependencies with `dragon-chess-refresh-deps.sh` where available. Run `npm run test`, `npm run typecheck`, `npm run lint`, and `npm run build`. Verify the running production preview with the repository Playwright matrix, using the configured Cloud wrapper where available.
- **On a phone** At normal zoom, identify roles and factions before reading the character labels in this plan. Compare crowded ranks, targets, check and last move against both square colors. Try settings, promotion, Skip and rotation. Record visual acceptance and actual startup transfer with the captured results.

---

## Definition of Done

- The owner approves both layouts before any game code or runtime asset changes.
- All 32 starting tokens and eligible promotions show the correct role, faction and character art. Play remains possible if board portraits fail to load.
- The phone layouts, chess suite and capture comparisons pass, and the owner accepts the result on a physical phone. Remove trial runtime assets and code before delivery.
