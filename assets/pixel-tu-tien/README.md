# Bộ tài nguyên hình ảnh — Pixel Tu Tiên · Thiên Khuyết Đạo Lộ

**30 file PNG** pixel art 16-bit cho game tu tiên top-down, vẽ theo GDD
`tài liệu thiết kế game (full spec)` + game đang chạy trong repo.

- **Phong cách:** 16-bit pixel art, tiên hiệp/trung hoa cổ, viền tối, màu rực.
- **Sheet trong suốt:** đã xóa nền magenta `#FF00FF` (floodfill 4 cạnh + tẩy viền) — dùng được ngay.
- **Sheet opaque:** tile & nền (ground/biomes/instances/parallax/title/kết thúc) không cần trong suốt.
- **Dữ liệu máy:** [`manifest.json`](manifest.json) — kích thước thật, lưới cols/rows, mô tả từng ô, gắn cờ GDD.
- **Xem nhanh:** mở [`preview.html`](preview.html) (sinh lại: `python3 tools/build-preview.py`).

## Danh mục

| File | Lưới (cột×hàng) | Kích thước | Trong suốt | Nội dung |
|---|---|---|---|---|
| `characters/hero-nam.png` | 4×4 | 1254×1254 | ✔ | Tu sĩ nam đi 4 hướng × 4 khung |
| `characters/hero-nu.png` | 4×4 | 1246×1263 | ✔ | Tu sĩ nữ đi 4 hướng × 4 khung |
| `characters/hero-anim.png` | 4×4 | 1254×1254 | ✔ | **Animation chém kiếm 4 pha** × 4 hướng |
| `characters/npc.png` | 4×4 | 1230×1278 | ✔ | Trưởng lão · luyện đan sư · thương nhân · đệ tử (trước/sau/trái/phải) |
| `characters/dao-lu.png` | 3×5 | 971×1619 | ✔ | **5 đạo lộ GDD mục 5:** Kiếm Tu · Đan Sư · Ma Tu · Phù Lục Sư · Thể Tu |
| `monsters/yeu-thu-1.png` | 4×4 | 1244×1264 | ✔ | Heo rừng · trúc linh · yêu lang băng · hàn băng yêu |
| `monsters/yeu-thu-2.png` | 4×5 | 1122×1402 | ✔ | Hỏa ma · dung nham khôi lỗi · ma binh · ma cung thủ · hạc tiên |
| `bosses/bosses.png` | 4×4 | 1230×1278 | ✔ | Huyết Nha · Băng Tâm Yêu Vương · Hộ Pháp Ma Tướng · Tâm Ma |
| `bosses/boss-2.png` | 4×4 | 1230×1278 | ✔ | **Triệu Vô Cực** · Cổ Thú Đầm Máu · Kiếm Linh Vạn Kiếm Mộ · Tế Tư Huyết Nguyệt |
| `beasts/linh-thu.png` | 3×6 | 1024×1536 | ✔ | 6 linh thú (trước/nghiêng/sau) |
| `factions/the-luc.png` | 4×1 | 1774×887 | ✔ | **4 thế lực GDD mục 9:** Thái Thanh Kiếm Tông · Huyền Âm Đan Các · Cửu U Ma Môn · Tán Tu Minh |
| `tiles/ground.png` | 8×4 | 1774×887 | — | 32 tile nền: cỏ, đất, đá, cát, nước, cầu… |
| `tiles/biomes.png` | 8×4 | 1774×887 | — | 32 tile: trúc, tuyết, dung nham, ma điện, tiên đảo |
| `tiles/biomes-2.png` | 8×4 | 1774×887 | — | 32 tile **GDD mục 3:** đầm máu, mồ kiếm, void, linh tuyền, phố trấn, ruộng linh… |
| `tiles/instances.png` | 8×4 | 1774×887 | — | 32 tile **GDD mục 4 (phụ bản):** linh tuyền, lò đan, mồ kiếm, huyễn cảnh, tế đàn máu, lôi vực, khe nứt… |
| `tiles/props.png` | 4×2 | 1774×887 | ✔ | Trúc, tảng đá, **bồ đoàn**, đèn lồng, linh thảo, **đá thức tỉnh**, biển báo |
| `tiles/props-2.png` | 4×2 | 1774×887 | ✔ | Tế đàn máu, đan lò, **bia cổ**, đài lôi đài, cổng truyền tống, chuông, giá sách, thùng |
| `buildings/kien-truc.png` | 3×2 | 1536×1024 | ✔ | Nhà trấn/chợ · điện tông môn · tháp · cửa hang bí cảnh · chợ đen · cổng đá |
| `items/icons.png` | 8×4 | 1774×887 | ✔ | 32 icon: đan dược, thảo dược, trang bị, **nguyên liệu cường hóa GDD mục 7** |
| `items/dac-trung.png` | 5×2 | 1983×793 | ✔ | Linh thạch 4 phẩm + **Tàn Phiến Đạo Thư**, Hồn Đăng, Dẫn Lôi Châm, Định Nhân Quả Bàn, Lôi Kiếp Hộ Phù |
| `items/skill-icons.png` | 8×4 | 1774×887 | ✔ | **32 icon kỹ năng** theo 5 đạo lộ (hàng/đạo lộ) |
| `ui/giao-dien.png` | 3×2 | 1536×1024 | ✔ | Hộp thoại, panel, nút, thanh HP/MP/EXP, ô đồ, khung minimap |
| `ui/he-thong.png` | 2×2 | 1222×1287 | ✔ | **Cửa sổ cường hóa · luyện đan · đột phá · tiệm** (GDD mục 7-8) |
| `effects/vfx.png` | 4×2 | 1774×887 | ✔ | Kiếm khí, hỏa cầu, sét, hồi máu, mưa kiếm, băng đâm, độc vụ, trận pháp |
| `effects/loi-kiep.png` | 4×2 | 1774×887 | ✔ | **Lôi kiếp GDD mục 2:** mây lôi, vòng báo trước, 3 tia, 9 tia, Dẫn Lôi Châm, khiên đỡ |
| `bg/parallax.png` | full | 1942×809 | — | Nền núi mây + vết nứt thiên khuyết (parallax) |
| `bg/title.png` | full | 1536×1024 | — | Ảnh title: tu sĩ trên vách đá, đạo thư bay, kiếm phiêu |
| `bg/ket-thuc-bo-thien.png` | full | 1774×887 | — | **Kết 1/3 — Bổ Thiên:** bịt vết nứt trời |
| `bg/ket-thuc-nghich-thien.png` | full | 1672×941 | — | **Kết 2/3 — Nghịch Thiên:** xé lôi kiếp, trời vỡ |
| `bg/ket-thuc-quy-khu.png` | full | 1672×941 | — | **Kết 3/3 — Quy Khư Chủ Tể:** ngai vực nứt (+ New Game Plus) |

