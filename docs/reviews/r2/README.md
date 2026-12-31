# R2 defender audit

Base `d1be3a8` (PR #35). Owner accepted the defenders and Mogadon’s corrected charge in [PR #38](../r2-r3/README.md). Release remains on hold.
## Visual evidence

[Defenders before and after](defenders.jpg) · [Mogadon before and after](mogadon.jpg)

[Board contact sheet](board.jpg) · [Arena contact sheet](arena.jpg)

[Mogadon portrait](portrait.mp4) · [Mogadon landscape](landscape.mp4)


## Coverage matrix

Each cell names the actual artwork source expected for both board and arena. Each row represents one defender for each side. White attacks the dark member and black attacks the light member. Fireworm attacks only dark defenders. Kings can attack but cannot be captured. The [matrix test](../../../src/tests/defender_matrix.test.ts) checks 18 attackers × 8 opposing identities × 2 presentations. It tests presentation contexts independently of square geometry. Promotions reuse registered identities.

| Light / dark defender | Pawn | Knight | Bishop | Fireworm | Other rooks / Stoick | Queens / Mogadon |
|---|---|---|---|---|---|---|
| Hooligan / Meathead | Pawn atlas | Boot pawn | Boot pawn | Raider | Boot pawn | Boot pawn |
| Windwalker / Driller Dragon | Knight | Knight | Knight | Knight | Knight | Knight |
| One Eye / Poisonous Piffleworm | Knight | Knight | Knight | Knight | Knight | Knight |
| Hiccup / Thuggory | Bishop | Bishop | Bishop | Bishop | Bishop | Bishop |
| Toothless / Killer | Bishop | Bishop | Bishop | Bishop | Bishop | Bishop |
| Fireworm / Flamehuffer | Boot rook | Boot rook | Boot rook | Flamehuffer | Boot rook | Boot rook |
| Hookfang / Common or Garden Dragon | Batch 4 | Batch 4 | Batch 4 | Batch 4 | Batch 4 | Batch 4 |
| Valhallarama / Hairy Scary Librarian | Batch 5 | Batch 5 | Batch 5 | Batch 5 | Batch 5 | Batch 5 |

Boot pawn uses knight-hooligan or the defender frame of fireworm-raider. Boot rook uses fireworm-ready or flamehuffer. Knights use frame 0 of their boot sheets. Bishops and batches 4 and 5 use optional ready images. Both presentations share the same staged artwork. Arena adds the cove. Legacy procedural Fire Dragon and generic placeholders have no assigned starting attackers.

## Diagnosis and checks

The pawn path alone requested the two Batch 4 rook poses. Other presenters could not select them even from a warm cache. Asset planning now asks the shared resolver for intended art, and presenters ask it again using installed textures. The coordinator still validates eager dependencies, cancels subscribers independently and lets optional images fail. The pawn deadline stays at 1 second and the normal image timeout at 15 seconds.

At alpha above 40/255, Killer occupies x=61…1503 and y=8…1016 of 1536 × 1024. The silhouette covers about 51% of the canvas by integrated alpha, close to Garden (51%) and Hookfang (57%). Trimming would gain little. The old 215-wide bishop box rendered about 202 × 141 visible units. A 300 × 200 box yields about 282 × 197 while preserving aspect. The staged center is capped at x=565 to leave room for recoil and rotation. Pawn attacks use the same 200-unit height with their existing gentler recoil and silhouette contact calculation.

Mogadon's file named proud contains the slip. The slide starts at 1200 ms and carries him into the 1700 ms shield sound and recoil. Recovery starts at 2350 ms and the upright pose returns at 3000 ms. Times are at normal speed. No artwork changed.

### Capture method

System Chromium ran the production game with WebGL disabled to read the Phaser canvas consistently. Both versions use the same legal moves and normal speed. Contact sheets crop the same 340 × 396 region of a 680 × 720 game canvas at a 1024 × 900 viewport, about 640 ms after the capture move. Each row pairs corresponding pieces at their actual stage sizes. The queen always attacks. Earlier captures are skipped after sampling.

| Targets | Moves in coordinate notation |
|---|---|
| h8, g8, f8 | e2e4 h7h6 d1h5 b7b6 h5h6 c7c6 h6h8 b6b5 h8g8 b5b4 g8f8 |
| a8, b8, c8 | c2c3 a7a6 d1a4 h7h6 a4a6 g7g6 a6a8 h6h5 a8b8 h5h4 b8c8 |
| Queen | e2e4 e7e5 d1h5 d8h4 h5h4 |
| Pawn | e2e4 d7d5 d1h5 a7a6 h5d5 |

For the white defenders, play g2g3 first (b2b3 for the a-file line) and reflect every rank in the sequence, replacing each rank n with 9 − n.

Mogadon captures with e2e4 d7d5 e4d5 e8d7 a2a3 d7d6 a3a4 d6d5. The comparison samples elapsed browser clock time after selecting d5, with asset loading allowed to settle while the clock was paused. The silent MP4s use full browser frames every 40 ms of simulation time at 390 × 844 in arena and 844 × 390 on board. These recordings show movement and staging. They do not test device performance or sound.

### Independent review

Focused Compound Engineering review and a second local adversarial review caught two issues in the first draft. The wide dragon recoil could clip portrait edges and Mogadon could reach his opponent before slipping. The revised stage clamp includes rotation and tween overshoot. The revised charge and slide use a 270-unit actor with a shorter approach for Hookfang and longer contact travel for narrow bishops. The reviewer checked alpha overlap at contact against all eight light defenders. No cross-model CLI was available.
