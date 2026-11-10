#!/usr/bin/env bash
# Encode the rendered intro masters (render.py) into the web files in public/hero/.
#   scripts/hero/encode.sh [cache_dir]
# H.264 (High, yuv420p, faststart) and VP9, two-pass, ~2.5 Mb/s: each file 2–4 MB.
set -euo pipefail
CACHE="${1:-.cache/hero}"
OUT="public/hero"
mkdir -p "$OUT"
for o in landscape:1920x1080 portrait:1080x1920; do
  name="${o%%:*}"; size="${o#*:}"
  in="$CACHE/intro_$name.mkv"
  mp4="$OUT/intro-$size.mp4"; webm="$OUT/intro-$size.webm"
  log="$CACHE/pass_$name"
  ffmpeg -y -loglevel error -i "$in" -an -c:v libx264 -preset veryslow -profile:v high -pix_fmt yuv420p \
    -b:v 2400k -maxrate 4000k -bufsize 6000k -pass 1 -passlogfile "$log" -f mp4 /dev/null
  ffmpeg -y -loglevel error -i "$in" -an -c:v libx264 -preset veryslow -profile:v high -pix_fmt yuv420p \
    -b:v 2400k -maxrate 4000k -bufsize 6000k -pass 2 -passlogfile "$log" -movflags +faststart "$mp4"
  ffmpeg -y -loglevel error -i "$in" -an -c:v libvpx-vp9 -b:v 2000k -maxrate 3500k -row-mt 1 -tile-columns 2 \
    -deadline good -cpu-used 2 -pix_fmt yuv420p -pass 1 -passlogfile "$log-vp9" -f webm /dev/null
  ffmpeg -y -loglevel error -i "$in" -an -c:v libvpx-vp9 -b:v 2000k -maxrate 3500k -row-mt 1 -tile-columns 2 \
    -deadline good -cpu-used 1 -pix_fmt yuv420p -pass 2 -passlogfile "$log-vp9" "$webm"
  ls -l "$mp4" "$webm"
done
