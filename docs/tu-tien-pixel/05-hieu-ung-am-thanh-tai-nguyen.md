# 05 — Hiệu Ứng, Âm Thanh & Danh Mục Tài Nguyên Thu Thập Từ Mạng

> Quy ước: 🆓 miễn phí dùng ngay (vẫn đọc license từng pack) · 💵 trả phí / free sample ·
> 📖 đọc tham khảo thiết kế/code · ⚠️ kiểm tra license trước khi thương mại hóa.
> Mỗi link kèm lý do nên lấy — không tải file về repo này để tránh nặng/bản quyền.

## 1. Game tu tiên pixel/top-down VN — mã nguồn mở (học code + số liệu)

| Repo | Thể loại/kỹ thuật | Điểm đáng lấy | Link |
|---|---|---|---|
| **Tutienpixel** ("Tiên Lộ") | Pixel 2.5D, HTML5 Canvas thuần, GitHub Pages/PWA | 7 hệ tu, 3 chương map (Thanh Trúc/Băng Phong/Hỏa Vân), 18 yêu thú, 23 đại cảnh × 9 tiểu, bảng tỉ lệ rơi pháp bảo, auto farm, thương hội/tông môn | https://github.com/Theanh2k2010/Tutienpixel |
| **Tien-dao-game** (Tiên Đạo Chi Lộ) | Top-down ngang màn hình, Canvas thuần, WebP sprites | Ngự Kiếm Quyết (tự ghim + chỉnh hướng 0.8s), sprite sheet 3 hàng × 4 khung, tool manifest ảnh, 8 nguyên tố linh căn, cấu trúc file map-home/map-wild/skill/fx/sfx sạch | https://github.com/mhaosin-prog/Tien-dao-game |
| **Thanh-Van-Kiem_Dao** | Top-down open-world 4800×3600, Canvas + Web Audio, Y-sorting, 360° | 5 vực liền mạch, ngự kiếm bay qua dung nham, Pháp Tướng 100 nộ (+60% dmg/10s→Hao Kiệt), combo 3 nhịp, lướt i-frame, fog-of-war, chu kỳ ngày/đêm, bản đồ M | https://github.com/NDLx05/Thanh-Van-Kiem_Dao |
| **Pixel-2D-Tu-Tien** | Pixel top-down, data-driven (`data/story.json`) | Cốt truyện mở đầu đã duyệt (đảo Thanh Khê→Thiên Kiếm Phong→bí cảnh Huyết Nha 3 phòng), boss pattern chém vòng/lao/triệu hồi/vòng đạn, luật làm việc (check ≤400 dòng/file, tách net) | https://github.com/auraloracultivation-dotcom/Pixel-2D-Tu-Tien |
| **tutien** | Vue3+Vite+PixiJS8+Pinia (web) | Cây kỹ năng 8 nút × 4 đạo lộ (Kiếm/Đao/Thể/Phù) trong `skilltree.js`, lôi kiếp 3/9 đạo, automation mở khóa dần, động phủ giữ qua luân hồi, unlock theo tiến độ | https://github.com/ngayaysetoi001-tech/tutien |
| **van-thien-luc** (Vấn Thiên Lục) | HTML5/Vite à la idle RPG | 12 cảnh giới, 6 ô trang bị incl. Bản Mệnh (mở Kim Đan), Tụ Linh Trận 5 trụ Ngũ Hành, âm thanh cổ phong bằng Web Audio thuần (không file MP3) | https://github.com/thithanhdat-2007/van-thien-luc |
| **RPG-Pixel** (RinKuroto) | Framework top-down offline 1 người (dùng assets của bạn) | 12 loại kỹ năng (chém mục tiêu/quét quanh/vùng đạn/đa tia/lướt xuyên/liên trảm/buff/hồi/bị động), boss thanh máu lớn + cuồng nộ, thú cưng 3 chiêu + cưỡi, Menu Auto (tự đánh/tự chiêu/tự nhặt theo phẩm), ánh sáng/sương/mưa | https://github.com/RinKuroto/RPG-Pixel |
| **Deep Delve: Tu Tiên Lộ** | Top-down đào mỏ/sinh tồn, 3 tầng thế giới | 27 cảnh giới, linh căn 5 phẩm (có Biến Dị Lôi/Phong/Không Gian/Hỗn Độn), 9 ô thần thông, Vạn Đạo Đồ Giám, nuôi linh thú + khôi lỗi | https://dansfg.itch.io/vb |

