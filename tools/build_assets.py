#!/usr/bin/env python3
"""
Build the "Tiên Hiệp Hắc Ám" (dark cultivation) character asset pack.

Pipeline
--------
1. Read the generated source art from .work/raw (each sheet = one horizontal
   strip on a flat magenta chroma background).
2. Cut the chroma key, keeping the original art as a clean RGBA source file.
3. Slice every strip into individual frames (empty-column detection with an
   equal-split fallback for tight sheets).
4. Normalise each frame onto a 32x32 logical grid: one shared scale per
   character, feet on the baseline, nearest-neighbour upscale afterwards.
5. Snap all colours to one curated 21-colour dark-xianxia palette so the whole
   pack looks like one coherent art set.
6. Emit sprite sheets (native + @2x), per-clip sheets, atlas JSON, avatar
   tiles, bust portraits, item icons, animated GIF previews and the gallery.

Usage:  python tools/build_assets.py
"""

from __future__ import annotations

import json
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage

ROOT = Path(__file__).resolve().parents[1]
RAW = ROOT / ".work" / "raw"
OUT = ROOT / "assets" / "dark-xianxia"

# --------------------------------------------------------------------------
# Palette — one coherent dark-xianxia ramp set, used to snap every pixel.
# --------------------------------------------------------------------------
PALETTE = [
    ("ink",         "#0A0D12"),
    ("shadow",      "#161B24"),
    ("deep_blue",   "#232C42"),
    ("steel",       "#4E6376"),
    ("ash",         "#7E766C"),
    ("bone",        "#BFB5A6"),
    ("bone_light",  "#E8E1D3"),
    ("blood_dark",  "#380D14"),
    ("maroon",      "#5E1622"),
    ("crimson",     "#A82A38"),
    ("blood",       "#D8504A"),
    ("violet_dark", "#241A35"),
    ("violet",      "#5F4589"),
    ("violet_light", "#AE97D2"),
    ("jade_dark",   "#23463A"),
    ("jade",        "#4C8A65"),
    ("jade_light",  "#95AE97"),
    ("cyan",        "#79BFD2"),
    ("gold_dark",   "#9A7734"),
    ("gold",        "#C9A24A"),
    ("gold_light",  "#E9CE8B"),
    ("teal_dark",   "#22404E"),
    ("teal",        "#3E6E7C"),
    ("slate",       "#33495C"),
    ("teal_light",  "#5C8A97"),
]
PALETTE_RGB = np.array(
    [[int(h[i:i + 2], 16) for i in (1, 3, 5)] for _, h in PALETTE], dtype=np.int32
)

FRAME = 32          # minimum frame size (native pixels); frames grow to fit art
DISPLAY = 2         # sheet @2x factor
AVATAR = 48         # avatar tile size (native pixels)

