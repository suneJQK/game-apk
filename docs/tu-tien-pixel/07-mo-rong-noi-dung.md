# 07 — Mở Rộng Nội Dung v1.2 (Cốt truyện · Tu luyện · Bản đồ · Kỹ năng · Thú · Trang bị · Vật phẩm)

> Triển khai thẳng vào game: `js/data.js` + hook ở `js/game.js`, `js/ui.js`.
> Bám GDD "Thiên Khuyết Đạo Lộ" (mục 1-9) và giữ tương thích save cũ
> (thiếu field mới đều có mặc định `??`).

## 1. Cốt truyện — Hồi V & VI (4 nhiệm vụ mới, q9→q12)

| ID | Chương | Nhiệm vụ | Điều kiện | Thưởng |
|---|---|---|---|---|
| q9 | Chương 5 · Vạn Kiếm | **Chém kiếm trong Vạn Kiếm Mộ Địa** | Thu 3 Cổ Kiếm Phôi | 600 LT + Tụ Khí Đan |
| q10 | Chương 5 · Hóa Thần | **Đột phá Hóa Thần** | Cảnh giới 5 | 1000 LT |
| q11 | Chương 6 · Quy Khư | **Hạ Triệu Vô Cực — Hạch Quy Khư** | Boss `trieu_vo_cuc` | 2000 LT + **Đạo Hồn Thiên Kinh** |
| q12 | Chương 6 · Phi Thăng | **Vấn Đỉnh Cựu Thiên — Phi Thăng** | Cảnh giới 10 | 5000 LT — **kết Bổ Thiên** |

**Diễn biến:** Sau Tâm Ma tiền thế (q8), tu sĩ phát hiện cửa đông Vân Hải Tiên
Đảo dẫn tới **Vạn Kiếm Mộ Địa** — nơi Kiếm Ý của vạn kiếm cắm ngược quét theo
nhịp. Farm Cổ Kiếm Phôi → đột phá Hóa Thần → băng qua Ma Đàn vào **Quy Khư
Biên Giới**, vượt Khe Nứt Đạo Hồn và Vành Đai Lôi Vực (vực nứt gây sát thương
thời gian — bay qua được) để đối mặt **Triệu Vô Cực** — kẻ muốn tái sinh Đạo
Hồn cứu con gái bị phong ấn. Hạ hắn nhận Đạo Hồn Thiên Kinh (tương truyền từ
Tàn Phiến Đạo Thư) → tu tới Chân Tiên, tự tay bịt lại Vết Nứt (kết Bổ Thiên).

Ảnh 3 kết thúc Hồi V đã có sẵn trong pack asset:
`bg/ket-thuc-bo-thien.png`, `bg/ket-thuc-nghich-thien.png`, `bg/ket-thuc-quy-khu.png`.

## 2. Hệ thống tu luyện — Đạo Tâm & Độ bền kinh mạch (GDD mục 2)

| Chỉ số | Khởi tạo | Tăng | Ảnh hưởng |
|---|---|---|---|
| **Đạo Tâm** (0-100) | 50 | Đả tọa +0.03/s, hoàn thành nhiệm vụ +2 | `+ (Đạo Tâm−50) × 0.25%` tỉ lệ đột phá |
| **Độ bền kinh mạch** (0-100) | 100 | Đột phá đại cảnh thành công +4, **Phục Mạch Đan** +25 | `< 60`: `− (60−Bền) × 0.4%` mỗi điểm (áp lực kinh mạch) |
| **Tâm Ma** (có sẵn) | 0 | Thất bại đột phá +8/+5, chết +10, đả tọa lâu +0.2 | Vẫn trừ tu vi luyện (xem `rate` Meditation) |

- Hiển thị: thanh HUD (`Đạo Tâm`), panel Nhân vật, dòng tóm tắt tỉ lệ ở **modal Đột phá**.
- Công thức tổng hợp (trong `breakthroughRate`):
  `Tỉ lệ = Căn bản + Ngộ tính + Tâm cảnh + Bảo hiểm + Đan + (Đạo Tâm−50)×0.25% − max(0,60−KinhMạch)×0.4%`

## 3. Bản đồ — mở rộng WORLD 2400→3200, +2 vùng cuối (GDD mục 3-4)

| Zone | Toạ độ | Realm | Đặc trưng |
|---|---|---|---|
| **Vạn Kiếm Mộ Địa** `van_kiem` | (2400,0) 800×900 | 4 | Sàn mộ kiếm, cột đổ; rớt **Cổ Kiếm Phôi** (24%); vào từ Vân Hải (đông) |
| **Quy Khư Biên Giới** `quy_khu` | (2400,900) 800×900 | 5 | Sàn vực nứt, `hazard:'void'` (sát thương/time bay qua được), rớt **Hồn Phách** (20%); vào từ Ma Đàn (đông) |

- Quái mới (`ETYPES`): **Kiếm Linh** (tầm xa), **Mộ Vệ** (cận), **Vực Nhung**
  (cận, boss Triệu Vô Cực dùng hình này), **Hư Không Tiễn Thủ** (tầm xa).
