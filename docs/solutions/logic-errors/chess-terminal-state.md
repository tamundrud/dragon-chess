---
module: ChessGameController
date: 2026-12-20
problem_type: logic_error
component: frontend
severity: high
symptoms:
  - Draw and disabled Undo followed by Black to move after e2–e4
root_cause: missing_validation
resolution_type: code_fix
tags: [chess.js, repetition, phaser]
---

# Phase 8B — Stop board input after game over

## Reproduction

On main at `698ee0f` (PR #26), play Nf3 Nf6 Ng1 Ng8 twice. White can play after the first cycle. The starting position occurs for the third time at ply eight. Dragon Chess declares Draw automatically and disables Undo.

With the application unchanged, the new controller test received a successful white pawn move with SAN `e4` where it expected null. The desktop Playwright Restart scenario expected Draw after the attempted move and received Black to move. Commit `265dd6f` preserves the tests before the fix. See the [original qualification](../../reviews/phase-8a-qualification.md).

## Cause and fix

A position can have legal moves even when chess.js reports a draw. The controller already reported game over to React, but move validation and direct commits relied on move legality and the temporary presentation lock. Phaser still accepted selection and could start feedback before a commit.

At `e41efe8`, ChessGameController checks chess.js isGameOver() before offering moves and again before direct commits. Validation and preparation use the same move list. PhaserGameManager applies the published result to board input at subscription and after each change. The temporary controller lock remains separate so Restart can reset a finished game. Undo stays disabled in the terminal UI. Controller history traversal and adjudication order are unchanged.

## Regression evidence

- `src/tests/terminal_state.test.ts` checks the result, FEN, turn, board, every identity, last move and listener silence. Undo traverses all eight recorded positions. The other four fixtures each enter game over by committing the final move.
- `src/tests/game_manager_lifecycle.test.ts` checks silent rejection through the real input controller and attack director with a mocked Phaser host. At halfmove 100, a rook capture would otherwise launch an attack and clear the draw. Checkmate, stalemate and insufficient material share the same checks.
- `e2e/terminal_state.spec.js` exercises mouse and emulated touch. Each recovery starts from a separate draw, verifies the blocked attempt and plays e4 successfully after recovery. The browser report includes a screenshot after rejection.

The independent local adversarial review found no gameplay defect. A separate simplification pass identified a redundant startup unlock and a manual square enumeration. Both were removed. Keep the existing readiness deadlines, including the default assertion for the second New Game load. Check the PR for final matrix results and artifacts.

Release remains on hold pending [requalification](../../TEST_PLAN.md), including Phase 8C and physical-device acceptance.
