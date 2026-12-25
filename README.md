# game-apk

- `game/`: **Bát Hoang Lục**, game nhập vai pixel nhìn từ trên xuống, chạy offline bằng HTML5. Không cần cài gì: `python3 -m http.server 8080 --directory game`.
- `android/`: vỏ WebView và script đóng gói (`build.sh`) tạo ra `BatHoangLuc-Offline.apk`.
- `BatHoangLuc.apk`: ứng dụng cũ, mở trang bathoangluc.online.
- `tools/`: bộ sinh nhân vật bằng Python (`python3 tools/mkchar.py`) — vẽ lại toàn bộ `game/assets/char/` ở tỉ lệ người lớn thật (40×60 mỗi khung, 7 hàng × 4 hướng).

## Tạo hình nhân vật

Ba nhân vật lấy tạo hình theo ảnh mẫu (nam: tóc đen dựng, ở trần, khố trắng; nữ: búi tóc cao, yếm trắng, váy quấn):

- Đầu kiểu anime: `spritelib.draw_head_big()` — đầu to hơn (15/60 khung), mắt lớn 2×3 có lòng trắng/tròng/highlight, lông mày đậm, mũi–miệng nhỏ, tóc dựng nhiều lớp (nam) và búi tóc cài trâm (nữ). Bật bằng `big_head=True` trong `tools/styles.py`.
- Thân mảnh: `torso_rows()` có bảng riêng cho `big_head` (vai 9px, eo 5px), tay ôm sát thân và có đường phân cách, chân thon, bàn chân đất (`bare_legs`, `barefoot`).
- Trang phục nền: `garment='bare'` (ở trần + khố trắng có nút buộc và vạt rủ) và `garment='halter'` (dải yếm + váy quấn chữ V). Chín bộ ngoại trang vẫn phủ lên trên và tự che chân trần.
- Chân dung: `game/assets/face/*.png` và thẻ chọn nhân vật `game/assets/art/*.png` sinh lại từ chính sprite để không lệch tạo hình.
- Bảng tên + chip cảnh giới/phẩm và nhãn `Yêu thú cấp N` vẽ trên canvas trong `game/js/entities.js`.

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
