# Asset — Bát Hoang Lục

Game chạy hoàn toàn offline. Tất cả PNG và WAV được đưa vào `game/assets/`; HTML/JS/CSS không gọi CDN, API hoặc tải asset từ mạng khi chơi.

## Bộ đồ họa CC0 được sử dụng

### Kenney — Tiny Town và Tiny Dungeon

- [Tiny Town · Kenney](https://kenney.nl/assets/tiny-town) — CC0 1.0, 16×16.
- [Tiny Dungeon · Kenney](https://kenney.nl/assets/tiny-dungeon) — CC0 1.0, 16×16.
- [Kenney common questions](https://kenney.nl/support) xác nhận asset trên trang là public domain/CC0 và không bắt buộc ghi công.
- Bản atlas được lấy từ mirror `Tiddybub/2d-assets` (`fantasy/tiny-town/Tilemap/tilemap.png` và `fantasy/tiny-dungeon/Tilemap/tilemap.png`); trang Kenney gốc ở trên là nguồn giấy phép và tham chiếu.

Các ô 16×16 được trích từ atlas, ghép thành nhà/cây, tạo biến thể địa hình và đổi bảng màu theo từng vùng. Rock, cảnh tiêu đề và một số chi tiết bổ sung được tạo cho repo này trên cùng lưới pixel.

### NinjaAdventure — ba hiệp khách

- [pixel-boy/NinjaAdventure](https://github.com/pixel-boy/NinjaAdventure) và [Ninja Adventure Asset Pack](https://pixel-boy.itch.io/ninja-adventure-asset-pack) — giấy phép CC0 1.0 được mô tả trên trang itch.io gốc.
- `samurai_blue/sprite.png` → `assets/char/samurai.png`; `ninja_blue/sprite.png` → `assets/char/ninja.png`; `samurai_green/samurai_green.png` → `assets/char/monk.png`.
- Ba hiệp khách dùng sheet 4 cột hướng (`down/up/left/right`) × 7 dòng; 4 dòng đầu là khung di chuyển, các dòng sau dành cho tấn công/nhảy/tử vong. Portrait và ba nhân vật trên cảnh tiêu đề được trích từ khung idle đầu tiên của cùng sheet.

### 0x72 — DungeonTileset II

- [0x72 DungeonTileset II trên itch.io](https://0x72.itch.io/dungeontileset-ii) — trang gốc ghi CC0/Creative Commons Zero v1.0, cho phép sử dụng thương mại.
- Atlas và `tile_list_v1.7` được lấy từ bản sao `marceloferreira357/bun-crawler-client`; giấy phép của asset được xác nhận độc lập trên trang itch.io gốc, không suy ra từ giấy phép repo.
- Các khung idle/run/hit của knight, dwarf, elf, wizzard, goblin, lizard, skeleton, swampy, imp, demon và các sinh vật khác được đóng gói thành sprite sheet 4 khung. Bảng màu được đồng bộ với Kenney để hai bộ trông thống nhất.

Liên kết giấy phép chung: [CC0 1.0 Universal](https://creativecommons.org/publicdomain/zero/1.0/).

## Biến đổi và nội dung tự tạo

- Sprite sheet, portrait, icon, terrain variants, house composition, title scene, recolor và rock là sản phẩm phái sinh/tự tạo cho Bát Hoang Lục từ các asset CC0 trên.
- Không dùng asset Mixel, PixelCrawler, laifuos hoặc các bộ có điều khoản chưa được xác minh trong bản này.
- Nhạc chiptune và hiệu ứng WAV vẫn là âm thanh PCM tự tạo cho repo; không có asset âm thanh bên ngoài.
- Hiệp khách dùng sprite NinjaAdventure CC0; NPC, quái và môi trường dùng Kenney/0x72 CC0. Không có tệp Git LFS pointer hoặc asset mạng tại runtime.

## Lưu ý

`BatHoangLuc.apk` gốc ở thư mục ngoài `game/` không được sửa đổi và không phải nguồn asset của bản HTML5 này. Bản HTML5 mới chưa được build thành APK mới hoặc kiểm thử trên thiết bị Android thật trong môi trường hiện tại.
