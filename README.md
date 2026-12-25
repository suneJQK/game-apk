# game-apk

- `game/`: **Bát Hoang Lục**, game nhập vai pixel nhìn từ trên xuống, chạy offline bằng HTML5. Không cần cài gì: `python3 -m http.server 8080 --directory game`.
- `android/`: vỏ WebView và script đóng gói (`build.sh`) tạo ra `BatHoangLuc-Offline.apk`.
- `BatHoangLuc.apk`: ứng dụng cũ, mở trang bathoangluc.online.
- `tools/`: bộ sinh nhân vật bằng Python (`python3 tools/mkchar.py`) — vẽ lại toàn bộ `game/assets/char/` ở tỉ lệ người lớn thật (40×60 mỗi khung, 7 hàng × 4 hướng).

## Hiệu ứng hành động

Sheet nhân vật: **80 × 624** = 4 hướng × **26 hàng** (khung 20 × 24, nhân vật cao 24px): thở 4, đi 6, chém 6, vận công 5, đau–gục 5 — theo bố cục ảnh mẫu và thông số khuyến nghị của
sprite-animator (Celpix): idle 2 khung 5 fps ping-pong, walk 4 khung 9 fps loop, chém 4 khung 14 fps once
(có khung lấy đà), lướt 1 khung, vận công 1 khung.

| Hàng | Động tác | Engine dùng khi |
| --- | --- | --- |
| 0–1 | thở | đứng yên (`Player.frame()`) |
| 2–5 | bước chân | đang di chuyển, 9 fps |
| 6–9 | chém (lấy đà → vung → theo đà → thu) | `atkT > 0`, chọn khung theo tiến độ đòn |
| 10 | lướt | `dashT > 0` (cả vệt bóng mờ) |
| 11 | vận công | `poseT > 0` (tuyệt kỹ) |

- `python3 tools/mkgif.py` xuất GIF xem trước vào `docs/anim-*.gif`; `docs/animations.html` là bảng xem các động tác.
- Muốn chỉnh tay: mở sprite-animator, tải sheet, đặt cột 4 / hàng 12, bật **Feet (Bottom)** rồi xuất GIF/strip.

## Tạo hình nhân vật

Sprite nhân vật vẽ ở khung **20 × 30** (bằng nửa khung 40 × 60 trước đây), sheet 80 × 210 gồm 4 hướng × 7 hàng.

- Bộ vẽ riêng cho cỡ nhỏ: `tools/mini.py` — vẽ thẳng ở 20 × 30 (không thu nhỏ ảnh lớn, nên vẫn giữ được mắt, tóc, khố/váy).
- Đầu kiểu anime: tóc dựng nhiều mũi (nam) / búi cài trâm (nữ), mắt 2 × 2 có lòng trắng – tròng – highlight, lông mày, mũi, miệng, má hồng; nhìn nghiêng có sống mũi.
- Trang phục nền: `garment='bare'` (ở trần + khố trắng có nút buộc), `garment='halter'` (yếm + váy quấn), `robe/gown/tunic/armor` cho ngoại trang và dân làng; mũ/mão/sừng vẽ gọn trong `mini.gear()`.
- Chân dung `game/assets/face/*.png` và thẻ chọn nhân vật `game/assets/art/*.png` vẫn lấy từ bản vẽ lớn 40 × 60 (`tools/mkportraits.py`) để nét hơn.
- Sinh lại toàn bộ: `python3 tools/mkchar.py && python3 tools/mkportraits.py`.
- Bảng tên + chip cảnh giới/phẩm và nhãn `Yêu thú cấp N` vẽ trên canvas trong `game/js/entities.js`; vũ khí, khiên, hào quang, cánh pháp tướng tự co theo chiều cao sprite (`Player.kc()`).

## Tu luyện, đột phá và trang bị (theo hướng Bát Hoang Lục online)

- **Chín cảnh giới × bốn kỳ** = 36 bậc: Luyện Khí → Trúc Cơ → Kim Đan → Nguyên Anh → Hoá Thần →
  Luyện Hư → Hợp Thể → Đại Thừa → Độ Kiếp, mỗi cảnh giới có Sơ · Trung · Hậu · Viên mãn.
