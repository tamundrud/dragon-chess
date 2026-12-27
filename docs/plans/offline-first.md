# Dragon Chess — Offline-first engineering plan

**Product decision:** Option B approved<br>
**Engineering recommendation:** Install the complete game once, then load illustrations into Phaser as needed from local storage.<br>
**Release status:** HOLD<br>
**PR #31:** Preserve as an open draft and investigation record.

## 1. Executive recommendation

Dragon Chess should become a self-contained, installable Progressive Web App with a complete, verified offline installation.

The investigation supports this direction. The entire current production game fits into approximately **32.1 MB of compressed downloads**, including every gameplay illustration and audio file.

That is a reasonable one-time download for a family game. It removes the network bandwidth constraint that prevented PR #31 from delivering reliable illustrated captures.

An isolated experiment also demonstrated successful offline captures after a Chromium restart, including the three artwork scenarios that caused the most concern in PR #31.

| Decision | Recommendation |
|---|---|
| Application architecture | Retain React, Phaser, chess.js and Vite |
| Installation | Web application manifest and standalone display |
| Offline storage | Cache Storage |
| Resource management | Generated, versioned production inventory |
| Service worker | Small custom service worker |
| Texture management | Existing scene-owned asset coordinator |
| Installation strategy | Complete foreground download with verification |
| Capture strategy | Local, demand-driven decoding |
| Updates | Staged, verified and reversible |
| Hosting | Dedicated static HTTPS origin |
| PR #31 | Supersede with smaller, independently reviewed changes |
| Release | Remains blocked pending qualification and owner approval |

No backend, database, native wrapper, account system or gameplay authentication is required.

## 2. Investigation basis and evidence

The review used the verified remote revisions.

