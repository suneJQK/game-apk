# Tiên Hiệp Tu Tiên — Pixel Top-Down (game-apk)

Game nhập vai **tu tiên pixel góc nhìn từ trên xuống** trong trình duyệt (HTML5 Canvas thuần, không cần build).
Mở `index.html` bằng một static server là chơi ngay; đóng gói APK sau bằng Capacitor nếu muốn.

## Chơi ngay

```bash
python3 -m http.server 8000 --bind 0.0.0.0
# mở http://localhost:8000
```

Hoặc mở trực tiếp `index.html` trên trình duyệt hiện đại (một số tính năng lưu game cần http/https).

## Cách chơi

1. **Tạo nhân vật:** đặt tên, chọn Nam/Nữ, chọn đạo lộ (Kiếm/Thể/Đan/Phù), đo linh căn ngẫu nhiên.
2. **Làm truyện theo chương** (hộp nhiệm vụ + mũi tên vàng chỉ đường): thức tỉnh linh căn → hái Thanh Tâm Thảo → diệt yêu thú Trúc Hải → đả tọa đột phá → Bí cảnh Huyết Nha cứu Tiểu Hỏa → Trúc Cơ (độ lôi kiếp) → hạ Băng Tâm Yêu Vương → Kim Đan, qua Ma Đàn hạ Hộ Pháp Ma Tướng → đối mặt Tâm Ma tiền thế ở Nguyên Anh.
3. **Tu luyện:** đánh quái rơi linh thạch/yêu đan → đứng trên bồ đoàn giữ nút **Tu** (E) để luyện hóa tu vi → đầy tu vi thì bấm **Đột Phá**. Đại cảnh có lôi kiếp thật trên map: né vòng sét báo trước.
4. **Kỹ năng:** đánh thường combo 3 nhịp; 3 ô chiêu chủ động; kỹ năng bị động luôn bật khi gắn; Tuyệt kỹ/Pháp Tướng khi Nộ 100% (nút **HÓA** / phím R). Mở panel **Kỹ năng** (Tab) để gắn chiêu theo cây của đạo lộ.
5. **Auto farm:** nút **AUTO** ở góc phải — tự tìm quái, tự đánh, tự dùng chiêu đã gắn, tự uống Hồi Nguyên Đan khi HP < 30%, tự nhặt đồ.
6. **Linh thú:** hạ boss nhận Tiểu Hỏa; đánh tinh anh (★) yếu máu rồi bấm **F** để thu các linh thú khác (Thanh Vũ Linh Hồ, Tuyết Bối Tiểu Quy, Xích Hỏa Tước cưỡi bay, Dao Quang Lộc...).
7. **Ngự kiếm:** từ Trúc Cơ bấm **Bay** (Shift) để bay qua dung nham, tốn linh lực.

### Điều khiển
| Hành động | Điện thoại | PC |
|---|---|---|
| Di chuyển | Cần ảo bên trái | WASD / mũi tên |
| Đánh | **ĐÁNH** (giữ) | J / Space |
| Lướt né (i-frame) | **Né** | K |
| Chiêu 1–3 | 3 nút chiêu | 1 · 2 · 3 |
| Tuyệt kỹ / Pháp Tướng | **HÓA** | R |
| Đan hồi phục | **Đan** | Q |
| Đả tọa | Giữ **Tu** | Giữ E (trên bồ đoàn) |
| Tương tác / NPC / đá thức tỉnh | **E** | E |
| Thu linh thú | — (PC) | F |
| Nhân vật / Kỹ năng / Túi | ☰ | Tab |
| Bản đồ nhiệm vụ | ☰ → Nhiệm vụ | M |

## Hệ thống đã có

