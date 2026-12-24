#!/usr/bin/env bash
# Sinh www/assets/kenney-tiny-farm/extras.png (các mảnh HÀNG RÀO) từ tranh quảng cáo
# của pack Kenney Tiny Farm (CC0) — pack gốc không có tile hàng rào riêng.
#
# Nguồn ảnh: promo_native.png (480x272, tranh quảng cáo Kenney Tiny Farm — CC0,
# nằm trong pack chính thức tại kenney.nl/assets/tiny-farm).
# Cách dùng:  bash scripts/build-extras.sh <đường-dẫn-promo_native.png>
#
# Toạ độ cắt lấy từ thực tế tranh: hàng rào ngang ở (272,48), góc ở (320,48) và (320,96).
# Màu cỏ nền #84C669 được tách thành trong suốt để sprite ghép lên nền cỏ của game.
set -euo pipefail

P="${1:?Cần đường dẫn tới promo_native.png (tranh quảng cáo Kenney Tiny Farm 480x272, CC0)}"
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
OUT="$ROOT/www/assets/kenney-tiny-farm/extras.png"
TMP="$(mktemp -d)"
trap 'rm -rf "$TMP"' EXIT
cd "$TMP"

convert "$P" -crop 16x16+272+48 +repage -transparent '#84C669' fenceH.png
convert "$P" -crop 16x16+320+64 +repage -transparent '#84C669' fenceV.png
convert "$P" -crop 16x16+320+48 +repage -transparent '#84C669' cornTR.png
convert "$P" -crop 16x16+320+96 +repage -transparent '#84C669' cornBR.png
convert cornTR.png -flop cornTL.png
convert cornBR.png -flop cornBL.png
convert fenceH.png -crop 10x16+0+0 +repage -extent 16x16 postH.png
convert fenceV.png -crop 16x11+0+0 +repage -extent 16x16 postV.png

# Sheet 64x32: hàng 0 = [fenceH, fenceV, postH, postV], hàng 1 = [cornTL, cornTR, cornBL, cornBR]
convert fenceH.png fenceV.png postH.png postV.png +append row0.png
convert cornTL.png cornTR.png cornBL.png cornBR.png +append row1.png
mkdir -p "$(dirname "$OUT")"
convert row0.png row1.png -append "$OUT"
echo "Đã tạo $OUT"
