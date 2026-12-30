# O3 offline gameplay protocol

Run `npm run build` from a clean checkout with the project dependencies, then
`node scripts/offline/o3.mjs "$(mktemp -d)/run.json"`. The harness requires a new
file per attempt. It uses system Chromium at `/usr/bin/chromium`. Set
`CHROMIUM` to another Chromium executable if needed. Run without competing
browser workloads. The command exits nonzero on failure and records the
exception alongside measurements collected so far.

- The loopback server serves only the built package and disables HTTP caching.
  A fresh persistent Chromium profile opens the menu, taps Prepare offline,
  waits for Ready offline, changes effects volume from 80% to 60% and closes.
  Install time includes the tap and visible readiness check. CDP
  `Storage.getUsageAndQuota` reports Chromium's usage by category before
  and after preparation. It excludes data outside the origin's accounting.
- The server stops. Node must receive ECONNREFUSED. A new Chromium process
  opens the same profile offline. Menu and readiness times start at navigation,
  excluding process launch. The observer rejects failed requests, HTTP responses
  outside worker control, worker network requests and page errors. Local blob
  and data URLs need no fetch from a server.
- The first pawn capture uses this restarted page. Each later trial starts
  on another page in the same context. Each opens Settings, checks the volume
  and chooses board or arena. Real touch input drives each line. The O1
  observer uses policy A with production clocks. Every ply must match chess.js
  through both controller FEN and the turn-banner observer. The frame probe
  requires the intended pair and any cove in the same visible render list.
  The ninth game taps Skip before impact, verifies the capture, restarts to
  opening FEN and returns to the menu.
- Board and first move timings start at New Game. Pair, Skip and idle timings
  start at the destination tap. Heap is a post-capture CDP snapshot. Texture
  bytes estimate RGBA source dimensions times four. Neither measures peak
  memory or GPU residency. Submitted frames and audio decodes cannot establish
  visual quality or audible output on a physical device.
- After gameplay the harness compares the offline descriptor to the build,
  fetches every entry, checks length and SHA-256, and decodes every MP3 with
  positive duration. This audit cannot warm the measured captures.
- A second clean profile uses another live loopback server. It holds preparation
  requests after 12 and then 77 distinct inventory responses. Chromium closes
  entirely at each checkpoint. The next launch must resume with no requests
  for previously delivered files during preparation. The test compares cache
  keys with delivered URLs and requires the marker only at completion.

The [first isolated interruption smoke](interruption-smoke.json) omitted
`hasTouch` from the ad hoc launch options, so Playwright rejected the first
tap. The [retry](interruption-retry.json) enabled touch as in the full harness.
The retry exposed a second harness issue. In this Playwright version,
`waitForFunction` treats the Promise returned by an async predicate as
truthy immediately. The assertion ran with zero files delivered. The harness
now polls the resolved key count with `expect.poll`.

The [default renderer trial](build2.json) and [Canvas retry](build2-canvas.json)
used the initial restarted browser tab. Both showed the two expected pawn
textures, with an approximately one-second delay from tap to the next
submitted frame. Neither committed within the 30-second harness wait.
The harness now creates a new foreground tab, calls `bringToFront()` and
asserts visibility and focus for every scenario. This matches the intent of
a foreground game and leaves Phaser's clocks and deadlines unchanged.
Use `CANVAS=1` to repeat the O1 Canvas control with WebGL disabled.

The [foreground Canvas attempt](build2-front.json) completed the eight
openings. In the separate Skip game the controller reached the expected
capture FEN, but the historical observer never marked completion. It
recognizes exactly two canvas taps per ply. Skip is a seventh tap. For this
extra game the harness now checks the final FEN, idle state, Black to move
banner, successful commit count, unlocked input and absence of impact
directly. No change to the historical probe or game was needed.

The [foreground Canvas retry](build2-retry.json) passed with the original
game code and deadlines, including full closure at 12 and 77 entries and
zero repeated delivered files. Across the restarted game, menu and audit
there were 422 responses from the production worker and no errors. Both
foreground Canvas attempts shared the Cloud machine with browser regressions.
These times describe those runs only.

The [foreground WebGL rerun](default.json) on the same second build also passed all eight openings, Skip and the two full preparation interruptions. Some captures overlapped typechecking and unit tests. Tap to idle reached 26.8 seconds on the Windwalker line. Treat these software-rendering results as a performance warning. The original O1 clock and loading deadlines still apply.

The [GitHub failures](../failures.md) required changing first registration to an explicit action. This changed the JavaScript hash and release identifier. The final run uses the updated production build with no competing local test workloads and the browser's default renderer.