## 2. Game tu tiên Trung Quốc mã nguồn mở — kho thiết kế/số liệu (đọc PRD)

| Repo | Quy mô | Lấy gì |
|---|---|---|
| **Sitozzmonash/XiuXianGame** (凡尘问道) | 4 map × 50 ải = 200 ải, 28 quái, 10 slot đồ × 7 phẩm, 30 pháp bảo, 29 công pháp, 15 linh thú, 3 bí cảnh, 13 NPC truyện + 30 kỳ ngộ | PRD đầy đủ nhất (`docs/凡尘问道_Master_PRD_v3.0.md`), cấu trúc config/engine tách backend — https://github.com/Sitozzmonash/XiuXianGame |
| **1299411832/Cult-Game** | 3 tuyến truyện (tông môn 9 chương/tán tu 6/ma đạo 4), 8 nhánh tu (Đan/Trận/Kiếm/Công Pháp/Huyết Mạch/Thần Binh/Thần Thức/Linh Thú) | Lựa chọn truyện đổi tuyến, chỉ số Căn Cốt/Ngộ Tính/Khí Vận/Nhân Quả/Tâm Ma — https://github.com/1299411832/Cult-Game |
| **setube/yunyin-xiuxian** (云隐修仙录) | Tứ Giới 21 Cảnh, 11 linh căn, 63 công pháp/141 nhánh ngộ đạo, 44 khu vực/132 địch, 14 linh thú, 7 công trình động phủ | Danh sách linh thú & công trình có sẵn để bê sang; soft-cap theo ngưỡng — https://github.com/setube/yunyin-xiuxian |
| **cpu888cpu/xiuxian-game** (凡人问道) | Android Kotlin offline, 8 đại cảnh (Luyện Khí 13 tầng), 7 map, 15 công thức đan/phù/khí | Công thức đột phá chi tiết theo phiên bản (fail −60% tu vi, Tâm Ma +5, lần sau +12%...) — https://github.com/cpu888cpu/xiuxian-game |
| **flsgpn/MyXianxiaGame** | Idle 11 cảnh giới tới Chân Tiên | Bottleneck: tu vi đầy phải tự đột phá, đại cảnh có Lôi Kiếp bấm Face the Tribulation, ngưng tu vi thừa thành Condensed Qi (+5%/bình) — https://github.com/flsgpn/MyXianxiaGame |

## 3. Asset tu tiên chuyên dụng (itch.io) — tải theo thứ tự ưu tiên này

### 🆓 Có bản free đủ dùng cho MVP
| Pack | Có gì | Link |
|---|---|---|
| **Jianghu: Immortal Peaks Lite** (InFreak) | Top-down 32×32: kiếm tiên, sư tử đá trấn môn, biển mây + vách núi động, 12 props, Godot-ready. Bản đầy đủ 💵 $7.99 có 2 heroes/7 foes/UI/ngày+đêm | https://infreak.itch.io/jianghu-immortal-peaks |
| **Jianghu Lite: Wuxia 32×32** (InFreak) | Kiếm khách, thổ phỉ, autotile lát đá/cỏ/kênh nước, props, icons — cùng style với bản trên | https://infreak.itch.io/jianghu-wuxia |
| **FREE SAMPLE — Mossforge Xianxia Tileset 32×32** | Tileset tu tiên 32×32 (bản đủ 192 tiles) | qua https://itch.io/game-assets/tag-xianxia (tìm "Mossforge") |
| **FREE SAMPLE — Mossforge Xianxia Bosses 96×96** | Boss pixel (bản đủ 5 boss/240 frames) | idem |
| **FREE SAMPLE — Mossforge Xianxia Cultivators 64×64** | Tu sĩ các hệ (đủ pack 64×64) | idem |
| **FREE SAMPLE — Mossforge Xianxia Yokai Monsters 64×64** | Yêu quái (đủ 10 con/480 frames) | idem |
| **Xianxia Pixel UI Pack** (Ruins) | UI pixel tu tiên: hộp thoại, menu, thanh bar, nút, con trỏ | https://itch.io/game-assets/free/tag-xianxia (tìm "Xianxia Pixel UI") |
| **300 Xianxia & Eastern Fantasy RPG Icons** (hoantdz) | 300 icon trong suốt + khung, 12 nhóm tu luyện + IconSet RPG Maker | https://itch.io/game-assets/tag-xianxia |
| **600 Xianxia Cultivation Icons** (hoantdz) | 600 icon: đan, thảo, phù… có bản free mẫu | idem |
| **Ink-Wash Xianxia & Martial Arts 16×16** | Pack mực tàu 16×16 (phong cách thủy mặc) | idem |
| **100 Wuxia & Xianxia Pixel Battlebacks** | 100 nền trận 10 biome (giang hồ quán, trúc lâm, tiên cảnh mây, ma điện…) | idem |

