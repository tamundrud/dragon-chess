# O3 — Verified offline preparation

**Draft for owner review. Release remains on hold.** [Plan](../../plans/phase-8d-o3.md) · [Offline gameplay evidence](gameplay/README.md) · [Physical-device checklist](devices.md)

## Interrupted repair and recovery

At PR head `3008307`, a production Chromium test removed one battle illustration after a verified install. The server held its repair download open and returned wrong bytes of the same length for a normal request. That request succeeded. After closing Chromium, stopping the server and launching a new offline process with the same profile, root navigation failed with `net::ERR_FAILED`. Deleting the only marker also removed the install guard against another release once the writer lock was released.

The corrected protocol stores two release IDs in the same versioned cache.

| State | Worker behavior |
| --- | --- |
| Initial partial download | No recovery record. Normal online routing continues. |
| Only one matching record | Incomplete. Check each requested cached body against this release and use only digest-verified network fallback. Valid shell files can launch the repair menu offline. |
| Matching `/__complete` and `/__recovery` | Check membership and metadata before reporting readiness. Keep the fast path for normal play. |

The recovery record is written after full verification and worker resolution, before publishing completion. Discovering damage deletes completion when the recovery record is valid. If that record was already lost, completion alone permits only recovery. Revocation needs no new storage. A cancelled or interrupted repair retains the release guard and reusable entries. Tap **Prepare offline** after reconnecting to recheck and fetch only damaged or missing files. Recovery requires the worker, at least one matching record and valid shell to survive. This change does not retrofit an older installed worker or recover a cleared origin.

Reproduce with `npx playwright test e2e/offline.spec.js --project=chromium --workers=1 -g "interrupted repair|tampered writes|quota failure preserves|blocked worker storage"` after building. The restart case holds the replacement until browser closure, checks the worker response and incomplete menu, then restarts the same origin and checks the single repair download. The corruption case covers cancellation, worker replacement, quota refusal and offline reload.

## Earlier production build at 3008307

[Raw Chromium measurements](gameplay/final.json) for release `a38ea8eef1fef4b60ce8c3e285dac7588d4393bb4a00f6e3544c0c2f1d8bc6d8`. A fresh persistent profile prepared 102 entries on loopback in 5.89 s. Verified bodies totaled 34,338,699 bytes. Chromium reported 34,402,816 bytes of Cache Storage and 19,623 worker bytes, 34,422,439 total. The separately served inventory is 19,701 bytes.

With Chromium completely closed and the origin refusing connections, a new offline process reached the menu at 885 ms and confirmed readiness at 899 ms from navigation. Across gameplay and the subsequent audit, 422 responses came from the worker with no observed external requests or errors. All 36 MP3s decoded with positive duration. Settings, legal positions, Skip, Restart and menu return passed. Complete process interruption at 12 and 77 files on another profile repeated no verified downloads.

| Opening | Presentation | Tap to both illustrations (ms) | Tap to idle (ms) |
| --- | --- | ---: | ---: |
| e4 d5 exd5 | board | 833 | 14,192 |
| g4 h5 g5 Rh6 gxh6 | board | 1,525 | 10,941 |
| Nf3 e5 Nxe5 | board | 196 | 13,994 |
| Nc3 d5 Nxd5 | board | 193 | 12,287 |
| a3 Nc6 d4 Nxd4 | arena | 269 | 12,145 |
| a3 Nf6 e4 Nxe4 | board | 235 | 11,850 |
| a4 b5 Ra3 b4 Rb3 h6 Rxb4 | board | 292 | 9,524 |
| a4 a5 Ra3 Ra6 Rb3 Rb6 Rxb6 | arena | 308 | 9,974 |

The first line uses the cold launch. Later games use new pages in the same process. The largest post-capture JS heap sample was 13,135,148 bytes. The estimated texture footprint started at 85,811,484 bytes and reached 98,394,396 bytes after capture. These are snapshots, excluding GPU residency and transient peaks. Software WebGL on this Cloud machine is slow. These timings do not establish device performance or visual acceptance.

Local typecheck, lint, production build and 390 unit tests passed. The package audit found no changed gameplay files. The [initial CI failures](failures.md) led to deferring registration. Independent review confirmed that the correction preserves the single-writer check and existing gameplay test routes. Check the draft PR for the final GitHub jobs and Playwright reports.

## Installation contract

The O2 build validates the shell, board atlas, roster, sounds and capture asset URLs. After that audit, the build writes /inventory.json and prepends that same descriptor and canonical media types to /sw.js. The independent disk audit checks both outputs. This avoids circular hashes and a second network dependency on relaunch. The worker serves the descriptor from its own installed script. Its bytes and the descriptor are accounted separately from verified resource progress. The browser manages worker storage.

