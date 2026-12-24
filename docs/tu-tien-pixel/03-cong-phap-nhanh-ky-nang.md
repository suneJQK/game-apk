# 03 — Công Pháp & Nhánh Kỹ Năng (Chủ Động / Tự Động / Bị Động / Tuyệt Kỹ)

## 1. Bốn loại "chiêu" — đừng gộp làm một

| Loại | Cách dùng | UI mobile | Ví dụ nguồn | Ghi chú thiết kế |
|---|---|---|---|---|
| **Đánh thường** | Combo 3 nhịp, nhịp 3 phóng kiếm khí/đạn hệ | Nút Đánh (giữ = đánh liên tiếp, soft auto-aim) | Thanh-Vân-Kiếm_Dao; Pixel-2D-Tu-Tien | Cảm giác tay cốt lõi; không tốn MP, hồi Nộ |
| **Chủ động (Active)** | Bấm nút/phím, tốn Linh Lực/Thể Lực, có hồi chiêu | 3 nút chiêu bên phải + tuyệt kỹ | Mọi repo VN | Ngự Kiếm Quyết mẫu: vận công 0.8s tự chỉnh hướng, tốn 30 thể lực, hồi 2.5s (Tien-dao-game) |
| **Tự động (Auto-cast)** | Hệ thống tự bấm chủ động khi đủ điều kiện | Toggle trong menu Auto + nút Auto Farm | RPG-Pixel (Menu Auto); Tutienpixel (Auto farm) | Điều kiện: quái trong tầm, chiêu hết hồi, HP<ngưỡng thì tự uống đan/hồi phục. **Tự động ≠ AFK 100%**: vẫn phải chọn build |
| **Bị động (Passive / Bí Kỹ)** | Không bấm; hiệu ứng luôn bật khi gắn ô bị động | Ô bị động trong panel Kỹ Năng (không chiếm nút bấm) | Repo `tutien`: mỗi đạo lộ 3 Bí Kỹ buff | VD: Kiếm Tâm Thông Minh +chí mạng; cấp bị động tăng bởi dây chuyền |
| **Tuyệt Kỹ / Đại chiêu** | Tốn Nộ Khí 100% hoặc cooldown dài 60–120s | Nút lớn riêng (Hóa) | Pháp Tướng (Thanh-Vân): +60% dmg, +30% tốc, 10s → Hao Kiệt 3s | Một nút "đã đời" mỗi bộ chiêu — khoảnh khắc để quay clip |

**Ô kỹ năng:** Deep Delve dùng 9 ô thần thông lắp tự do. Bản này chốt mobile-friendly:
**1 đánh thường + 3 chủ động + 1 tuyệt kỹ + 3 bị động + 1 bản mệnh pháp bảo** (= 9 ô, trong đó
chỉ 5 nút bấm tay). Ô bị động thứ 2–3 mở ở Trúc Cơ / Kim Đan để người chơi thấy tiến triển.

**Điều kiện auto-cast (chốt):**
- Tự đánh quái gần nhất trong tầm Thần Thức; tự nhặt đồ theo phẩm chất đã chọn (lọc rác).
- Tự dùng chủ động khi: mục tiêu trong tầm 60% trở xuống máu thì ưu tiên chiêu kết liễu;
  chiêu hồi phục chỉ bật khi HP < 40% (tùy chỉnh % trong menu Auto giống RPG-Pixel).
- Tự uống Hồi Nguyên Đan khi HP < 30% (giới hạn số đan mang theo — chống phá cân bằng).
- Auto **tắt** trong trận boss đột phá / độ kiếp (trừ khi người chơi tự bật) — giữ cảm giác vượt ải.
- Cấp kỹ năng chủ động tăng bằng điểm kỹ năng (tối đa 10) **và** bằng trang bị:
  vũ khí + cấp chiêu tấn công, dây chuyền + cấp bị động (mẫu RPG-Pixel).

## 2. Hệ thống công pháp (Gongfa) — khung 5 tầng

Công pháp ≠ kỹ năng rời. Một **bộ công pháp** gồm: tâm pháp chủ tu (quyết định tốc tu + trần nguyên tố)
gói kèm chuỗi chiêu của hệ đó. Học công pháp cao hơn phẩm linh căn sẽ tẩu hỏa (mục 02).

