# O2 — Production package and icon review

**The owner approved [Concept A, the dragon knight](A.png). Release remains on hold.** The 1254 px original is unchanged. The [original comparison](phone.png), [shield](B.png) and [dragon with rook](C.png) stay in the review archive.

![Production dragon knight icons under circular and rounded-square masks at 48 and 60 CSS pixels](approved.png)

The standard [192 px](../../../public/icons/192.png) and [512 px](../../../public/icons/512.png) exports and the [180 px Apple touch icon](../../../public/icons/apple.png) use the full illustration. The [512 px maskable export](../../../public/icons/maskable.png) centers a 344 px copy over an extension of the gold background so the horns and pedestal fit within the central 80% safe circle. All four PNGs are opaque RGB with square corners. The Chromium previews above use the packaged files. Physical home-screen appearance still needs device review.

To regenerate the exports from the repository root, run `bash scripts/export-icons.sh` with ImageMagick 7.1.1-43 Q16. The build uses the committed PNGs and requires no image tool. The approved source SHA-256 is `d7e0e3c89b3f1b225a3bbf11463d4502f464be1cf6b6a84863da191551331b4a`.

## O2 installation measurements

The [inventory snapshot](inventory.json) records the production build with the approved artwork. The build generates dist/inventory.json independently from current inputs.

| Component | Files | Bytes |
|---|---:|---:|
| Gameplay, unchanged from O1 | 94 | 31,655,054 |
| Application shell | 3 | 1,871,791 |
| Manifest | 1 | 501 |
| Dragon knight exports | 4 | 803,828 |
| **Inventory entries** | **102** | **34,331,174** |
| Inventory descriptor | 1 | 19,701 |
| **Complete installation** | **103** | **34,350,875** |

This adds 821,842 bytes to O1 including the descriptor and saves 51,612 bytes over the provisional package. Estimated transfer is 32,919,379 bytes at gzip level 6 or 32,916,456 at level 9.

Release ID `0628e872d5655d1a85344a308a6fb560b0b77209ef96397314ad9b5e8f8c7b5e`

## Reproduce

From the repository root use Node 24 and npm 11, then run these commands.

```sh
npm ci --include=dev
npm run build
cp dist/inventory.json /tmp/o2-inventory.json
npm run build
cmp /tmp/o2-inventory.json dist/inventory.json
cmp docs/reviews/phase-8d-o2/inventory.json dist/inventory.json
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
