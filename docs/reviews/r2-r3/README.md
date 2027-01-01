# R2 and R3 owner acceptance

The owner accepted the following changes in [PR #38](https://github.com/tamundrud/dragon-chess/pull/38) at game revision `a34eba1`.

- **R2** [Illustrated defenders and Mogadon’s corrected slip and impact](../r2/README.md).
- **R3** The full-screen [Hairy Hooligans](../r3/Hooligans.mp4) and [Meatheads](../r3/Meatheads.mp4) coronations, including the artwork, character acting, choreography and original audio. These replace the earlier banners.

Both GitHub Actions runs for that revision passed checks, all five browser profiles and the aggregate test. The [replay walkthrough](../r3/README.md) describes the preview clips, which use a controlled clock and separately mixed sound. Release remains on hold. No deployment, hosting change or O4 work is authorized.

## Private distribution checkpoint

Keep these checks open until someone tests the intended build on physical Android and Apple devices. Record the commit, device, OS, browser or installed mode, audio output, result and any reproducible issues for each run.

- [ ] Install, prepare offline, quit, disconnect and relaunch. Repeat a capture and both wins offline. Interrupt preparation and check recovery. Verify Apple standalone storage separately from Safari.
- [ ] Inspect defender and battle-label readability in portrait and landscape, especially small phones. Rotate during the celebration. Check safe areas, touch Skip for capture and victory separately, Play Again and Main Menu.
- [ ] Check reduced motion, mute and screen-reader announcements. Confirm a draw stays neutral and the board stays locked after the result.
- [ ] Listen live on device speakers at Normal and Fast speeds. Check Mogadon’s slip and impact, the transition from mate to each fanfare, crown and character cues, volume balance, latency, clipping and dropouts.
- [ ] Skip early, background and resume, replay and return to the menu. Listen for late, doubled or lingering sounds. Confirm static modes stay free of fanfare.

## Integration history

The integration branch contains the original heads of [#36](https://github.com/tamundrud/dragon-chess/pull/36) and [#37](https://github.com/tamundrud/dragon-chess/pull/37) on main d1be3a8. [Plan](../../plans/r2-r3-owner-test.md) · [Independent local review](independent.md) · [Original R2 comparisons and motion clips](../r2/README.md).

## Linux

Use a fresh directory with Git, Node 24, npm 11 and GitHub read access. The browser install may ask for sudo to install Linux packages.

```bash
git clone --single-branch --branch codex/r2-r3-owner-test https://github.com/tamundrud/dragon-chess.git dragon-chess-owner
cd dragon-chess-owner
git rev-parse HEAD
npm ci --include=dev
npm run test
npm run typecheck
npm run lint
npm run build
npm run test:e2e:install
npm run test:e2e -- --workers=1 --project=chromium -g 'capture mate|checkmate supersedes|prepare in this browser|threefold draw rejects e4|Valhallarama captures the illustrated|mogadon capture|Skip stops Fireworm'
npm run test:e2e -- --workers=1 --project=phone-360-portrait --project=phone-landscape -g 'capture mate celebrates once after Skip|prepare in this browser|Valhallarama captures the illustrated'
npm run preview -- --host 127.0.0.1 --port 4173 --strictPort
```

Open http://127.0.0.1:4173/ in a fresh browser profile. Stop preview with Ctrl+C. For the complete browser suite run `npm run test:e2e` with preview stopped.

## Original banner walkthrough (historical)

Use the [current victory walkthrough](../r3/README.md) for the accepted sequences.

- Play e2–e4, e7–e5, f1–c4, b8–c6, d1–h5, g8–f6, h5×f7. Watch the defender, impact and return. The Hairy Hooligans should celebrate once after the capture. Repeat with Skip. Listen for the result cue and check for late attack sounds. Restart during the banner.
- Play f2–f3, e7–e5, g2–g4, d8–h4. Check the Meatheads banner and sound. Try Fast and Reduced Motion. Turning motion back on during the result should not replay it. Undo is disabled after game over.
- Repeat g1–f3, g8–f6, f3–g1, f6–g8 twice. Expect neutral scales and a persistent draw. Return to menu and start again.
- For Mogadon play e2–e4, d7–d5, e4×d5, e8–d7, a2–a3, d7–d6, a3–a4, d6×d5. Check that the slip precedes the bump and the sound matches. Try Undo and replay in both board and arena views.
- From the menu prepare offline, wait for Ready offline, then set Chromium DevTools Network to Offline. Reload normally in the same tab and repeat a capture and mate. Restore Online afterwards.

## Historical screenshots before the R3 redesign

| View | Evidence |
| --- | --- |
| Checkmate | [Hairy Hooligans](hooligans-desktop.jpg) · [Meatheads entering](meatheads-desktop.jpg) · [Portrait](hooligans-portrait.jpg) · [Landscape](hooligans-landscape.jpg) |
| Draw | [Threefold repetition after attempted e4](draw-after-e4-attempt-desktop.jpg) |
| Illustrated Librarian | [Desktop](valhallarama-librarian-desktop.jpg) · [Portrait](valhallarama-librarian-portrait.jpg) · [Landscape](valhallarama-librarian-landscape.jpg) |
| Offline | [Ready on phone](offline-ready-portrait.jpg) · [Desktop capture after offline reload](offline-garden-desktop.jpg) |

These are compressed Playwright captures. The Hooligans frame samples the CSS animation at 1150 ms. The Meatheads frame catches the entrance before the crown settles. Both banners fit. The illustrated defenders are visible. Small battle labels remain difficult to read over the board on phones, particularly in landscape. Check this on a real device.

## Verification at 07ba8c8

Node 24, npm 11, Cloud wrapper with system Chromium, one worker. Typecheck, lint, 419 Vitest tests in 28 files, production build and independent package verification passed. Inventory 9d682316a5ddec71ae8879cfcf16fcb8e2f73dbec3642be24f6c8034a9505b9e includes 102 resources with no changes to O1 gameplay assets.

15 distinct browser cases passed. Eight desktop passes, six phone passes and three additional desktop passes including two reruns with stricter capture assertions. The final tests require impact on normal playback and idle after 32 ms on Skip. Web Audio source events verified single mate and victory starts, Restart cancellation and attack Skip with ambience continuing. Offline preparation and reload passed in all three layouts. Desktop also fetched the optional defender via service worker and finished the capture offline.

At that earlier revision, coverage was targeted only. No cross-model review, listening test, physical device validation or owner acceptance. The original owner intent available in the roadmap is an original victory celebration. The crown, faction colors and timing are proposals for owner review. No new sound or game state was introduced.