# --------------------------------------------------------------------------
# Roster.  `crop` = head box as fractions of the frame bbox, used for avatars.
# --------------------------------------------------------------------------
CHARACTERS = [
    dict(
        id="kiem-tu", head=(0.45, 0.71, 0.05, 0.29), name="Tạ Vô Danh", title="Huyết Kiếm Tu",
        role="Kiếm tu · Phản đạo", element="Huyết", frames=5, slice="cols",
        height=66, anchor="foot", clips=[("idle", [0, 1]), ("walk", [2, 3, 4, 1])],
        append=[dict(stem="kiem-tu-atk-down", frames=5, slice="equal", trim=0.90,
                     clips=[("attack", [0, 1, 2, 3, 4])])],
        rarity="SSR",
        stats={"hp": 1180, "atk": 246, "def": 132, "spd": 168},
        lore="Kẻ duy nhất sống sót sau trận đồ môn Xích Vân. Hắn nuôi kiếm bằng "
             "máu của chính mình, mỗi nhát chém lại cắt đi một phần thọ mệnh. "
             "Thiên hạ gọi hắn là Vô Danh, vì tên thật đã bị hắn tự tay khắc "
             "lên lưỡi kiếm rồi bẻ gãy.",
        tags=["Cận chiến", "Hút máu", "Đơn thể"],
    ),
    dict(
        id="quy-nu-tu", head=(0.3, 0.76, 0.01, 0.27), name="Lam Yểm", title="Quỷ Nữ Tu",
        role="Âm dương sư · Triệu hồn", element="Quỷ", frames=6, slice="cols",
        height=66, anchor="foot", clips=[("idle", [0, 1, 2]), ("hover", [3, 4, 5])],
        append=[dict(stem="quy-nu-tu-atk-down", frames=7, slice="cols", trim=1.0,
                     keep=[0, 1, 3, 5, 6], clips=[("attack", [0, 1, 2, 3, 4])])],
        rarity="SSR",
        stats={"hp": 940, "atk": 212, "def": 96, "spd": 204},
        lore="Nàng chết một lần dưới đáy giếng Âm Tuyền, rồi tự mình bước ra. "
             "Bóng của nàng không còn in lên tường, và mỗi lần chuông tay rung, "
             "một oán hồn trong làng lại quên mất tên mình.",
        tags=["Tầm xa", "Triệu hồi", "Khống chế"],
    ),
    dict(
        id="bach-van", head=(0.12, 0.86, 0.02, 0.40), name="Lãnh Bạch Vân", title="Bạch Vân Kiếm Tu",
        role="Kiếm tu · Chính đạo", element="Phong", frames=5, slice="equal", trim=0.92,
        height=66, anchor="foot", clips=[("idle", [0, 1]), ("walk", [2, 3, 4])],
        append=[dict(stem="bach-van-atk-down", frames=5, slice="equal", trim=0.92,
                     clips=[("attack", [0, 1, 2, 3, 4])])],
        rarity="SSR",
        stats={"hp": 1120, "atk": 258, "def": 118, "spd": 172},
        lore="Hắn là đệ tử cuối cùng của Vân Kiếm Tông trước khi tông môn bị đồ sạch. "
             "Mái tóc trắng không phải vì tuổi, mà vì một đêm hắn đứng giữa kiếm trận "
             "của sư phụ để giữ lại thanh kiếm duy nhất còn nguyên vẹn. Từ đó hắn chỉ "
             "đi một mình, và mỗi lần rút kiếm, tuyết lại rơi dù trời đang hạ.",
        tags=["Cận chiến", "Kiếm khí", "Bạo phát"],
    ),
    dict(
        id="hero-nam", head=(0.25, 0.75, 0.03, 0.30), name="Lục Hành Chu", title="Tu sĩ nam",
        role="Nhân vật chính · Tự chọn đường", element="Huyền", frames=5, slice="equal", trim=0.92,
        height=66, anchor="foot", clips=[("idle", [0, 1]), ("walk", [2, 3, 4])],
        append=[dict(stem="hero-nam-atk-down", frames=5, slice="equal", trim=0.92,
                     clips=[("attack", [0, 1, 2, 3, 4])])],
        rarity="SR",
        stats={"hp": 1040, "atk": 230, "def": 120, "spd": 176},
        lore="Hắn sinh ra ở một thôn nhỏ dưới chân núi Hắc Vụ. Đêm tông môn bị đồ, "
             "hắn chỉ kịp giữ lại một cuốn tâm pháp cháy dở. Đường tu của hắn do chính "
             "người chơi chọn: kiếm, đan, hay con đường đi ngược lại thiên đạo.",
        tags=["Nhân vật chính", "Tùy biến", "Cận chiến"],
    ),
    dict(
        id="hero-nu", head=(0.25, 0.75, 0.03, 0.30), name="Yên Vũ Mi", title="Tu sĩ nữ",
        role="Nhân vật chính · Tự chọn đường", element="Huyền", frames=5, slice="equal", trim=0.92,
        height=66, anchor="foot", clips=[("idle", [0, 1]), ("walk", [2, 3, 4])],
        append=[dict(stem="hero-nu-atk-down", frames=5, slice="equal", trim=0.92,
                     clips=[("attack", [0, 1, 2, 3, 4])])],
        rarity="SR",
        stats={"hp": 1000, "atk": 236, "def": 108, "spd": 184},
        lore="Nàng là đệ tử ngoại môn bị trục xuất vì dám luyện một loại linh khí bị cấm. "
             "Mái tóc đen dài của nàng ngấm mực từ đáy Vạn Mặc Trì, và chiếc dải ruy băng "
             "trên tóc chỉ buông xuống khi nàng động sát ý.",
        tags=["Nhân vật chính", "Tùy biến", "Linh hoạt"],
    ),
    dict(
        id="ma-ton", head=(0.56, 0.86, 0.04, 0.3), name="Huyết Ma Tôn", title="Ma đoàn chi chủ",
        role="BOSS · Ma tu", element="Huyết", frames=5, slice="equal", trim=0.9,
        height=112, anchor="foot", clips=[("idle", [0, 1]), ("walk", [2, 3, 4])], avatar_zoom=1.12,
        append=[dict(stem="ma-ton-atk-down", frames=5, slice="vor",
                     clips=[("attack", [0, 1, 2, 3, 4])])],
        rarity="BOSS",
        stats={"hp": 24000, "atk": 760, "def": 540, "spd": 84},
        lore="Hắn nuốt chửng chín ngọn núi tu hành để luyện thành Ma Thai. Bộ "
             "giáp đen trên người hắn thở, và mỗi đường nứt đỏ là một tông môn "
             "đã bị hắn xóa khỏi bản đồ tu chân.",
        tags=["BOSS", "Diện rộng", "Cuồng nộ"],
    ),
    dict(
        id="cuong-thi", head=(0.17, 0.53, 0.04, 0.3), name="Thi Khôi", title="Cương Thi Giáp Đinh",
        role="Tạp binh · Âm vật", element="Thi", frames=5, slice="cols",
        height=66, anchor="foot", clips=[("idle", [0, 1]), ("hop", [2, 3, 4])],
        rarity="R",
        stats={"hp": 760, "atk": 118, "def": 190, "spd": 42},
        lore="Xác của một vị quan triều trước, bị đóng đinh phù vào trán suốt ba "
             "trăm năm. Nó chỉ tiến về phía trước, chậm rãi, và không gì cản nổi "
             "ngoài lửa.",
        tags=["Đỡ đòn", "Chậm", "Bất tử"],
    ),
    dict(
        id="yeu-lang", head=(0.64, 1.0, 0.18, 0.58), name="Hắc Lân Yêu Lang", title="Sói Yêu Vảy Đen",
        role="Yêu thú · Truy kích", element="Yêu", frames=5, slice="cols",
        height=60, anchor="foot", clips=[("walk", [0, 1, 2, 3, 4])],
        rarity="SR",
        stats={"hp": 880, "atk": 196, "def": 124, "spd": 268},
        lore="Bầy sói sống trong sương độc của Hắc Lâm, xương sườn hở ra vì đói "
             "mà chẳng bao giờ chết. Chúng săn theo mùi linh khí, và chỉ dừng "
             "lại khi con mồi tắt thở.",
        tags=["Nhanh", "Bầy đàn", "Truy kích"],
    ),
    dict(
        id="yeu-ho", head=(0.68, 1.0, 0.38, 0.68), name="Cửu Vĩ Yêu Hồ", title="Hồ Ly Chín Đuôi",
        role="Yêu thú · Ảo thuật", element="Huyễn", frames=5, slice="cols",
        height=50, anchor="foot", clips=[("trot", [0, 1, 2, 3, 4])],
        rarity="SR",
        stats={"hp": 1020, "atk": 224, "def": 110, "spd": 232},
        lore="Mỗi cái đuôi là một kiếp người nó đã mượn. Chín đuôi là chín lần "
             "phản bội, và cũng là chín lần nó quên mất mình từng là người.",
        tags=["Ảo ảnh", "Né tránh", "Choáng"],
    ),
    dict(
        id="hon-dang", head=(0.06, 0.94, 0.02, 0.64), name="Hồn Đăng", title="Đèn Lồng Thâu Hồn",
        role="Âm linh · Trôi nổi", element="Hồn", frames=4, slice="cols",
        height=54, anchor="center", clips=[("hover", [0, 1, 2, 3])],
        append=[dict(stem="hon-dang-atk-down", frames=5, slice="equal", trim=0.90,
                     clips=[("attack", [0, 1, 2, 3, 4])])],
        rarity="R",
        stats={"hp": 420, "atk": 168, "def": 58, "spd": 150},
        lore="Ngọn đèn của người đưa tang bị bỏ lại giữa nghĩa địa. Ba trăm năm "
             "nến không tắt, và bên trong là khuôn mặt của kẻ cuối cùng đã thắp nó.",
        tags=["Trôi nổi", "Hút hồn", "Yếu máu"],
    ),
]

ITEMS = [
    dict(id="huyet-nguyen-dan", blob=0, name="Huyết Nguyên Đan", rarity="SR",
         desc="Luyện từ tinh huyết yêu thú, hồi 40% HP nhưng giảm 10 thọ mệnh."),
    dict(id="ma-dien-ngoc-bai", blob=1, name="Ma Diện Ngọc Bài", rarity="SSR",
         desc="Ngọc bài khắc mặt ma, tăng 15% sát thương hệ Huyết."),
    dict(id="huyet-ngan-kiem", blob=2, name="Huyết Ngân Kiếm", rarity="SSR",
         desc="Lưỡi kiếm bạc nhuộm máu, mỗi đòn đánh hút 8% sát thương."),
    dict(id="huyet-sat-dao", blob=3, name="Huyết Sát Đao", rarity="SR",
         desc="Đao cong của ma tu, đòn chí mạng gây chảy máu kéo dài."),
    dict(id="tran-hon-phu", blob=4, name="Trấn Hồn Phù", rarity="R",
         desc="Phù lục chu sa, trấn áp cương thi và oán linh trong 6 giây."),
    dict(id="doc-cham-tui", blob=6, name="Độc Châm Túi", rarity="R",
         desc="Túi kim châm tẩm độc, gây tê liệt mục tiêu nếu trúng điểm huyệt."),
    dict(id="oan-hon-chau", blob=7, name="Oán Hồn Châu", rarity="SR",
         desc="Chuỗi sọ oán hồn, mỗi hồn chứa một lần hồi sinh."),
    dict(id="huyet-lien", blob=8, name="Huyết Liên", rarity="SSR",
         desc="Sen máu nở dưới Âm Tuyền, hồi sinh một lần với 30% HP."),
    dict(id="chieu-hon-linh", blob=9, name="Chiêu Hồn Linh", rarity="SR",
         desc="Chuông sắt rỉ, triệu hồi một oán linh chiến đấu cùng."),
]