| Hạng mục | Vai trò | Ô trang bị | Phẩm cấp |
|---|---|---|---|
| **Chủ tu tâm pháp** | Tốc hấp linh khí, trần MP, thuộc tính hệ chính | 1 (đang dùng) | Hoàng < Huyền < Địa < Thiên < Tiên (5 bậc; mở dần theo cảnh giới) |
| **Phụ tu** | Cộng thêm % công/phòng/hồi theo hệ | 2 ô phụ | idem |
| **Thân pháp** | Dash/lướt né i-frame, ngự kiếm, tốc chạy | 1 ô (đổi được) | — |
| **Thuật pháp (chiêu)** | Các chiêu chủ động của hệ (mục 3) | Trong 3 ô chủ động | theo nhánh |
| **Bí thuật / bị động** | Hiệu ứng nền (mục 3) | 3 ô bị động | theo nhánh |
| **Bản Mệnh Pháp Bảo** | Chiêu riêng của pháp bảo bản mệnh, mở ở Kim Đan | 1 nút riêng | theo phẩm pháp bảo (mục 04) |

**Tiến hóa công pháp:** dùng công nhiều → tăng **Độ thuần thục** → nhận **Điểm Ngộ Đạo**
→ mở biến thể chiêu theo sở thích (nhiều đạn / xuyên mục tiêu / nổ AoE / đốt theo thời gian /
giảm hồi chiêu / đổi cơ chế bắn) — cơ chế "linh cảnh·修仙界" (CN): mỗi công pháp có kho biến thể,
lồng nhau (công pháp trong công pháp). Cho **đặt lại điểm ngộ đạo** miễn phí khi chưa qua Kim Đan.

**Đạo Lộ (chọn 1 lần ở Trúc Cơ, đặt lại khi luân hồi):** 4 đạo lộ sẵn trong repo `tutien` VN là mẫu tốt nhất hiện có:

| Đạo lộ | Hệ | Đặc quyền | 4 Võ Kỹ (chủ động) | Tuyệt Kỹ | 3 Bí Kỹ (bị động — 1 buff thân + phụ trợ) |
|---|---|---|---|---|---|
| **Kiếm Tu** | Kim | +15% công kích, +10% chí mạng, chí mạng mạnh hơn | Ngự Kiếm Quyết → Phi Kiếm Liên Hoàn → Phong Lôi Kiếm Quyết → Vạn Kiếm Quy Tông | **Tru Tiên Nhất Kiếm** | Kiếm Tâm Thông Minh, Đạp Vân Bộ, Kiếm Ý Hộ Thể |
| **Đao Tu** | Hỏa (sát) | Đòn nặng, sát thương lan, hút máu | Cuồng Đao Quyết, Huyết Nguyệt Trảm, Diệt Thế Đao Ý, Ma Đao Loạn Vũ | **Diệt Thiên Nhất Đao** | Huyết Sát Tâm Pháp, Lăng Ba Vi Bộ (bản đao), Bá Thể |
| **Thể Tu** | Thổ | HP/phòng thủ cao, phản chấn | Kim Cương Quyền, Chấn Địa Quyền, Bất Động Như Sơn, Thiên Băng Địa Liệt | **Kim Thân Bất Hoại** | Hộ Thể Cương Khí, Thổ Giáp Thuật, Bất Diệt Kim Thân |
| **Phù Tu** | Thủy/Phù | Triệu hồi phù, khống chế, tầm xa | Lôi Phù Quyết, Băng Phù Trấn, Ngũ Lôi Oanh Đỉnh, Vạn Phù Quy Nhất | **Thiên Lôi Chính Pháp** | Thần Phù Hộ Mệnh, Tụ Linh Phù Trận, Phù Thuật Tinh Thông |

Bản thiết kế này **lấy Kiếm/Đao/Thể/Phù** làm 4 đạo lộ mặc định và map hệ Ngũ Hành vào các đạo phụ
(Mộc = Đan Tu hồi phục, Thủy = Pháp Tu đóng băng/photo thuật, Hỏa = Độc Tu thiêu đốt) —
7 "hệ tu" trong Tutienpixel (Kiếm, Phàm, Quỷ, Độc, Đan, Cung, Hợp Hoan) là danh sách lớp nhân vật;
chúng ta gộp lại: **class khởi đầu** (Nam/Nữ + hệ tu ban đầu để nhận công pháp đầu) ≠
**đạo lộ Trúc Cơ** (chọn sau). Cung Tu nên thành nhánh phụ của Kiếm (ranged) cho khỏi loãng.

## 3. Nhánh kỹ năng theo hệ (bảng chi tiết để nhập data)

Đọc cột: *Mở ở* = cảnh giới tối thiểu · *Loại* C=chủ động, B=bị động, T=tuyệt kỹ, A=cho phép auto-cast ·
*VFX* = hiệu ứng cần làm (file 05). Hệ số sát thương = × Công Kích ở cấp 1, +12%/cấp kỹ năng.

