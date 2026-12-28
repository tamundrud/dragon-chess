#!/usr/bin/env bash
# Run from the repository root. ImageMagick is needed only to regenerate the PNGs.
set -euo pipefail
source_png=docs/reviews/phase-8d-o2/A.png
export MAGICK_THREAD_LIMIT=1

for variant in 192 512 apple; do
  size=$variant
  if [[ $variant == apple ]]; then size=180; fi
  magick "$source_png" -resize "${size}x${size}" -strip "PNG24:public/icons/$variant.png"
done

# Extend only the gold background. Composite the intact resized square on top.
magick "$source_png" -resize 344x344 \
  \( +clone -virtual-pixel edge -set option:distort:viewport 512x512-84-84 \
    -filter point -distort SRT 0 +repage -blur 0x6 \) \
  +swap -gravity center -composite -strip PNG24:public/icons/maskable.png