## Cắt sprite (slicing)

Ô = `w/cols × h/rows` (đã ghi trong `manifest.json`, làm tròn). Ảnh sinh bằng AI
có thể lệch vài px — cắt trong editor rồi căn giữa sprite trong ô.

```js
// Ví dụ cắt trong Canvas (cell đã làm tròn):
const cols = 4, rows = 4, cw = Math.floor(img.width / cols), ch = Math.floor(img.height / rows);
ctx.drawImage(img, col * cw, row * ch, cw, ch, dx, dy, dw, dh);
```

```css
/* Giữ nét pixel khi scale */
canvas { image-rendering: pixelated; }
```

Quy ước hướng hàng (sheet nhân vật/yêu thú/boss): **hàng 1 = xuống, 2 = trái,
3 = phải, 4 = lên** (trừ `npc`, `dao-lu`, `linh-thu` xem manifest).

## Vẽ lại / tạo thêm asset

```bash
./tools/key.sh path/ten-file.png            # xóa nền magenta sau khi generate_image
python3 tools/build-preview.py              # sinh lại preview.html từ manifest.json
```

Prompt mẫu: kết thúc bằng *"solid flat pure magenta background (#FF00FF), no
gradient, no shadow, no text, no watermark"* cho sheet cần trong suốt.

## Gắn cờ GDD ↔ file

| Mục GDD | File |
|---|---|
| 1 · Cốt truyện / Triệu Vô Cực | `bosses/boss-2.png`, `bg/title.png` |
| 1 · Hồi V — 3 kết thúc | `bg/ket-thuc-bo-thien.png`, `bg/ket-thuc-nghich-thien.png`, `bg/ket-thuc-quy-khu.png` |
| 2 · 6 cảnh giới & Lôi Kiếp | `effects/loi-kiep.png`, `ui/he-thong.png` (đột phá) |
| 3 · 5 map lớn | `tiles/biomes-2.png`, `tiles/biomes.png`, `buildings/kien-truc.png` |
| 4 · Phụ bản / bí cảnh | `tiles/instances.png`, `tiles/props-2.png` |
| 5 · 5 lớp nhân vật & kỹ năng | `characters/dao-lu.png`, `items/skill-icons.png`, `effects/vfx.png` |
| 6 · Cấp phẩm, linh thạch, vật phẩm đặc trưng | `items/icons.png`, `items/dac-trung.png` |
| 7 · Cường hóa +1→+15 | `items/icons.png` (hàng 4), `ui/he-thong.png` |
| 8 · Luyện đan/luyện khí | `items/icons.png` (lò, thảo, phôi), `ui/he-thong.png`, `tiles/props-2.png` |
| 9 · 4 thế lực & cơ duyên | `factions/the-luc.png`, `characters/npc.png` |

## Ghi chú bản quyền

Asset sinh bằng AI cho dự án này — kiểm tra điều khoản dịch vụ tạo ảnh trước khi
thương mại hóa. Không dùng lại asset có bản quyền từ pack ngoài.
