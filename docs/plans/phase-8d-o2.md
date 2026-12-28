# O2 — Production packaging

Start from R1 (45cb27f). Follow the [roadmap](../ROADMAP.md) and [offline plan](offline-first.md). Hold release and leave PR #31 untouched.

1. Replace blanket public copying with an allowlist derived from production loaders, capture resolution across the roster, atlas frames, environment CSS and cue registries. Guard the standalone preview in development and retain its browser tests on a separate local server.
2. Link standalone manifest, mobile metadata and standard, maskable and Apple artwork. Show three concepts under phone masks and await owner selection before final artwork.
3. Validate actual emitted shell references and the exact output tree. Hash sorted URL, category, size and content records into a versioned release. Account separately for the inventory to avoid self-reference.
4. Exercise invalid resources, changed bytes and repeat builds. Independently walk output, compare O1 hashes and gzip estimates, fetch metadata and decode icons in Chromium. Run existing gates, independent review and CI on a draft against main.

No worker, storage, installer, updates, loading policy or hosting changes. Owner approval and device qualification remain separate.