- **Đột phá**: tu vi đầy ở kỳ Viên mãn thì dừng lại, mở tab Nhân vật → nút *Đột phá*. Cửa sổ Đột phá
  có bảng kiểm, tỉ lệ `X% ~ Y%` và màn **độ kiếp né sét** (Tam Cửu → Cửu Cửu); né càng nhiều phẩm càng cao.
  Hỏng thì mất 10% tu vi và +1 đạo tâm (5 đạo tâm thì lần sau chắc chắn thành).
- **Vật phẩm độ kiếp**: Định Tâm Hương (+2 đạo tâm), Hộ Đạo Phù (hỏng không mất tu vi),
  Nguyên Khí Châu (+6% tỉ lệ mỗi viên). Khí vận tăng dần theo số yêu quái đã diệt, giúp ra đồ phẩm cao.
- **Phẩm trang bị**: Phàm · Linh · Bảo · Tiên · Thần phẩm (chỉ số nhân theo phẩm), **Tinh luyện** +1…+10,
  **Hoán Phôi** đổi phẩm bằng linh thạch + Huyền Thiết; yêu vương rơi đồ có phẩm ngẫu nhiên.
- **Yêu thú 16 bậc**, Yêu lục ghi bậc từng loài và bậc của yêu vương.

## Sửa game

- `game/js/data.js`: chỉ số, vật phẩm, trang phục, công pháp, quái, trùm.
- `game/js/maps.js`: 12 bản đồ, đường nối, nhiệm vụ chính và phụ.
- `game/js/skills.js`: công pháp, tuyệt kỹ, Vạn Yêu Tháp.
- `game/js/vfx.js`: hiệu ứng, ánh sáng, thời tiết.
- `game/js/story.js`: lời thoại.
- `game/js/bosses.js`: chiêu của trùm.

Trước khi đóng gói bản mới, tăng `versionCode` trong `android/AndroidManifest.xml` (hiện là 3 / 2.1.0).

## Nhân vật

- `tools/styles.py`: bảng màu, kiểu tóc và trang phục của 3 nhân vật chính, 7 bộ trang phục (bamboo, crane, flame, fox, royal, nether) và 19 NPC.
- `tools/spritelib.py`: bộ vẽ theo từng bộ phận (đầu, thân, tay áo, gấu áo, giày, kiếm, khiên, mũ...). Khung 40×60, nhân vật cao ~52px (5,3 đầu); hàng 0-3 đi bộ, 4 đánh, 5 lướt, 6 đứng yên.
- `tools/mkchar.py`: ghi đè toàn bộ 40 sprite vào `game/assets/char/`. Sửa màu/tóc/áo trong `styles.py` rồi chạy lại là xong.
- `tools/render/lineup.mjs`: chụp thử cảnh trong game mà không cần trình duyệt (jsdom + `@napi-rs/canvas`), dùng để so tỉ lệ nhân vật với quái/NPC.
- Toạ độ neo trong engine: `js/entities.js` (`Player.draw`, `Mob.draw`), `js/game.js` (NPC, tên, mũi tên hội thoại), `js/ui.js` (`pickHero`), `game/style.css` (`.lk`, thẻ nhân vật).

## Khoá ký

`android/key.pem` và `android/cert.pem` được tạo ở lần đóng gói đầu tiên và không đưa lên Git. Hãy sao lưu: mất khoá thì bản mới không cài đè được lên bản cũ.

## Ghi công

Đồ hoạ, nhạc, âm thanh: Ninja Adventure Asset Pack của pixel-boy và AAA (CC0). Phông chữ: Handjet (SIL OFL 1.1). Sprite nhân vật do `tools/` sinh ra (dựa trên dáng và bảng màu của pack gốc). Tranh nhân vật, bản đồ thế giới và ba hiệu ứng tuyệt kỹ (`game/assets/art`, `game/assets/fx/v_*.png`) được tạo bằng AI. Trang phục và cánh được vẽ lại từ hình của Ninja Adventure.

## Xem trước giao diện

Mở `docs/preview-ui.html` (hoặc `python3 -m http.server 8100` rồi vào `/docs/preview-ui.html`) để xem bảng màu, tạo hình nhân vật 4 hướng, thang 9 cảnh giới, cửa sổ Đột phá, phẩm trang bị và yêu lục bậc.
