# game-apk

- `game/`: **Bát Hoang Lục**, game nhập vai pixel nhìn từ trên xuống, chạy offline bằng HTML5. Không cần cài gì: `python3 -m http.server 8080 --directory game`.
- `android/`: vỏ WebView và script đóng gói (`build.sh`) tạo ra `BatHoangLuc-Offline.apk`.
- `BatHoangLuc.apk`: ứng dụng cũ, mở trang bathoangluc.online.
- `tools/`: bộ sinh nhân vật bằng Python (`python3 tools/mkchar.py`) — vẽ lại toàn bộ `game/assets/char/` ở tỉ lệ người lớn thật (40×60 mỗi khung, 7 hàng × 4 hướng).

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
