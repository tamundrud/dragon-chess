# Phase 8C · PR 3 · Lossless artwork delivery

[Approved scope](../../plans/2026-12-20-1915-perf-mobile-startup-plan.md) · [Baseline](../phase-8c-investigation.md) · [Preparation](../phase-8c-preparation.md)

## Conversion

Use Python 3.12.14 with Pillow 12.3.0 (libwebp 1.6.0). From the repo root in a fresh virtual environment:

```sh
python -m pip install Pillow==12.3.0
python scripts/lossless_art.py
python scripts/lossless_art.py --check
```

The explicit allowlist excludes rig.png. The converter uses straight RGBA, lossless mode, exact transparent RGB, method 4 and quality 100 (lossless compression effort). It rejects unexpected PNG chunks, size regressions, profile or dimension changes and any decoded byte difference before publishing the set. Check mode also requires byte-identical regeneration. Both formats are untagged. The embedded caBX credentials stay with the unchanged source PNGs. The derivatives have no independent credentials. See [Fireworm](../../../public/art/fireworm/PROVENANCE.md) and [knight](../../../public/art/knights/PROVENANCE.md) provenance.

| Source in public/art | Pixels | PNG bytes | WebP bytes | Differing RGBA pixels |
|---|---:|---:|---:|---:|
| fireworm/cove.png | 1448×1086 | 2706061 | 2163952 | 0 |
| fireworm/ready.png | 1254×1254 | 1934325 | 1503278 | 0 |
| fireworm/breath.png | 1254×1254 | 1907407 | 1493410 | 0 |
| fireworm/proud.png | 1254×1254 | 1777528 | 1392112 | 0 |
| fireworm/flamehuffer.png | 1254×1254 | 2220515 | 1577678 | 0 |
| knights/driller_dragon.png | 2172×724 | 2056989 | 1524896 | 0 |
| knights/hooligan.png | 1214×1295 | 2159659 | 1512562 | 0 |
| knights/one_eye.png | 2172×724 | 1864993 | 1347718 | 0 |
| knights/piffle-release.png | 1402×1122 | 1238157 | 946028 | 0 |
| knights/poisonous_piffleworm.png | 1881×836 | 1405736 | 1059778 | 0 |
| knights/windwalker.png | 2167×725 | 1902430 | 1392616 | 0 |

Gameplay keeps the same twelve eager requests, texture keys and extraction coordinates. The standalone benchmark keeps all PNGs. Retaining originals increases the static build by 15,914,028 bytes before documentation. To roll back delivery, revert the URL selection commit including its two browser test paths. No cache migration or scheduling change is required.