- 12+8 quái/vùng, 4 tinh anh ★ thu F: Bạch Hổ, Xích Long, Huyền Vũ, Thiên Mã.
- **Boss cuối: Triệu Vô Cực** (2850,1350) — realm 5, hpMul 22, r 50, 3 phase.
- Đường mòn vẽ nối từ Ma Đàn & Vân Hải sang cửa đông; 2 bồ đoàn đả tọa mới
  (2650,250) & (3050,1600); drop-rate riêng `van_kiem:14%`, `quy_khu:16%`.

## 4. Kỹ năng — +8 (mở ở Hóa Thần, GDD mục 5)

| ID | Đạo lộ | Loại | Mô tả |
|---|---|---|---|
| `nhat_kiem` | Kiếm | C | **Nhất Kiếm Phá Vạn Pháp** — kiếm xuyên đường, pierce 99 |
| `phong_kiem` | Kiếm | B | **Phong Kiếm Tốc** — tốc đánh +10% |
| `thien_thu` | Thể | C | **Thiên Thủ Quyền** — 5 phát AoE liên hoàn ×0.6 |
| `liem_than` | Thể | B | **Liệm Thể Thần Công** — −10% sát thương nhận |
| `doc_vong` | Đan | C | **Vạn Độc Phược Thiên** — dome độc 5s, DPS ×0.9 |
| `doc_khi` | Đan | B | **Độc Khí Hộ Thể** — 15% gây độc 3s |
| `bang_tran` | Phù | C | **Huyền Băng Trận** — băng nổ tại mục tiêu (60% freeze) |
| `thien_co` | Phù | B | **Thiên Cơ Mệnh Túc** — chí mạng +12% |

Tổng: **32 kỹ năng** (4 đường × [2 C cơ bản + 2 C nâng cao + 2 B + 1 T]…).

## 5. Linh thú — +4 (tổng 10)

| Thú | Vai trò | Nguồn | Hook hỗ trợ |
|---|---|---|---|
| **Bạch Hổ Kim Thú** | Tấn công | Tinh anh Vạn Kiếm | +5% chí mạng/×sao (`recalc`) |
| **Xích Long Hỏa Long** | Tấn công + **cưỡi bay** | Tinh anh Quy Khư | đòn là hỏa cầu, vào danh sách mount bay |
| **Huyền Vũ Thần Quy** | Khiên hộ | Tinh anh Quy Khư | khiên +9% HP, chu kỳ dày hơn Tuyết Quy |
| **Thiên Mã Lôi Vân** | **Cưỡi bay** | Tinh anh Hư Không Tiễn Thủ | mount bay sớm như Xích Hỏa Tước |

## 6. Trang bị — 6 bậc theo GDD mục 6

`rollGear` đổi thang phẩm:
**Phàm Phẩm (×0.7) → Linh Phẩm (×1.1) → Huyền Phẩm (×1.8) → Địa Phẩm (×3) →
Thiên Phẩm (×5) → Tiên Phẩm (×9)** — quái thường rơi Phàm/Linh, boss rơi từ
Huyền trở lên (chỉ số cũ: Linh Khí→Tiên Khí, giữ nguyên thuật toán).

## 7. Vật phẩm — +6 (tổng 14)

| Item | Giá | Công dụng |
|---|---|---|
| Cổ Kiếm Phôi | 180 | Nhiệm vụ q9, bán được |
| Hồn Phách | 260 | Nguyên liệu tế luyện (bán/quest), rớt Quy Khư |
| Thiên Ngoại Vẫn Thiết | 800 | Nguyên liệu +13→+15 (GDD mục 7, flavor) |
| **Phục Mạch Đan** | 200 | +25 Độ bền kinh mạch (dùng ở Túi) |
| **Bổ Nguyên Đan** | 150 | Hồi 100% HP |
| **Thiên Thọ Đan** | 500 | −15 tuổi (chống hết thọ nguyên) |

Công pháp mới: **Kim Cương Bất Hoại Kinh** (Địa, realm 3) và
**Đạo Hồn Thiên Kinh** (Thiên, realm 5 — thưởng q11).

## 8. Kiểm thử

```bash
node --check js/data.js js/game.js js/ui.js     # cú pháp
# smoke-test data (zone trong world, không chồng, quest/skill/beast key đầy đủ)
```
- Save cũ: mọi field mới (`daoTam`, `kinhMach`) đều có `??` mặc định.
- Không đổi chỉ số, thưởng, hay nhịp độ 9 nhiệm vụ cũ (q0→q8).

## 9. Việc còn lại (đề xuất)

- Nạp `assets/pixel-tu-tien/` vào engine (sprite thay hình code) — option 1 còn treo.
- Ma Hóa (Ma Tính > Đạo Tâm & Kinh Mạch < 20) — buff/hại5s theo GDD.
- Phụ bản instanced (Linh Tuyền Động, Dược Cốc, Luyện Khí Lò) + quét nhanh.
- 3 kết thúc Hồi V trigger ảnh `ket-thuc-*` thay vì chỉ text.
