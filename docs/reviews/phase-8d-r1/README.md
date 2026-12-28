# R1 — Visibility listener lifecycle

[Plan](../../plans/phase-8d-r1.md) · [Per-cycle counts](counts.csv) · [Chromium event trace](chromium-events.txt)

## Cause

The shell has one legitimate document listener. GameShell starts AudioController once and its effect cleanup releases that subscription. A New Game mounts GameUI, which creates PhaserGameManager and a new Phaser game. Restart resets the chess controller in place. Back calls manager.destroy and React cleanup calls it again. The manager already guards against repeated destruction.

In Phaser 3.90.0, `src/core/Game.js` goes from texturesReady through READY to the protected start method. After starting its loop, it calls `src/core/VisibilityHandler.js`. This registers a local onChange callback on document and assigns window.onblur and window.onfocus. The callback closes over the game event emitter. No disposer or callback identity is returned. Turning off autoFocus only suppresses window.focus().

Phaser destroy(true) requests destruction. The next frame runs runDestroy, which destroys scenes, emits DESTROY, clears the emitter and destroys the renderer and loop. Removing emitter subscribers cannot unregister the document callback. The callback remains reachable even after its emitter has been emptied. This explains the earlier listener growth without requiring a retained scene or game manager. Reassigning the two window handler properties also risks displacing other owners.

## Correction

Both the regular game and standalone Fireworm preview now use [VisibilityGame](../../../src/game/VisibilityGame.ts). Phaser has no separate visibility opt-out. The subclass mirrors the protected start sequence through postBoot and loop startup, then supplies the four DOM-to-core event bindings. It keeps the same autofocus behavior and inherited Phaser handlers. Other Phaser subscribers, including sound, still receive hidden, visible, blur and focus events. Loop pause, resume, delta reset, scene readiness, loading, animation and game logic stay with Phaser.

A fresh AbortController owns exactly this game's three DOM registrations. Aborting on destroy retires them immediately, even if another game starts before the old frame runs. The superclass still performs normal deferred shutdown. If teardown precedes texture readiness, the loop must still start to dispose of the pending game. An already-aborted instance skips registration and autofocus. No global listener sweep, DOM interception or Phaser dependency edit is involved.

## Before and after

The [test-only baseline](https://github.com/tamundrud/dragon-chess/actions/runs/52171396566/job/161327809571) at 504d9f5 uses the production application from 8798dbe. All three CI attempts produced identical 20-cycle counts and failed the first menu assertion. The initial Cloud browser session disconnected before the local report could be recovered. The retained baseline is from Actions. The correction is at 088521b. The final regression additionally waits for the shell effect before taking its initial measurement.

| Document listeners | Before | After |
|---|---:|---:|
| Initial menu | 1 | 1 |
| Game 1 and Restart | 2 | 2 |
| Game 10 and Restart | 11 | 2 |
| Game 20 and Restart | 21 | 2 |
| Menu after game 20 | 21 | 1 |

The browser test counts actual document registrations via CDP on a single page. Each cycle starts a game, waits for readiness, restarts, returns to the menu and allows two animation frames for cleanup. It collects every row before checking the counts. Unit tests keep the old emitter alive, exercise overlapping owners and confirm exactly one callback per transition on the current owner, none on the destroyed one. They also cover destruction before startup.

## Backgrounding and audio

The Playwright audio regression simulates the hidden property and visibility event in an isolated test page because Playwright forces page focus. It observes actual decoded loop starts and stops through the existing audio helper. The game hearth stops and returns once per transition. After Menu, harbor ambience returns and hearth stays off.

The supplemental trace used a separate headless Chromium 154.0.8037.57 process against the production preview with ambience enabled. A trusted click started a game. The observer recorded document and window events, Phaser events and looped Web Audio source calls. Each pair in the trace contains an event and the current document.hidden value. CDP Page.setWebLifecycleState frozen then active alone left this headless document hidden. The completed probe brought the page to front and enabled focus emulation when still hidden, disabling it before the next freeze. This generated browser visibility events. Each of two game transitions showed one pause, resume, hidden, visible, blur and focus, with one loop stop and start. Following destruction a third transition showed only browser and menu audio activity. The application stops voices while hidden and resynchronizes allowed loops on return. It does not force a suspended audio device to resume without a permitted gesture.

## Verification and maintenance

Run from the repository root after dependency setup per AGENTS.md.

```sh
npm run test
npm run typecheck
npm run lint
npm run build
npx playwright test --config=/workspace/dragon-chess-playwright.config.mjs --project=chromium --workers=1 e2e/visibility.spec.js e2e/audio.spec.js -g 'visibility listeners|backgrounding'
```

Outside Cloud omit the wrapper argument and install the repository browser first. To reproduce the failure, run the visibility spec at the test-only commit. The suite prints and attaches the complete counts. The GitHub workflow runs the unchanged five-project matrix with its original retry and fail-on-flaky policy.

Two independent same-model reviews identified a race between menu rendering and the passive audio effect. The regression now waits for exactly one shell listener before sampling and preserves all per-cycle assertions. No separate cross-model reviewer ran. Local verification passed both targeted Chromium regressions and included 372 Vitest tests, typecheck, lint and the production build with its existing chunk-size warning. Tailwind generated an additional unused blur utility from the event name. No UI styling or artwork was edited.

Recheck the small start override against Phaser core on upgrades. The supported browsers need standard Page Visibility and AbortSignal listener options. Real mobile OS process suspension, hardware audio and physical-device acceptance remain open. R1 has no offline installation, release or deployment changes.