- **Tu luyện & đột phá:** 10 cảnh giới Phàm → Luyện Khí (9 tầng) → Trúc Cơ → Kim Đan → Nguyên Anh → … → Phi Thăng, tỉ lệ đột phá theo căn cốt/ngộ tính/tâm cảnh + Phá Cảnh Đan + bảo hiểm thất bại, Tâm Ma, phẩm chất Kim Đan, độ kiếp có sét thật, Tâm Ma mirror build của người chơi.
- **Linh căn:** Giả Ngũ Hành/Tứ Hệ, Chân Song/Tam Hệ, Thiên Linh Căn, Biến Dị Lôi, Hỗn Độn Căn... với tốc tu luyện khác nhau.
- **Công pháp & trang bị:** 4 công pháp (Hoàng→Thiên), 6 ô đồ, pháp bảo rơi theo phẩm từ Linh Khí tới Tiên Khí, tự mặc đồ mạnh hơn.
- **Boss:** Huyết Nha, Băng Tâm Yêu Vương, Hộ Pháp Ma Tướng — pattern báo trước (vòng đạn, lao, chém vòng, triệu hồi), 3 phase cuồng nộ, rơi đồ đảm bảo.
- **Linh thú:** đi theo tự đánh/hỗ trợ/khiên/cưỡi bay, thu phục bằng F.
- **Luyện đan/phường thị:** mua/bán đan dược, Hồi Nguyên Đan, Tụ Khí Đan, Thanh Tâm Đan, Phá Cảnh Đan.
- **Âm thanh:** tổng hợp bằng Web Audio (đàn tranh ngũ cung, chuông, kiếm, sấm) — không cần file nhạc.
- **Mở rộng v1.2:** 2 map cuối (Vạn Kiếm Mộ Địa, Quy Khư Biên Giới) + boss Triệu Vô
  Cực, nhiệm vụ Hồi V-VI (q9→q12), 8 kỹ năng Hóa Thần+, 4 linh thú, 6 bậc trang bị
  theo GDD, 6 vật phẩm mới, **Đạo Tâm & Độ bền kinh mạch** trong công thức đột phá.
  Chi tiết: `docs/tu-tien-pixel/07-mo-rong-noi-dung.md`.
- **Lưu game:** tự động vào `localStorage`, có nút Tiếp tục khi vào lại.
- **Đồ họa (bản v2 — Asset Edition):** render toàn bộ bằng **pixel-art sheet thật** (`assets/pixel-tu-tien/` — 31 ảnh gốc GDD + 23 sheet đã scale): nền theo khu vực, chủ yếu 4 hàng hướng × 4 khung, boss 96px, linh thú, cây/cửa hàng/cổng bí cảnh, icon đan dược & kỹ năng. Có màn hình tiêu đề bằng ảnh `bg/title.png`, Y-sorting, ngày/đêm, minimap, mũi tên nhiệm vụ. Chạy được trên GitHub Pages (static).

## Bản v2 — Asset Edition (xây dựng lại từ đầu)
- **`js/assets.js` (Sprites):** manifest 23 sheet (grid cols×rows, cell size = size game), nạp sớm khi mở trang, `draw()` cắt frame theo chỉ số, `iconStyle/itemIcon/skillIcon` sinh CSS background cho túi/chiêu.
- **`js/game.js` v2:** viết lại tầng render theo sprite (diễn hoạt đánh 4 khung, hướng theo |dy|>|dx|, boss/linh thú/npc/props/buildings từ sheet) — giữ nguyên logic đã kiểm thử: combat combo, Đột phá + Độ kiếp Hồi IV (Hỏa Nguyên Anh), Nhiệp Đạo Hồi V, auto farm, thu phục linh thú bằng F, công thức Đạo Tâm/kính mạch.
- **`STORY` trong `js/data.js`:** intro + 13 thoại chương (q0–q12, hồi I→V) + 3 kết cục (Bổ Thiên / Nghịch Thiên / Quy Khư) — hiển thị qua `#dialogBox`, nút 📖 trong tab Nhiệm vụ.
- **UI v2 (`index.html` + `js/ui.js`):** title screen, modal tạo nhân vật (giới tính · đạo lộ · linh căn), HUD thanh HP/MP/Tu vi/Nộ, bảng 6 tab, hộp thoại, modal đột phá, overlay kết cục.
- **Pipeline ảnh:** `tools/key.sh` (chroma-key nền trắng, ImageMagick) → `convert -filter box -resize WxH!` về cell size (hero/npc 72, boss 96, tile 48, linh thú 64, nhà 160…).
- **Smoke test:** `node tools/smoke-test.js` → **38/38 PASS** (stub DOM/Canvas, nạp data+assets+ui+game thật, chạy vòng lặp,_assert Sprites.draw + đối chiếu ID HTML↔JS, quest/đột phá/boss/UI v2); `node tools/dom-test.js` → **43/43 PASS** (jsdom mô phỏng người chơi thật).