# --------------------------------------------------------------------------
# Directions (top-down play).  The primary strip of each character is its
# "down" view — except the quadrupeds, whose original strip is a side view and
# therefore becomes the "right" view.  "left" is always a mirror of "right".
# --------------------------------------------------------------------------
PRIMARY_DIR = {"yeu-lang": "right", "yeu-ho": "right"}
DIR_ORDER = ["down", "left", "right", "up"]

VIEWS_EXTRA = {
    "hero-nam": [
        dict(dir="up", stem="hero-nam-up", frames=5,
             clips=[("idle", [0, 1]), ("walk", [2, 3, 4])]),
    ],
    "hero-nu": [
        dict(dir="up", stem="hero-nu-up", frames=5,
             clips=[("idle", [0, 1]), ("walk", [2, 3, 4])]),
    ],
    "kiem-tu": [
        dict(dir="up", stem="kiem-tu-up", frames=5,
             clips=[("idle", [0, 1]), ("walk", [2, 3, 4])],
             append=[dict(stem="kiem-tu-atk-up", frames=5, slice="equal", trim=0.88,
                          clips=[("attack", [0, 1, 2, 3, 4])])]),
        dict(dir="right", stem="kiem-tu-right", frames=5, slice="equal", trim=0.88,
             clips=[("idle", [0, 1]), ("walk", [2, 3, 4])],
             append=[dict(stem="kiem-tu-atk-right", frames=5, slice="equal", trim=0.88,
                          clips=[("attack", [0, 1, 2, 3, 4])])]),
    ],
    "quy-nu-tu": [
        dict(dir="up", stem="quy-nu-tu-up", frames=6,
             clips=[("idle", [0, 1]), ("hover", [2, 3, 4, 5])]),
        dict(dir="right", stem="quy-nu-tu-right", frames=6,
             clips=[("idle", [0, 1]), ("hover", [2, 3, 4, 5])]),
    ],
    "bach-van": [
        dict(dir="up", stem="bach-van-up", frames=5,
             clips=[("idle", [0, 1]), ("walk", [2, 3, 4])]),
    ],
    "ma-ton": [
        dict(dir="up", stem="ma-ton-up", frames=6, slice="equal", trim=0.94,
             keep=[0, 2, 3, 5], clips=[("idle", [0, 1]), ("walk", [2, 3])]),
        dict(dir="right", stem="ma-ton-right", frames=5, slice="equal", trim=0.86,
             clips=[("idle", [0, 1]), ("walk", [2, 3, 4])],
             append=[dict(stem="ma-ton-atk-right", frames=5, slice="vor",
                          clips=[("attack", [0, 1, 2, 3, 4])])]),
    ],
    "cuong-thi": [
        dict(dir="up", stem="cuong-thi-up", frames=6,
             clips=[("idle", [0, 1]), ("hop", [2, 3, 4, 5])]),
        dict(dir="right", stem="cuong-thi-right", frames=6, slice="equal", trim=0.9,
             clips=[("idle", [0, 1]), ("hop", [2, 3, 4, 5])]),
    ],
    # quadrupeds: the newly generated front view + the original side strip
    "yeu-lang": [
        dict(dir="down", stem="yeu-lang-down", frames=5, slice="equal", trim=0.92,
             keep=[0, 2, 4], clips=[("walk", [0, 1, 2])],
             append=[dict(stem="yeu-lang-atk-down", frames=5, slice="cols",
                          clips=[("attack", [0, 1, 2, 3, 4])])]),
    ],
    "yeu-ho": [
        dict(dir="down", stem="yeu-ho-down", frames=5,
             clips=[("walk", [0, 1, 2, 3, 4])],
             append=[dict(stem="yeu-ho-atk-down", frames=5, slice="cols",
                          clips=[("attack", [0, 1, 2, 3, 4])])]),
    ],
}


# --------------------------------------------------------------------------
# Chroma key / background
# --------------------------------------------------------------------------
def raw_path(stem: str, source_name: str | None = None) -> Path:
    """Generated sheets live in .work/raw; fall back to the committed source/."""
    p = RAW / f"{stem}.png"
    if p.exists():
        return p
    q = OUT / "source" / f"{source_name or stem + '-source'}.png"
    if q.exists():
        return q
    raise FileNotFoundError(f"missing source art for {stem}")


def load_art(path: Path) -> Image.Image:
    """Key out the magenta backdrop, un-mixing the anti-aliased fringe.

    The generated art sits on flat #FF00FF, so every silhouette pixel is a blend
    of the artwork and the backdrop.  Instead of a hard cut (which leaves a
    magenta halo that pollutes the palette), the backdrop contribution is
    measured per pixel, used as a soft alpha, and then algebraically removed.
    """
    src = Image.open(path).convert("RGBA")
    arr0 = np.array(src)
    if (arr0[:, :, 3] < 250).mean() > 0.02:
        # already cut (the committed source/ art): no chroma to remove
        return src

    rgb = np.array(src.convert("RGB")).astype(np.float32)
    mag = np.array([255.0, 0.0, 255.0], dtype=np.float32)
    # The backdrop drifts: some sheets come back as pink-red (~#FD0482) or
    # violet-pink rather than pure #FF00FF.  Key against the colour the border
    # actually has when it is still in the magenta family.
    edge = np.concatenate([rgb[0], rgb[-1], rgb[:, 0], rgb[:, -1]])
    med = np.median(edge, axis=0)
    if med[0] > 200 and med[1] < 60 and med[2] > 90:
        mag = med.astype(np.float32)
    dist = np.sqrt(((rgb - mag) ** 2).sum(axis=2))

    # soft alpha from backdrop distance, then straight-colour recovery
    soft = np.clip((dist - 58.0) / (168.0 - 58.0), 0.0, 1.0)[:, :, None]
    true = np.clip((rgb - (1.0 - soft) * mag) / np.maximum(soft, 0.25), 0, 255)

    opaque = ndimage.binary_erosion((dist > 128.0), np.ones((3, 3)), iterations=1)

    # Some sheets mix in a pure white backdrop / white gutters between poses.
    # The artwork itself never uses pure white (its lightest tone is bone
    # #E8E1D3), so pure white can be keyed out everywhere, plus any thin white
    # separator rules the model may have drawn inside the image.
    # near-white with almost no saturation = backdrop / gutter.  Only applied
    # when the sheet really is drawn on white: a magenta-backed sheet may have
    # white *costume* in it (white robes), which must survive.
    border = np.concatenate([rgb[0], rgb[-1], rgb[:, 0], rgb[:, -1]])
    mag_share = (((border[:, 0] > 200) & (border[:, 1] < 80) & (border[:, 2] > 90))
                 .mean() if len(border) else 1.0)
    white_bg = np.zeros(rgb.shape[:2], dtype=bool)
    if mag_share < 0.85:
        white_bg = (rgb.min(axis=2) > 235) & ((rgb.max(axis=2) - rgb.min(axis=2)) < 22)
    lab_w, _ = ndimage.label(white_bg)
    for i, sl in enumerate(ndimage.find_objects(lab_w)):
        if sl is None:
            continue
        bh, bw = sl[0].stop - sl[0].start, sl[1].stop - sl[1].start
        if max(bh, bw) >= 50 and max(bh, bw) / max(1, min(bh, bw)) >= 4:
            white_bg |= lab_w == i + 1
    opaque &= ~white_bg

    out = np.dstack([true, np.where(opaque, 255, 0).astype(np.uint8)])
    return Image.fromarray(out.astype(np.uint8), "RGBA")


