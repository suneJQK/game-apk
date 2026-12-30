# game-apk

- `game/`: **Bát Hoang Lục · REBORN (v15.0.0)**, game nông trại – tu tiên thế giới mở pixel nhìn từ trên xuống, làm lại toàn bộ hệ thống tiến triển đến **cấp 200**:
  - **Cốt truyện Chương I + II**: Phàm Nhân diệt Cửu U Ma Long bằng ba Linh Ấn như bản gốc, sau đó Cửu Thiên Môn hé mở — Chương II "Thiên Môn Mở" đưa người chơi lên Tinh Sa Đảo tịnh hoá yêu khí trời giáng, yết kiến Thiên Sứ ở Hồng Diệp Thành và bước lên tiên đồ.
  - **5 lớp nhân vật**: 3 lớp cũ (Kiếm Tu Lý Trường Phong, Yêu Nữ Huyền Mị, Thể Tu Thạch Hùng) + 2 lớp mới: **Thần Xạ** Lâm Thanh Tùng (cung tu tầm xa chí mạng) và **Ảnh Tu** Dạ Vô Ngân (sát tu thuấn thân), mỗi lớp có bộ công pháp riêng, 3 hướng chuyên tu, vũ khí/giáp độc quyền theo tầng cảnh giới và một tuyệt kỹ riêng. Tranh nhân vật Thần Xạ/Ảnh Tu và nền tiêu đề được vẽ mới.
  - **Tu luyện & đột phá (hệ thống trung tâm)**: 19 đại cảnh giới từ Phàm Nhân đến **Vô Cực Cảnh (cấp 200)**, mỗi cảnh giới chia Sơ/Trung/Hậu/Đỉnh Kỳ. Ở **Đỉnh Kỳ**, tu vi viên mãn sẽ dừng cấp — phải **ĐỘT PHÁ** ở tab Nhân vật bằng một trong hai cách: *Độ Kiếp* (đặt cược linh thạch theo tỉ lệ % — có Độ Kiếp Đan +20%, Thể ≥20 +5%, thất bại trọng thương và được cộng dồn +8%/lần) hoặc *Thử thách Tâm Ma* (diệt sóng ma ảnh ngay tại chỗ giữa những tia sét tím, thắng là đột phá chắc chắn 100%). Đột phá thành công: lên cảnh giới mới, hồi full, +điểm ngộ đạo và điểm tiềm năng.
  - **Kỹ năng**: công pháp nâng tới **tầng 10** (tầng 6+ tốn linh thạch lũy thừa), tuyệt chiêu cảnh giới cao ở cấp 45/95/150 cho 3 lớp cũ, tuyệt chiêu riêng cấp 60 cho Thần Xạ/Ảnh Tu, sát thương tuyệt kỹ nhân theo cảnh giới, chi phí linh lực tăng theo cấp. 5 bí kíp thất truyền dùng chung.
  - **Trang bị theo tầng**: từ tầng Tiên (Phá Thiên Kiếm, Thiên Khung Kiếm…) qua Chư Thần, Hồng Hoang, Hỗn Nguyên, Tạo Hóa tới **Vô Cực Tạo Hóa Kiếm (cấp 190)** — có `req` cấp trang bị, bộ set Thiên Khung/Chư Thần/Hỗn Nguyên/Vô Cực, vũ khí + giáp độc quyền từng lớp ở cấp 90 và 165, linh châu 4 tầng, đan Hồi Thiên/Tụ Thiên/Thiên Tu, Độ Kiếp Đan và nguyên liệu Hỗn Nguyên Tinh; cường hoá tối đa +15.
  - **Quái vật & trùm**: chỉ số quái thang lũy thừa đến cấp 200 (HP/công/tu vi/tiền rơi), dị biến thêm Phản Chấn và Hồi Sinh, yêu vương hồi sinh **mạnh dần theo cảnh giới người chơi** và rơi trang bị tiên giới, quái thường ở các bản đồ mạnh dần sau khi bình định. **Vạn Yêu Tháp mở tới tầng 100** (quái đến cấp 200, thủ hộ luân phiên gồm cả Thiên Cẩu Ma Tôn và U Minh Quỷ Vương, thưởng trang bị tầng cao mỗi 10 tầng).
  - **Đồ hoạ & công nghệ**: nền tảng HTML5/JavaScript hiện đại chạy offline không cần build trong vỏ WebView Android; lớp phủ ánh sáng ngày–đêm, thời tiết, hạt hiệu ứng và hào quang cảnh giới quanh nhân vật từ Độ Kiếp trở lên; chế độ đồ hoạ **Cao · HD** dùng thang phân số mượt và lọc màu GPU (canvas `filter` saturate/contrast) qua Cài đặt. Toàn bộ hiệu ứng âm thanh tổng hợp WebAudio như bản gốc, nhạc nền 15 bản theo khu vực.
  - Giữ nguyên các hệ thống được yêu thích của bản gốc: nông trại (trồng trọt, chăn nuôi, cây ăn quả, nhà kính, máy tưới), linh thú lên cấp đến 150, tiến hoá và kỹ năng theo hệ, tự động đánh quái (phím G), nhiệm vụ chính/phụ, ngày–đêm và thời tiết.
  - Màn hình tiêu đề có nút **Tài khoản Max Cấp 200** đầy tài nguyên. Save cũ (v1/v2) tự động chuyển sang v3, mốc cốt truyện được chèn Chương II mà không mất tiến trình.
  - Không cần cài gì để chơi thử: `python3 -m http.server 8080 --directory game`.
