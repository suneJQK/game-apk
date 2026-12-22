# Tu Tiên Thế Giới Mở

Game 2D pixel thế giới mở, thể loại luyện cấp tu tiên. Viết từ đầu bằng HTML5 Canvas, không cần build, không cần server.

## Chạy thử

Mở `index.html` trong trình duyệt, hoặc chạy server tĩnh:

```bash
cd tu-tien-open-world
python3 -m http.server 8000
# mở http://localhost:8000
```

## Điều khiển

| Phím | Tác dụng |
| --- | --- |
| WASD / mũi tên | Di chuyển, nhân vật quay theo hướng đi |
| Space (giữ) | Đánh thường, tự nhắm quái gần nhất trong tầm |
| 1 / 2 / 3 | Kỹ năng theo loại vũ khí đang cầm (có hồi chiêu) |
| E | Hái thảo dược (ô có hoa tím) |
| M | Bật / tắt tu luyện (di chuyển hoặc chiến đấu sẽ dừng) |
| T | Đột phá khi đủ linh khí (lên cảnh giới mới cần vượt thiên kiếp) |
| G | Luyện 3 thảo dược thành 1 Hồi Linh Đan |
| H / J / K | Dùng Hồi Linh Đan / Đại Hồi Đan / Tụ Linh Đan |
| F | Nói chuyện với NPC gần nhất; khi đang thoại, F để sang câu tiếp |
| I | Túi đồ: số 1–9 chọn món, R trang bị món đang chọn, U rồi số 1–3 tháo ô trang bị |
| [ / ] | Đổi trang trong túi đồ hoặc cửa hàng |
| Q | Nhật ký nhiệm vụ |
| Trong cửa hàng | Số 1–9 mua (hoặc bán khi đang ở tab Bán), B đổi tab Mua/Bán |
| Esc | Đóng bảng hoặc bỏ qua thoại |
| X | Xóa tiến trình và chơi lại |

Tiến trình tự lưu vào trình duyệt (localStorage) mỗi 5 giây.

## Cốt truyện và nhiệm vụ

Chương 1: **Làng Trúc Cơ** (8 nhiệm vụ nối tiếp, kết thúc ở Kim Đan). Chương 2 mở rộng đến Hợp Thể, có thêm các nhiệm vụ Hóa Thần, Huyền Vũ và Hợp Thể. Ngươi là đệ tử mới nhập môn, tìm lão trưởng thôn Trần Bá:

1. **Nhập Môn** (Trần Bá): diệt 5 Linh Hồ.
2. **Hái Thuốc** (Lâm Dược): hái 5 thảo dược.
3. **Luyện Đan** (Lâm Dược): luyện 2 viên đan.
4. **Đột Phá Trúc Cơ** (Trần Bá): đạt cấp 4.
5. **Săn Yêu Hắc Mộc** (Vương Rèn): diệt 10 quái ở Rừng Hắc Mộc.
6. **Sách Cổ Hoang Sơn** (Mộ Thư Sinh): diệt 12 quái ở Hoang Sơn.
7. **Cấm Địa Vân Nguyệt** (Mộ Thư Sinh): diệt 10 quái ở Cấm Địa.
8. **Lời Dạy Cuối** (Vân Nguyệt, Ẩn Sĩ): đạt Kim Đan (cấp 7).

NPC có dấu **!** khi có nhiệm vụ mới, và **?** khi đã đủ điều kiện trả nhiệm vụ.

## Trang bị và kỹ năng

- Ba ô: vũ khí, giáp, bùa. Trang bị có 4 độ hiếm (Phàm, Hiếm, Sử thi, Truyền thuyết).
- Mỗi loại vũ khí có bộ 3 kỹ năng riêng: kiếm, đao, thương, cung. Tay không dùng bộ quyền.
- Bán trang bị ở cửa hàng được 50% giá (`SELL_RATIO`).
- Mua ở cửa hàng của Vương Rèn (thợ rèn) và Lâm Dược (đan dược).
- Quái có tỉ lệ rơi trang bị theo vùng (`EQUIP_DROP_CHANCE`).

## Ý tưởng thiết kế

