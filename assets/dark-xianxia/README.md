# Tiên Hiệp Hắc Ám — Bộ tài nguyên nhân vật (pixel art, top-down 4 hướng)

Bộ asset nhân vật thể loại **tu tiên hắc ám** dựng cho game **góc nhìn từ trên
xuống**, được phát triển từ chính 5 ảnh mẫu pixel-art có sẵn trong repo
(`tải xuống.png` … `tải xuống (4).png`).

Ngôn ngữ hình khối của ảnh mẫu được giữ nguyên: **pixel dày, viền mực đậm, màu
phẳng không gradient, nền trong suốt, frame xếp ngang trên một hàng** — chỉ đổi
nội dung sang hắc đạo tu chân và ép toàn bộ màu về một bảng màu chung.

![Tổng quan](preview/overview.png)

---

## 1. Có gì trong bộ này

| Nhóm | Số lượng | Ghi chú |
|---|---|---|
| Nhân vật | 10 nhân vật · **247 frame** | mỗi hướng một sheet, `1x` + `@2x` |
| Hướng nhìn | **4 hướng** (↓ ← → ↑) cho Kiếm Tu, Quỷ Nữ Tu, Ma Tôn, Thi Khôi; **3 hướng** cho 2 yêu thú; **2 hướng** (↓ ↑) cho Bạch Vân và 2 nhân vật chính; 1 hướng cho Hồn Đăng | trái = lật ngang từ phải |
| Charset 4 hướng | 10 sheet, layout 4 hàng × N cột | dùng trực tiếp cho engine |
| Avatar UI | 10 ô 48×48 + 1 sheet `@4x` | khung bo góc kiểu ảnh mẫu |
| Chân dung hội thoại | 1 bust 128px (+ `@2x`) | Huyết Kiếm Tu |
| Linh khí | 9 icon 32×32 + sheet | |
| Hành động | **5 clip/hướng**: đứng thở, đứng im, thở, đi/chạy, tấn công | xem mục 4 |
| GIF xem trước | 8 GIF chính + 6 GIF "4 hướng" | |
| Dữ liệu | `atlas.json`, `characters.json`, `palette.json` | |
| Gallery | `index.html` | đổi hướng + đổi clip ngay trên web |
| Tùy biến nhân vật chính | `customize.html` + `sprites/hero-*/variants/` | đổi tóc (5 màu) × trang phục (4 màu) = 20 tổ hợp |

---

## 2. Cấu trúc thư mục

```
assets/dark-xianxia/
├── index.html                       # gallery: đổi hướng / clip, lore, link tải
├── README.md
├── data/
│   ├── atlas.json                   # frame + clip + hướng của từng nhân vật
│   ├── characters.json              # roster, lore, stats
│   └── palette.json                 # bảng màu dùng chung
├── sprites/<id>/
│   ├── <id>-down-sheet.png          # ↓ toàn bộ frame của hướng đó (1 hàng)
│   ├── <id>-up-sheet.png            # ↑ quay lưng
│   ├── <id>-right-sheet.png         # → nghiêng phải
│   ├── <id>-left-sheet.png          # ← lật từ phải
│   ├── <id>-<dir>-<clip>.png        # từng clip rời (stand/breath/idle/walk/attack…)
│   ├── <id>-charset4.png            # 4 hàng: ↓ ← → ↑ (RPG charset)
│   ├── <id>-sheet.png               # alias = hướng chính (tương thích bản cũ)
│   └── …@2x.png                     # mọi file đều có bản phóng 2x
├── avatars/ · items/ · portraits/ · preview/ · source/ · reference/
```

---

## 3. Quy ước kỹ thuật

* **Frame xếp ngang** trên một hàng, đọc trái → phải.
* **Kích thước frame riêng cho từng nhân vật, nhưng dùng chung cho mọi hướng**
  của nhân vật đó — đổi hướng không phải đổi kích thước ô, không lệch chân.
* **Neo**: nhân vật đứng đất neo *dưới-giữa* (chân chạm đáy frame);
  `hon-dang` là linh thể bay nên neo *giữa-giữa*.
* **Alpha nhị phân** (0/255) → không bị quầng khi đặt lên nền tối.
* **Bảng màu 25 màu** (`data/palette.json`); mọi pixel đã ép về đúng bộ này.
* Hướng **left = lật ngang của right** (`mirrored: true` trong atlas).
* `@2x` chỉ là phóng to nearest; trong game dùng bản `1x` + Point filter.

