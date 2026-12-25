# Tiên Hiệp Hắc Ám — Bộ tài nguyên nhân vật (pixel art)

Bộ asset nhân vật thể loại **tu tiên hắc ám**, được dựng lại từ chính 5 ảnh mẫu
pixel-art có sẵn trong repo (`tải xuống.png` … `tải xuống (4).png`).

Ngôn ngữ hình khối của ảnh mẫu được giữ nguyên: **pixel dày, viền mực đậm, màu
phẳng không gradient, nền trong suốt, frame xếp ngang trên một hàng** — chỉ đổi
nội dung sang hắc đạo tu chân và ép toàn bộ màu về một bảng màu chung.

![Tổng quan](preview/overview.png)

---

## 1. Có gì trong bộ này

| Nhóm | Số lượng | Định dạng |
|---|---|---|
| Nhân vật (sprite sheet + từng clip) | 7 nhân vật, 34 frame | PNG trong suốt, `1x` và `@2x` |
| Avatar khung UI (kiểu bo góc của ảnh mẫu) | 7 + 1 sheet | PNG 48×48, sheet `@4x` |
| Chân dung hội thoại (bust) | 1 (Huyết Kiếm Tu) | PNG 128×128, `@2x` 256 |
| Linh khí / vật phẩm | 9 icon + 1 sheet | PNG 32×32, sheet `@2x` |
| GIF xem trước | 7 | GIF lặp vô hạn |
| Dữ liệu | 3 file JSON (atlas, characters, palette) | JSON UTF-8 |
| Gallery xem trực tiếp | `index.html` | HTML tĩnh, không cần build |

Mở `index.html` (hoặc xem live preview) để xem toàn bộ asset có animation.

---

## 2. Cấu trúc thư mục

```
assets/dark-xianxia/
├── index.html                  # gallery: animation, lore, thông số, link tải
├── README.md
├── data/
│   ├── atlas.json              # toạ độ frame + clip cho từng sheet
│   ├── characters.json         # roster: tên, lore, stats, đường dẫn file
│   └── palette.json            # 21 màu dùng chung
├── sprites/
│   └── <id>/
│       ├── <id>-sheet.png      # toàn bộ frame, 1 hàng
│       ├── <id>-sheet@2x.png   # bản phóng 2x (nearest)
│       ├── <id>-<clip>.png     # từng clip riêng (idle / walk / hover …)
│       └── <id>-<clip>@2x.png
├── avatars/
│   ├── <id>.png                # 48×48, khung ngà bo góc + viền mực
│   ├── avatar-sheet.png        # lưới 4 cột
│   └── avatar-sheet@4x.png
├── portraits/
│   ├── kiem-tu-bust.png        # 128×128
│   └── kiem-tu-bust@2x.png     # 256×256
├── items/
│   ├── <id>.png                # 32×32
│   ├── item-sheet.png
│   └── item-sheet@2x.png
├── preview/
│   ├── <id>.gif                # animation 3x
│   └── overview.png            # ảnh tổng quan
├── source/                     # ảnh gốc độ phân giải cao (đã tách nền)
└── reference/                  # 5 ảnh mẫu dùng làm chuẩn phong cách
```

---

## 3. Quy ước kỹ thuật (đọc trước khi import)

* **Frame xếp ngang** trên một hàng, đọc từ trái sang phải — giống ảnh mẫu.
* **Kích thước frame riêng cho từng nhân vật** (nhân vật 4 chân rộng hơn, boss
  to hơn). Luôn đọc `frame_w` / `frame_h` trong `data/atlas.json`, đừng giả định
  32×32.
* **Neo (anchor)**: nhân vật đứng đất neo *dưới-giữa* (chân chạm đáy frame);
  `hon-dang` là linh thể bay nên neo *giữa-giữa*.
* **Alpha nhị phân** (0 hoặc 255), không có bán trong suốt → không bị quầng khi
  ghép lên nền tối.
* **Bảng màu 21 màu** (`data/palette.json`); mọi pixel đã ép về đúng 21 màu này
  nên các nhân vật đặt cạnh nhau vẫn "cùng một bộ".
* Bản `@2x` chỉ là phóng to nearest-neighbour để xem／store; khi render trong
  game hãy dùng bản `1x` + `image-rendering: pixelated` (hoặc Point filter).

### Kích thước frame

| id | frame | frames | clip |
|---|---|---|---|
| `kiem-tu` | 32×68 | 5 | `idle` (0-1), `walk` (2-4) |
| `quy-nu-tu` | 49×68 | 6 | `idle` (0-2), `hover` (3-5) |
| `ma-ton` | 126×114 | 5 | `idle` (0-1), `walk` (2-4) |
| `cuong-thi` | 32×68 | 5 | `idle` (0-1), `hop` (2-4) |
| `yeu-lang` | 78×48 | 5 | `walk` (0-4) |
| `yeu-ho` | 42×52 | 5 | `trot` (0-4) |
| `hon-dang` | 52×56 | 4 | `hover` (0-3) |

---

## 4. Nhân vật

