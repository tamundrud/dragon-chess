# Batch 6 barbarian pawn captures

Both sides now have a short illustrated capture on the dimmed live board. All eight Hairy Hooligan pawns use the shield skid. All eight Meathead pawns use the padded shoulder bump. The Normal timelines run for 1.9 and 2.0 seconds respectively, after artwork is ready. Both combatants face each other from entry through contact. The captured opponent fades as the winner returns to the destination. The Meathead flips the visor back up and pumps a fist during the fade.

## Recordings

These stepped-clock recordings show legal captures through the production Phaser presenter at 15 fps in emulated Chromium phone viewports.

| Capture | 360 × 800 portrait | 800 × 360 landscape | Consecutive portrait contact frames |
| --- | --- | --- | --- |
| Hairy Hooligan | [Video](artifacts/batch6-videos/phone-360-portrait-hooligan.mp4) | [Video](artifacts/batch6-videos/phone-landscape-hooligan.mp4) | [1](artifacts/batch6-videos/phone-360-portrait-hooligan-contact-1.png) · [2](artifacts/batch6-videos/phone-360-portrait-hooligan-contact-2.png) · [3](artifacts/batch6-videos/phone-360-portrait-hooligan-contact-3.png) |
| Meathead | [Video](artifacts/batch6-videos/phone-360-portrait-meathead.mp4) | [Video](artifacts/batch6-videos/phone-landscape-meathead.mp4) | [1](artifacts/batch6-videos/phone-360-portrait-meathead-contact-1.png) · [2](artifacts/batch6-videos/phone-360-portrait-meathead-contact-2.png) · [3](artifacts/batch6-videos/phone-360-portrait-meathead-contact-3.png) |

Inspection showed the Hooligan shield overlapping the Meathead's guard side, the Meathead shoulder pad meeting the Hooligan shield, and a readable finish for both factions. Owner acceptance of production motion and physical-device performance remain open. The [artwork approval](batch6-artwork-gate.md) covers the concepts and storyboards. A [portrait frame against the Common or Garden Dragon](artifacts/batch6-videos/phone-360-portrait-hooligan-rook-contact.png) also shows contact against an illustrated rook.

## Verification

- The pawn browser suite passed all 33 cases across desktop Chromium and the two phone viewports. It exercised legal captures, rotation, Skip, Undo, Fast, reduced motion, Instant, animation off, late/error/abandoned artwork, a stalled optional defender, and an illustrated rook defender.
- Manager and scene tests exercise both colors of en passant and capture-promotion. They check that the defender's origin differs from the destination on en passant, that the promotion choice precedes the scene, and that the board outcome and Undo remain engine-owned.
- The production build passed with Vite's existing large-chunk warning. Playwright served the production build through Vite preview.

## Review follow-up

The CE reviewers examined the implementation candidate against the Batch 6 plan. The follow-up preserves faction attack selection through the character registry, bounds optional defender loading, uses available illustrated rook defenders, mirrors the foreground for leftward captures, and stops the approach tween at impact. Tests distinguish an immediate required-art failure from a load timeout and check the en passant origin at the scene boundary.

The [CE review receipt](artifacts/batch6-ce/review.json) records seven validated findings on the original candidate. All seven were addressed in the follow-up above. A different-provider reviewer was unavailable, so the adversarial reviewer ran in this environment.
