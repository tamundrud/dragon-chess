# O3 installation failure evidence

[Production tests](../../../e2e/offline.spec.js) use [a loopback server](../../../scripts/offline/o3-server.mjs) per browser context. They exercise the production worker, real Cache Storage and Web Locks. Server faults target a packaged battle illustration. Browser-side overrides simulate specific capability denials, low estimates, a failed write and tampering. These tests do not fill a physical disk or simulate Apple's storage partitioning.

## Attempts in order

1. The Cloud sandbox denied the Playwright server's loopback bind with `listen EPERM 127.0.0.1:4174`. No browser test ran. The retry used permission to bind loopback.
2. On release `0c649fb4fd5d0738ae9eebdc4b3f8c2a37e0f3ea641e374118ce870783e5dd94`, desktop Chromium passed seven tests and failed one in 3.1 minutes. A throwing `navigator.serviceWorker` getter raised an uncaught “Blocked” error. The menu failed to display “Offline unavailable” within 5 seconds. The effect subscribed outside its guarded inspection. The fix guards subscription and cleanup so the menu can report the failure. The test retains the original throwing getter and uncaught-error assertion.
3. Rebuilt for release `29c0e73486bffadd02b16219303f22845a167d05f96ed52704cf2e41022850ca`, added wrong MIME and marked-release fallback cases, and ran all five projects with Playwright 1.54.1, Chromium 154.0.8037.57 and one worker. Other browser activity overlapped this run. Treat Playwright durations as test wall time.

## Fault checks

- Stop the origin's battle responses after 5 and then 35 distinct files. Observe four outstanding requests and compare progress with the inventory byte sum of saved entries. Cancel first, then reload during the second attempt. Neither attempt writes a marker. Neither retry requests any previously saved battle file.
- Report 10 bytes free, then restore the quota estimate. Reject HTTP 404, 206 and 302, a one-byte truncation, same-length zero bytes and a dropped connection. Inject `QuotaExceededError` during a subsequent write. Check that invalid files and completion markers are absent before retrying successfully.
- Flip one bit during a cache write without changing headers. Readback must fail before marking the release. After successful retry, introduce same-size corruption and wrong MIME on another entry. Verify and repair must fetch just the two affected illustrations.
- Remove a marked resource and relaunch. Check the incomplete status, reject wrong network bytes for the missing file and accept matching network bytes. Resume preparation and check that only the missing illustration downloads.
- Hold a response in one tab and start preparation in another. Check lock contention, single downloads of battle files, preservation of other caches and successful reopening. Change the worker's embedded release ID and check the candidate becomes redundant. Substitute a stale completion marker and check that readiness is withheld.
- Throw on Cache Storage and service worker access separately. Both cases must report unavailability and leave New Game enabled. Deny persistence in an otherwise functional browser and check the warning, stored keys and offline reload. Count Web Crypto calls in the page to catch a repeat full scan on launch.

The second desktop run passed all eight cases, including the original blocked getter failure. Seven storage failure tests run only in the desktop project. All five projects exercise preparation and offline reload.

The full Cloud run on this second build finished with 12 passed and 28 intentional skips across the five projects. The desktop, both portrait widths and landscape screenshots showed the menu controls within the available area.

## Initial GitHub CI regression

[Run 52437648356](https://github.com/tamundrud/dragon-chess/actions/runs/52437648356) passed the checks job. All five browser jobs failed the same 17 existing scenarios even after retries. The desktop job passed 83 and skipped five. The 360, 390, landscape and tablet jobs passed 77, 76, 78 and 76 respectively. The aggregate gate failed as required.

First registration on menu entry claimed online sessions before the user opted in. Passing an intercepted request through the worker's fetch bypassed Playwright page routing. The tests could no longer withhold, abort or count selected network requests. Registration now starts only on Prepare offline. Already controlled launches still check the installed release. A regression assertion checks for no registration on a fresh menu. No prior tests, loading deadlines, workflow or retry settings were changed.

- e2e/audio.spec.js:162:1 › a late move sample stays silent while the move commits
- e2e/batch4.spec.js:90:1 › skip during a cold Batch 4 load completes once without late restart
- e2e/batch4.spec.js:118:1 › Batch 4 artwork starts loading while an optional Bishop defender is delayed
- e2e/batch4.spec.js:146:1 › required artwork failure cancels a pending optional defender load
- e2e/batch5.spec.js:129:1 › cold-load Skip does not restart after late artwork responses
- e2e/batch5.spec.js:162:1 › attacker artwork failure cancels pending Librarian defender load
- e2e/batch5.spec.js:197:1 › abort during cold artwork load leaves the next game playable
- e2e/bishops.spec.js:100:1 › skip during cold artwork loading completes once and late responses do not restart the scene
- e2e/bishops.spec.js:190:1 › a later Bishop scene does not wait for an abandoned download
- e2e/fireworm.spec.js:200:1 › cold artwork keeps gameplay unready until the attack presenter is available
- e2e/fireworm.spec.js:236:1 › leaving while art loads cannot attach a stale presenter to the next game
- e2e/knights.spec.js:108:1 › a failed One Eye sheet skips only its capture and leaves Windwalker playable
- e2e/mobile.spec.js:227:1 › paintings can fail to load without blocking play or short landscape settings
- e2e/pawns.spec.js:105:3 › cold pawn atlas loads leave the game playable after skip
- e2e/pawns.spec.js:105:3 › cold pawn atlas loads leave the game playable after fail
- e2e/pawns.spec.js:105:3 › cold pawn atlas loads leave the game playable after abort
- e2e/pawns.spec.js:175:1 › a pawn capture starts while optional bishop artwork is stalled
