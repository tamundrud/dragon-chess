# O2 — Production package and icon review

**Release on hold.** This draft uses C as a test fixture pending owner approval. The artwork is original, generated for this review. Open the large source images to compare details.

[A · Dragon knight](A.png)　 [B · Viking shield](B.png)　 [C · Dragon and rook](C.png)

![Circular and rounded-square browser previews at 48 and 60 CSS pixels](phone.png)

The separate maskable export reduces the subject to protect the face and chess piece under circular cropping. No corners are baked into the PNGs. Physical home-screen appearance remains for device review.

## Reproduce

From the repository root use Node 24 and npm 11, then run these commands.

```sh
npm ci --include=dev
npm run build
cp dist/inventory.json /tmp/o2-inventory.json
npm run build
cmp /tmp/o2-inventory.json dist/inventory.json
node scripts/verify-package.mjs
npm run preview
```

The [plan](../../plans/phase-8d-o2.md) covers this step of the [roadmap](../../ROADMAP.md). Vite builds for the origin root. Only dist is the package. The Vite plugin in scripts/package disables wholesale public copying, reads emitted HTML and CSS, and copies approved resources before hashing the resulting files. The standalone manifest uses the root for identity, scope and launch. The HTML also links the 180 px Apple touch icon. Regular icons are 192 and 512 px, with a dedicated 512 px maskable image.

The game and packager share preloadBattle, board sources, portrait choices and cue definitions. The build enumerates the illustrated pose registries and checks every character pairing on both stages with both motion settings. Generated cuts refer back to their source sheets. Repeated uses share one declaration. Atlas frame names and bounds, environment references, audio loops, icon dimensions, container signatures and the exact file set are checked. The production browser suite decodes the actual images and sounds.

The version 1 inventory lists unique origin-root URLs in ASCII order. Each entry stores url, category, bytes and sha256 in that order. Bytes count encoded bodies before HTTP compression. The releaseId is lowercase SHA-256 over UTF-8 JSON.stringify({ version, resources }) without whitespace. No clock, working path or Git state enters the identifier. Inventory totalBytes sums its entries. The descriptor cannot hash itself, so the independent audit adds its actual size separately. This is an integrity comparison, with no claim of authenticity.

The independent Node audit runs after Vite, walks disk again and reconstructs the expected package using the [O1 file list](../phase-8d-o1/inventory.json) and current shell and installation contract. Intentional changes to gameplay URLs require explicit audit updates. Changed gameplay hashes are reported. Text transfer estimates compress each HTML, JS, CSS, JSON and webmanifest response separately at gzip levels 6 and 9. Media stay encoded. Neither headers nor browser storage overhead are included.

O1 measured 97 entries and 33,529,033 bytes on its historical fixture. The same 94 gameplay files occupy 31,655,054 bytes, including 52 battle images, four environments, the board pair and 36 sounds. The rebuilt three-file shell replaces O1’s 1,873,979-byte shell. One manifest and four icons bring the count to 102 plus the inventory itself.

## Development and exclusions

Use npm run dev and open /?preview=fireworm for the standalone proof. Playwright starts development on loopback port 4174 for proof cases and serves dist on 4173 for gameplay. The development menu link and lazy proof module are eliminated in production. Original PNGs, proof CSS and JS, provenance, checksums, review artwork, scripts and investigation data remain outside dist. The unique Fireworm rig PNG remains essential.

O2 adds no worker, cache, preparation UI, update flow or changes to gameplay loading. Offline operation and device installation remain unqualified.