- **Thế giới mở:** bản đồ sinh ngẫu nhiên theo seed, có hồ, núi, rừng, sa mạc, thảo dược. Làng ở trung tâm có đường chữ thập và là vùng an toàn.
- **Vùng khó dần:** càng đi xa làng, quái càng mạnh. Có 6 vùng: Trúc Cơ Thôn Ngoại, Rừng Hắc Mộc, Hoang Sơn, Cấm Địa Vân Nguyệt, Hoang Mạc Huyết Sa, Thiên Ngoại Linh Đảo.
- **Cảnh giới:** Luyện Khí → Trúc Cơ → Kim Đan → Nguyên Anh → Hóa Thần → Hợp Thể, mỗi cảnh giới 3 kỳ (Sơ, Trung, Hậu), tổng 18 cấp.
- **Linh khí:** nguồn tăng là tu luyện (theo thời gian, nhanh hơn ở cảnh giới cao) và đánh quái.
- **Thiên kiếp:** lên cảnh giới mới có tỉ lệ thất bại; thất bại mất một phần linh khí.
- **Rủi ro:** chết thì về làng, mất 5% linh khí.

## Chỉnh nội dung

Nội dung câu chuyện nằm trong `story.js`: lời mở đầu, NPC, nhiệm vụ, trang bị và bảng rơi.
Thêm nhiệm vụ mới bằng cách thêm một mục vào `QUESTS`. Nhiệm vụ mở theo thứ tự trong danh sách.

## Chỉnh chỉ số

Mọi con số cân bằng nằm trong `config.js`:

- `QI_BASE`, `QI_GROWTH`: linh khí cần để đột phá.
- `BASE_HP`, `HP_PER_LEVEL`, `BASE_ATK`, `ATK_PER_LEVEL`, `BASE_DEF`, `DEF_PER_LEVEL`: chỉ số nhân vật theo cấp.
- `MEDITATE_QI_PER_SEC`, `MEDITATE_REALM_BONUS`: tốc độ tu luyện.
- `TRIBULATION_CHANCE`: tỉ lệ vượt thiên kiếp.
- `MON_*`: chỉ số quái.
- `SKILL_*`, bộ kỹ năng theo vũ khí nằm trong `story.js` (`SKILL_SETS`).
- `SELL_RATIO`: tỉ lệ giá bán lại.
- `ZONES`: tên, màu và danh sách quái của từng vùng.

Sau khi sửa `config.js`, tải lại trang. Nếu đã có tiến trình cũ, bấm X để chơi lại từ đầu, vì tiến trình cũ vẫn giữ lại cấp và linh khí đã có.

## Cấu trúc

```
tu-tien-open-world/
├── index.html   trang chính, nạp hai file script
├── config.js    toàn bộ số liệu cân bằng và đường dẫn sprite
├── story.js     lời mở đầu, NPC, nhiệm vụ, trang bị, bảng rơi
├── game.js      thế giới, quái, chiến đấu, tu luyện, NPC, vẽ
├── assets/      hình ảnh (MIT, xem assets/ATTRIBUTION.md)
└── README.md
```

## Hình ảnh

Nhân vật, quái, cây và đá dùng sprite từ dự án **Jade Pass · 玉关** (MIT, Wanghl-WHU).
Giữ nguyên `assets/LICENSE-JadePass.txt` và ghi nguồn khi phát hành. Nếu thiếu file ảnh,
game tự vẽ bằng hình khối thay thế.

Để đổi hình, sửa đường dẫn `sprite` của từng vùng và `PLAYER_SPRITE` trong `config.js`.
Hàng khung của `hero.png` được đoán là xuống, trái, phải, lên; nếu hướng bị lệch thì
đổi thứ tự trong hàm `drawPlayer` của `game.js`.

## Lộ trình gợi ý

- Thêm kỹ năng và công pháp theo ngũ hành.
- Thêm các chương tiếp theo và tông môn.
- Thêm trang bị có dòng chỉ số ngẫu nhiên.
- Thêm boss ở cuối mỗi vùng.
- Làm bản nhiều người chơi qua WebSocket.