### Bảng hướng / clip

| id | frame | ↓ down | ← left | → right | ↑ up |
|---|---|---|---|---|---|
| `kiem-tu` | 36×68 | 5 clip | 5 clip | 5 clip | 5 clip |
| `quy-nu-tu` | 70×68 | 5 clip | 4 clip | 4 clip | 4 clip |
| `bach-van` | 32×68 | 5 clip | — | — | 4 clip |
| `hero-nam` | 47×68 | 5 clip | — | — | 4 clip |
| `hero-nu` | 47×68 | 5 clip | — | — | 4 clip |
| `ma-ton` | 150×114 | 5 clip | 5 clip | 5 clip | 4 clip |
| `cuong-thi` | 32×68 | 4 clip | 4 clip | 4 clip | 4 clip |
| `yeu-lang` | 101×62 | 4 clip | 3 clip | 3 clip | — |
| `yeu-ho` | 47×52 | 4 clip | 3 clip | 3 clip | — |
| `hon-dang` | 55×56 | 5 clip | — | — | — |

---

## 4. Bộ hành động (animation clip)

Mỗi hướng nhìn đều phát lại được 5 hành động sau (tên clip dùng trong
`atlas.json`, nhãn tiếng Việt dùng cho UI):

| clip | Nhãn UI | Frame | fps gợi ý | Nội dung | Có ở hướng nào |
|---|---|---|---|---|---|
| `stand` | Đứng im | 1 | 1 | đứng yên tuyệt đối (frame idle đầu) | tất cả |
| `breath` | Thở | 2 | 3 | idle + frame thở (thân trên nhích lên 1px) | tất cả |
| `idle` | Đứng thở | 2–3 | 4 | nhịp thở/dao động gốc của nhân vật | tất cả |
| `walk` / `trot` / `hop` / `hover` | Đi bộ / Chạy / Nhảy / Lượn | 3–5 | 9–11 | di chuyển | tất cả trừ hướng thiếu art |
| `attack` | Tấn công | 5 | 13 | đòn đánh 5 pose: lấy đà → vung → trúng → thu về | ↓ và → ← của người/boss, ↓ của yêu thú & hồn đăng |

Ghi chú:

* `stand` và `breath` được **sinh tự động** từ frame idle của từng hướng (không
  tốn art mới): `breath` = frame idle + bản dịch thân trên lên 1px, nên chuyển
  `stand → breath → walk` không bị giật.
* `attack` là art sinh riêng, ghép nối tiếp vào cuối sheet của hướng đó — nên
  index frame trong `atlas.json` đã tính sẵn, dùng `clips.attack.frames`.
* Hướng `left` của mọi nhân vật là lật của `right`, gồm cả `attack`.
* Nếu một hướng không có `attack` (ví dụ `quy-nu-tu` hướng ↑), engine nên fallback
  về `attack` của hướng `down` (đòn đánh chính diện) — nhân vật vẫn đánh được.

### Đọc fps trong code

```js
const d = atlas.characters['kiem-tu'].directions['down'];
const clip = d.clips['attack'];        // {frames:[…], count:5, fps:13, label:'Tấn công'}
// thời lượng 1 frame = 1000 / clip.fps  (ms)
```

## 5. Nhân vật

| Nhân vật | Vai trò | Hệ | Độ hiếm |
|---|---|---|---|
| **Tạ Vô Danh** — Huyết Kiếm Tu | Kiếm tu phản đạo | Huyết | SSR |
| **Lam Yểm** — Quỷ Nữ Tu | Âm dương sư, triệu hồn | Quỷ | SSR |
| **Lãnh Bạch Vân** — Bạch Vân Kiếm Tu | Kiếm tu chính đạo, tuyết rơi khi rút kiếm | Phong | SSR |
| **Lục Hành Chu** — Tu sĩ nam (nhân vật chính) | Tự chọn đường, tùy biến tóc/trang phục | Huyền | SR |
| **Yên Vũ Mi** — Tu sĩ nữ (nhân vật chính) | Tự chọn đường, tùy biến tóc/trang phục | Huyền | SR |
| **Huyết Ma Tôn** | BOSS | Huyết | BOSS |
| **Thi Khôi** — Cương Thi | Tạp binh đỡ đòn | Thi | R |
| **Hắc Lân Yêu Lang** | Yêu thú truy kích | Yêu | SR |
| **Cửu Vĩ Yêu Hồ** | Yêu thú huyễn thuật | Huyễn | SR |
| **Hồn Đăng** | Âm linh trôi nổi | Hồn | R |

