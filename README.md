# Bát Hoang Lục

Bản làm lại offline của game hành hiệp pixel **Bát Hoang Lục**, chạy bằng HTML5/Canvas trên trình duyệt và trong Android WebView. Repo không gọi API, không tải asset từ mạng khi chơi.

## Chơi ngay

Cách 1 — mở trực tiếp:

```text
 game/index.html
```

Cách 2 — chạy static server (khuyến nghị khi muốn thử trên điện thoại cùng mạng):

```bash
python3 -m http.server 8080 --bind 0.0.0.0
# mở http://localhost:8080/game/
```

Từ màn tiêu đề chọn **Bắt đầu hành trình**, chọn một trong ba hiệp khách, rồi nói chuyện với **Bạch Lão** trong Thanh Vân Thôn. Game tự lưu vào `localStorage`; nút **Tiếp tục** dùng để nạp lại.

## Nội dung

- 3 nhân vật với chỉ số và phong cách khác nhau.
- 12 vùng bản đồ: thôn, rừng trúc, đầm lầy, thành phong, tuyết cốc, hang băng, sa mạc, núi lửa, phế thành, U Minh Giới, Cửu Thiên Môn và Vạn Yêu Tháp.
- Quái thường với AI cận chiến, phóng đạn, lao tới, nhảy và bay; 10 boss với chiêu thức và giai đoạn máu thấp.
- Công pháp, tuyệt kỹ, lướt né đòn, đan dược, cấp độ và tu vi.
- Nhiệm vụ chính 15 bước, nhiệm vụ phụ, NPC đối thoại, cửa hàng, luyện đan và cường hoá vũ khí.
- Túi đồ, trang bị, bản đồ du hành nhanh, mini-map, lưu tiến trình.
- Bàn phím, chuột, gamepad và điều khiển cảm ứng.
- Nhạc chiptune và hiệu ứng WAV nội bộ; toàn bộ ảnh là PNG nội bộ.

## Điều khiển

| Hành động | Bàn phím | Cảm ứng |
| --- | --- | --- |
| Di chuyển | WASD / mũi tên | Cần điều khiển bên trái |
| Đánh | J hoặc Space | Nút Đánh |
| Lướt | K hoặc Shift | Nút Lướt |
| Tương tác / đi cổng | E | Nút Tương tác; đứng ở cổng cũng tự chuyển sau một lúc |
| Công pháp 1–4 | 1, 2, 3, 4 | Các nút kỹ năng |
| Hồi máu / hồi linh lực | Q / R | Nút đan đỏ / xanh |
| Tuyệt kỹ (cấp 10) | F | Nút Tuyệt kỹ |
| Túi đồ / bản đồ | Esc hoặc M | Mở menu trong game |

Chuột: bấm vào màn hình để xoay hướng và đánh. Gamepad được hỗ trợ qua Gamepad API của trình duyệt.

## Android WebView

Project nằm trong `android/`:

- `MainActivity.java` tải `file:///android_asset/game/index.html`.
- Bật JavaScript, DOM storage và file access cho game offline.
- Chặn URL ngoài `file:///android_asset/`.
- Gradle tự copy `game/` vào assets trước khi build.

```bash
cd android
./build-apk.sh
# hoặc mở android/ bằng Android Studio và chạy assembleDebug
```

Yêu cầu JDK 17, Android SDK 35 và Gradle 8.7+/AGP 8.5.2. Kết quả dự kiến: `android/app/build/outputs/apk/debug/app-debug.apk`.

**Lưu ý:** môi trường tạo repo hiện không có JDK/Android SDK/Gradle, nên APK mới chưa được build hoặc thử trên thiết bị. `BatHoangLuc.apk` gốc trong repo là tệp cũ, không phải APK mới.

## Kiểm tra

Game không cần npm để chạy. Để chạy bộ smoke test có jsdom:

```bash
npm install
npm test
```

Kiểm tra thêm cú pháp:

```bash
for f in game/js/*.js; do node --check "$f"; done
```

Smoke test dùng jsdom và mock Canvas/Image; nó kiểm tra logic, asset và render call nhưng không thay thế kiểm thử trực quan trên WebView/thiết bị thật.

## Asset và giấy phép

Xem `game/ASSETS.md`. Đồ họa dùng **NinjaAdventure** cho 3 hiệp khách (animation 4 hướng), **Kenney Tiny Town / Tiny Dungeon** cho môi trường và **0x72 DungeonTileset II** cho NPC/quái; đều được ghi CC0 1.0 trên trang gốc. Sprite có animation, địa hình theo vùng, nhà/cây, icon, portrait và cảnh tiêu đề đều nằm trong `game/assets/`; recolor và ghép ô được ghi rõ trong tài liệu. Nhạc/hiệu ứng WAV là nội dung tự tạo. Không có tệp LFS pointer, và game không tải asset từ mạng khi chơi.

## Cấu trúc

```text
game/                 HTML5 game, CSS, JS và asset offline
android/              Project WebView và script build APK
tests/                Smoke test jsdom
BatHoangLuc.apk       Tệp APK gốc, không thay đổi
```