### 3.1 Kiếm Tu (Kim) — đánh xa bằng kiếm khí/phi kiếm, cơ động
| Chiêu | Loại | Mở | Cost/CD | Hiệu ứng gameplay | VFX |
|---|---|---|---|---|---|
| Ngự Kiếm Quyết | C/A | Luyện Khí 2 (ban đầu: Thanh Phong Kiếm) | 30 thể lực / 2.5s; vận 0.8s tự chỉnh | Phi kiếm đuổi mục tiêu gần nhất, xuyên 1 | Kiếm bay vòng sáng + trail |
| Phong Lôi Kiếm Quyết | C/A | Trúc Cơ | 25 MP / 6s | 3 tia kiếm khí hình quạt, kèm sét nhỏ gây choáng 0.5s với tỉ lệ | Quạt kiếm khí xanh-trắng + tia lôi |
| Phi Kiếm Liên Hoàn | C/A | Trúc Cơ (nhánh phụ) | 40 MP / 9s | 5 phi kiếm bắn liên tiếp cùng mục tiêu | 5 vệt kiếm liên tiếp |
| Vạn Kiếm Quy Tông | C | Kim Đan | 70 MP / 18s | Mưa kiếm AoE quanh điểm chỉ định 2s | Kiếm rain từ trời (VFX Thiên Kiếm) |
| Kiếm Ý Hộ Thể | B | Trúc Cơ | — | Khi bị đánh: 20% phóng kiếm khí phản đòn | Vòng kiếm hộ quanh thân |
| Kiếm Tâm Thông Minh | B | Kim Đan | — | +10% chí mạng, +30% sát thương chí mạng | Aura nhạt (khi lên Kim Đan) |
| Đạp Vân Bộ | B(thân pháp) | Trúc Cơ | thay dash | Lướt để lại tàn ảnh, tăng 15% tốc sau dash 2s | Tàn ảnh mây |
| Tru Tiên Nhất Kiếm | T | Nguyên Anh | 100 nộ / 90s | Một kiếm chém thẳng đường dài, sát thương dọc đường thẳng lớn | Kiếm quang xuyên màn + flash |
| **Pháp Tướng (chuẩn mọi đạo)** | T | Kim Đan | 100 nộ / 10s biến hình | +60% dmg, +30% tốc, mọi đòn phóng kiếm khí; hết biến hình → Hao Kiệt 3s | Kim thân pháp tướng sau lưng |

### 3.2 Thể Tu (Thổ) — cận chiến, trâu, phản đòn
| Chiêu | Loại | Mở | Cost/CD | Hiệu ứng | VFX |
|---|---|---|---|---|---|
| Kim Cương Pháo Quyền | C | Luyện Khí 3 | — | Đấm cận chiến, đẩy lùi mạnh | Nắm đấm phát sáng + sóng xung kích mặt đất |
| Chấn Địa Quyền | C/A | Trúc Cơ | 30 MP/8s | AoE vòng quanh bản thân, làm chậm kẻ địch | Vòng nứt đất |
| Bất Động Như Sơn | C | Kim Đan | 50 MP/20s | Đứng yên 3s: giảm 60% sát thương, phản chấn | Tượng đá hộ thể |
| Thiên Băng Địa Liệt | T | Nguyên Anh | 100 nộ | Nhảy lên không trung đáp xuống: AoE lớn + đá rơi | Nứt đất diện rộng |
| Hộ Thể Cương Khí | B | Trúc Cơ | — | Khiên mỏng luôn có, hồi khi không đánh 5s | Hào quang vàng mỏng |
| Thổ Giáp Thuật | B | Trúc Cơ | — | +15% phòng thủ, miễn đẩy lùi | Giáp đất |
| Bất Diệt Kim Thân | B | Hóa Thần | — | Khi HP<20%: bất tử 2s + hồi 10% HP (CD 120s) | Kim quang bùng |

### 3.3 Đan Tu (Mộc) — hồi phục, độc, triệu mộc linh
| Chiêu | Loại | Mở | Cost/CD | Hiệu ứng | VFX |
|---|---|---|---|---|---|
| Hồi Xuân Thuật | C/A (auto khi HP<40%) | Luyện Khí 3 | 20 MP/10s | Hồi HP mình/đồng đội mục tiêu | Lá xanh xoáy |
| Quấn Độc Vụ | C/A | Trúc Cơ | 35 MP/12s | Vùng độc 4s: kẻ địch trong vùng nhận DPS độc | Sương xanh |
| Mộc Linh Triệu Hồi | C | Trúc Cơ | 60 MP/60s | Triệu hồi mộc linh đánh cùng 30s | Cây biết đi từ đất |
| Vạn Mộc Triều Sinh | T | Kim Đan | 100 nộ | Rừng cây mọc lên chói/phá giáp địch trong vùng | Rừng xanh mọc nhanh |

