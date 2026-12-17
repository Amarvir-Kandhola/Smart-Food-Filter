#!/usr/bin/env bash
# Turn the Playwright recordings into the final MP4: title card, desktop walkthrough,
# phone segment, end card.
# Usage: scripts/demo/make_video.sh VIDEO_DIR OUTPUT.mp4
#   VIDEO_DIR holds desktop.webm and mobile.webm from record_demo.py
set -euo pipefail

IN="$1"
OUT="$2"
TRIM_START="${TRIM_START:-1.2}"   # blank frames before the first page paints
BOLD="${FONT_BOLD:-/usr/share/fonts/google-noto/NotoSans-Bold.ttf}"
REGULAR="${FONT_REGULAR:-/usr/share/fonts/google-noto/NotoSans-Regular.ttf}"
GREEN="0x2e7d32"
DARK="0x1b5e20"
FPS=30
TMP="$(mktemp -d)"
trap 'rm -rf "$TMP"' EXIT

enc=(-c:v libx264 -preset slow -crf 23 -pix_fmt yuv420p -r $FPS)

text() { # file text size colour x y
  echo "drawtext=fontfile=$1:text='$2':fontsize=$3:fontcolor=$4:x=$5:y=$6"
}

# Title card
ffmpeg -loglevel error -y -f lavfi -i "color=c=$GREEN:s=1440x900:d=4:r=$FPS" -vf "\
$(text "$BOLD" 'Smart Food Filter' 84 white '(w-text_w)/2' '(h/2)-110'),\
$(text "$REGULAR" 'A personalised dietary system' 38 0xc8e6c9 '(w-text_w)/2' '(h/2)+5'),\
$(text "$REGULAR" 'Search · Barcode scanning · Suitability checks · Five recommenders' 26 white '(w-text_w)/2' '(h/2)+90'),\
fade=t=in:st=0:d=0.6,fade=t=out:st=3.4:d=0.6" "${enc[@]}" "$TMP/1-title.mp4"

# Desktop walkthrough
ffmpeg -loglevel error -y -ss "$TRIM_START" -i "$IN/desktop.webm" \
  -vf "fps=$FPS,scale=1440:900,fade=t=in:st=0:d=0.5" "${enc[@]}" "$TMP/2-desktop.mp4"
DUR=$(ffprobe -v error -show_entries format=duration -of csv=p=0 "$TMP/2-desktop.mp4")
ffmpeg -loglevel error -y -i "$TMP/2-desktop.mp4" -vf "fade=t=out:st=$(echo "$DUR - 0.5" | bc):d=0.5" \
  "${enc[@]}" "$TMP/2-desktop-faded.mp4"

# Phone segment: the 390x844 recording framed on the brand colour
ffmpeg -loglevel error -y -f lavfi -i "color=c=$DARK:s=1440x900:r=$FPS" -ss 0.8 -i "$IN/mobile.webm" -filter_complex "\
[1:v]fps=$FPS,scale=-2:800,pad=iw+16:ih+16:8:8:color=0x0f1f10[phone];\
[0:v][phone]overlay=x=940:y=(H-h)/2:shortest=1,\
$(text "$BOLD" 'Works on phones too' 56 white 120 '(h/2)-70'),\
$(text "$REGULAR" 'Responsive layout with a slide-out menu' 28 0xc8e6c9 120 '(h/2)+20'),\
fade=t=in:st=0:d=0.5" "${enc[@]}" "$TMP/3-mobile.mp4"
DUR=$(ffprobe -v error -show_entries format=duration -of csv=p=0 "$TMP/3-mobile.mp4")
ffmpeg -loglevel error -y -i "$TMP/3-mobile.mp4" -vf "fade=t=out:st=$(echo "$DUR - 0.5" | bc):d=0.5" \
  "${enc[@]}" "$TMP/3-mobile-faded.mp4"

# End card
ffmpeg -loglevel error -y -f lavfi -i "color=c=$GREEN:s=1440x900:d=5:r=$FPS" -vf "\
$(text "$BOLD" 'Smart Food Filter' 64 white '(w-text_w)/2' '(h/2)-150'),\
$(text "$REGULAR" 'FastAPI · PostgreSQL · MongoDB · React · Material UI' 30 white '(w-text_w)/2' '(h/2)-40'),\
$(text "$REGULAR" 'TF-IDF · collaborative filtering · popularity · SVD (scikit-surprise)' 30 white '(w-text_w)/2' '(h/2)+10'),\
$(text "$REGULAR" 'Product data\: Open Food Facts (ODbL)' 24 0xc8e6c9 '(w-text_w)/2' '(h/2)+90'),\
$(text "$REGULAR" 'BSc Computer Science dissertation · Cardiff University · 2025' 24 0xc8e6c9 '(w-text_w)/2' '(h/2)+130'),\
fade=t=in:st=0:d=0.6,fade=t=out:st=4.4:d=0.6" "${enc[@]}" "$TMP/4-end.mp4"

printf "file '%s'\n" "$TMP"/1-title.mp4 "$TMP"/2-desktop-faded.mp4 "$TMP"/3-mobile-faded.mp4 "$TMP"/4-end.mp4 > "$TMP/list.txt"
mkdir -p "$(dirname "$OUT")"
ffmpeg -loglevel error -y -f concat -safe 0 -i "$TMP/list.txt" -c copy -movflags +faststart "$OUT"
echo "Wrote $OUT ($(ffprobe -v error -show_entries format=duration -of csv=p=0 "$OUT")s)"
