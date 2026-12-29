# game-apk

- `game/`: **Bát Hoang Nông Trại**, game nông trại thế giới mở pixel nhìn từ trên xuống — trồng trọt, chăn nuôi (gà/bò/cừu/heo), cây ăn quả, máy tưới tự động, mở rộng ruộng và nhà kính, thu phục linh thú và yêu thú hoang dã (linh thú lên cấp, tiến hóa và học kỹ năng theo hệ), quái dị biến mang tiềm năng riêng (Huyết Cuồng, Độc Vụ, Khổng Thể…) có thể rơi bí kíp tuyệt học và truyền dị tính cho linh thú, vũ khí chuyên biệt riêng cho từng nhân vật, hệ trang bị đa dạng theo nhiều hướng build (bạo kích, băng sương đóng băng, huyết ma hút máu, lôi điện giật lan, thiên cơ giảm hồi chiêu, đại địa chuyển phòng thủ thành công lực) kèm set bonus từng bộ, cây kỹ năng mở rộng với 5 tuyệt học bí kíp, đột phá công pháp tới tầng 7 và chuyên tu chọn hướng phát triển riêng cho từng nhân vật từ cấp 20, hiệu ứng kỹ năng nâng cấp cho cả 3 nhân vật, toàn bộ hiệu ứng âm thanh làm lại bằng tổng hợp WebAudio (tiếng rồng ngâm/gầm khi xuất chiêu Thanh Long Ngâm và Thanh Long Phá Thiên, chuông kim cang, sen lửa hồ ly, kiếm ngân, sấm rền, băng vỡ…), nâng cấp cảm giác nhân vật (lao bước tấn công, hào quang nguyên tố vũ khí, bóng lướt theo hệ, hơi thở đứng yên), 8 ô phím tắt kỹ năng (phím 1-8 và Z/X/C/V), số sát thương theo nguyên tố, vệt sáng sau đạn, vòng sáng khởi chiêu và hiệu ứng bùng nổ nova/lốc xoáy đa lớp cho các chiêu diện rộng, rồng Thanh Long phương đông thân mảnh uốn sóng S (sừng hươu thuôn nhọn phân nhánh, râu cong câu trước mõm, bờm dải lụa bay sau gáy, bụng vàng chia đốt ở đáy thân, bốn chân vuốt vàng đạp mây) cho tuyệt kỹ Thanh Long Phá Thiên, hiệu ứng kỹ năng làm lại toàn bộ cho cả 3 lớp nhân vật (sen lửa hồ ly, bàn tay kim cang, vệt kiếm rơi và các lớp bùng nổ nguyên tố mới cho từng chiêu), toàn bộ icon vũ khí/giáp vẽ lại theo phong cách thống nhất và giáp độc quyền mới cho từng lớp nhân vật, mở khóa toàn bộ linh thú cho tài khoản full, bộ trang bị Tinh Hà và bản đồ endgame Tinh Sa Đảo, tự động đánh quái bằng phím G, ngày–đêm và thời tiết, cùng cốt truyện tu tiên sẵn có — màn hình tiêu đề có sẵn nút tạo tài khoản max cấp 45 đầy tài nguyên, chạy offline bằng HTML5. Không cần cài gì: `python3 -m http.server 8080 --directory game`.
- `android/`: vỏ WebView và script đóng gói (`build.sh`) tạo ra `BatHoangLuc-Offline.apk`.
- `BatHoangLuc.apk`: ứng dụng cũ, mở trang bathoangluc.online.

## Sửa game

- `game/js/data.js`: chỉ số, vật phẩm, trang phục, công pháp, quái, trùm.
- `game/js/maps.js`: 12 bản đồ, đường nối, nhiệm vụ chính và phụ.
- `game/js/skills.js`: công pháp, tuyệt kỹ, Vạn Yêu Tháp.
- `game/js/vfx.js`: hiệu ứng, ánh sáng, thời tiết.
- `game/js/story.js`: lời thoại.
- `game/js/bosses.js`: chiêu của trùm.

Trước khi đóng gói bản mới, tăng `versionCode` trong `android/AndroidManifest.xml`.

## Khoá ký

`android/key.pem` và `android/cert.pem` được tạo ở lần đóng gói đầu tiên và không đưa lên Git. Hãy sao lưu: mất khoá thì bản mới không cài đè được lên bản cũ.

## Ghi công

Đồ hoạ, nhạc, âm thanh: Ninja Adventure Asset Pack của pixel-boy và AAA (CC0). Phông chữ: Handjet (SIL OFL 1.1). Tranh nhân vật, bản đồ thế giới và ba hiệu ứng tuyệt kỹ (`game/assets/art`, `game/assets/fx/v_*.png`) được tạo bằng AI. Trang phục và cánh được vẽ lại từ hình của Ninja Adventure.