def alpha_arr(img: Image.Image) -> np.ndarray:
    return np.array(img)[:, :, 3] > 24


# --------------------------------------------------------------------------
# Slicing
# --------------------------------------------------------------------------
def seg_by_columns(mask: np.ndarray, min_w: int = 8):
    cols = mask.mean(axis=0) < 0.002
    segs, start = [], None
    for x, empty in enumerate(cols):
        if not empty and start is None:
            start = x
        elif empty and start is not None:
            segs.append((start, x))
            start = None
    if start is not None:
        segs.append((start, len(cols)))
    return [s for s in segs if s[1] - s[0] >= min_w]


def slice_frames(img: Image.Image, count: int, method: str, char_trim: float = 1.0):
    """Return `count` boxes (l, t, r, b) — one per animation frame."""
    mask = alpha_arr(img)
    w = img.width
    if method == "equal":
        # Sibling poses usually touch (shared cape / smoke), so a blind equal
        # split slices through the art.  Centre each window on that pose's own
        # alpha mass and keep only `trim` of the cell width around it.
        step = w / count
        mass = mask.sum(axis=0).astype(np.float64)
        cols = np.arange(w)
        boxes = []
        for i in range(count):
            l, r = int(i * step), int((i + 1) * step)
            seg = mass[l:r]
            if seg.sum() > 0:
                cx = float((cols[l:r] * seg).sum() / seg.sum())
            else:
                cx = (l + r) / 2
            half = (r - l) * char_trim / 2
            boxes.append((max(0, int(cx - half)), 0, min(w, int(cx + half)), img.height))
        return boxes

    segs = seg_by_columns(mask)
    # a dangling talisman / ember can split one pose into two segments: merge the
    # closest neighbours until the expected frame count is reached
    while len(segs) > count:
        gaps = [segs[i + 1][0] - segs[i][1] for i in range(len(segs) - 1)]
        i = int(np.argmin(gaps))
        segs[i:i + 2] = [(segs[i][0], segs[i + 1][1])]
    if len(segs) != count:
        print(f"    ! {len(segs)} column segments for {count} frames -> equal split")
        step = w / count
        return [(int(i * step), 0, int((i + 1) * step), img.height) for i in range(count)]

    if method == "vor":
        # weapons / capes reach across the gap into the neighbour's cell, so give
        # every pose the whole gap up to the midpoint instead of its own columns
        bounds = [0] + [(segs[i][1] + segs[i + 1][0]) // 2
                        for i in range(len(segs) - 1)] + [w]
        segs = list(zip(bounds[:-1], bounds[1:]))

    boxes = []
    for l, r in segs:
        sub = mask[:, l:r]
        ys, xs = np.where(sub)
        boxes.append((l + int(xs.min()), int(ys.min()),
                      l + int(xs.max()) + 1, int(ys.max()) + 1))
    return boxes


def bbox_of(img: Image.Image, box):
    l, t, r, b = box
    sub = alpha_arr(img)[t:b, l:r]
    ys, xs = np.where(sub)
    if len(xs) == 0:
        return box
    return (l + int(xs.min()), t + int(ys.min()), l + int(xs.max()) + 1, t + int(ys.max()) + 1)


# --------------------------------------------------------------------------
# Palette snapping + normalisation
# --------------------------------------------------------------------------
def palette_ids(rgb: np.ndarray) -> np.ndarray:
    """Index of the nearest curated palette colour for every pixel."""
    flat = rgb.reshape(-1, 3).astype(np.int32)
    d = ((flat[:, None, :] - PALETTE_RGB[None, :, :]) ** 2).sum(axis=2, dtype=np.int64)
    return d.argmin(axis=1).reshape(rgb.shape[:2]).astype(np.int32)