- `android/`: vỏ WebView và script đóng gói (`build.sh`) tạo ra `BatHoangLuc-Offline.apk` (v15.0.0, versionCode 15 — cần đóng gói lại bằng bộ công cụ mô tả trong `build.sh`).
- `BatHoangLuc.apk`: ứng dụng cũ, mở trang bathoangluc.online.

## Cách chơi đến cấp 200

1. Đi hết cốt truyện Chương I (diệt Cửu U Ma Long ở Cửu Thiên Môn) rồi Chương II ở Tinh Sa Đảo/Hồng Diệp Thành.
2. Tu vi đầy ở **Đỉnh Kỳ** sẽ không lên cấp nữa — vào **Nhân vật → ĐỘT PHÁ**: dùng Độ Kiếp (đánh cược tỉ lệ, nên mang Độ Kiếp Đan) hoặc thắng Tâm Ma để lên cảnh giới kế tiếp, mở công pháp và trang bị tầng cao hơn.
3. Leo **Vạn Yêu Tháp tầng 100**, săn tinh anh cấp cao lấy Hỗn Nguyên Tinh và linh châu tầng Tiên, cường hoá đồ tới +15, rồi khiêu chiến các yêu vương hồi sinh mạnh theo cảnh giới.

## Sửa game

- `game/js/data.js`: cảnh giới/đột phá (`REALMS`, `BT_COST`, `btChance`), chỉ số, vật phẩm, trang bị theo tầng, công pháp, quái, dị biến, bộ set, chuyên tu, trùm.
- `game/js/maps.js`: 13 bản đồ, đường nối, nhiệm vụ chính (gồm Chương II) và nhiệm vụ phụ.
- `game/js/skills.js`: chiêu thức của từng lớp, tuyệt kỹ, Vạn Yêu Tháp 100 tầng.
- `game/js/game.js`: trạng thái nhân vật, `gainExp` (nút thắt Đỉnh Kỳ), `btTry`/`btSuccess`/`startTrial` (Tâm Ma), rơi đồ theo tầng, migrate save.
- `game/js/ui.js`: tab Nhân vật (panel Tu luyện/Đột phá), Công pháp, cửa hàng theo cấp trang bị, đồ hoạ HD.
- `game/js/vfx.js`: hiệu ứng, ánh sáng, thời tiết. `game/js/story.js`: lời thoại. `game/js/bosses.js`: chiêu của trùm và thang sức mạnh hồi sinh.

## Hiệu ứng pixelfx

Bộ hiệu ứng động được lấy từ [pixelfx](https://github.com/patch-gg/pixelfx) (MIT, adapted từ Sprite Fusion's open-source pixel-art VFX): **123 hiệu ứng** (chém, bom, lửa, băng, sét, phép, hồi máu, rơi đồ, thời tiết…) được xuất thành sprite sheet (`game/assets/fx/pfx_*.png`, cao 32px) và kết nối vào engine qua bảng `FX` trong `game/js/entities.js`:

- Đánh thường: móc chém xoay theo hướng đánh; trúng đòn: tia lửa, critical: đòn chí mạng
- Tiêu diệt quái: tan biến/biến mất; elite: tan rả; boss nổi giận: vụ nổ lớn
- Nhặt đồ: quay vàng / bùng nhặt / hồi máu; mở rương: mở rương
- Đột phá: phép chú và cột sáng hồi sinh
- Trạng thái: lửa cháy trên quái đang bị đốt
- Thời tiết mới: cực quang (Tinh Sa Đảo), đom đóm (Trúc Lâm), bão tuyết (Hàn Băng Cốc) + hoa anh đào bay, lá bay, mây mù

Chuẩn hoá kích thước khung 32px để dùng chung cơ chế `drawStrip`, không phụ thuộc thư viện lúc chạy.

Trước khi đóng gói bản mới, tăng `versionCode` trong `android/AndroidManifest.xml`.

## Khoá ký

`android/key.pem` và `android/cert.pem` được tạo ở lần đóng gói đầu tiên và không đưa lên Git. Hãy sao lưu: mất khoá thì bản mới không cài đè được lên bản cũ.

## Ghi công

Đồ hoạ pixel, nhạc, âm thanh: Ninja Adventure Asset Pack của pixel-boy và AAA (CC0). Phông chữ: Handjet (SIL OFL 1.1). Tranh Lý Trường Phong/Huyền Mị/Thạch Hùng, bản đồ thế giới và ba hiệu ứng tuyệt kỹ ban đầu được tạo bằng AI; tranh Thần Xạ, Ảnh Tu và nền tiêu đề REBORN cũng được tạo bằng AI trong bản v15. Icon trang bị tầng cao tái sử dụng từ bộ icon vũ khí/giáp sẵn có của game.
