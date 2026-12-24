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
- **Đồ họa:** pixel vẽ bằng code Canvas, Y-sorting, ngày/đêm, minimap, mũi tên nhiệm vụ. Chạy được trên GitHub Pages (static).

## Cấu trúc
```
index.html            Khung game + HUD + panel + điều khiển cảm ứng
css/style.css
js/data.js            Dữ liệu: cảnh giới, linh căn, kỹ năng, công pháp, linh thú, map, quest
js/audio.js           Âm thanh Web Audio
js/ui.js              Tạo nhân vật, HUD, panel, hộp thoại, modal đột phá
js/game.js            Engine: combat, AI, boss, auto, đột phá/độ kiếp, render, lưu game
docs/tu-tien-pixel/   Bộ tài liệu thiết kế thu thập từ mạng (cốt truyện, hệ thống, tài nguyên)
manifest.webmanifest  PWA (cài lên màn hình điện thoại)
```

## Nguồn thiết kế
Xem `docs/tu-tien-pixel/05-hieu-ung-am-thanh-tai-nguyen.md` — danh mục repo VN/CN mã nguồn mở,
asset Xianxia trên itch.io, pack CC0 và engine template đã đối chiếu khi xây dựng bản này.

## Đưa lên GitHub Pages
1. Push repo lên GitHub, vào **Settings → Pages**.
2. Chọn **Deploy from a branch**, nhánh chứa game, thư mục `/ (root)`, bấm Save.
3. Mở địa chỉ `https://<user>.github.io/<repo>/` trên điện thoại/chrome → *Add to Home screen* để cài như app.