### 💵 Đáng tiền (nếu budget nhỏ)
| Pack | Giá tham khảo | Vì sao đáng |
|---|---|---|
| **Xianxia VFX — 37 Cultivation Effects** (Pixel Dreamer) | $5.99 (Godot 4 + sprite sheet 2D + RPG Maker) | **Quan trọng nhất cho mục VFX**: Phi Kiếm, Kiếm Vũ/Vạn Kiếm, Kiếm Vực, Kết Kim Đan, Hấp Linh Khí, Chuông Vàng hộ thể, Cự Chưởng, Lôi Kiếp (xoáy mây + sét), Nguyên Anh xuất hồn, Thiên Hỏa, Phù cháy, Trận truyền tống, Ngự Vân, Liên Hoa… Có bản pixel-retro cho chiêu lớn |
| **Xianxia VFX 99 HD Effects** (Pixel Dreamer) | $14.99 | Bản mở rộng 99 hiệu ứng: kiếm/phù/đan/trận/UI |
| **5 animated 64×64 Pixel Skill VFX — Sword** | ~$1.70 | 5 hiệu ứng kiếm có animation, kèm file Aseprite sửa được |
| **8,000 Xianxia & Wuxia Skill Icons** (hoantdz) | ~$2.99 | 28 nhóm kỹ năng/trạng thái 256/128/64 + 7 khung độ hiếm, có 84 icon mẫu free |
| **Xianxia RPG UI Kit — 5 themes** | ~$1.79 (48 PNG free) | 1.358 PNG UI, 72 motion, 90 cursor, có Godot/Unity/Ren'Py |
| **Shanmen Spirit Farm** (Archy27) | ~$5.99 | Top-down: kiến trúc tông môn núi, địa hình mô-đun, 19 cây linh, 6 linh vật có animation — làm động phủ/linh điền |
| **Xianxia Game Kit** (Pixel Dreamer bundle) | $17.99 | Gom VFX + UI trận pháp + nền parallax + GUI — mua 1 được cả bộ đồng style |

## 4. Asset top-down dùng chung (không riêng tu tiên)

| Pack | License | Dùng để |
|---|---|---|
| **Kenney — Roguelike/RPG Pack (1.700+ tiles)** | CC0 🆓 | Prototype nhanh: sàn/tường/mái, cây/bụi, đồ nội thất, UI panels — https://opengameart.org/content/roguelikerpg-pack-1700-tiles |
| **Kenney All-in-1** | CC0 🆓 (bản tổng trọn 💵) | 60.000 asset: sprites, UI, 1.200+ SFX, font — https://kenney.itch.io/kenney-game-assets |
| **0x72 — 16×16 Dungeon Tileset II** | CC0 🆓 | Dungeon/bí cảnh: nhân vật + quái animation 1 sheet — https://0x72.itch.io (itch) |
| **Cainos — Pixel Art Top Down Basic 32×32** | 🆓 commercial+edit (attribution optional) | Starter set 32×32 đúng grid bản này muốn |
| **Anokolisa — Pixel Crawler Free Pack** | 🆓 (không cần ghi công) | Nhân vật đa hướng idle/walk/attack/hurt/death — nền cho Godot template dưới |
| **Pixel Frog — Tiny Swords / Pixel Adventure** | CC0 🆓 | Lưu ý: Tiny Swords là side-view/platformer — chỉ lấy hiệu ứng/chara phụ |
| **CraftPix freebies ("Free Game Assets")** | Theo pack ⚠️ đọc license | Tileset top-down fantasy/undead/cursed land 16×16 trên itch https://free-game-assets.itch.io |
| **OpenGameArt — top-down collections** | trộn CC0/CC-BY ⚠️ | Tìm "topdown" + lọc CC0 |

