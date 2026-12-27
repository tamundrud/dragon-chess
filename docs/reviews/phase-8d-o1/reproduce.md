# Reproducing O1

Use a clean Linux checkout of this branch with Node 24.19.0, npm 11, system Chromium 154.0.8037.57 at `/usr/bin/chromium`, and Git. In Cloud use the repository dependency helper in place of npm ci. Run from the repository root. Keep the fresh worktree and outputs **outside** the application checkout to avoid adding Tailwind scan inputs. Do not point the runner at an untrusted checkout. It imports that checkout's browser probe.

```bash
set -eu
npm ci --include=dev
fixture=c05bc8e48d49b0cd7068221162492b86dd372f5b
git fetch origin refs/pull/31/head
git cat-file -e "$fixture^{commit}"
out=$(mktemp -d)
git worktree add --detach "$out/game" "$fixture"
ln -s "$PWD/node_modules" "$out/game/node_modules"
(cd "$out/game" && npm run build)
node scripts/offline/run.mjs "$out/game" "$out/primary" 5 A
subset=pawn,oneEye,rooksArena
node scripts/offline/run.mjs "$out/game" "$out/controls" 2 A,light "$subset"
CANVAS=1 node scripts/offline/run.mjs "$out/game" "$out/canvas" 1 A "$subset"
DPR=1 node scripts/offline/run.mjs "$out/game" "$out/dpr" 1 A "$subset"
node scripts/offline/run.mjs "$out/game" "$out/scheduling" 1 B,C
node scripts/offline/run.mjs "$out/game" "$out/steady" 1 steady "$subset"
```

Each command requires a new output directory. Keep any failure and run subsequent commands separately if the shell stops. A generated temporary Chromium profile under `/tmp/dragon-profile-*` stays outside Git. Use one browser run at a time. No external server, deployment, account, Vite development service, CPU emulation, tracing, screenshot polling or Playwright clock substitution is involved.

For a retained run or your own output, run the following. Each metric is **median, nearest-rank p95, maximum** in that order, with milliseconds except counts and bytes. With five trials p95 equals the maximum. Inspect failures and denominators before using the summaries. The report returns nonzero on missing, duplicate, interrupted or failed attempts. Run it on `pilot` to see the preserved failure.

```bash
base=docs/reviews/phase-8d-o1  # or base="$out"
for run in primary controls canvas dpr scheduling steady; do
  node scripts/offline/report.mjs "$base/$run" >"/tmp/o1-$run.json"
done
```

## Protocol and evidence

- Each run records configuration and script hashes (run, fixture, observe, then the separate pinned probe), selected cases, versions, Git revisions and CPU quota. The full sorted URL and digest set must match the independently checked build. The saved [inventory](inventory.json) is shared across byte-identical runs. Each entry includes the encoded size and a gzip level 9 estimate for text. Recompute the historical estimate by summing `gzipSync(readFileSync(root+'/dist'+url),{level:6}).length` for HTML, CSS, JS and JSON and the original lengths for everything else.
- A fresh persistent context loads only a temporary registration page and cache-only worker over loopback. The server marks responses no-store. Cache.addAll populates the selected resources. The runner closes Chromium, stops the server, requires connection refusal, restarts the same profile and sets the network offline before visiting root. The first visible New Game time is relative to navigation and precedes the exhaustive audit. It excludes process startup. The audit checks control, offline state and a persisted nondefault effects volume, fetches and hashes every response, decodes all MP3s and reads all bitmap dimensions. Its page then closes. This warms browser state before subsequent fresh game pages. The settings override selects the presentation before each page loads. It preserves the volume key.
- Each fresh page uses real touchscreen events. Compare controller FEN at every ply with chess.js. The full observer also checks the historical probe's independent banner-based FENs, all successful commit returns, simultaneous visible image keys and arena background where required. No added time between moves beyond verification. The shared defender key is intentional where listed. The submitted-frame check uses bounds, parent opacity and camera render list. It cannot prove unoccluded physical pixels, continuity through every pose, actual sound output or child acceptance.
- Each JSONL row preserves the trial index (zero based), positions, errors, CDP heap snapshot, cgroup counters and observations. Browser timestamps use performance.now() from that page's time origin except Date.now() wall endpoints. Values rounded to 0.01 ms. New Game anchors readiness and first move. Capture destination pointerdown anchors feedback, interactive Skip, actor, pair, impact, both input unlocks, commit and idle. Preparation spans ensureReady through its callback. Texture addition timestamps may precede the tap due to warming. Presenter entry through its completion callback measures playback including presenter cleanup. Commit uses the successful controller return. Input restoration observes both setter returns, not a physical follow-up tap. React latency measures commit to the historical observer's idle and final turn observation.
- Frame tuples are PRE_STEP timestamp, raw RAF delta, processed delta, post-smoothing cooldown count, combined Phaser/document focus and visibility, and scene time scale. The first interval may straddle presenter entry. The last update can overshoot its timer. Frame pacing uses elapsed PRE_STEP intervals from presenter entry. Raw frames above 50 ms and above Phaser's 200 ms threshold are counted separately. Texture estimates count source dimensions times four. Heap, texture bytes and cache usage measure different things. CPU counters cover all cgroup work during each page, including setup and possible contention.
- A uses the draft unchanged. Light uses A without the historical probe, frame sampling or gameplay hooks. It timestamps the same tap and observes the UI's active-to-idle transition. Conditions reverse order in the second paired trial. Steady waits for natural cooldown expiry before the opening. B suppresses both warming calls. C suppresses moved-piece and post-commit warming while allowing the selected capture's existing bounded group. These page-local replacements leave legal scans and request priorities in place. They do not measure removing that code. Canvas disables WebGL. DPR changes the emulated device scale only.
- The pilot ran at 8469904 alongside a competing Playwright session. Two successful browser-local blob responses were misclassified as worker bypasses. Kept as failed, excluded from primary results. Primary ran at 8904699 with that check corrected. Later review added the full digest pin, setup error checks, a start journal, teardown safeguards and the steady control. All archived results are rechecked against the pin. For exact historical implementation use the harness SHA in each config in a separate checkout. No change to the game's approved timing, assets or input logic was made.

## Bundle comparison

Repeat the worktree and npm build steps with the matched `22a073d4a027979b6d45d2858c7cb97e5a92f759` checkout in another directory. This reproduced SHA-256 `e03bf358d656dac0f02ef9661e6caa08c84dba574fb62691c40440f12cf4f0a7` for the historical entry. The full c05bc8e build reproduced `f8c4215fda5aadf6fc92fbccf4a37ac054320c74f76e51a6468022fb681c9273`. Both JS files are 1,848,898 bytes. Compare JS and HTML after replacing the eight-character hashes in generated index and FirewormPreview filenames. Both match. The newer stylesheet has one extra 28-byte absolute-position utility (24,683 vs 24,655 bytes). Identical source and public trees with different non-application scan inputs explain why a full checkout matters for Tailwind. The handoff's 274-byte difference involved a different reduced-input build, which was unavailable here.