| Nhân vật | Vai trò | Hệ | Độ hiếm | Ghi chú hình ảnh |
|---|---|---|---|---|
| **Tạ Vô Danh** — Huyết Kiếm Tu | Kiếm tu phản đạo | Huyết | SSR | Hắc y, đai đỏ, kiếm máu, mắt đỏ |
| **Lam Yểm** — Quỷ Nữ Tu | Âm dương sư | Quỷ | SSR | Tóc bạc, đạo bào tím, phù lục, chuông tay |
| **Huyết Ma Tôn** | BOSS | Huyết | BOSS | Giáp đen nứt đỏ, sừng, mã tấu |
| **Thi Khôi** — Cương Thi | Tạp binh đỡ đòn | Thi | R | Mũ quan, phù vàng trên trán, khí xanh độc |
| **Hắc Lân Yêu Lang** | Yêu thú truy kích | Yêu | SR | Vảy đen, xương sườn hở, mắt đỏ |
| **Cửu Vĩ Yêu Hồ** | Yêu thú huyễn thuật | Huyễn | SR | Lông ngà, chín đuôi lửa lam tím |
| **Hồn Đăng** | Âm linh trôi nổi | Hồn | R | Đèn lồng rách, mặt quỷ bên trong, lửa lam |

Linh khí: Huyết Nguyên Đan, Ma Diện Ngọc Bài, Huyết Ngân Kiếm, Huyết Sát Đao,
Trấn Hồn Phù, Độc Châm Túi, Oán Hồn Châu, Huyết Liên, Chiêu Hồn Linh.

---

## 5. Dùng trong code

### JavaScript / Canvas

```js
const atlas = await fetch('data/atlas.json').then(r => r.json());
const ch = atlas.characters['kiem-tu'];      // frame_w, frame_h, clips...
const img = new Image();
img.src = ch.sheet;                           // dùng bản 1x
// vẽ frame i của clip "walk"
const seq = ch.clips.walk.frames;
const i = seq[frameIndex % seq.length];
ctx.imageSmoothingEnabled = false;
ctx.drawImage(img, i * ch.frame_w, 0, ch.frame_w, ch.frame_h, x, y, ch.frame_w, ch.frame_h);
```

### Unity (C#)

```csharp
var sheet = Resources.Load<Sprite>("kiem-tu/kiem-tu-sheet"); // Sprite Mode: Multiple
// Slice: Grid By Cell Size = frame_w × frame_h (đọc từ atlas.json)
// Pivot: Bottom Center cho nhân vật, Center cho hon-dang
// Filter Mode: Point (no filter), Compression: None
```

### Godot 4

```gdscript
# AnimatedSprite2D + SpriteFrames, hoặc AtlasTexture cắt theo frame_w/frame_h
var sheet := load("res://kiem-tu/kiem-tu-sheet.png")
var tex := AtlasTexture.new()
tex.atlas = sheet
tex.region = Rect2(Vector2(frame_index * 32, 0), Vector2(32, 68))
```

### Atlas JSON (rút gọn)

```json
{
  "characters": {
    "kiem-tu": {
      "sheet": "sprites/kiem-tu/kiem-tu-sheet.png",
      "frame_w": 32, "frame_h": 68, "count": 5,
      "clips": { "idle": {"frames": [0,1], "count": 2, "fps": 8} },
      "frames": [ {"x":0,"y":0,"w":32,"h":68}, {"x":32,"y":0,"w":32,"h":68} ]
    }
  }
}
```

---

## 6. Sinh lại / mở rộng bộ asset

```bash
python -m venv .venv && .venv/bin/pip install pillow numpy scipy
.venv/bin/python tools/build_assets.py
```

Pipeline trong `tools/build_assets.py`:

1. **Tách nền** magenta `#FF00FF` có *despill*: ước lượng phần nền lẫn vào từng
   pixel viền rồi trừ ra, nên không còn quầng hồng khi ghép lên nền tối.
2. **Cắt frame**: dò cột trống; nếu các pose dính nhau (áo choàng, khói) thì lấy
   tâm khối alpha của từng pose và cắt cửa sổ quanh tâm đó.
3. **Pixel hoá**: ép màu về bảng 21 màu ở độ phân giải gốc rồi **bầu chọn màu
   trội** theo từng khối (majority vote) — giữ được mảng phẳng, viền nét; kèm lọc
   bỏ pixel lẻ.
4. **Chuẩn hoá**: mỗi nhân vật dùng chung một tỉ lệ cho mọi frame (không giật
   size), chân đặt trên đường baseline, frame nới rộng theo pose rộng nhất.
5. **Xuất**: sheet, clip, avatar, icon, GIF, JSON, gallery.

Muốn thêm nhân vật: thêm một ảnh strip nền magenta vào `.work/raw/<id>.png`,
thêm một mục vào `CHARACTERS` (kèm `head=(x0,x1,y0,y1)` cho avatar) rồi chạy lại.

---

## 7. Ghi chú

* Ảnh nguồn được tạo trong một lượt (giới hạn 10 ảnh/lượt), nên hiện **chỉ có 1
  chân dung bust** (Huyết Kiếm Tu). Các nhân vật còn lại đã có avatar 48×48 lấy
  từ chính sprite; có thể bổ sung bust ở lượt sau theo cùng prompt/phong cách.
* `source/` chứa ảnh gốc độ phân giải cao (600–1000 px) sau khi tách nền — dùng
  để cắt thêm icon, đạo cụ, hoặc xuất lại ở tỉ lệ khác.
* Toàn bộ asset sinh tự động, dùng thoải mái cho dự án cá nhân và thương mại.