| Reference | Commit |
|---|---|
| Current `main` | `a1f6340` |
| [Draft PR #31](https://github.com/tamundrud/dragon-chess/pull/31) | `c05bc8e` |
| Original matched performance candidate | `22a073d` |
| Supplemental performance candidate | `8e2a10e` |

The draft's production source and public asset trees match the recorded performance candidates.

The local checkout was older than the remote investigation. I obtained the draft's Git objects and built its contents in isolated, ignored build directories without changing the checked-out branch.

The review included Compound Engineering planning, same-model architectural review, independent resource inventory review and browser documentation research. An independent cross-model review was unavailable. The full file-based Compound Engineering workflow remains incomplete because this is a planning-only session.

### Historical results remain unchanged

PR #31 demonstrated substantial startup improvements.

| Measurement | Main | PR #31 |
|---|---:|---:|
| Local startup median | 1,692 ms | 561 ms |
| 8 Mbps startup median | 21,204 ms | 4,583 ms |
| 4 Mbps startup median | 40,266 ms | 7,506 ms |
| Initial image bodies | 18,840,438 B | 2,926,410 B |
| Initial decoded battle textures | 84,766,344 B | 7,414,156 B |
| Initial total texture sources | 85,811,484 B | 8,459,296 B |

The original failures remain failures.

- Fifteen of 135 illustrated capture attempts lacked intended artwork.
- Meathead was absent from all five slow-network board trials and all five corresponding arena trials.
- Common or Garden Dragon was absent from all five slow-network pawn captures.
- Fireworm versus Flamehuffer reached a median of 14,904 ms before both intended combatants appeared under the slower network profile.
- Document visibility listeners increased from two to eleven across ten games on both builds.

The existing [performance investigation, raw measurements and reproduction instructions](https://github.com/tamundrud/dragon-chess/blob/c05bc8e48d49b0cd7068221162492b86dd372f5b/docs/reviews/phase-8c-scheduling/README.md) remain authoritative for those historical tests.

Option B establishes a new operating condition. It does not change the outcome of those tests.

---

## 3. Complete production inventory

### Measured installation size

I built the draft using the existing dependency versions, Node 24.19.0 and Vite 6.4.3, and calculated the gameplay inventory from the resulting production output.

| Resource group | Files | Exact bytes |
|---|---:|---:|
| Application HTML | 1 | 398 |
| Application JavaScript | 1 | 1,848,898 |
| Application CSS | 1 | 24,683 |
| Environmental illustrations | 4 | 850,710 |
| Board artwork and metadata | 2 | 224,217 |
| Fireworm, arena and shared artwork | 6 | 10,731,426 |
| Knights and associated artwork | 6 | 7,783,598 |
| Bishops | 14 | 3,477,490 |
| Batch 4 illustrations | 11 | 3,407,450 |
| Batch 5 illustrations | 13 | 4,221,540 |
| Batch 6 pawn atlases | 2 | 588,878 |
| Audio | 36 | 369,745 |
| **Total** | **97** | **33,529,033** |

The 94 gameplay resources excluding the application shell total exactly **31,655,054 bytes**.

### Download and storage estimates

| Measurement | Size |
|---|---:|
| Current complete application, uncompressed HTTP bodies | 33.53 MB |
| Equivalent binary size | 31.98 MiB |
| Measured gzip estimate for compressible resources | 32.11 MB |
| Observed Chromium Cache Storage usage | 33.60 MB |
| Recommended normal storage allowance | 40–50 MB |
| Recommended storage allowance during a complete replacement update | 80–100 MB |

The gzip calculation produced **32,111,036 bytes** by compressing HTML, CSS, JavaScript and JSON while retaining the existing encoded images and audio.

The storage observation includes the isolated cache fixture. Actual browser accounting, HTTP headers, installation metadata and filesystem overhead vary.

The future application icon, web manifest, production service worker, preparation interface and generated resource inventory have not been implemented. Their final sizes must be added to the release measurement.

**Recommended installation disclosure:** approximately 33 MB initially, replaced with the measured release-specific value at build time.

### Artwork inventory

| Group | Included resources |
|---|---|
| Environment | Harbor and timber table, each in portrait and landscape variants |
| Board | `pieces.webp` and `pieces.json` |
| Fireworm | Ready, breath and proud poses |
| Shared Fireworm resources | Rig PNG, flame and raider frames, Flamehuffer defender |
| Arena | Cove background |
| Knights | Windwalker, One Eye, Driller Dragon, Poisonous Piffleworm |
| Knight resources | Piffleworm release pose and shared Hooligan portrait |
| Bishops | Hiccup, Toothless, Thuggory, Killer |
| Bishop resources | Ready, action and proud poses, Hiccup release and glider |
| Batch 4 | Hookfang, Flamehuffer, Common or Garden Dragon and Stoick |
| Batch 5 | Mogadon, Valhallarama and Hairy Scary Librarian |
| Batch 6 | Hooligan and Meathead attack atlases |

Preserve all current pose variants, reaction artwork, contact frames, special effects and defender-specific resources.

The separately illustrated Flamehuffer defender and Batch 4 Flamehuffer poses remain distinct. The knight Hooligan portrait and Batch 6 Hooligan atlas also remain distinct.

Canvas-generated cuts, procedural particles, graphics, silhouettes and rig-derived frames require no additional downloads.

### Audio inventory

All 36 existing MP3 resources are included.

| Category | Resources |
|---|---|
| Board and interface | select, select_alt, move, move_alt, capture, menu, undo, check, mate, victory |
| Environment and music | harbor, hearth, lyre |
| Combat | bubble, chirp, dive, drill, drill_hit, firework_hit, flame, glider, glider_hit, ignite, inhale, killer_flame, light_hit, pop_hit, pounce, pounce_hit, shield, shield_hit, short_air, soot_hit, trill, windwing, wing_hit |

Retain the existing Web Audio controller, user-gesture unlocking, volume controls, muting, ambience selection, voice limits and decoded-audio budget.

### Fonts, icons and dependencies

- Existing typography uses system fonts including Georgia, Helvetica Neue and Arial.
- Existing interface icons are bundled through Lucide and inline SVG.
- React, Phaser, chess.js and other runtime libraries are bundled locally.
- No external gameplay API, remote font, CDN script or authentication dependency was identified.
- Settings use the existing `dragon_chess_settings_v1` localStorage entry.
- A custom installable application icon is still required.

### Exclusions

Exclude from both the installation inventory and deployable production package wherever practical.

| Excluded content | Current size |
|---|---:|
| Eleven original PNGs with production WebP equivalents | 21,173,800 B |
| Provenance and checksum files | 17,929 B |
| Standalone Fireworm preview JavaScript and CSS | 7,315 B |
| Tests, development assets, source artwork and investigation evidence | Excluded |

Keep `rig.png`. It remains a required production resource.

Preserve the standalone benchmark in the repository and development workflow.

### Reproducibility

The public-resource inventory can be independently reproduced from the draft.

```bash
git ls-tree -rl c05bc8e public |
awk '/webp$|mp3$|rig.png$|json$/ {
  split($5, path, "/")
  count[path[3]]++
  bytes[path[3]] += $4
  total += $4
  files++
}
END {
  for (group in count)
    print group, count[group], bytes[group]
  print files, total
}'
```

Expected output totals are 94 files and 31,655,054 bytes.

The isolated build produced application JavaScript with SHA-256 `8d6c2ddee326e5dfe7026a680abe52aef36f6b5c06c868c0220814fef6681f9a` in its initial reduced-input build. The subsequent full-repository build used for the inventory and cache experiment produced `f8c4215fda5aadf6fc92fbccf4a37ac054320c74f76e51a6468022fb681c9273`.

Those bundle hashes differ from the historical benchmark bundle. The production source and public asset trees match, but the new experiment should remain a separate evidence series.

---

## 4. Recommended offline architecture

### Responsibility boundaries

```text
Static HTTPS website
        │
        ├── Web application manifest and icons
        ├── Installation interface
        ├── Service worker
        └── Versioned production inventory
                    │
                    ▼
          Verified Cache Storage
          ├── Application shell
          ├── Board and environment
          ├── All battle artwork
          └── Complete audio pack
                    │
                    ▼
          Existing game application
          ├── React menus and settings
          ├── chess.js authority
          ├── Phaser board and attacks
          ├── Scene-owned asset coordinator
          └── AudioController
```

The installation layer manages resource availability. Phaser continues to manage rendering, decoding and animation.

### Service-worker options

| Consideration | Vite PWA integration with Workbox | Small custom worker |
|---|---|---|
| Basic installation | Excellent | Straightforward |
| Vite integration | Built in | Small build integration |
| Standard precaching | Built in | Explicit |
| Download progress | Additional application logic | Explicit control |
| Interrupted preparation | Additional application logic | Explicit control |
| Verified complete releases | Requires custom coordination | Directly controlled |
| Deferred activation during games | Requires lifecycle configuration | Directly controlled |
| Retaining a rollback release | Additional coordination | Directly controlled |
| Dependencies | Plugin and Workbox packages | Existing platform APIs |
| Maintenance | Upstream lifecycle and dependency updates | Project owns lifecycle correctness |

The maintained integration is a credible alternative. Its `injectManifest` strategy supports a custom worker.

However, the plugin's documented default precache file limit is **2 MiB**. Both `rig.png` and the arena cove exceed that threshold. Configuration and inventory verification would be essential.

The product's requirements for progress, recovery, complete-release verification and safe updates already require application-specific coordination.

**Recommendation:** implement a small custom service worker with a generated production inventory. Keep the implementation narrowly scoped to this game's same-origin resources.

Reconsider Workbox if the project later requires additional network strategies, background synchronization or multiple applications.

### Production resource manifest

Generate a deterministic inventory from the actual Vite production build.

Each entry needs:

- Resource URL.
- Encoded file size.
- SHA-256 digest.
- Resource category.

The inventory also records the release identifier and total bytes.

Build validation must fail when:

- An approved resource is missing.
- A required file has been accidentally excluded.
- A resource points outside the permitted application origin.
- A development PNG or preview chunk enters the gameplay package.
- A capture resolver references an unavailable production resource.

Use existing artwork definitions, board metadata, environment styles and audio cue registries as inventory verification inputs.

### Cache strategy

- Serve the verified application release from Cache Storage.
- Avoid network revalidation during ordinary installed gameplay.
- Keep explicit update discovery separate from gameplay requests.
- Use same-origin resources and version-specific installation URLs.
- Keep the service worker at a stable root-level URL.
- Retain the existing relative audio base handling and root-relative artwork paths on a dedicated origin.
- Avoid blanket caching of unrelated requests.

The current audio controller uses complete file fetches and Web Audio decoding, so byte-range handling is unnecessary for the existing implementation.

### Compressed storage versus decoded memory

This distinction is central to Option B.

| Resource state | Storage location | Lifecycle |
|---|---|---|
| Encoded WebP, PNG and MP3 files | Cache Storage | Across launches |
| Decoded artwork | Phaser/browser memory | As required during gameplay |
| Generated canvas cuts | Phaser/browser memory | Scene or capture lifetime |
| Decoded audio | Web Audio memory | Existing bounded audio policy |
| Settings | localStorage | Across launches |

A static calculation of all battle images at four bytes per pixel gives approximately **327.1 MB** of decoded source data. Including the measured canvas cuts raises that theoretical total to approximately **336.4 MB**, or 321 MiB.

That excludes GPU copies, decoder scratch buffers and browser rendering overhead.

The full installation should therefore never imply decoding every illustration at startup.

---

## 5. Platform compatibility

### Recommended support matrix

| Platform | Installation | Offline expectation |
|---|---|---|
| Android Chrome | Browser install command or supported installation prompt | Full installed experience |
| iPhone Safari | Share → Add to Home Screen | Full experience after preparation from the icon |
| iPad Safari | Share → Add to Home Screen | Same preparation requirements as iPhone |
| Linux Chromium | Install icon or browser menu | Full installed experience |
| Windows Chrome/Edge | Browser installation command | Full installed experience |
| macOS Chrome | Browser installation command | Full installed experience |
| macOS Safari 17+ | Add to Dock | Verify independently |
| Desktop Firefox | Browser-tab offline fallback | Installation capability varies by platform and browser version |

Target current supported browsers, with iOS/iPadOS 17+ as the initial physical-device qualification baseline.

Use capability detection for service workers, Cache Storage, storage estimates and persistent-storage requests.

### Apple-specific requirements

Treat the browser tab and installed standalone application as potentially separate storage contexts.

The safe installation sequence is:

1. Visit the website in Safari.
2. Add Dragon Chess to the Home Screen.
3. Launch the installed icon.
4. Prepare and verify the game inside that standalone context.
5. Confirm offline readiness there.

A completed Safari-tab download must never be accepted as proof of standalone readiness.

Do not depend on `beforeinstallprompt`, `appinstalled`, guaranteed persistent storage or uninterrupted background execution on Apple devices.

Detect standalone mode through the display-mode media query and the applicable Safari standalone property.

### Storage limitations

Browsers may remove application storage because of storage pressure, user action or platform policy.

Request persistent storage where available. Treat the response as an improvement in retention probability.

Storage estimates are advisory and cannot guarantee successful allocation.

If the entire origin is removed, the application may lose its service worker, shell, illustrations and settings together. In that case, reconnecting and reopening the website may be necessary.

### Documentation verification

The review checked available current documentation and upstream documentation sources.

- [Chromium web application documentation](https://github.com/chromium/chromium/blob/main/docs/webapps/README.md)
- [MDN — Making PWAs installable](https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps/Guides/Making_PWAs_installable)
- [MDN — Storage quotas and eviction](https://developer.mozilla.org/en-US/docs/Web/API/Storage_API/Storage_quotas_and_eviction_criteria)
- [WebKit feature registry](https://github.com/WebKit/WebKit/blob/main/Source/WebCore/features.json)
- [Vite PWA — Custom service worker integration](https://vite-pwa-org.netlify.app/guide/inject-manifest)
- [Vite PWA — Precache configuration limits](https://vite-pwa-org.netlify.app/guide/faq)

Direct access to Apple's live support guides and WebKit storage-policy article returned HTTP 403 in this environment. Current Apple installation wording and storage behavior still require confirmation on physical devices.

---

## 6. Installation and recovery experience

### Visual direction

Extend the existing Viking storybook environment using the approved harbor artwork, timber, parchment, existing typography and gold accents.

The installation experience should feel like preparing for an adventure. Keep technical details in a secondary information panel for adults.

### Proposed first-run experience

#### Screen 1 — Install Dragon Chess

> **Take Dragon Chess with you**
>
> Add the game to your device so you can play anywhere, even without internet.

Show the appropriate installation action or illustrated browser instructions.

Provide a clear option for opening the installation instructions again.

#### Screen 2 — Prepare the game

> **Pack the dragon chest**
>
> Download all the dragons, battle pictures and sounds.
>
> About 33 MB is needed. Keep Dragon Chess open until it's ready.

Primary action: **Download everything**

Show the actual release download size and recommended available storage before beginning.

#### Screen 3 — Preparation

```text
           Preparing Dragon Chess

             21.4 MB of 33 MB

          █████████████░░░░░░░

           Packing the dragons…

          Keep this window open.
```

Progress should represent verified resource bytes.

Use understandable stages such as:

- Preparing the board.
- Gathering the dragons.
- Packing the battle pictures.
- Bringing the sounds.
- Checking everything.

Avoid simulated progress or completion before validation.

#### Screen 4 — Ready

> **Ready for adventure!**
>
> Everything is packed. You can now play without internet.

Primary action: **Play Dragon Chess**

Show a small, persistent offline-readiness indicator in the menu or settings.

### Installation state model

```text
Not prepared
      ↓
Checking available storage
      ↓
Downloading ────────→ Interrupted
      ↑                   │
      └────── Resume ─────┘
      ↓
Verifying
      ↓
Ready
      │
      └── Missing or damaged resources
                       ↓
                    Repair
```

### Download implementation

- Run preparation as a foreground operation.
- Use four concurrent downloads initially.
- Verify each completed resource against the release inventory.
- Retain individually verified resources after interruption.
- Resume by checking existing resources and downloading missing or invalid entries.
- Limit automatic retry attempts, then present a clear retry action.
- Avoid dependence on timers continuing while the application is suspended.

### Failure and recovery behavior

| Condition | User experience |
|---|---|
| Network interrupted | “Your dragons are safe. Connect again to finish.” |
| Application closed | Resume preparation on reopening |
| Insufficient storage | Explain the required space and offer Retry |
| Invalid resource | Retry the affected resource |
| Missing cached illustration | Mark installation incomplete and offer Repair |
| Offline during repair | Explain that a connection is needed to restore missing items |
| Complete origin eviction | Reconnect, reopen the website and prepare again |
| Unsupported browser | Explain which supported browser to use |

### Readiness verification

Before displaying Ready:

1. Confirm that the service worker controls the current application context.
2. Verify every required release resource is present.
3. Verify downloaded file contents and expected sizes.
4. Validate board metadata and required shell resources.
5. Confirm the game can resolve artwork and audio resource URLs through the active cache.
6. Write the complete-release marker only after successful verification.

At subsequent launches, check release identity and cache membership before allowing verified offline play. Avoid hashing or decoding the entire installation on every launch.

Provide an adult-facing **Check game files** action for a complete integrity scan.

When a required illustration fails during a game, preserve the valid chess position and make recovery or an explicit Skip available. Record the event as an artwork failure. Never silently count a substituted fallback as successful offline artwork delivery.

---

## 7. Safe updates and rollback

### Release lifecycle

Use three logical states.

| State | Purpose |
|---|---|
| Active | Current complete working release |
| Staging | Incomplete or newly downloaded release |
| Previous | Last complete rollback release |

Store release metadata and completion markers in application-owned Cache Storage entries. A separate database is unnecessary.

### Update sequence

1. Check for a newer release when the application is online and at an appropriate menu boundary.
2. Compare the new production inventory against the active release.
3. Calculate the actual additional download and storage requirements.
4. Offer the available update without blocking the existing game.
5. Reuse unchanged resources by matching their content digests.
6. Download changed resources into staging.
7. Verify the complete new release.
8. Wait until active games and other application clients are safely closed or ready.
9. Activate the verified release on a controlled restart.
10. Retain the previous complete release for rollback.

Avoid unconditional `skipWaiting()` or automatic page reloads during games.

### Release isolation

Every installed application instance must resolve its shell and resources against one release.

Version the resource URLs or use release-specific cache routing associated with the controlling worker. Avoid an old JavaScript bundle receiving newer assets with incompatible metadata or dimensions.

Retain version-addressable deployment resources long enough for an interrupted update to resume. Publish the new release descriptor only after its complete resources are available.

### Interrupted updates

An interrupted or corrupt update must leave the active release usable.

If there is insufficient space for staging, retain the current game and offer the update later.

Reuse matching resources from the active cache. Initially, copying unchanged encoded responses into a staging cache is acceptable at this installation size. Measure actual storage duplication before introducing shared-content storage complexity.

### Rollback and cleanup

- Keep one previous verified release.
- Allow rollback through an adult-facing recovery action.
- Automatically return to the previous release if the new shell cannot complete its startup health check.
- Remove incomplete abandoned staging releases after recovery.
- Remove older releases only when no application client references them.
- Never delete unrelated origin caches.
- Preserve the existing settings key across updates.
- Require backward-compatible settings changes while a previous release remains eligible for rollback.

If a new installation schema is ever needed, introduce its migration as an independently reviewed change.

---

## 8. Isolated offline performance experiment

### Experiment design

I ran a focused experiment using the draft's unchanged production application.

- Chromium 154.0.8037.57.
- Node 24.19.0.
- Production Vite build.
- Persistent Chromium profile.
- Touch emulation at 390 × 844, DPR 2.
- All 97 gameplay resources placed into Cache Storage.
- Temporary, in-memory cache-only service-worker fixture.
- Browser closed and restarted.
- Local HTTP server stopped.
- Browser network set offline.
- Existing PR #31 submitted-frame probe.
- Legal moves checked against chess.js after every ply.
- No added thinking delays.

The fixture was used solely to measure local resource availability. It did not implement the proposed production installation or update lifecycle.

### Installation observation

| Measurement | Result |
|---|---:|
| Resources stored | 97 |
| Application resource bodies | 33,529,033 B |
| Cache Storage usage | 33,598,720 B |
| Local cache population | 1,957 ms |

Cache population was measured over local loopback. It excludes real internet transfer time and production integrity verification.

### Installed gameplay observations

Each row is one independent page run in the restarted offline browser.

All timings are milliseconds.

| Capture | Board ready | First legal move | Skip visible | Intended combatants visible | Completion |
|---|---:|---:|---:|---:|---:|
| Hooligan–Meathead | 1,568 | 2,425 | 61 | 435 | 9,046 |
| Hooligan–Common or Garden | 1,327 | 2,130 | 24 | 367 | 7,699 |
| One Eye | 1,028 | 2,243 | 66 | 198 | 9,927 |
| Windwalker | 1,059 | 1,838 | 48 | 115 | 9,868 |
| Driller Dragon, arena | 1,270 | 2,290 | 61 | 148 | 10,484 |
| Poisonous Piffleworm | 1,028 | 1,773 | 76 | 142 | 9,401 |
| Fireworm | 1,205 | 1,904 | 66 | 137 | 7,219 |
| Fireworm–Flamehuffer, arena | 1,108 | 1,780 | 70 | 151 | 8,208 |

Board readiness and first legal move are measured from New Game. Skip, combatant visibility and completion are measured from the capture destination tap.

The initial post-restart page reached its visible New Game control in 1,319 ms. Subsequent page observations ranged from 530 to 1,220 ms.

### Exact opening sequences

| Scenario | Legal opening |
|---|---|
| Meathead | e4 d5 exd5 |
| Common or Garden Dragon | g4 h5 g5 Rh6 gxh6 |
| One Eye | Nf3 e5 Nxe5 |
| Windwalker | Nc3 d5 Nxd5 |
| Driller Dragon | a3 Nc6 d4 Nxd4 |
| Poisonous Piffleworm | a3 Nf6 e4 Nxe4 |
| Fireworm | a4 b5 Ra3 b4 Rb3 h6 Rxb4 |
| Fireworm versus Flamehuffer | a4 a5 Ra3 Ra6 Rb3 Rb6 Rxb6 |

### Interpretation

**All eight sampled offline openings displayed their expected combatants and verified their legal positions.** Both arena trials also displayed the expected cove.

The results provide encouraging evidence for Option B. The two previously problematic pawn defenders appeared within 435 ms, and the heaviest Fireworm arena combination appeared within 151 ms.

There are important limitations.

- Each scenario was sampled once.
- The measurements used emulated Chromium rather than physical phones.
- The existing speculative loading behavior remained enabled.
- The existing frame probe measures submitted visible images, rather than independent physical-screen observation.
- The experiment did not establish long-game memory stability.
- Animation completion times were substantially longer than the historical local measurements. Rendering performance and frame pacing require further investigation.
- The experiment did not establish installation correctness on Android or Apple standalone applications.

The raw observations and reproduction protocol are recorded here. No new tracked evidence files or permanent experiment scripts were created during planning.

---

## 9. Proposed performance budgets

These are proposed acceptance thresholds for owner review. They are not declarations of passing performance.

### Installation budgets

| Metric | Target | Maximum |
|---|---:|---:|
| Complete compressed download | ≤33 MB | 35 MB |
| Normal persistent storage | ≤40 MB | 50 MB |
| Temporary replacement storage | ≤80 MB | 100 MB |
| Installation at 20 Mbps | 20 s | 35 s |
| Installation at 8 Mbps | 45 s | 65 s |
| Installation at 4 Mbps | 85 s | 120 s |
| Verification after final download | 3 s | 8 s |
| Re-download of already verified unchanged files | 0 | 0 |

The theoretical transfer minimum for the measured 32.11 MB package is approximately 12.8 seconds at 20 Mbps, 32.1 seconds at 8 Mbps and 64.2 seconds at 4 Mbps.

Allowances cover browser scheduling, latency, storage and verification.

These network budgets apply to installation and updates.

### Installed gameplay budgets

Measure on each agreed reference device, including the slowest supported family device.

| Metric | Median target | Maximum |
|---|---:|---:|
| Cold installed launch to usable menu | 1.5 s | 3 s |
| New Game to playable board | 1.25 s | 2 s |
| New Game to verified immediate e4 | 2 s | 3 s |
| Capture input to visible feedback | 100 ms | 200 ms |
| Capture input to interactive Skip | 100 ms | 200 ms |
| Pawn pair visible | 400 ms | 800 ms |
| Knight pair visible | 300 ms | 750 ms |
| Fireworm pair visible | 350 ms | 800 ms |
| Fireworm–Flamehuffer arena visible | 500 ms | 1 s |
| Other illustrated captures | 500 ms | 1 s |

Measure capture overhead separately from intentional choreography duration.

Preserve existing attack timings. Investigate frame stalls and unusually long completions before accepting the installed performance profile.

### Mandatory correctness gates

- **Zero unintended missing artwork.**
- Zero unintended fallback substitutions.
- Zero gameplay dependencies on external network resources.
- Zero unexpected failed gameplay resource requests.
- Zero illegal or duplicate move commits.
- Zero uncaught application errors.
- Skip remains functional throughout preparation and playback.
- All current terminal-state protections remain intact.

Maintain an explicit expected-artwork mapping so intentionally unsupported character-role combinations can be distinguished from failed approved illustrations.

### Memory and stability budgets

| Measurement | Proposed gate |
|---|---:|
| Initial requested gameplay artwork | ≤3 MB |
| Initial decoded battle sources | ≤8 MiB |
| Initial total decoded texture sources | ≤10 MiB |
| Steady-state decoded battle sources | ≤64 MiB |
| Peak decoded battle sources during capture | ≤96 MiB |
| Existing decoded audio limit | 8 MiB |
| Repeated games | 20 consecutive games |
| Retained destroyed game managers/scenes | 0 after collection |
| Visibility listener growth | 0 |
| Unbounded texture growth | 0 |

Validate texture accounting separately from JavaScript heap, browser process memory and GPU behavior.

The installed peak-memory thresholds are provisional until physical-device measurements establish the cost of the largest approved capture combinations.

---

## 10. Revised disposition of PR #31

**Recommendation: supersede PR #31 with smaller offline-first PRs while preserving the draft and every historical record.**

Its startup architecture remains valuable. Its network scheduling strategy was designed around a constraint that Option B substantially changes.

### Retain

- Rig-only gameplay preload.
- Existing board readiness and presenter-registration gates.
- Scene-owned asset coordinator.
- Capture identity and intended-resource resolution.
- Request deduplication.
- Required texture and canvas-cut validation.
- Cancellation during navigation and scene destruction.
- Exactly-once attack completion.
- Independent Skip and abort behavior.
- Existing audio isolation.
- Existing standalone benchmark.
- Performance probes, measurement scripts and historical evidence.

### Reassess or simplify

| Existing behavior | Recommended treatment |
|---|---|
| Warming a moved knight | Remove from the first demand-only comparison |
| Predicting exposed defenders | Remove from the first demand-only comparison |
| Scanning possible opposing replies | Remove from the first demand-only comparison |
| First-target speculation | Remove |
| Network priority hints | Remove from verified local delivery |
| Speculative subscriber handoff | Simplify if no speculative group remains |
| Twenty-second deferred-image ceiling | Replace with local recovery handling after measurement |
| Selected legal capture preparation | Retain only if measured evidence justifies it |
| Texture retention for the entire game | Introduce bounded retention if stability testing requires it |

### Recommended scheduling experiment

Measure three isolated configurations using the same installed resource inventory.

| Candidate | Behavior |
|---|---|
| A | Current PR #31 scheduling |
| B | Demand-only local loading |
| C | Demand loading plus one bounded selected-capture preparation |

Choose B when it satisfies correctness, responsiveness and memory budgets.

Choose C only when it produces a meaningful improvement on the slowest supported device without reintroducing prediction complexity.

Do not decode images during complete installation.

### Pawn deadline decision

**Defer the proposed pawn deadline extension.**

The original experiment addressed competition for network bandwidth. The offline observations showed Meathead and Common or Garden Dragon within their existing one-second defender deadline.

That is sufficient evidence to avoid starting the previous network-specific exception now. It is insufficient to remove the existing deadline without further testing.

First measure cold local decoding, interrupted reads, slow-device CPU behavior and repeated captures.

If genuine installed failures remain, design a unified local resource preparation and recovery policy. Required approved artwork should remain required regardless of the historical optional-resource classification.

### Texture lifecycle

The current coordinator retains successfully installed textures within the game.

Preserve the active capture's required poses, defender, effects and background until presentation cleanup completes.

Introduce bounded release of unused textures only after validating that it is necessary. Start with a simple policy that releases the previous capture's unshared resources after safe cleanup.

Avoid a general-purpose texture caching framework unless measured reuse demonstrates a need.

### Separate reliability correction

Track the observed document visibility listener growth independently.

Investigate Phaser's core visibility event registration and destruction path. Confirm listener ownership, remove only application-owned registrations and verify that repeated game creation does not accumulate handlers.

Do not attribute this problem to speculative loading. It occurred on both measured builds.

---

## 11. Hosting and distribution

### Existing configuration

No production hosting configuration, deployment workflow, service worker, web manifest or custom application icon was identified in the surveyed repository.

The GitHub repository is public. Its visibility does not establish an existing production deployment or provide family-only access.

### Hosting comparison

| Hosting option | Cost expectation | Advantages | Limitations |
|---|---|---|---|
| Cloudflare Pages | Free tier likely sufficient | HTTPS, dedicated site origin, configurable headers, simple static deployment | Access restrictions require additional configuration |
| Netlify | Free allowance may suffice | Straightforward static deployment and header configuration | Review current usage limits and access-control pricing |
| GitHub Pages | Generally free for public repositories | Familiar repository integration | Project subpaths, limited header control and public distribution concerns |
| Existing family HTTPS server | Depends on existing infrastructure | Greater direct control | Ongoing maintenance and certificate responsibility |

Cloudflare Pages currently documents a 25 MiB individual file limit and 20,000 files on its free plan. The largest current Dragon Chess resource is approximately 2.6 MB.

References:

- [Cloudflare Pages limits](https://developers.cloudflare.com/pages/platform/limits/)
- [Cloudflare Pages custom headers](https://developers.cloudflare.com/pages/configuration/headers/)

### Recommendation

Use a dedicated static HTTPS origin, preferably Cloudflare Pages, subject to owner approval of distribution and artwork access.

Serve Dragon Chess from the origin root. This avoids changing existing root-relative artwork URLs and simplifies service-worker scope.

Recommended cache policy:

| Resource | HTTP policy |
|---|---|
| Service worker | Revalidate |
| Current release descriptor | Revalidate |
| Installation HTML | Revalidate |
| Web application manifest | Revalidate |
| Content-versioned application and artwork resources | Long-lived immutable caching |

The verified service worker remains responsible for installed gameplay availability.

### Family privacy

An unlisted HTTPS address is the simplest account-free distribution model. Anyone possessing or discovering the address could access the game.

This plan assumes that model provisionally, pending the owner's distribution decision. If restricted downloads are required, use an access check during initial installation and updates while preserving completely account-free offline gameplay.

The project brief explicitly requires reconsideration of artwork rights before distribution. Keep that as a hosting approval gate even for a family project.

No hosting service has been provisioned or deployed.

---

## 12. Automated acceptance strategy

### Unit and build tests

Extend the existing Vitest coverage to verify:

- Deterministic production inventory generation.
- Expected current resource categories and file accounting.
- Exclusion of redundant source artwork.
- Complete mapping of approved capture resources.
- Digest and size verification.
- Interrupted download recovery.
- Storage quota failures and denied persistence.
- Complete-release marker behavior.
- Update activation and rollback.
- Settings preservation.
- Scene cancellation and texture ownership.

Keep existing chess, terminal-state, presenter, animation and audio tests.

### Browser integration tests

Use production builds and persistent browser profiles.

Create separate automated scenarios for:

1. Clean installation.
2. Interrupted installation at multiple completion points.
3. Browser termination during preparation.
4. Resume with verified resources retained.
5. Successful verification.
6. Complete browser restart.
7. Offline launch with the server unavailable.
8. Offline legal play and illustrated captures.
9. Missing individual artwork.
10. Missing application-shell resource.
11. Staged update interruption.
12. Update discovered during an active game.
13. Simultaneous application clients.
14. Successful update and rollback.
15. Complete site-storage removal and recovery.

Use browser network instrumentation and a stopped origin server together to establish that gameplay really is independent of network availability.

### Gameplay qualification matrix

Exercise every approved illustrated attacker and its supported defender mappings.

Include:

- Both pawn factions.
- Common or Garden Dragon and Hookfang defenders.
- All four knights.
- All four bishops.
- Fireworm and the remaining Batch 4 characters.
- All Batch 5 attacks.
- Board and arena presentations.
- Normal, fast, instant, disabled and reduced-motion settings.
- Skip before resources complete, during impact and during recovery.
- Undo, restart, promotion and terminal captures.
- Portrait and landscape rotation during preparation and combat.
- Rapid legal openings with no inserted thinking delays.

Require submitted-frame evidence for the correct actor, defender and arena background, supplemented by visual inspection of representative captures.

### Measurement protocol

For each release-candidate reference device:

- Run at least five clean installation attempts per network profile.
- Run ten cold installed launches.
- Run twenty installed attempts per priority capture scenario.
- Record median, p95, worst, sample count and every missing-artwork event.
- Perform twenty consecutive game lifecycle iterations.
- Run a varied 100-ply game with a recorded legal move list and capture count.

Retain every original attempt, including failed and interrupted measurements. Store subsequent retries separately.

The first future investigation PR should preserve the cache fixture, exact run configuration, raw JSONL measurements, bundle hashes and reporting commands alongside the existing investigation.

### Existing verification requirements

For future implementation PRs, retain:

- `npm run test`
- `npm run typecheck`
- `npm run lint`
- `npm run build`
- Existing Playwright projects and CI requirements

No application implementation checks are being claimed as complete in this planning review.

---

## 13. Physical-device acceptance

Automation cannot establish reliable family use on its own.

### Required reference devices

| Device | Required acceptance |
|---|---|
| Android phone with Chrome | Installation, restart, airplane mode, captures and sustained play |
| iPhone with Safari | Home-screen installation, standalone preparation, offline restart, audio and storage recovery |
| iPad with Safari | Standalone installation, portrait/landscape, suspension and resumed play |
| Linux desktop Chromium | Installation, standalone window, restart and offline gameplay |

Use the actual family devices wherever possible, particularly the oldest or least powerful supported device.

### Physical test sequence

1. Begin with cleared application storage.
2. Install through the normal browser interface.
3. Prepare the complete game.
4. Confirm the application icon and standalone appearance.
5. Close the application and browser.
6. Enable airplane mode and disable Wi-Fi.
7. Reopen from the icon.
8. Play the priority illustrated captures.
9. Change and persist audio and animation settings.
10. Rotate the device during capture.
11. Suspend and resume the application.
12. Restart the device while offline.
13. Play a sustained game containing varied illustrated attackers.
14. Reconnect and exercise a staged update.
15. Confirm settings and offline readiness after updating.

Separately test storage eviction and reinstallation.

Owner acceptance should cover child comprehension, readability, perceived responsiveness, audio quality, illustration continuity and animation comfort.

---

## 14. Independently reviewable PR boundaries

The following sequence replaces the previous network-oriented qualification path.

| PR | Purpose | Exit gate |
|---|---|---|
| O1 | Offline investigation and reproducible measurement harness | Independent repetition of inventory and cache measurements |
| R1 | Visibility listener reliability correction | No listener growth across repeated games |
| O2 | Production inventory, packaging and installation metadata | Complete deterministic inventory and approved icon |
| O3 | Offline storage and preparation engine | Verified preparation, interrupted recovery and offline boot |
| O4 | Storybook installation and repair interface | Platform guidance, progress, retry and explicit readiness |
| O5 | Installed gameplay scheduling | Rig-only startup, demand-loading comparison and zero unintended missing artwork |
| O6 | Safe updates and rollback | Interrupted updates preserve the previous working game |
| O7 | Automated offline qualification | Full browser, capture, memory and restart evidence |
| O8 | Physical-device and family acceptance | Owner-reviewed results and explicit release decision |

R1 can proceed independently after separate implementation authorization.

O5 should selectively carry forward the useful work from PR #31. Keep its experimental scheduling history available for comparison.

Do not combine hosting provisioning or deployment with these implementation reviews.

No PR is authorized for automatic merge.

---

## 15. Risks and mitigations

| Risk | Severity | Mitigation |
|---|---|---|
| Apple standalone storage differs from Safari | High | Prepare and verify from the installed application |
| Browser evicts application resources | High | Launch checks, persistence requests and repair workflow |
| Partial update breaks an existing game | High | Separate staging and active releases |
| Missing approved illustration silently falls back | High | Required-artwork mapping and strict submitted-frame checks |
| Decoded illustrations exhaust phone memory | High | Demand loading, bounded ownership and physical memory testing |
| Service worker serves incompatible release files | High | Release isolation and activation gates |
| Browser suspension interrupts installation | Medium | Individually verified resumable downloads |
| Audio remains locked after offline launch | Medium | Preserve gesture-based Web Audio unlocking |
| Long capture completion on constrained hardware | High | Measure frame pacing and rendering separately from resource delivery |
| Growing visibility listeners | High | Independent lifecycle correction |
| Public accessibility of family artwork | High | Owner distribution and rights review |
| Custom service worker becomes overly complicated | Medium | Narrow scope and reconsider maintained integration if requirements expand |

### Maintenance policy

- Keep installation infrastructure independent of chess rules.
- Generate the inventory automatically for every release.
- Avoid manual lists of hundreds of cache URLs.
- Require a file-size and installation-size report in CI.
- Preserve the existing artwork optimization pipeline.
- Retain raw benchmark attempts and failures.
- Review browser support periodically and after major Safari or Chromium changes.
- Keep gameplay free of remote telemetry requirements.

---

## 16. Updated roadmap proposal

### Phase 8C — Preserve the performance investigation

Retain the minimal-preload findings, failed network trials, startup evidence, historical PRs and architectural lessons.

Close this investigation phase only through a documented owner decision. Leave PR #31 open.

### Phase 8D — Offline foundation

- Complete reproducible installation measurements.
- Correct the independent visibility listener issue.
- Establish the production resource inventory.
- Add installation metadata and approved icon.
- Establish verified offline storage.

### Phase 8E — Family installation experience

- Introduce the storybook preparation interface.
- Support platform-specific installation.
- Handle interruption, inadequate space and missing resources.
- Verify standalone offline readiness.

### Phase 8F — Installed gameplay performance

- Preserve minimal startup and decoded-memory improvements.
- Compare local scheduling approaches.
- Remove unnecessary speculative behavior.
- Establish zero unintended artwork loss.
- Validate sustained game memory and animation performance.

### Phase 8G — Safe maintenance

- Stage complete updates.
- Preserve the active release.
- Verify rollback and settings continuity.
- Establish cache cleanup and recovery behavior.

### Phase 8H — Qualification and family acceptance

Run the revised automated and physical-device qualification matrix against one identified candidate release.

Retain the existing Phase 8A and Phase 8B regression obligations, including the unresolved readiness-timeout history and terminal-state correctness.

The previous PR 5 qualification plan remains unstarted.

### Phase 9 — Distribution decision

Only after owner approval:

- Confirm the family access model.
- Confirm artwork distribution considerations.
- Select the static host.
- Review HTTPS and cache configuration.
- Authorize deployment separately.
- Perform the first real installation on the intended devices.

---

## 17. Owner review checkpoint

The most significant finding is that the complete production game is small enough to install locally while retaining all existing illustrated resources.

The draft's minimal startup architecture and the new offline measurements provide a credible route to combining responsive startup with complete illustrated captures.

The remaining engineering uncertainty concerns local decoding, rendering, memory stability, installation recovery and physical Apple-device behavior.

**Recommended owner decisions**

1. Accept the custom service-worker architecture and complete installation strategy.
2. Accept approximately 33 MB as the initial installation expectation.
3. Approve the proposed installed-performance budgets for experimental qualification.
4. Preserve and supersede PR #31 through the smaller PR sequence.
5. Defer the network-specific pawn deadline experiment.
6. Confirm the family distribution access model before hosting work.

**Current disposition:** No production source changes, tracked investigation edits, branch changes, merges, deployments or infrastructure provisioning were performed. PR #31 remains open and unmerged. The working tree remains clean.

**Release remains on hold. Implementation awaits owner review.**