The production menu checks the current controller on entry. On a fresh secure origin it registers the root worker only when the user selects Prepare offline. Use a dedicated origin for production and a different one for development. The worker claims clients on activation. The menu requires the current controller at /sw.js to answer through a MessageChannel, checks the version and recomputed descriptor hash, and requires its own Vite module in the shell. The trust boundary is the production build, HTTPS and browser worker registration. Digests detect accidental mismatch or damage. They cannot authenticate a compromised origin.

The foreground call `verifyAndRepair(signal, progress)` in [prepare.ts](../../../src/offline/prepare.ts) implements initial preparation, resume and full checks. It holds a single exclusive Web Lock across tabs, including cancellation and draining pending writes. It checks cached bytes first, requests only invalid or absent entries, and counts verified resource bytes once. Each of four lanes fetches with HTTP cache bypass, redirect rejection and a 60-second per-file timeout. Failed attempts require an explicit retry. Unmounting the menu cancels pending work. Mobile suspension can stall or terminate the page. Reopen and tap Prepare offline to resume.

Cache Storage holds encoded media and uncompressed HTTP bodies in dragon-chess-v1-&lt;releaseId&gt;. Responses have canonical MIME type, length and digest metadata. There is no decoded asset store. The page reads back and checks stored bytes, including board metadata, before asking the worker to resolve every candidate URL using its normal lookup. Only then can the page write /__recovery followed by /__complete containing the release ID. A second worker check confirms publication. A full check leaves healthy entries intact. Finding damage revokes readiness before repair, so reconnect if repair cannot finish. A cancelled write may finish before the lock releases. A late cancellation cannot undo a completed commit.

Normal menu entry, focus and page restoration check both records and every resource through the controller without reading all media bodies. A same-length body change preserving metadata requires Verify and repair to detect. No status can guarantee against later eviction. A browser tab and a standalone window each check their own storage. Denied persistence warns about possible eviction. Storage estimates are advisory and actual writes may still fail. A blocked storage or worker API, missing Web Locks, or controller mismatch prevents offline readiness. Online New Game remains available.

## Routing and recovery

The worker handles only same-origin inventory GETs, the descriptor and root/index navigation. It ignores ranges, unrelated URLs and explicit acquisition requests. For a marked release, an evicted entry can fall back online only if the bytes match the controlling release. A normal complete game runs from cache. If the worker cannot read storage at all, fresh online navigation remains possible. Requests for inventory assets still require the worker’s expected bytes in that case. Browser-managed update probes are outside gameplay. If the shell or origin is evicted, reconnect and reopen the same production version.

There is no forced reload, skipWaiting or automatic cache deletion. A different automatic worker update refuses installation while another complete or recovery-pinned release is present. A waiting replacement prevents publication of a stale candidate. Full upgrades and rollback selection belong to O6. Keep previous build artifacts. To roll back before deployment, revert the O3 changes and rebuild. On a test origin, reverting the server alone does not remove an existing worker. Close all game windows, unregister the test worker, remove only its exact version cache in browser tools and reopen online. Preserve settings and unrelated origin data. Do not ship a blanket cache purge.

## Reproduction

Use Node 24 and npm 11. Run `npm ci --include=dev`, `npm test`, `npm run typecheck`, `npm run lint`, then `npm run build`. Run `npm run preview` for interactive checks. Use localhost or HTTPS. Stop preview before Playwright. With Chromium installed run `npm run test:e2e -- e2e/offline.spec.js --workers=1`. The suite starts isolated loopback origins against dist and faults real responses and cache writes. The separate [persistent-profile run](gameplay/README.md) closes Chromium and stops the server. Existing CI runs the browser projects separately with one worker each.

## Review and retest record

Compound Engineering planning and document review identified the automatic worker replacement risk after the last tab closes. The plan was corrected to guard replacement and use the engineering plan's four downloads. Independent same-model implementation review covered lifecycle, Cache Storage, races, repair and mobile layout. The cross-model CLI was unavailable. Independent adversarial work used separate production server faults and persistent Chromium runs. No physical hardware was attached.

On the first build, deleting a marked illustration and changing its origin response returned the other release's bytes with HTTP 200. The new fallback verifies the controlling release digest before returning a body. Review also found a stale status race during repair, a transient registration failure without a retry control, and cached MIME damage that could break startup despite correct bytes. The revised worker rechecks the marker after scanning. The menu clears stale status during checks, offers Retry, handles blocked API getters and uses 44 px minimum control heights. Readback and worker lookup check canonical types. The [failure record](failures.md) retains browser attempts.

The locked dependency refresh first hit sandbox network denial. A concurrent retry reported a tar warning. A separate clean offline install hit an esbuild execution restriction, then the repository refresh completed cleanly with execution permission. No dependency or workflow changes were made. Initial lint flagged an effect cleanup ref, now replaced with a local disposal flag. The production build still reports Vite's existing large-chunk advisory. This work leaves Phaser loading and deadlines unchanged.