⚠️ **Luật vàng:** một màn hình chỉ giữ 1 cỡ ô (16 **hoặc** 32). Đừng trộn 16 vào dự án 32 sẽ vỡ tỉ lệ nhân vật.

## 5. Engine & template (chọn 1 đường)

| Lựa chọn | Điểm mạnh | Link/tham chiếu |
|---|---|---|
| **Godot 4** (khuyên dùng cho APK) | Export Android thẳng, TileMapLayer + Y-sort sẵn, ăn được Xianxia VFX pack, có template top-down đầy đủ (dialog/quest/shop/save) | https://github.com/Ali0600/rpg-template (reusable top-down Godot 4.x), https://github.com/cwshields/pixel-rpg (Pixel Crawler + Godot 4.7), https://github.com/jameswilliamhoward3-wq/godot4-cozy-rpg-starter-template (16×16 MIT, pixel-perfect 320×180, farm/dialog/save JSON) |
| **HTML5 Canvas thuần** | Nhanh nhất để có bản chơi ngay (cách 3 repo VN top-down làm), đóng gói Capacitor → APK sau | Theo Tutienpixel / Tien-dao-game / Thanh-Van-Kiem_Dao ở mục 1 |
| **PixiJS + Vue/React** | UI panel đẹp, sẵn repo tutien (PixiJS 8) | https://github.com/ngayaysetoi001-tech/tutien |
| **RPG Maker MZ** | Không code, có sẵn Xianxia VFX bản MZ + icon packs IconSet | Chỉ hợp nếu team không code |
| **Tutorial nền tảng** | Action RPG Godot: hitbox/hurtbox tách riêng, AnimationTree, collision layer, Y-sort, navigation | Heartbeast: https://github.com/uheartbeast/youtube-action-rpg |

## 6. Âm thanh & nhạc 🆓

| Nguồn | Lấy gì | License |
|---|---|---|
| **Pixabay** (tìm *guzheng / chinese*) | Đàn tranh/cổ phong sting, chuông, trống — nhạc nền menu/đột phá | Không cần ghi công, không bán phát lại file lẻ |
| **Freesound** | Kiếm, sấm, chuông, gió trúc, nước suối (lọc **CC0**) | Từng file một ⚠️ đọc badge |
| **Kenney Audio** | UI click/impact/retro SFX | CC0 |
| **Mixkit / ZapSplat** | SFX game chung | Mixkit free license; ZapSplat free phải ghi "ZapSplat" |
| **Sonniss GDC bundle** | SFX chuyên nghiệp (mỗi năm 1 bundle free) | Miễn phí game, không ghi công |
| **Tự tổng hợp Web Audio** | Chuông đồng, sấm, kiếm kích — như Vấn Thiên Lục làm, không hao dung lượng, không lỗi 404 | Tự làm 🆓 |
| **Bfxr / ChipTone** | Sinh SFX retro 8-bit cho đòn đánh/UI | 🆓 xuất WAV |

## 7. Font & công cụ

- **Font có dấu tiếng Việt:** Noto Serif (repo tutien gói sẵn offline), Be Vietnam Pro, Playfair Display (bản VN hóa).
  Font chữ Hán trang trí cho UI tu tiên chỉ dùng làm hình ảnh, tránh chữ Hán giả trong UI thật
  (pack VFX cũng ghi rõ ký tự trận pháp là ký tự trang trí tự chế — đừng dùng làm text quan trọng).
- **Vẽ sprite:** Aseprite (chuẩn pixel) · **Map:** Tiled (.tmx) hoặc LDtk · Godot: TileMapLayer.
- **Đóng gói APK từ web:** Capacitor · **Lưu game:** localStorage/JSON save (nâng cấp: cloud save sau).

## 8. Danh sách tải ngay cho MVP (thứ tự)
1. Jianghu Immortal Peaks **Lite** + Jianghu Wuxia **Lite** (InFreak) — nhân vật/map/tile đồng style 32×32.
2. Kenney Roguelike CC0 — bổ sung props/UI khi chưa có đồ tu tiên.
3. Mossforge free samples (tileset/cultivators/bosses/yokai) — xem có hợp style không rồi mua đủ.
4. Xianxia Pixel UI Pack (Ruins) + 300 icons (hoantdz) — UI game.
5. Xianxia VFX demo free (Pixel Dreamer) — thử 3 effect + Qi Aura trước khi mua $5.99.
6. Pixabay guzheng sting + Kenney audio — nhạc/SFX.
