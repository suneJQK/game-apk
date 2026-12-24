#!/usr/bin/env bash
# Xóa nền magenta (#FF00FF) -> PNG trong suốt cho sprite sheet.
# Dùng khi vẽ lại asset bằng generate_image (nền phẳng #FF00FF).
# Cú pháp: ./key.sh <file.png> [file2.png ...]
# Yêu cầu: ImageMagick (convert).
set -euo pipefail
[ $# -ge 1 ] || { echo "usage: $0 <png...>"; exit 1; }

key() {
  local in="$1"
  local dims w h
  dims=$(identify -format "%w %h" "$in")
  w=${dims% *}; h=${dims#* }
  convert "$in" -fuzz 20% \
    -fill none -draw "matte 0,0 floodfill" \
    -fill none -draw "matte $((w-1)),0 floodfill" \
    -fill none -draw "matte 0,$((h-1)) floodfill" \
    -fill none -draw "matte $((w-1)),$((h-1)) floodfill" \
    -fill none -draw "matte $((w/2)),0 floodfill" \
    -fill none -draw "matte $((w/2)),$((h-1)) floodfill" \
    -fill none -draw "matte 0,$((h/2)) floodfill" \
    -fill none -draw "matte $((w-1)),$((h/2)) floodfill" \
    -fuzz 9% -transparent '#FF00FF' \
    -channel A -morphology Erode square:1 +channel \
    "$in"
  echo "keyed: $in"
}

for f in "$@"; do key "$f"; done
