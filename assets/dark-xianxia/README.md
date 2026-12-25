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
| Nhân vật | 7 nhân vật · **161 frame** | mỗi hướng một sheet, `1x` + `@2x` |
| Hướng nhìn | **4 hướng** (↓ ← → ↑) cho 4 nhân vật người + boss; **3 hướng** cho 2 yêu thú; 1 hướng cho Hồn Đăng | trái = lật ngang từ phải |
| Charset 4 hướng | 7 sheet, layout 4 hàng × N cột | dùng trực tiếp cho engine |
| Avatar UI | 7 ô 48×48 + 1 sheet `@4x` | khung bo góc kiểu ảnh mẫu |
| Chân dung hội thoại | 1 bust 128px (+ `@2x`) | Huyết Kiếm Tu |
| Linh khí | 9 icon 32×32 + sheet | |
| GIF xem trước | 7 GIF chính + 6 GIF "4 hướng" | |
| Dữ liệu | `atlas.json`, `characters.json`, `palette.json` | |
| Gallery | `index.html` | đổi hướng + đổi clip ngay trên web |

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
│   ├── <id>-down-sheet.png          # ↓ nhìn xuống toàn bộ frame (1 hàng)
│   ├── <id>-up-sheet.png            # ↑ quay lưng
│   ├── <id>-right-sheet.png         # → nghiêng phải
│   ├── <id>-left-sheet.png          # ← lật từ phải
│   ├── <id>-<dir>-<clip>.png        # từng clip rời (idle / walk / hover / hop)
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
| `kiem-tu` | 32×68 | 5f · idle, walk | 5f · idle, walk | 5f · idle, walk | 5f · idle, walk |
| `quy-nu-tu` | 49×68 | 6f · idle, hover | 6f · idle, hover | 6f · idle, hover | 6f · idle, hover |
| `ma-ton` | 126×114 | 5f · idle, walk | 5f · idle, walk | 5f · idle, walk | 4f · idle, walk |
| `cuong-thi` | 32×68 | 5f · idle, hop | 6f · idle, hop | 6f · idle, hop | 6f · idle, hop |
| `yeu-lang` | 101×62 | 3f · walk | 5f · walk | 5f · walk | — |
| `yeu-ho` | 42×52 | 5f · walk | 5f · trot | 5f · trot | — |
| `hon-dang` | 52×56 | 4f · hover | — | — | — |

---

## 4. Nhân vật

| Nhân vật | Vai trò | Hệ | Độ hiếm |
|---|---|---|---|
| **Tạ Vô Danh** — Huyết Kiếm Tu | Kiếm tu phản đạo | Huyết | SSR |
| **Lam Yểm** — Quỷ Nữ Tu | Âm dương sư, triệu hồn | Quỷ | SSR |
| **Huyết Ma Tôn** | BOSS | Huyết | BOSS |
| **Thi Khôi** — Cương Thi | Tạp binh đỡ đòn | Thi | R |
| **Hắc Lân Yêu Lang** | Yêu thú truy kích | Yêu | SR |
| **Cửu Vĩ Yêu Hồ** | Yêu thú huyễn thuật | Huyễn | SR |
| **Hồn Đăng** | Âm linh trôi nổi | Hồn | R |

Linh khí: Huyết Nguyên Đan, Ma Diện Ngọc Bài, Huyết Ngân Kiếm, Huyết Sát Đao,
Trấn Hồn Phù, Độc Châm Túi, Oán Hồn Châu, Huyết Liên, Chiêu Hồn Linh.

---

## 5. Charset 4 hướng (khuyến nghị cho game top-down)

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

## 6. Dùng trong code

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

## 7. Sinh lại / mở rộng

```bash
python -m venv .venv && .venv/bin/pip install pillow numpy scipy
.venv/bin/python tools/build_assets.py
```

Pipeline:

1. **Tách nền** magenta `#FF00FF` có *despill* (trừ phần nền lẫn vào pixel viền),
   đồng thời key luôn nền trắng thuần và các vạch separator trắng mà model đôi
   khi vẽ chen giữa các pose.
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

## 8. Ghi chú & phần còn thiếu

* Giới hạn 10 ảnh sinh mỗi lượt, nên lượt này bổ sung được: **up + right cho 4
  nhân vật người/boss**, **down (chính diện) cho 2 yêu thú**. Vẫn còn thiếu:
  * `yeu-lang`, `yeu-ho`: hướng **up** (chỉ có down + phải/trái).
  * Clip **attack / hurt / death** cho mọi nhân vật.
  * Chân dung bust cho 6 nhân vật còn lại.
* `yeu-lang` hướng down chỉ giữ 3 frame sạch (2 pose còn lại trong ảnh nguồn là
  góc nghiêng, không dùng) — nên sinh lại nếu cần vòng đi mượt hơn.
* `ma-ton` hướng up giữ 4/6 frame (các pose trong ảnh nguồn chồng lên nhau).
* `cuong-thi` hướng right do model vẽ hơi chính diện; dùng được nhưng chưa phải
  profile chuẩn.
* `source/` chứa ảnh gốc độ phân giải cao đã tách nền — dùng để cắt thêm icon,
  đạo cụ hoặc xuất lại tỉ lệ khác.
* Toàn bộ asset sinh tự động, dùng thoải mái cho dự án cá nhân và thương mại.