## Bản v2.1 — Map & Motion (vẽ lại bản đồ + chuyển động)
- **Mạng đường đi thật** (`ROADS` trong game.js): 8 trục đường nối Làng → Trúc Hải/Huyết Nha → Băng Cốc → Vạn Hải → Ma Điện → Vạn Kiếm Mộ Địa → Quy Khư, raster thành **tile lát theo zone** (đất/đá tuyết/slate…), thắng cả nước — chỗ giao = **cầu tre** qua suối Trúc Hải.
- **Địa hình có thật**: ao làng + suối Trúc Hải (tile nước, viền cát) **chặn di chuyển** bằng vòng chướng ngại, chỉ qua cầu; vách đá viền map; vệt cỏ/đá loang bằng value-noise mượt (không còn checkerboard); Ma Điện đổi sang tile tím tối, Vạn Hải tile xanh biển.
- **Vật thể dọc đường**: đèn đường phát sáng về đêm, bảng chỉ đường tại ngã ba, cổng đá 4 cửa ải, cầu tre, nhà quay mặt ra đường cái, cây không mọc lên lộ; minimap vẽ luôn đường + nước.
- **Chuyển động mô hình** (sheet quái/thú/NPC chỉ có 4 hướng nên làm procedural theo **nhịp bước chân ~2 bước/giây**):
  người chơi — diễn hoạt 4 khung đi thật (tốc độ đọc rõ ~7,5 khung/giây) + nhún/lắc thân theo nhịp + bụi đường + lunge khi đánh + vệt gió khi lướt + bay lơ lửng; **đứng nghỉ = thở chậm** (nhún 2,6px + phồng ngực ±2,4% + lửng người, kể cả lúc thiền) + **bóng chạm đất** co theo độ nhún;
  quái — **BƯỚC CHÂN thật** (nhún 3px TẬN đất + lắc thân 0,10 rad + sang ngang vuông góc hướng, phase riêng từng con), **đứng nghỉ thở rõ** (nhún 2,4px + phồng ngực ±2,2%), bóng tối co theo độ nhún → không còn "bay lơ", spawn hiện dần, lao ra + nở người khi đánh, quay mặt về mục tiêu, cuồngộ co giãn, quẫy nước đứng yên nhanh hơn;
  linh thú — nhịp chạy chậm 1,6 lần/giây, nhún 3px + bóng theo độ nhún + cắn lao; NPC — thở + lắc người + bóng; đèn lấp lánh về đêm.

## Cấu trúc
```
index.html            UI v2: title screen + HUD + panel 6 tab + hội thoại + đột phá + kết cục
css/style.css         Style v2 (title art, HUD bar, dialog, modal)
js/data.js            Dữ liệu + STORY (cốt truyện 5 hồi, lời NPC, kết cục)
js/audio.js           Âm thanh Web Audio
js/assets.js          Sprites: manifest sheet, load, draw frame, icon CSS
js/ui.js              UI v2: title/tạo nhân vật, bảng, dialog, break, ending
js/game.js            Engine v2: sprite renderer + combat/AI/boss/auto/đột phá/lưu
assets/pixel-tu-tien/           31 ảnh pixel-art gốc + manifest + preview + key.sh
assets/pixel-tu-tien/scaled/    23 sheet đã scale = size cell game (dùng khi render)
docs/tu-tien-pixel/   Bộ tài liệu thiết kế (cốt truyện, hệ thống, tài nguyên, mở rộng)
tools/                key.sh (chroma key), smoke-test.js
manifest.webmanifest  PWA (cài lên màn hình điện thoại)
```

## Nguồn thiết kế
Xem `docs/tu-tien-pixel/05-hieu-ung-am-thanh-tai-nguyen.md` — danh mục repo VN/CN mã nguồn mở,
asset Xianxia trên itch.io, pack CC0 và engine template đã đối chiếu khi xây dựng bản này.

## Đưa lên GitHub Pages
1. Push repo lên GitHub, vào **Settings → Pages**.
2. Chọn **Deploy from a branch**, nhánh chứa game, thư mục `/ (root)`, bấm Save.
3. Mở địa chỉ `https://<user>.github.io/<repo>/` trên điện thoại/chrome → *Add to Home screen* để cài như app.