Linh khí: Huyết Nguyên Đan, Ma Diện Ngọc Bài, Huyết Ngân Kiếm, Huyết Sát Đao,
Trấn Hồn Phù, Độc Châm Túi, Oán Hồn Châu, Huyết Liên, Chiêu Hồn Linh.

---

## 6. Charset 4 hướng (khuyến nghị cho game top-down)

`sprites/<id>/<id>-charset4.png` — lưới **4 hàng × N cột**, mỗi ô đúng
`frame_w × frame_h`:

| hàng | hướng |
|---|---|
| 0 | ↓ nhìn xuống (về phía người chơi) |
| 1 | ← sang trái |
| 2 | → sang phải |
| 3 | ↑ quay lưng |

Hàng không có dữ liệu (ví dụ yêu thú chưa có hướng “lên”) để trống, nên kích
thước ô luôn cố định. Thông tin hàng/cột nằm ở
`atlas.json → characters.<id>.charset4_rows / charset4_cols`.

---

## 7. Dùng trong code

### JavaScript / Canvas

```js
const atlas = await fetch('data/atlas.json').then(r => r.json());
const ch = atlas.characters['kiem-tu'];
const dirs = ['down','left','right','up'];          // theo hướng di chuyển

function drawChar(ctx, img, ch, dir, clip, frameIndex, x, y) {
  const d = ch.directions[dir];
  const seq = d.clips[clip].frames;
  const i = seq[frameIndex % seq.length];
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(img[dir], i * ch.frame_w, 0, ch.frame_w, ch.frame_h,
                x, y, ch.frame_w, ch.frame_h);
}
```

### Unity (C#)

```
Sprite Mode: Multiple → Slice: Grid By Cell Size = frame_w × frame_h
Pivot: Bottom Center (hon-dang: Center)
Filter Mode: Point (no filter) · Compression: None
Animation: dùng clip.frames trong atlas.json để dựng AnimationClip cho từng hướng
```

### Godot 4

```gdscript
# 1 AnimatedSprite2D với 4 bộ SpriteFrames (down/left/right/up)
# hoặc cắt AtlasTexture theo frame:
var tex := AtlasTexture.new()
tex.atlas = load("res://kiem-tu/kiem-tu-right-sheet.png")
tex.region = Rect2(Vector2(f * 32, 0), Vector2(32, 68))  # 32x68 = frame_w x frame_h
```

### Atlas JSON (rút gọn)

```json
{
  "characters": {
    "kiem-tu": {
      "frame_w": 32, "frame_h": 68, "primary_dir": "down",
      "charset4": "sprites/kiem-tu/kiem-tu-charset4.png",
      "charset4_rows": ["down","left","right","up"], "charset4_cols": 5,
      "directions": {
        "down":  { "count": 5, "clips": { "idle": {"frames":[0,1]},
                                          "walk": {"frames":[2,3,4,1]} },
                   "frames": [{"x":0,"y":0,"w":32,"h":68}, …] },
        "left":  { "mirrored": true, … },
        "right": { … },
        "up":    { … }
      }
    }
  }
}
```

---

## 8. Sinh lại / mở rộng

```bash
python -m venv .venv && .venv/bin/pip install pillow numpy scipy
.venv/bin/python tools/build_assets.py
```

Pipeline:

1. **Tách nền** magenta `#FF00FF` có *despill* (trừ phần nền lẫn vào pixel viền),
   chỉ key nền trắng/vạch separator khi ảnh thực sự vẽ trên nền trắng — ảnh nền
   magenta có thể chứa **áo trắng của nhân vật**, phải giữ lại.
2. **Cắt frame**: dò cột trống; pose dính nhau thì cắt theo tâm khối alpha;
   nhân vật 4 chân (nhiều khe hở giữa chân) dùng cắt đều + lọc thủ công (`keep`).
3. **Pixel hoá**: ép màu về bảng chung ở độ phân giải gốc rồi bầu chọn màu trội
   theo khối + lọc pixel lẻ.
4. **Chuẩn hoá đa hướng**: mỗi hướng chuẩn hoá về cùng chiều cao, rồi **hợp nhất
   khung frame** (lấy max) để mọi hướng dùng chung một ô, chân luôn thẳng hàng.
