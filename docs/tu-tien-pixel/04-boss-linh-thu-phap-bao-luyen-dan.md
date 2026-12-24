# 04 — Boss, Linh Thú, Pháp Bảo, Luyện Đan/Luyện Khí & Các Hệ Phụ

## 1. Boss — thiết kế cho top-down (đọc được bằng mắt trên điện thoại)

### Nguyên tắc chung (rút từ các repo chạy được)
- **Báo trước mọi đòn lớn**: vòng tròn đỏ / đường thẳng mờ 0.8–1.2s rồi mới đánh.
  Mẫu bí cảnh Huyết Nha (Pixel-2D-Tu-Tien): boss có *chém vòng, lao có báo trước,
  triệu hồi, vòng đạn* — bộ pattern cơ bản của mọi boss trong bản này.
- **Thanh máu boss lớn trên đầu màn hình** + icon phân loại + nộ khi <50% HP (mẫu RPG-Pixel:
  boss "nổi cuồng khi gần hết máu, rơi đồ đảm bảo").
- **3 phase:** 100–70% (pattern cơ bản) → 70–40% (+thêm 1 chiêu, triệu hồi lính) →
  40–0% (cuồng nộ: nhanh hơn, vòng đạn dày/thêm chiêu mới, nhạc đổi).
- Mọi boss mở khóa **cổng cảnh giới**: muốn Trúc Cơ phải qua boss chương 2 (pattern
  của XiuXianGame CN: 突破需要材料 + 挑战 Boss), muốn Kim Đan phải qua Hộ Pháp Ma Tướng…
- **Tâm Ma boss = bản sao dùng lại build của người chơi** (Deep Delve: tâm ma dùng lại
  chính thần thông của bạn) — build hẹp sẽ tự giết mình ở trận này; đây là lý do phải có bị động đa năng.

### Bảng boss theo chương
| Boss | Hệ | Pattern chính (telegraph) | Phase đặc biệt | Loot đảm bảo |
|---|---|---|---|---|
| Heo Rừng Yêu Thú (tutorial) | Phàm | Húc thẳng (đường đỏ) | — | Linh thạch đầu, Thanh Tâm Thảo |
| **Huyết Nha** (Bí cảnh Huyết Nha, chương 1) | Hỏa/Ám | Chém vòng 270°, lao báo trước, triệu hồi nha binh, vòng đạn 12 tia | <40%: lao 3 lần liên tiếp | Ngọc bội Tiểu Hỏa (quest item) + Linh Khí cấp 1 |
| **Băng Tâm Yêu Vương** | Thủy/Băng | Băng chưởng đạn, đóng băng vùng (vòng tròn), triệu hồi yêu lang băng | <50%: bão tuyết, né là chính | Băng Nguyên Thảo (Trúc Cơ Đan) |
| **Hộ Pháp Ma Tướng** (Ma Đàn Cổ Điện) | Ma/Hỏa | Đao khí đường thẳng dài, thiên ma chưởng từ trên trời (vòng đỏ), triệu hồi ma binh | <40%: mở Ma Vực (vùng đen, tăng tốc địch) | Ma hạch → nguyên liệu Trúc Cơ→Kim Đan |
| Thiếu chủ **Huyết Vô Trần** | Ma/Kiếm | Kiếm pháp của người chơi (phiên bản ma), phân thân 2 | Khi thua: rút lui sống sót (rival, không chết ở chương 4) | 1 ô bí cảnh: sách chiêu ma đạo tùy chọn |
| **Tâm Ma Đạo Quân** (tiền thế) | Mọi hệ (mirror) | Dùng đúng 3 chiêu chủ động + tuyệt kỹ của người chơi, né dash của mình | Mở Pháp Tướng trong phase cuối | Ngộ Đạo Quả (điểm ngộ đạo), mở nhánh biến thể |
| Ma Quân bản thể | Ma | Vòng đạn xoáy, triệu hồi, chưởng thiên thạch | 3 phase đầy đủ | Vụn Phong Ấn |
| **Thiên Đạo Kiểm Áo** (boss cuối Độ Kiếp) | Lôi | Lôi kiếp 9 đợt có vùng báo, xen Tâm Ma kiếp | Sau đợt 5 đổi nhạc, sét nhanh hơn | Cổng Phi Thăng |

Thêm **Tiểu Boss theo map** (1 con/map săn): cấp độ "thủ lĩnh" vương miện như RPG-Pixel
(có icon vương miện trên đầu), rơi pháp bảo phẩm cao hơn quái thường, hồi sinh theo giờ.

### Elite & quái thường
- Quái thường: 18 mẫu yêu thú/3 khu vực (mẫu Tutienpixel) — mỗi con tạo hình/chỉ số/điểm rơi/
  nguyên liệu riêng; quái đêm có 25% biến thành yêu thú tinh anh (HP ×1.6, có tên riêng, rớt yêu đan +15%).