def pixelate(img: Image.Image, size) -> Image.Image:
    """Reduce a large, smoothly-shaded render to flat pixel art.

    Colours are snapped at full resolution first (which flattens the model's
    gradients), then every output pixel takes the *majority* palette colour of
    its source block — a majority vote keeps shapes and outlines crisp, where an
    area average would smear the silhouette into mush.
    """
    tw, th = max(1, size[0]), max(1, size[1])
    arr = np.array(img)
    ids = palette_ids(arr[:, :, :3])
    alpha = arr[:, :, 3] > 110
    h, w = ids.shape

    ky, kx = max(1, round(h / th)), max(1, round(w / tw))
    gh, gw = max(1, h // ky), max(1, w // kx)
    ids_b = ids[:gh * ky, :gw * kx].reshape(gh, ky, gw, kx)
    al_b = alpha[:gh * ky, :gw * kx].reshape(gh, ky, gw, kx)

    counts = np.stack([(ids_b == i).sum(axis=(1, 3)) for i in range(len(PALETTE))])
    rgb_out = PALETTE_RGB[counts.argmax(0)].astype(np.uint8)
    opaque = al_b.mean(axis=(1, 3)) > 0.42

    out = Image.fromarray(
        np.dstack([rgb_out, np.where(opaque, 255, 0).astype(np.uint8)]), "RGBA")
    return out.resize((tw, th), Image.NEAREST)


def despeckle(img: Image.Image, passes: int = 1) -> Image.Image:
    """Drop orphan pixels: isolated dots that survived the downscale."""
    arr = np.array(img)
    ids = palette_ids(arr[:, :, :3])
    alpha = arr[:, :, 3] > 0
    h, w = ids.shape
    n = len(PALETTE)

    for _ in range(passes):
        counts = np.zeros((n, h, w), dtype=np.int16)
        for dy in (-1, 0, 1):
            for dx in (-1, 0, 1):
                if dy == 0 and dx == 0:
                    continue
                sid = np.roll(np.roll(ids, dy, 0), dx, 1)
                sa = np.roll(np.roll(alpha, dy, 0), dx, 1)
                if dy == 1:
                    sid[0, :], sa[0, :] = -1, False
                if dy == -1:
                    sid[-1, :], sa[-1, :] = -1, False
                if dx == 1:
                    sid[:, 0], sa[:, 0] = -1, False
                if dx == -1:
                    sid[:, -1], sa[:, -1] = -1, False
                valid = sa & (sid >= 0)
                for i in range(n):
                    counts[i] += (sid == i) & valid
        best = counts.argmax(0)
        best_count = counts.max(0)
        support = np.take_along_axis(counts, ids[None].clip(0, n - 1), 0)[0]
        replace = alpha & (support <= 1) & (best_count >= 3)
        ids = np.where(replace, best, ids)

    out = PALETTE_RGB[ids].astype(np.uint8)
    return Image.fromarray(
        np.dstack([out, np.where(alpha, 255, 0).astype(np.uint8)]), "RGBA")


def normalise_frames(img: Image.Image, boxes, char):
    """Scale every frame of one character identically; return frames + frame size.

    All frames of a character share one scale (no jitter) and the frame is sized
    to the widest pose, so wide creatures get a wide frame instead of being
    squeezed into a square one.
    """
    crops = [img.crop(b) for b in boxes]
    max_h = max(c.height for c in crops)
    max_w = max(c.width for c in crops)

    scale = char["height"] / max_h
    art_w = round(max_w * scale)
    fw = max(FRAME, art_w + 2)
    fh = max(FRAME, round(char["height"]) + 2)

    out = []
    for crop in crops:
        lw = max(1, round(crop.width * scale))
        lh = max(1, round(crop.height * scale))
        small = despeckle(pixelate(crop, (lw, lh)))

        canvas = Image.new("RGBA", (fw, fh), (0, 0, 0, 0))
        x = (fw - lw) // 2
        if char["anchor"] == "center":
            y = (fh - lh) // 2
        else:  # feet on the baseline
            y = fh - 1 - lh
        canvas.paste(small, (x, y), small)
        out.append(canvas)
    return out, fw, fh


def sheet(frames, scale=1) -> Image.Image:
    fw, fh = frames[0].size
    w, h = fw * len(frames), fh
    img = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    for i, f in enumerate(frames):
        img.paste(f, (i * fw, 0), f)
    if scale != 1:
        img = img.resize((w * scale, h * scale), Image.NEAREST)
    return img


def recenter(frame: Image.Image, fw: int, fh: int, FW: int, FH: int, anchor: str):
    """Re-paste a frame into the character's unified frame box."""
    canvas = Image.new("RGBA", (FW, FH), (0, 0, 0, 0))
    dx = (FW - fw) // 2
    dy = FH - fh if anchor == "foot" else (FH - fh) // 2
    canvas.paste(frame, (dx, dy), frame)
    return canvas


def breath_frame(frame: Image.Image, ratio: float = 0.56) -> Image.Image:
    """Lift the upper body by 1px -> a cheap, clean breathing frame."""
    a = np.array(frame)
    line = max(3, int(a.shape[0] * ratio))
    top, bottom = a[:line], a[line:]
    top = np.concatenate([top[:1], top[:-1]], axis=0)
    return Image.fromarray(np.concatenate([top, bottom], axis=0), "RGBA")


def charset_sheet(views: dict, order: list, fw: int, fh: int):
    """Classic 4-row RPG charset: one row per direction, frames left to right."""
    rows = [d for d in order if d in views and views[d]["frames"]]
    cols = max((len(views[d]["frames"]) for d in rows), default=1)
    img = Image.new("RGBA", (fw * cols, fh * len(rows)), (0, 0, 0, 0))
    for r, d in enumerate(rows):
        for i, f in enumerate(views[d]["frames"]):
            img.paste(f, (i * fw, r * fh), f)
    return img, rows, cols


def save(img: Image.Image, path: Path):
    path.parent.mkdir(parents=True, exist_ok=True)
    img.save(path, optimize=True)


# --------------------------------------------------------------------------
# Avatars (the rounded tile style of the sample portrait sheet)
# --------------------------------------------------------------------------
def avatar_tile(src_crop: Image.Image, head_frac) -> Image.Image:
    """AVATAR x AVATAR rounded bone tile with an ink border + the character's head.

    Mirrors the avatar sheet of the reference images: rounded pale tile, hard ink
    outline, chunky pixel face inside.  `head_frac` = the face region as
    fractions (x0, x1, y0, y1) of the sprite bbox; the crop is then squared so
    every tile is framed the same way.  Taken from the high-resolution source so
    the face keeps more detail than the 1x sprite frame.
    """
    arr = np.array(src_crop)
    ys, xs = np.where(arr[:, :, 3] > 0)
    l, t, r, b = xs.min(), ys.min(), xs.max() + 1, ys.max() + 1
    w, h = r - l, b - t

    x0, x1, y0, y1 = head_frac
    bl, bt = int(l + w * x0), int(t + h * y0)
    br, bb = int(l + w * x1), int(t + h * y1)

    side = max(br - bl, bb - bt) * 1.16
    cx, cy = (bl + br) / 2, (bt + bb) / 2 - (bb - bt) * 0.06
    box = (int(cx - side / 2), int(cy - side / 2),
           int(cx + side / 2), int(cy + side / 2))

    # pad the source so a crop that runs off the sprite edge stays transparent
    pad = AVATAR * 2
    canvas = Image.new("RGBA", (src_crop.width + pad * 2, src_crop.height + pad * 2), (0, 0, 0, 0))
    canvas.paste(src_crop, (pad, pad), src_crop)
    head = canvas.crop((box[0] + pad, box[1] + pad, box[2] + pad, box[3] + pad))

    tile = Image.new("RGBA", (AVATAR, AVATAR), (0, 0, 0, 0))
    draw = ImageDraw.Draw(tile)
    draw.rounded_rectangle([0, 0, AVATAR - 1, AVATAR - 1], radius=9,
                           fill=(232, 225, 211, 255), outline=(10, 13, 18, 255), width=2)

    inner = AVATAR - 10
    sc = min(inner / head.width, inner / head.height)
    hw, hh = max(1, round(head.width * sc)), max(1, round(head.height * sc))
    head = despeckle(pixelate(head, (hw, hh)))
    tile.paste(head, ((AVATAR - hw) // 2, (AVATAR - hh) // 2 + 1), head)

    draw.rounded_rectangle([0, 0, AVATAR - 1, AVATAR - 1], radius=9,
                           outline=(10, 13, 18, 255), width=2)
    return tile


# --------------------------------------------------------------------------
# Preview GIFs
# --------------------------------------------------------------------------
def gif_preview(frames, path: Path, scale=3, bg=(13, 16, 22), fps=9):
    imgs = []
    for f in frames:
        big = f.resize((f.width * scale, f.height * scale), Image.NEAREST)
        canvas = Image.new("RGB", big.size, bg)
        canvas.paste(big, (0, 0), big)
        imgs.append(canvas)
    path.parent.mkdir(parents=True, exist_ok=True)
    imgs[0].save(path, save_all=True, append_images=imgs[1:],
                 duration=int(1000 / fps), loop=0, optimize=True)


# --------------------------------------------------------------------------
# Build
# --------------------------------------------------------------------------
def main():
    for sub in ("sprites", "portraits", "avatars", "items", "data", "source", "preview", "reference"):
        (OUT / sub).mkdir(parents=True, exist_ok=True)

    # keep the style references inside the pack
    for src in ROOT.glob("tải xuống*.png"):
        dst = OUT / "reference" / src.name
        Image.open(src).save(dst)

    atlas = {"meta": {}, "characters": {}, "items": {}}
    char_data = []

    for char in CHARACTERS:
        cid = char["id"]
        print(f"  · {cid}")

        # ---- 1. slice + normalise every defined direction -----------------
        specs = [dict(dir=PRIMARY_DIR.get(cid, "down"), stem=cid,
                      frames=char["frames"], slice=char["slice"],
                      trim=char.get("trim", 1.0),
                      clips=[(n, list(i)) for n, i in char["clips"]],
                      append=[dict(a) for a in char.get("append", [])])]
        specs += [dict(d) for d in VIEWS_EXTRA.get(cid, [])]

        def cut(stem, n, method, trim, keep):
            art = load_art(raw_path(stem))
            save(art, OUT / "source" / f"{stem}-source.png")
            boxes = [bbox_of(art, b) for b in slice_frames(art, n, method, trim)]
            if keep:
                boxes = [boxes[i] for i in keep]
            frames, fw, fh = normalise_frames(art, boxes, char)
            return art, boxes, frames, fw, fh

        views = {}
        for spec in specs:
            # a direction == the base strip (idle/walk) + any extra strips
            # (attack poses, ...) that share the same cell
            groups = []
            art, boxes, frames, fw, fh = cut(
                spec["stem"], spec["frames"], spec.get("slice", "cols"),
                spec.get("trim", 1.0), spec.get("keep"))
            groups.append((frames, fw, fh))
            clips = [(n, list(i)) for n, i in spec["clips"]]

            for ex in spec.get("append", []):
                _, _, f2, w2, h2 = cut(ex["stem"], ex["frames"],
                                        ex.get("slice", "equal"),
                                        ex.get("trim", 1.0), ex.get("keep"))
                offset = sum(len(g[0]) for g in groups)
                groups.append((f2, w2, h2))
                for n, idxs in ex["clips"]:
                    clips.append((n, [i + offset for i in idxs]))

            vfw, vfh = max(g[1] for g in groups), max(g[2] for g in groups)
            merged = []
            for gf, gw, gh in groups:
                merged += [recenter(f, gw, gh, vfw, vfh, char["anchor"]) for f in gf]

            views[spec["dir"]] = dict(frames=merged, fw=vfw, fh=vfh,
                                      clips=clips, art=art, boxes=boxes)

        # ---- 2. left = mirror of right ------------------------------------
        if "right" in views:
            r = views["right"]
            views["left"] = dict(
                frames=[f.transpose(Image.FLIP_LEFT_RIGHT) for f in r["frames"]],
                fw=r["fw"], fh=r["fh"],
                clips=[(n, list(i)) for n, i in r["clips"]],
                art=r["art"], boxes=r["boxes"], mirrored=True)

        # ---- 3. one unified frame box for every direction ------------------
        FW = max(v["fw"] for v in views.values())
        FH = max(v["fh"] for v in views.values())
        for v in views.values():
            v["frames"] = [recenter(f, v["fw"], v["fh"], FW, FH, char["anchor"])
                           for f in v["frames"]]

        # ---- 3b. derived idle actions: stand still + breathe --------------
        for v in views.values():
            names = [n for n, _ in v["clips"]]
            base = 0
            for wish in ("idle", "hover", "walk", "trot", "hop"):
                if wish in names:
                    base = v["clips"][names.index(wish)][1][0]
                    break
            v["frames"].append(breath_frame(v["frames"][base]))
            bp = len(v["frames"]) - 1
            v["clips"] += [("stand", [base]), ("breath", [base, bp])]

        # ---- 4. write sheets, clips, charset ------------------------------
        cdir = OUT / "sprites" / cid
        for v in views.values():
            v["clips"].sort(key=lambda c: CLIP_ORDER.index(c[0])
                            if c[0] in CLIP_ORDER else 99)
        atlas_dirs = {}
        for d, v in views.items():
            base = f"{cid}-{d}"
            save(sheet(v["frames"], 1), cdir / f"{base}-sheet.png")
            save(sheet(v["frames"], DISPLAY), cdir / f"{base}-sheet@2x.png")
            clips = {}
            for clip_name, idxs in v["clips"]:
                sub = [v["frames"][i] for i in idxs]
                save(sheet(sub, 1), cdir / f"{base}-{clip_name}.png")
                save(sheet(sub, DISPLAY), cdir / f"{base}-{clip_name}@2x.png")
                clips[clip_name] = dict(frames=idxs, count=len(idxs),
                                        fps=CLIP_FPS.get(clip_name, 8),
                                        label=CLIP_LABEL.get(clip_name, clip_name))
            atlas_dirs[d] = dict(
                sheet=f"sprites/{cid}/{base}-sheet.png",
                sheet2x=f"sprites/{cid}/{base}-sheet@2x.png",
                count=len(v["frames"]), mirrored=v.get("mirrored", False),
                clips=clips,
                frames=[dict(x=i * FW, y=0, w=FW, h=FH) for i in range(len(v["frames"]))],
            )

        # backwards-compatible alias for the primary ("facing the player") view
        primary = PRIMARY_DIR.get(cid, "down")
        save(sheet(views[primary]["frames"], 1), cdir / f"{cid}-sheet.png")
        save(sheet(views[primary]["frames"], DISPLAY), cdir / f"{cid}-sheet@2x.png")

        # classic 4-row charset (down / left / right / up)
        cs, rows, cols = charset_sheet(views, DIR_ORDER, FW, FH)
        save(cs, cdir / f"{cid}-charset4.png")
        save(cs.resize((cs.width * DISPLAY, cs.height * DISPLAY), Image.NEAREST),
             cdir / f"{cid}-charset4@2x.png")

        # ---- 5. animated previews ----------------------------------------
        def pick(v):
            names = [n for n, _ in v["clips"]]
            for wish in ("walk", "trot", "hover", "idle", "attack"):
                if wish in names:
                    return v["clips"][names.index(wish)][1]
            return v["clips"][0][1]

        pv = views[primary]
        longest = ("", pick(pv))
        gif_preview([pv["frames"][i] for i in longest[1]],
                    OUT / "preview" / f"{cid}.gif")
        if len(views) > 1:
            seq = []
            for d in DIR_ORDER:
                if d not in views:
                    continue
                v = views[d]
                seq += [v["frames"][i] for i in pick(v)] * 2
            gif_preview(seq, OUT / "preview" / f"{cid}-4dir.gif", scale=3, fps=8)

        # ---- 6. avatar & data --------------------------------------------
        tile = avatar_tile(views[primary]["art"].crop(views[primary]["boxes"][0]),
                           char["head"])
        save(tile, OUT / "avatars" / f"{cid}.png")

        atlas["characters"][cid] = dict(
            frame_w=FW, frame_h=FH,
            sheet=f"sprites/{cid}/{cid}-sheet.png",
            frame_w_primary=views[primary]["fw"],
            primary_dir=primary,
            charset4=f"sprites/{cid}/{cid}-charset4.png",
            charset4_rows=rows, charset4_cols=cols,
            directions=atlas_dirs,
        )

        char_data.append(dict(
            id=cid, name=char["name"], title=char["title"], role=char["role"],
            element=char["element"], rarity=char["rarity"],
            rare_attr=char["rarity"].lower(), stats=char["stats"],
            lore=" ".join(char["lore"].split()), tags=char["tags"],
            frame_w=FW, frame_h=FH,
            dirs=[d for d in DIR_ORDER if d in views],
            primary=primary,
            total_frames=sum(len(v["frames"]) for v in views.values()),
            views={d: dict(sheet=v["sheet2x"],
                           clips={n: c["frames"] for n, c in v["clips"].items()})
                   for d, v in atlas_dirs.items()},
            charset4=f"sprites/{cid}/{cid}-charset4.png",
            sheet=f"sprites/{cid}/{cid}-sheet.png",
            sheet2x=f"sprites/{cid}/{cid}-sheet@2x.png",
            avatar=f"avatars/{cid}.png",
            preview=f"preview/{cid}.gif",
            preview4=(f"preview/{cid}-4dir.gif" if len(views) > 1 else None),
        ))

    # ------------------------------------------------------------------ items
    print("  · items")
    items_art = load_art(raw_path("linh-khi"))
    save(items_art, OUT / "source" / "linh-khi-source.png")

    mask = alpha_arr(items_art)
    labels, n = ndimage.label(mask, structure=np.ones((3, 3)))
    boxes = []
    for i, sl in enumerate(ndimage.find_objects(labels)):
        if sl is None:
            continue
        area = int((labels[sl] == i + 1).sum())
        if area < 1500:
            continue
        boxes.append((sl[0].start, sl[1].start, sl[0].stop, sl[1].stop, area))
    boxes.sort(key=lambda b: (round(b[0] / 200), b[1]))

    icon_frames = []
    item_entries = []
    for it in ITEMS:
        y0, x0, y1, x1, _ = boxes[it["blob"]]
        crop = items_art.crop((x0, y0, x1, y1))
        s = min(30 / crop.width, 30 / crop.height)
        lw, lh = max(1, round(crop.width * s)), max(1, round(crop.height * s))
        icon = despeckle(pixelate(crop, (lw, lh)))
        canvas = Image.new("RGBA", (FRAME, FRAME), (0, 0, 0, 0))
        canvas.paste(icon, ((FRAME - lw) // 2, (FRAME - lh) // 2), icon)
        save(canvas, OUT / "items" / f"{it['id']}.png")
        icon_frames.append(canvas)
        item_entries.append(dict(id=it["id"], name=it["name"], rarity=it["rarity"],
                                 rare_attr=it["rarity"].lower(), desc=it["desc"],
                                 image=f"items/{it['id']}.png"))

    save(sheet(icon_frames, 1), OUT / "items" / "item-sheet.png")
    save(sheet(icon_frames, DISPLAY), OUT / "items" / "item-sheet@2x.png")
    atlas["items"] = dict(sheet="items/item-sheet.png", frame_w=FRAME, frame_h=FRAME,
                          count=len(icon_frames), ids=[it["id"] for it in ITEMS],
                          frames=[dict(x=i * FRAME, y=0, w=FRAME, h=FRAME)
                                  for i in range(len(icon_frames))])

    # --------------------------------------------------------------- avatars
    print("  · avatar sheet")
    cols = 4
    rows = (len(char_data) + cols - 1) // cols
    av_sheet = Image.new("RGBA", (AVATAR * cols, AVATAR * rows), (0, 0, 0, 0))
    for i, c in enumerate(char_data):
        tile = Image.open(OUT / c["avatar"])
        av_sheet.paste(tile, ((i % cols) * AVATAR, (i // cols) * AVATAR), tile)
    save(av_sheet, OUT / "avatars" / "avatar-sheet.png")
    save(av_sheet.resize((av_sheet.width * 4, av_sheet.height * 4), Image.NEAREST),
         OUT / "avatars" / "avatar-sheet@4x.png")

    # -------------------------------------------------------------- portraits
    print("  · portrait")
    bust = load_art(raw_path("bust-kiem-tu", "kiem-tu-bust-source"))
    save(bust, OUT / "source" / "kiem-tu-bust-source.png")
    arr = np.array(bust)
    ys, xs = np.where(arr[:, :, 3] > 0)
    bust = bust.crop((xs.min(), ys.min(), xs.max() + 1, ys.max() + 1))
    s = 120 / max(bust.width, bust.height)
    lw, lh = round(bust.width * s), round(bust.height * s)
    small = despeckle(pixelate(bust, (lw, lh)))
    canvas = Image.new("RGBA", (128, 128), (0, 0, 0, 0))
    canvas.paste(small, ((128 - lw) // 2, (128 - lh) // 2), small)
    save(canvas, OUT / "portraits" / "kiem-tu-bust.png")
    save(canvas.resize((256, 256), Image.NEAREST), OUT / "portraits" / "kiem-tu-bust@2x.png")
    atlas["portraits"] = {"kiem-tu": dict(image="portraits/kiem-tu-bust.png", size=128)}

    # ------------------------------------------------------------- data files
    meta = dict(
        name="Bộ tài nguyên nhân vật — Tiên Hiệp Hắc Ám",
        author="Sinh tự động từ bộ ảnh mẫu pixel-art hiện có",
        frame_floor=FRAME, display_scale=DISPLAY,
        sheet_layout=("các frame xếp ngang trên một hàng; kích thước frame riêng cho "
                      "từng nhân vật (xem frame_w/frame_h), neo dưới-giữa cho nhân vật "
                      "đứng đất, giữa-giữa cho linh thể bay"),
        anchor="bottom-center (characters) / center (hon-dang)",
        notes="mọi pixel đã ép về bảng màu chung; alpha nhị phân (0/255)",
        palette=[dict(name=n, hex=h) for n, h in PALETTE],
    )
    atlas["meta"] = meta
    (OUT / "data" / "atlas.json").write_text(json.dumps(atlas, ensure_ascii=False, indent=2))
    (OUT / "data" / "characters.json").write_text(
        json.dumps(dict(meta=meta, characters=char_data, items=item_entries),
                   ensure_ascii=False, indent=2))
    (OUT / "data" / "palette.json").write_text(
        json.dumps([dict(name=n, hex=h) for n, h in PALETTE], ensure_ascii=False, indent=2))

    # --------------------------------------------------------------- overview
    print("  · overview")
    build_overview(char_data, item_entries)

    # --------------------------------------------------------------- gallery
    print("  · gallery")
    build_gallery(char_data, item_entries, av_sheet)

    print("done ->", OUT)


# --------------------------------------------------------------------------
# Overview contact sheet
# --------------------------------------------------------------------------
def _fonts():
    """DejaVu has Vietnamese glyphs; fall back to the bitmap font otherwise."""
    from PIL import ImageFont
    paths = [
        "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf",
        "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf",
    ]
    for p in paths:
        if Path(p).exists():
            return (ImageFont.truetype(p, 15), ImageFont.truetype(p, 11),
                    ImageFont.truetype(p, 10), ImageFont.truetype(p, 8))
    f = ImageFont.load_default()
    return f, f, f, f


def build_overview(chars, items):
    """Poster-size contact sheet with every character, item and the palette."""
    font, font_small, font_tiny, font_micro = _fonts()
    pad = 24
    cols = 4
    cell_w, cell_h = 196, 208
    rows = (len(chars) + cols - 1) // cols
    item_cols = 4
    item_rows = (len(items) + item_cols - 1) // item_cols

    W = pad * 2 + cols * cell_w
    H = (86 + rows * cell_h + 46 + item_rows * 74 + 40 + 96)
    img = Image.new("RGB", (W, H), (10, 13, 18))
    draw = ImageDraw.Draw(img)

    draw.text((pad, 24), "TIÊN HIỆP HẮC ÁM — BỘ TÀI NGUYÊN NHÂN VẬT",
              fill=(232, 225, 211), font=font)
    draw.text((pad, 48), f"{len(chars)} nhân vật · {len(items)} linh khí · sprite + avatar "
                         f"+ chân dung · pixel art",
              fill=(168, 42, 56), font=font_small)

    y0 = 76
    for i, c in enumerate(chars):
        cx = pad + (i % cols) * cell_w
        cy = y0 + (i // cols) * cell_h
        draw.rounded_rectangle([cx + 5, cy + 4, cx + cell_w - 9, cy + cell_h - 14],
                               radius=6, fill=(17, 22, 31), outline=(34, 44, 61))
        sheet = Image.open(OUT / c["sheet"]).convert("RGBA")
        f0 = sheet.crop((0, 0, c["frame_w"], c["frame_h"]))
        box_h, box_w = 128, cell_w - 40
        sc = min(box_h / f0.height, box_w / f0.width)
        prev = f0.resize((max(1, round(f0.width * sc)), max(1, round(f0.height * sc))),
                         Image.NEAREST)
        img.paste(prev, (cx + cell_w // 2 - prev.width // 2 - 2,
                         cy + 12 + (box_h - prev.height) // 2), prev)
        mid = cx + cell_w // 2 - 2
        draw.text((mid, cy + cell_h - 62), c["title"], fill=(232, 225, 211),
                  font=font_small, anchor="mm")
        draw.text((mid, cy + cell_h - 42), f'{c["rarity"]} · {c["element"]}',
                  fill=(201, 162, 74), font=font_tiny, anchor="mm")

    y1 = y0 + rows * cell_h + 26
    draw.text((pad, y1), "LINH KHÍ", fill=(232, 225, 211), font=font)
    y1 += 30
    for i, it in enumerate(items):
        ix = pad + (i % item_cols) * ((W - pad * 2) // item_cols)
        iy = y1 + (i // item_cols) * 74
        icon = Image.open(OUT / it["image"]).convert("RGBA").resize((56, 56), Image.NEAREST)
        img.paste(icon, (ix, iy), icon)
        draw.text((ix + 64, iy + 14), it["name"], fill=(205, 210, 220), font=font_small)
        draw.text((ix + 64, iy + 32), it["rarity"], fill=(201, 162, 74), font=font_tiny)

    y2 = y1 + item_rows * 74 + 22
    draw.text((pad, y2), "BẢNG MÀU", fill=(232, 225, 211), font=font)
    y2 += 28
    step = (W - pad * 2) // len(PALETTE)
    for i, (n, h) in enumerate(PALETTE):
        sx = pad + i * step
        draw.rectangle([sx, y2, sx + 22, y2 + 22], fill=h, outline=(38, 48, 64))
        draw.text((sx, y2 + 28), h[1:], fill=(104, 114, 130), font=font_micro)

    save(img, OUT / "preview" / "overview.png")


# --------------------------------------------------------------------------
# Gallery (static HTML, data rendered inline)
# --------------------------------------------------------------------------
def esc(s: str) -> str:
    return s.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;")


CLIP_LABEL = {
    "idle": "Đứng thở", "stand": "Đứng im", "breath": "Thở",
    "walk": "Đi bộ", "run": "Chạy", "trot": "Chạy", "hop": "Nhảy",
    "hover": "Lượn", "attack": "Tấn công", "hurt": "Trúng đòn",
    "death": "Gục ngã",
}
CLIP_ORDER = ["idle", "stand", "breath", "walk", "run", "trot", "hop",
              "hover", "attack", "hurt", "death"]
CLIP_FPS = {
    "idle": 4, "stand": 1, "breath": 3, "walk": 10, "run": 13, "trot": 11,
    "hop": 9, "hover": 8, "attack": 13, "hurt": 10, "death": 7,
}

DIR_LABEL = {"down": "↓", "left": "←", "right": "→", "up": "↑"}
DIR_TITLE = {"down": "Nhìn xuống", "left": "Sang trái", "right": "Sang phải", "up": "Quay lưng"}


def build_gallery(chars, items, av_sheet: Image.Image):
    tpl = (Path(__file__).parent / "gallery_template.html").read_text(encoding="utf-8")

    card_html = []
    for c in chars:
        stats = c["stats"]
        maxv = {k: max(s["stats"][k] for s in chars) for k in ("hp", "atk", "def", "spd")}
        bars = "".join(
            f'<div class="stat"><span>{k.upper()}</span>'
            f'<div class="bar"><i style="width:{max(6, round(stats[k] / maxv[k] * 100))}%"></i></div>'
            f'<b>{stats[k]:,}</b></div>'.replace(",", ".")
            for k in ("hp", "atk", "def", "spd")
        )
        dir_buttons = "".join(
            f'<button class="dbtn{" on" if d == c["primary"] else ""}" data-dir="{d}" '
            f'title="{DIR_TITLE[d]}">{DIR_LABEL[d]}</button>'
            for d in DIR_ORDER if d in c["dirs"]
        )
        tags = "".join(f'<span class="tag">{esc(t)}</span>' for t in c["tags"])
        p4 = (f'<a href="{c["preview4"]}" download>gif 4 hướng</a>'
              if c.get("preview4") else '')
        card_html.append(f"""
      <article class="card" data-id="{c['id']}" data-primary="{c['primary']}">
        <div class="stage" data-dir="{c['primary']}" data-clip="auto">
          <div class="sprite"></div>
          <span class="rarity {c['rare_attr']}">{c['rarity']}</span>
          <span class="count">{len(c['dirs'])} hướng · {c['total_frames']} frame</span>
        </div>
        <div class="card-body">
          <p class="role">{esc(c['role'])}</p>
          <h3>{esc(c['title'])}</h3>
          <p class="pname">{esc(c['name'])}</p>
          <div class="tags">{tags}</div>
          <div class="stats">{bars}</div>
          <p class="lore">{esc(c['lore'])}</p>
          <div class="controls">
            <div class="dirs">{dir_buttons}</div>
            <div class="clips"></div>
          </div>
          <div class="dls">
            <a href="{c['charset4']}" download>charset 4 hướng</a>
            <a href="{c['sheet2x']}" download>sheet @2x</a>
            {p4}
            <a href="{c['avatar']}" download>avatar</a>
          </div>
        </div>
      </article>""")

    item_html = "".join(f"""
        <figure class="item {it['rare_attr']}">
          <img src="{it['image']}" alt="{esc(it['name'])}" width="64" height="64">
          <figcaption><b>{esc(it['name'])}</b><span class="ir">{it['rarity']}</span>
            <em>{esc(it['desc'])}</em></figcaption>
        </figure>""" for it in items)

    swatches = "".join(
        f'<div class="sw"><i style="background:{h}"></i><b>{n}</b><span>{h}</span></div>'
        for n, h in PALETTE
    )

    data = dict(
        frame=FRAME,
        order=DIR_ORDER,
        labels=DIR_LABEL,
        cliplabels=CLIP_LABEL,
        clipfps=CLIP_FPS,
        frames={c["id"]: [c["frame_w"], c["frame_h"]] for c in chars},
        views={c["id"]: c["views"] for c in chars},
        primary={c["id"]: c["primary"] for c in chars},
    )

    html = (tpl
            .replace("__DATA__", json.dumps(data, ensure_ascii=False))
            .replace("__CARDS__", "".join(card_html))
            .replace("__ITEMS__", item_html)
            .replace("__SWATCHES__", swatches)
            .replace("__CHARCOUNT__", str(len(chars)))
            .replace("__ITEMCOUNT__", str(len(items)))
            .replace("__FRAME__", str(FRAME))
            .replace("__TOTALFRAMES__", str(sum(c["total_frames"] for c in chars)))
            .replace("__PALETTECOUNT__", str(len(PALETTE))))
    (OUT / "index.html").write_text(html, encoding="utf-8")



if __name__ == "__main__":
    main()