5. **Xuất**: sheet từng hướng, từng clip, charset 4 hàng, avatar, GIF, JSON, gallery.

Thêm hướng mới: thêm ảnh strip nền magenta vào `.work/raw/`, khai báo trong
`VIEWS_EXTRA` (id → dir, frames, slice, trim, keep, clips) rồi chạy lại.

---

## 9. Ghi chú & phần còn thiếu

* Giới hạn 10 ảnh sinh mỗi lượt. Đã có: **4 hướng** cho 4 nhân vật người/boss,
  **3 hướng** cho 2 yêu thú, **attack** cho 6/7 nhân vật.
* Còn thiếu:
  * `bach-van`: hướng **← →**. Model liên tục quay mặt về phía camera khi được yêu
    cầu vẽ profile 90°, nên lượt này chỉ có ↓ và ↑ (nhân vật vẫn đánh được, đòn
    `attack` là chính diện dùng cho mọi hướng).
  * `cuong-thi`: clip **attack** (lượt sinh ảnh đã hết hạn mức, bị chặn nội dung
    1 lần) — chỉ có idle/hop/stand/breath.
  * `attack` cho các hướng còn lại: `quy-nu-tu` (↑←→), `ma-ton` (↑),
    `yeu-lang` / `yeu-ho` (←→).
  * Clip **hurt** (trúng đòn) và **death** (gục ngã) — đã khai báo tên + fps
    trong `CLIP_LABEL`/`CLIP_FPS` của `tools/build_assets.py`, chưa có art.
  * Hướng **↑** cho `yeu-lang`, `yeu-ho`; đủ 4 hướng cho `hon-dang`.
  * Chân dung bust cho 6 nhân vật còn lại.
* Chất lượng art cần sinh lại khi rảnh lượt: `kiem-tu` attack (pose hơi mảnh),
  `yeu-lang` attack + hướng down (chi tiết vảy bị bết ở 60px).
* `ma-ton` hướng ↑ giữ 4/6 frame; `yeu-lang` hướng ↓ giữ 3/5 frame (pose nguồn
  chồng nhau / lệch góc).
* `source/` chứa ảnh gốc độ phân giải cao đã tách nền — dùng để cắt thêm icon,
  đạo cụ hoặc xuất lại tỉ lệ khác.
* Toàn bộ asset sinh tự động, dùng thoải mái cho dự án cá nhân và thương mại.

---

## 10. Nhân vật chính: tùy biến tóc và trang phục

Hai nhân vật chính, nam `hero-nam` (Lục Hành Chu) và nữ `hero-nu` (Yên Vũ Mi),
có **kiểu tóc và trang phục đổi được** bằng màu. Mỗi tổ hợp là **một sheet hoàn
chỉnh** (cùng layout frame với sheet gốc), nên game chỉ cần đổi file, không cần
ghép lớp lúc chạy.

| Thành phần | Lựa chọn |
|---|---|
| Tóc | Đen mực · Bạc tuyết · Đỏ thắm · Ngọc bích · Kim sắc |
| Trang phục | Xanh chàm · Huyền đen · Huyết hồng · Tử kim |

* File: `sprites/<hero>/variants/<hero>-h-<tóc>-o-<áo>-<hướng>-sheet[@2x].png`,
  ví dụ `hero-nam-h-kim-o-tim-down-sheet.png`. Có `down` và `up`, mỗi file có cả `1x` và `@2x`.
* Bảng tổ hợp: `data/hero-variants.json` (mẫu đường dẫn + nhãn từng lựa chọn).
* Trang xem thử: [`customize.html`](customize.html). Mở qua máy chủ
  (`python3 -m http.server`), không mở trực tiếp bằng `file://`.
* Cách làm: vùng **tóc** là các tông tối phía trên cổ áo; vùng **áo** là các tông
  vải phía dưới cổ áo đến đế giày; da, cổ áo trắng, dây lưng và giày giữ nguyên.
  Mỗi tông gốc được ánh xạ sang một tông cùng bậc sáng của màu đích, nên bóng đổ vẫn còn.
* Giới hạn: đây là đổi **màu**, không đổi **kiểu tóc hay kiểu áo** (hình dáng).
  Muốn thêm kiểu mới phải vẽ lại strip gốc. Mặt nhân vật được đơn giản hóa
  (mắt rất nhỏ ở độ phân giải này).
* Dựng lại: `python3 tools/build_assets.py` rồi `python3 tools/build_hero_variants.py`.