- Elite: viền vàng, +1 chiêu phụ, rơi đan/đồ phẩm kế tiếp.

## 2. Linh thú (Spirit Beast)

Ba vai trò — một con chỉ thuộc tối đa 2 vai trò để khỏi rối:
**(a) Chiến đấu** — đi theo, tự đánh chiêu riêng; **(b) Hỗ trợ** — hồi máu/MP/buff thụ động;
**(c) Thú cưỡi** — +tốc độ chạy, loại bay đi qua địa hình cản (nước/dung nham/vực) thay Ngự Kiếm khi chưa đủ cảnh giới.

Mẫu chuẩn từ repo RPG-Pixel: 5 thú cưng (đất + bay), mỗi con **3 chiêu mở theo cấp thú**
(gồm chiêu tấn công + hỗ trợ), 3 thú cưỡi tăng tốc. Deep Delve có thêm **biến hình & dung hợp linh thú**.

| Linh thú | Vai trò | Hệ | Chiêu mở theo cấp | Tiến hóa | Nguồn |
|---|---|---|---|---|---|
| **Tiểu Hỏa** (linh hỏa hồ ly) | Chiến + hỗ trợ | Hỏa | Cấp thú 1: Hỏa Đạn · 15: Hỏa Hồ Trảo · 30: Hồi Xuân (hồi chủ) | → Cửu Vĩ Hỏa Hồ khi chủ Hóa Thần | Truyện chương 4 (cứu khỏi Ma Tông) |
| Thanh Vũ Linh Hồ | Chiến | Mộc/Phong | Độc vụ, Vũ Đao | → Thanh Loan | Bí cảnh chương 3 |
| Tuyết Bối Tiểu Quy | Hỗ trợ (khiên) | Thổ | Khiên rùa (+phòng chủ) | → Huyền Vũ ấu | Băng Phong Cốc |
| Xích Hỏa Tước | Cưỡi (bay) | Hỏa | — + Hỏa Vũ công kích | — | Hỏa Vân Sơn |
| Nguyệt Ảnh Ly | Chiến (tàng hình) | Ám | Đánh sau lưng, né | → Nguyệt Ảnh Miêu Yêu | Rừng trúc ban đêm |
| Tam Túc Kim Thiềm | Hỗ trợ (tìm bảo) | Kim | + Khí Vận, nhặt linh thạch tự động | — | Vạn Bảo Các đấu giá |
| Ngự Lôi Hầu | Chiến | Lôi | Lôi kích liên hoàn | → Lôi Thần Viên | Thiên Lôi bí cảnh |
| Dao Quang Lộc | Cưỡi (đất nhanh) | Mộc | +tốc tu luyện nhẹ | → Dao Quang Thần Lộc | Trúc Hải |
| Ly Long ấu tử | Chiến | Thủy | Thủy tiễn | → Ứng Long | Cổ Động chương 4 |
| Ứng Long / Thanh Loan / Kỳ Lân / Bạch Trạch / Côn Bằng | Cưỡi bay endgame | đa | — | hình thái cuối của 5 con trên | Tiên Giới/NG+ |
| Hỗn Độn Thao Thiết | Ma đạo | Ám | Nuốt thi thể hồi phục | chỉ mở tuyến ma | Ma Tông cống hiến |

Danh sách "phần lõi" 14 con trên là rút từ yunyin-xiuxian (CN) — đủ dùng cho MVP/1.0, giữ nguyên vai trò,
đổi tên thuần VN như trên.

**Nuôi & tiến hóa:** cho ăn yêu đan/linh quả (tăng cấp thú → mở chiêu mới);
độ hảo cảm tăng khi cùng khám phá/bí cảnh; **dung hợp** (kết hợp 2 con cùng phẩm → con lai mang
1 chiêu của mỗi bên — tính năng hay của Deep Delve, để post-MVP).
**Cấp thú = min(cảnh giới chủ, trần của thú)** — thú 1 sao trần Luyện Khí, lên sao mở trần mới
(đọc theo sao ★1–5: Luyện Khí→Trúc Cơ→Kim Đan→Nguyên Anh→Hóa Thần+).

## 3. Pháp bảo & trang bị

**6 ô trang bị chuẩn** (mẫu Vấn Thiên Lục VN): Vũ Khí (Phi Kiếm) · Đạo Bào · Phi Hài ·
Giới Chỉ · Ngọc Bội · **Bản Mệnh Pháp Bảo** (mở ở Kim Đan, chiêu riêng từng món).

Phẩm cấp pháp bảo dùng thang rơi của Tutienpixel (đã kiểm chứng cân bằng mẫu):
Linh Khí → Pháp Bảo → Cổ Bảo → Thông Thiên Linh Bảo → Tiên Khí → Hỗn Độn Chí Bảo,
tỉ lệ rơi khi hạ quái giảm dần tới 0.001% ở cấp cao nhất (chương 3). Boss rơi đảm bảo
ít nhất 1 món đúng phẩm của chương. Chỉ số may mắn (Khí Vận) cộng dồn tỉ lệ này.

