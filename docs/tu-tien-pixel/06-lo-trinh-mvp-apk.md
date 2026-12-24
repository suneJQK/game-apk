# 06 — Lộ Trình MVP → APK (điều khiển điện thoại, auto, lưu game)

## 1. Điều khiển chốt (mobile-first, PC phụ)

Tham chiếu 3 repo VN: joystick trái + nút phải (Thanh-Vân / Tien-dao-game đều vậy).

| Hành động | Điện thoại | PC |
|---|---|---|
| Di chuyển 360° | Cần trái (analog) | WASD / mũi tên |
| Đánh thường (combo 3) | Nút **Đánh** (giữ = liên tục, soft auto-aim mục tiêu gần nhất) | J / chuột trái |
| Lướt né (i-frame) | Nút **Né** (hướng theo cần) | K / chuột phải |
| Chiêu chủ động ×3 | 3 nút chiêu + vân tay đếm hồi chiêu | U / I / O hoặc 1·2·3 |
| Tuyệt kỹ / Pháp Tướng (100 nộ) | Nút **Hóa** to, sáng khi đủ nộ | R |
| Ngự kiếm bay | Nút **Kiếm** (tắt khi chạm đất/cạn linh lực → trạng thái Cạn Khí) | Space / Shift |
| Uống đan hồi phục | Nút **Đan** (hiển thị số đan còn) | Q |
| Tương tác / mở rương / nói chuyện | Nút ngữ cảnh xuất hiện gần NPC/rương | E |
| Đả tọa tu luyện | Nút **Tu** khi đứng trên bồ đoàn/linh mạch (phải đứng yên) | E / giữ |
| Bảng nhân vật / kỹ năng / túi / bản đồ | Nút menu + chạm khung trạng thái; **M** mở bản đồ lớn | Tab / M / Esc |
| Auto Farm / Auto-cast | Toggle Menu > Auto (chi tiết mục 03.1) | F |

HUD: khung trên-trái gồm tên, cảnh giới-cấp, HP/MP/Tu Vi/Nộ, dòng linh thú đang theo ·
thanh máu boss ở trên-giữa khi đánh boss · minimap góc phải kèm nút bản đồ.

## 2. Phase triển khai (mỗi phase chơi được, không làm 1 mạch)

### Phase 0 — Prototype 1 map (1–2 tuần)
- [ ] Chọn engine (mục 05.5) + tải asset MVP (mục 05.8).
- [ ] Map thôn Thanh Trúc + rừng trúc, Y-sort đi sau cây/mái nhà, collision, camera mượt.
- [ ] Nhân vật 4 hướng (idle/walk), heo rừng + mộc linh tập đánh.
- [ ] Đánh thường combo 3 + kiếm khí nhịp 3, lướt né i-frame, hitstop/đẩy lùi/số sát thương.
- [ ] NPC + thoại, nhặt đồ tự động khi đến gần, rương, lưu localStorage.

### Phase 1 — Tu luyện tối thiểu (chương 1 hoàn chỉnh)
- [ ] Hệ tu vi: giết quái nhận linh khí → đả tọa luyện hóa (đứng yên có timer + hiệu ứng hút linh khí).
- [ ] 9 tầng Luyện Khí, mở nút **Đột Phá** khi đầy tu vi (tỉ lệ theo công thức mục 02.3, có bảo hiểm fail).
- [ ] Linh căn UI (5 hệ + Biến Dị), chọn Nam/Nữ + hệ tu khởi đầu (7 hệ như Tutienpixel, rút gọn UI).
- [ ] Bí cảnh Huyết Nha 3 phòng + boss (pattern mục 04.1), rơi ngọc bội Tiểu Hỏa.
- [ ] 3 nút chủ động của Kiếm Tu + 1 bị động + Auto Farm cơ bản.

### Phase 2 — Trúc Cơ & 4 đạo lộ
- [ ] Chọn Đạo Lộ ở Trúc Cơ, cây kỹ năng 8 nút/đạo (mở đầy đủ 03.3).
- [ ] Lôi Kiếp mini-game (né sét theo vùng báo trước) + Tâm Ma kiếp sơ.
- [ ] Map Băng Phong Cốc + boss Băng Tâm Yêu Vương; Ngự Kiếm bay qua địa hình.
- [ ] Linh thú đầu tiên (Tiểu Hỏa sau chương 4 — hoặc bản rút gọn: 1 con từ Trúc Cơ để thử hệ).
- [ ] Luyện đan cơ bản (Tụ Khí Đan, Hồi Nguyên Đan, Trúc Cơ Đan) + lò đan.

### Phase 3 — Kim Đan → Nguyên Anh (nửa game)
- [ ] Kết Đan (phẩm chất đan theo mục 02.1), chọn Bản Mệnh Pháp Bảo, Pháp Tướng 100 nộ.
- [ ] Map Hỏa Vân Sơn/Địa Hỏa Liệt Cốc (dung nham) + Ma Đàn Cổ Điện + Hộ Pháp Ma Tướng.
- [ ] Động phủ (Linh Điền/Tụ Linh Trận/Đan Phòng), tông môn 1 cái, phường thị.
- [ ] Linh thú đủ 3 vai trò + cưỡi bay; boss gương Tâm Ma.

### Phase 4 — Endgame + APK
- [ ] Hóa Thần → Độ Kiếp (9 đợt lôi + Tâm Ma), kết thúc truyện 3 tuyến chưa cần đủ — ít nhất tuyến chính.
- [ ] Offline tu vi (queue khi thoát game, trần theo cảnh giới), nhiệm vụ hằng ngày nhẹ.
- [ ] Đóng gói: Godot export APK / Capacitor build; test máy yếu (giảm VFX khi FPS thấp giống repo tutien: tắt hiệu ứng khi lag).
- [ ] Cân bằng lại toàn bộ tỉ lệ rơi + giá đột phá theo thời gian chơi thực (mục tiêu: Luyện Khí→Trúc Cơ ≈ 30–45 phút chơi chủ động, các đại cảnh sau gấp ~1.8× thời gian).

## 3. Kiểm thử bắt buộc mỗi phase
- Chơi trọn vẹn bằng cảm ứng trên khung điện thoại (390×844 như repo Pixel-2D-Tu-Tien dùng Playwright),
  không lỗi console, lưu/tải lại không mất dữ liệu.
- Mỗi file code ≤ ~400 dòng (luật của Pixel-2D-Tu-Tien) — tách data/ khỏi logic.
- Không hard-code thoại/quái trong code chiến đấu — tất cả nằm ở `data/*.json` (đã có khung ở thư mục data/).

## 4. Thứ tự ưu tiên nếu thiếu thời gian (cắt bỏ không tiếc)
` truyện ngoài chương 1–3 > tuyến ma đạo > động phủ nâng cấp sâu > dung hợp linh thú > Ngũ Hành địa hình modifier > PvP/online `
Cốt phải giữ: **đánh hay tay + đột phá có cảm giác + auto-farm tiện + boss đọc được pattern**.