### 3.4 Pháp Tu (Thủy/Băng) — đóng băng, khống chế tầm xa
| Chiêu | Loại | Mở | Hiệu ứng | VFX |
|---|---|---|---|---|
| Hàn Băng Chưởng | C/A | Trúc Cơ | Băng chưởng đạn, đóng băng 1s (boss kháng 40%) | Băng tinh |
| Băng Phong Vạn Lý | C | Kim Đan | AoE băng vùng lớn, làm chậm 50% 3s | Băng phủ mặt đất |
| Thủy Long Ngâm | T | Nguyên Anh | Thủy long xoáy quét đường thẳng | Rồng nước 2 đầu |
| Hàn Tâm Quyết | B | Trúc Cơ | Đòn đánh có 15% đóng băng ngắn | — |
| Huyền Thủy Thể | B | Trúc Cơ | +15% MP tối đa, hồi MP nhanh khi đứng yên | — |

### 3.5 Độc Tu / Hỏa — thiêu đốt, hút máu (dùng chung bảng Đao Tu cho gọn)
Thiêu đốt theo thời gian, hút máu khi đánh trúng kẻ bị đốt, chiêu "Huyết Hỏa Phần Thiên"
(đốt sinh lực đổi sát thương, khớp Tâm Ma tăng), bị động "Độc Thể" (miễn độc, đòn thường kèm độc nhẹ).
**Ma đạo biến thể:** cùng chiêu nhưng đổi màu đen-đỏ + hiệu ứng hút thọ nguyên.

### 3.6 Cung Tu (nhánh phụ của Kiếm)
Tên theo mục tiêu xa (loạt tên từng mục tiêu — kiểu chiêu thứ 9 trong RPG-Pixel),
bị động "Ám Khí" (đánh thường không bị né khi sau lưng), thân pháp "Giẫm Mây".

## 4. Cây kỹ năng — cấu trúc UI & quy tắc mở

- Cây mỗi đạo lộ = **8 nút** (4 võ kỹ thẳng hàng dọc + 3 bí kỹ nhánh ngang + 1 tuyệt kỹ ở đỉnh),
  đúng mẫu repo `tutien` (`src/game/skilltree.js`) — vẽ dạng lưới icon khung theo độ hiếm,
  màu theo hệ, huy hiệu cấp (icon grid/slide panel của repo đó là mẫu UI đáng copy tư duy).
- Điều kiện mở nút kế: (cảnh giới) + (cấp kỹ năng trước ≥ ngưỡng) + (điểm Tu Vi/Ngộ Đạo).
  Điểm kỹ năng: mỗi tiểu cảnh +1, đột phá đại cảnh +3; cấp chiêu tối đa 10.
- **Đặt lại điểm:** miễn phí trước Kim Đan, tốn Đan Tẩy Điểm sau (chống nát build).
- Icon: dùng bộ Xianxia icons (file 05) — 300 icon/12 nhóm (đan, phù, kiếm, lôi…) đã có sẵn
  khung + không khung + IconSet RPG Maker.

## 5. Hiệu ứng kỹ năng (VFX) — nguyên tắc làm "đã tay" cho top-down

Mỗi chiêu cần 4 lớp: **(a)** đường đạn/trail hệ nguyên tố, **(b)** trúng đòn (hitstop 40–80ms,
chớp trắng 1 frame, đẩy lùi, số sát thương bay, bạo kích chữ to), **(c)** rung màn hình theo lực,
**(d)** âm thanh riêng (file 05). Chi tiết danh sách VFX cần làm/sẵn có: mục 05.2.
Quy tắc pixel top-down: VFX vẽ ở độ phân giải sprite (32/64px) rồi phóng nearest-neighbor;
tránh tia mịn HD — pack Xianxia VFX có sẵn bản "Retro PSX pixel look" cho các chiêu lớn.

## 6. Điều kiện học chiêu — không chỉ theo cấp

Ngoài cảnh giới, một số chiêu mở bằng: **Sách kỹ năng** (rơi/bán — bấm Dùng để học, như RPG-Pixel),
**NPC dạy** (trả linh thạch + nguyên liệu), **Bí cảnh độc quyền** (chiêu rơi từ boss), **Ngộ Đạo**
(đứng trên linh mạch đặc biệt/bế quan có tỉ lệ ngộ ra biến thể hiếm). Đây là cách kéo dài content
mà không cần thêm map.