Cơ chế cốt lõi cần có:
- **Tế luyện/Ngưng luyện:** pháp bảo hấp thụ linh khí mỗi ngày/target, mở ô thêm;
  nung chảy đồ cũ/phân giải đồ rác khi túi đầy (tự phân giải đồ Phàm khi túi >30 ở `automation.js` của repo tutien).
- **Tẩy luyện/Trọng chú:** đổi dòng thuộc tính ngẫu nhiên (词条), tăng phẩm khi tích lũy đủ "khí" —
  có bảo hiểm chống phá sản (đảm bảo lần N).
- **Khí linh (器灵):** pháp bảo cấp cao có linh trí — thoại ngắn, buff riêng, nhiệm vụ "thức tỉnh khí linh".
- **Bản mệnh liên kết:** pháp bảo bản mệnh gắn với 1 chiêu tuyệt kỹ riêng; Độ Kiếp thất bại nó đỡ 50% sát thương (mẫu CN).

## 4. Luyện đan, luyện khí, chế phù

| Nghề | Nguyên liệu | Kết quả | Độ khó |
|---|---|---|---|
| **Luyện đan** | Linh thảo + yêu đan + linh thạch (Đan phòng cấp mở theo cảnh giới) | Tu vi đan, đột phá đan (Trúc Cơ Đan, Phá Cảnh Đan +15%), hồi phục (Hồi Nguyên Đan mang theo tối đa 3), Thanh Tâm (giảm Tâm Ma), Tẩy Linh | Lửa lệch >5% → nổ lò/đan thành phẩm thấp; đan độc tích lũy khi dùng quá liều; phẩm đan 5 bậc Thường→Truyền Kỳ |
| **Luyện khí** | Khoáng + yêu đan | Trang bị/pháp bảo + dòng thuộc tính ngẫu nhiên, tăng phẩm theo cấp lò | Thường: thành công +điểm nghề; phẩm kết quả ≤ cấp lò + 1 |
| **Chế phù** | Giấy phù + linh khí + chu sa | Phù 1 lần: lôi phù (độ kiếp), công kích/phòng ngự/khốn địch | Rẻ nhất, sống bằng số lượng, bán cho NPC |

Mẫu số liệu CN (MineBBS 平民修仙): Tụ Khí Đan (2 linh thảo + 20 linh thạch, 85%), Phá Cảnh Đan
(4 thảo + 2 yêu đan + 100, 60%, đột phá +15%), Tẩy Linh Đan (45%). Công thức: thành công thực =
base + cấp đan sư × 2% + Mộc linh căn 5%, trần 95%. Kiểm soát: giới hạn số đan tu vi dùng/ngày.

## 5. Hệ phụ theo thứ tự ưu tiên (MVP → 1.0)

1. **Động phủ:** Linh Mạch (tốc tu), Đan Phòng, Luyện Khí Phòng (đồ hiếm hơn), Tàng Kinh Các (công pháp),
   Diễn Võ Trường (đấu quái giả lập) — cấp 1–10, giữ qua luân hồi (repo tutien).
2. **Linh điền:** trồng linh thảo (19 loại cây linh ở Shanmen pack) → nguyên liệu đan.
3. **Tông môn:** 4 tông mẫu (Thanh Vân: tu luyện +15%; Thiên Kiếm Các: dmg +10%; Vạn Độc Cốc: hút máu;
   Hợp Hoan: linh thạch +20%) với chức: Ngoại môn → Nội môn (100 cống) → Chân truyền (500) → Trưởng lão (2.000) → Thái Thượng (10.000).
4. **Trận pháp:** Tụ Linh Trận (tăng tốc tu tại chỗ), Truyền Tống Trận (5 trận nối 5 vực), Trận hộ tông khi bị tấn công.
5. **Thương hội/phường thị:** shop linh thạch, bán nguyên liệu thừa, đấu giá đồ bí cảnh.
6. **Thu thập đồ giám:** hạ yêu thú ghi vào Yêu Thú Lục → cộng vĩnh viễn thuộc tính nhỏ (cái hay nhiều người chơi bỏ sót ở bản CN).

## 6. Thần thông lắp & Bản Mệnh
9 ô thần thông (Deep Delve) ← bản này chia: 3 chủ động + 1 tuyệt + 3 bị động + 1 thân pháp + 1 bản mệnh = 10 ô hiển thị,
nhưng chỉ 5 nút bấm. Bản mệnh pháp bảo: mỗi món gắn 1 chiêu chủ động riêng,
cấp càng lên Kim Đan trở lên mới dùng được hết hiệu lực.
