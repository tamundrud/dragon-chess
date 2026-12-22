"""Regenerate or verify the optional startup artwork. Run from the repository root."""

import argparse
from io import BytesIO
from pathlib import Path

import PIL
from PIL import Image, features

ART = Path("public/art")
SOURCES = {
    "fireworm": ("cove", "ready", "breath", "proud", "flamehuffer"),
    "knights": ("driller_dragon", "hooligan", "one_eye", "piffle-release",
                "poisonous_piffleworm", "windwalker"),
}


def convert(path, check):
    source = path.read_bytes()
    # Approved PNGs are untagged. Stop for review on any new ancillary
    # chunks (including profiles, gamma or chromaticities) before encoding.
    offset = 8
    while offset < len(source):
        chunk = source[offset + 4:offset + 8]
        if chunk not in (b"IHDR", b"caBX", b"IDAT", b"IEND"):
            raise ValueError(f"{path}: unexpected PNG chunk {chunk!r}")
        offset += 12 + int.from_bytes(source[offset:offset + 4], "big")

    with Image.open(BytesIO(source), formats=["PNG"]) as png:
        original = png.convert("RGBA")
    buffer = BytesIO()
    original.save(buffer, "WEBP", lossless=True, exact=True, method=4, quality=100)
    encoded = buffer.getvalue()
    target = path.with_suffix(".webp")
    if check and target.read_bytes() != encoded:
        raise ValueError(f"{target}: differs from regenerated WebP")
    if len(encoded) >= len(source):
        raise ValueError(f"{target}: no savings")
    with Image.open(BytesIO(encoded), formats=["WEBP"]) as webp:
        if webp.size != original.size or webp.info.get("icc_profile"):
            raise ValueError(f"{target}: dimensions or colour profile changed")
        # Straight RGBA bytes include RGB even where alpha is zero.
        if webp.convert("RGBA").tobytes() != original.tobytes():
            raise ValueError(f"{target}: pixel mismatch")
    print(f"| {path.relative_to(ART)} | {original.width}×{original.height} | "
          f"{len(source)} | {len(encoded)} | 0 |")
    return target, encoded


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--check", action="store_true", help="verify without writing")
    args = parser.parse_args()
    if (PIL.__version__, features.version("webp")) != ("12.3.0", "1.6.0"):
        raise RuntimeError("Expected Pillow 12.3.0 with libwebp 1.6.0")
    outputs = [convert(ART / group / f"{name}.png", args.check)
               for group, names in SOURCES.items() for name in names]
    if not args.check:
        for target, data in outputs:
            target.write_bytes(data)


if __name__ == "__main__":
    main()
