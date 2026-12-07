#!/bin/bash
# posters.sh: one still per video, for the deck to show while a video loads (or if it never does).
# Run it from the deck's folder. Every .mp4 under public/media and media/clips gets a JPEG of the
# frame AT seconds in (default 1), at most WIDTH px wide (default 1200), in public/media/posters,
# named after the video ("my clip.mp4" -> my-clip.jpg, which is what posterFor in src/assets.ts
# looks up). Needs ffmpeg.
set -euo pipefail
AT=${AT:-1} WIDTH=${WIDTH:-1200}
FF=$(command -v ffmpeg) || { echo "ffmpeg is needed (brew install ffmpeg)"; exit 1; }
OUT=public/media/posters
mkdir -p "$OUT"
find public/media media/clips -name '*.mp4' -not -path "$OUT/*" 2>/dev/null | while read -r video; do
  name=$(basename "$video" .mp4 | tr -s ' ' '-')
  "$FF" -nostdin -v error -y -ss "$AT" -i "$video" -frames:v 1 -vf "scale='min($WIDTH,iw)':-2" -q:v 5 "$OUT/$name.jpg" </dev/null
  echo "$name.jpg $(wc -c < "$OUT/$name.jpg") bytes"
done
