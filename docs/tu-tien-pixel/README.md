# Game Pixel Tu Tiên — Góc Nhìn Từ Trên Xuống (Top-Down)

> Bộ tài liệu thu thập + tổng hợp từ mạng (GitHub VN/Trung Quốc, itch.io, OpenGameArt,
> wuxiatales, xianxia.dev…) thành một bản thiết kế thống nhất, dùng thẳng để làm game.
> Không bê nguyên code/asset của ai — mọi số liệu dưới đây là bản tổng hợp/chỉnh lại
> cho thể loại **ARPG top-down pixel**, kèm link nguồn gốc ở từng mục.

## Đọc theo thứ tự nào?

| File | Nội dung | Khi nào cần |
|---|---|---|
| [01-cot-truyen.md](01-cot-truyen.md) | Cốt truyện đầy đủ: thế giới, 10 chương theo cảnh giới, NPC, phe phái, tuyến lựa chọn (chính đạo / tán tu / ma đạo), bí cảnh | Viết dialogue, quest, map |
| [02-tu-luyen-linh-can-thuoc-tinh.md](02-tu-luyen-linh-can-thuoc-tinh.md) | Hệ thống tu luyện, đột phá, độ kiếp, tâm ma, thọ nguyên; linh căn (11 loại); toàn bộ thuộc tính + công thức | Code progression, cân bằng |
| [03-cong-phap-nhanh-ky-nang.md](03-cong-phap-nhanh-ky-nang.md) | Công pháp, nhánh kỹ năng theo 5 hệ + biến dị, kỹ năng **chủ động / tự động / bị động / tuyệt kỹ**, VFX từng chiêu | Code combat, skill tree UI |
| [04-boss-linh-thu-phap-bao-luyen-dan.md](04-boss-linh-thu-phap-bao-luyen-dan.md) | Boss (pattern, phase, loot), linh thú (14 con + tiến hóa + cưỡi/biến hình), pháp bảo, luyện đan/luyện khí, tông môn, động phủ | Code content |
| [05-hieu-ung-am-thanh-tai-nguyen.md](05-hieu-ung-am-thanh-tai-nguyen.md) | VFX, SFX/nhạc, **danh mục tài nguyên tải được**: game mẫu VN mã nguồn mở, asset Xianxia trên itch.io, pack CC0, engine template — kèm license | Tải asset, dựng prototype |
| [06-lo-trinh-mvp-apk.md](06-lo-trinh-mvp-apk.md) | Lộ trình làm MVP → APK: chọn engine, điều khiển điện thoại, auto-farm, lưu game, thứ tự ưu tiên | Bắt đầu code |
| [07-mo-rong-noi-dung.md](07-mo-rong-noi-dung.md) | **Mở rộng v1.2 đã code vào game:** Hồi V-VI (q9-q12), 2 map cuối + Triệu Vô Cực, Đạo Tâm/kính mạch, 8 kỹ năng, 4 linh thú, 6 bậc trang bị, 6 vật phẩm mới | Xem nội dung đã triển khai, mở rộng tiếp |

Dữ liệu máy-đọc-được (import thẳng vào game): thư mục [`data/`](data/)
— `realms.json`, `spirit_roots.json`, `attributes.json`, `skills.json`,
`gongfa.json`, `bosses.json`, `spirit_beasts.json`, `best_vn_repos.json` (tham khảo nhanh).

## Kết luận nhanh (chọn hướng này nếu chưa quyết)

1. **Góc nhìn:** top-down 2.5D, tile **32×32**, nhân vật ~32×48 (hoặc sprite lớn kiểu
   Tien-dao-game). 16×16 rẻ hơn nhưng chữ/số khó đọc trên điện thoại — repo này hướng tới APK.
2. **Gameplay lõi:** ARPG thời gian thực 360° (đánh tay + auto-cast tùy chọn),
   combo 3 nhịp + kiếm khí, lướt né i-frame, ngự kiếm bay qua vật cản.
3. **Vòng lặp:** khám phá map → giết yêu thú (auto-farm được) → rớt linh thạch/
   yêu đan/linh thảo → đả tọa luyện hóa tu vi → đột phá cảnh giới + độ kiếp →
   mở hệ mới (linh thú, pháp bảo, công pháp cấp cao) → bí cảnh/boss → cảnh giới tiếp.
4. **Engine:**
   - Muốn **APK thật, lâu dài** → **Godot 4** (export Android, có sẵn Xianxia VFX pack cho Godot).
   - Muốn **prototype nhanh nhất, chơi trên trình duyệt rồi đóng gói** → HTML5 Canvas/PixiJS
     như các repo VN ở mục 05 (Capacitor → APK). Ba repo VN top-down đã chạy được theo hướng này.
5. **Tài nguyên miễn phí đủ làm MVP:** bản *Lite/free sample* của Jianghu Immortal Peaks,
   Mossforge Xianxia, Kenney Roguelike CC0, 0x72 Dungeon II CC0 — xem danh sách tải-ưu-tiên ở 05.

## Cảnh giới chuẩn dùng trong bản thiết kế này

Phàm (chưa tu) → **Luyện Khí → Trúc Cơ → Kim Đan → Nguyên Anh → Hóa Thần →
Luyện Hư → Hợp Thể → Đại Thừa → Độ Kiếp → Phi Thăng (Chân Tiên)**.
Mỗi đại cảnh giới 4 tiểu cảnh (Sơ/Trung/Hậu/Đỉnh) — Luyện Khí dùng 9–13 tầng
(theo từng game mà khác; bản này chốt **9 tầng** cho dễ cân bằng trên mobile).
Chi tiết + công thức đột phá: file 02.
