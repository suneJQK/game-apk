"""art.py - the layer painters for the xianxia character set.

Frame 32 x 48, mirrored around x = 15.5.  Vertical layout (male):

    y 1..4    top-knot / bun / ponytail tie
    y 4..8    hair cap
    y 6..18   head (12 wide, egg shaped)
    y 9..10   fringe and the skin gap under it
    y 9       brows
    y 11..14  eyes
    y 15      nose
    y 16      mouth
    y 19..20  neck
    y 21..30  torso + sleeves
    y 26..27  sash
    y 31..36  robe skirt
    y 37..38  ankles
    y 39..43  boots
    y 44..45  ground shadow

Painters fill a Canvas of material keys; build.py turns each (layer, variant)
into a strip of frames and the manifest stacks the strips in z order, so hair,
robe and weapons are independent, swappable layers.

Key light is upper left: light keys (l/j/q/n/v/y) sit on the top-left of a
shape, shade keys (S/H/R/M/B/U) on the bottom-right.  Silhouettes are authored
as explicit per-row spans so the shapes stay deliberate instead of blobby.
"""

from __future__ import annotations

import math

from spritelib import Canvas

# --------------------------------------------------------------------------
# helpers
# --------------------------------------------------------------------------


def mm(c: Canvas, y: int, x0: int, x1: int, key: str) -> None:
    """Mirrored horizontal span."""
    c.span(y, x0, x1, key)
    c.span(y, 31 - x1, 31 - x0, key)


def mpx(c: Canvas, x: int, y: int, key: str) -> None:
    c.px(x, y, key)
    c.px(31 - x, y, key)


def mirror_spans(left: dict[int, list[tuple[int, int]]]) -> dict[int, list[tuple[int, int]]]:
    """Mirror a left-half span table (x <= 15) onto both halves."""
    out: dict[int, list[tuple[int, int]]] = {}
    for y, spans in left.items():
        segs = list(spans)
        for (x0, x1) in spans:
            segs.append((31 - x1, 31 - x0))
        out[y] = sorted(set(segs))
    return out


def paint_spans(c: Canvas, table: dict[int, list[tuple[int, int]]],
                key: str, dy: int = 0) -> None:
    for y, spans in table.items():
        for (x0, x1) in spans:
            c.span(y + dy, x0, x1, key)


def taper(c: Canvas, p0, p1, p2, n: int, r0: float, r1: float,
          key: str) -> None:
    """Quadratic-bezier stroke with a changing radius (hair tails, cords)."""
    for i in range(n + 1):
        t = i / n
        u = 1 - t
        x = u * u * p0[0] + 2 * u * t * p1[0] + t * t * p2[0]
        y = u * u * p0[1] + 2 * u * t * p1[1] + t * t * p2[1]
        r = r0 + (r1 - r0) * t
        c.ellipse(x, y, r, r * 0.85 + 0.35, key)


# --------------------------------------------------------------------------
# builds - anatomy of the two characters
# --------------------------------------------------------------------------

_HEAD = {6: 3, 7: 4, 8: 5, 9: 6, 10: 6, 11: 6, 12: 6, 13: 6, 14: 6,
         15: 6, 16: 5, 17: 4, 18: 3}

MALE = {
    "id": "male",
    "head": dict(_HEAD),
    "neck": (14, 17, 19, 20),
    "face": {"brow": 10, "eye": 11, "nose": 15, "mouth": 16},
    "torso": (13, 18),
    "cuff": 30,
    "hand": (9, 11, 31, 33),
    "sash_y": 26,
    "arm_line": 11,
    "robe": {21: (10, 21), 22: (9, 22), 23: (8, 23), 24: (8, 23),
             25: (8, 23), 26: (8, 23), 27: (8, 23), 28: (8, 23),
             29: (8, 23), 30: (8, 23), 31: (9, 22), 32: (9, 22),
             33: (9, 22), 34: (8, 23), 35: (8, 23), 36: (8, 23)},
    "ankle": {37: (13, 14), 38: (13, 14)},
    "boot_shaft": {39: (12, 14), 40: (12, 14), 41: (12, 14), 42: (11, 14)},
    "boot_sole": {43: (11, 14)},
}

FEMALE = {
    "id": "female",
    "head": dict(_HEAD),
    "neck": (14, 17, 19, 20),
    "face": {"brow": 10, "eye": 11, "nose": 15, "mouth": 16},
    "torso": (13, 18),
    "cuff": 30,
    "hand": (9, 11, 31, 33),
    "sash_y": 25,
    "arm_line": 11,
    "robe": {21: (10, 21), 22: (10, 21), 23: (9, 22), 24: (9, 22),
             25: (9, 22), 26: (9, 22), 27: (9, 22), 28: (9, 22),
             29: (9, 22), 30: (9, 22), 31: (9, 22), 32: (9, 22),
             33: (8, 23), 34: (8, 23), 35: (8, 23), 36: (8, 23)},
    "ankle": {37: (13, 14), 38: (13, 14)},
    "boot_shaft": {39: (12, 14), 40: (12, 14), 41: (12, 14), 42: (11, 14)},
    "boot_sole": {43: (11, 14)},
}

BUILDS = {"male": MALE, "female": FEMALE}


# --------------------------------------------------------------------------
# animations / poses
# --------------------------------------------------------------------------

ANIMS = [
    {"id": "idle", "fps": 5, "loop": True, "frames": [{"bob": 0}, {"bob": -1}]},
    {"id": "walk", "fps": 8, "loop": True, "frames": [
        {"bob": 0, "leg": 0}, {"bob": -1, "leg": 1},
        {"bob": 0, "leg": 2}, {"bob": -1, "leg": 3}]},
    {"id": "meditate", "fps": 1, "loop": True, "frames": [
        {"bob": 0, "sit": True}, {"bob": -1, "sit": True}]},
    {"id": "cast", "fps": 10, "loop": False, "frames": [
        {"bob": 0, "arms": "cast"}, {"bob": -1, "arms": "cast", "orb": 1},
        {"bob": -1, "arms": "cast", "orb": 2}]},
]

POSE_INDEX: list[tuple[str, int, dict]] = []
for _a in ANIMS:
    for _i, _p in enumerate(_a["frames"]):
        POSE_INDEX.append((_a["id"], _i, _p))

FRAME_COUNT = len(POSE_INDEX)
ANIM_INDEX = {a["id"]: i for i, a in enumerate(ANIMS)}


def anim_frames(anim_id: str) -> list[int]:
    """Global frame indices belonging to one animation."""
    return [i for i, (a, _f, _p) in enumerate(POSE_INDEX) if a == anim_id]


# --------------------------------------------------------------------------
# hair - hand-authored silhouettes (left half, mirrored)
# --------------------------------------------------------------------------

HAIR_STYLES = ["topknot", "flow", "bun", "mane", "ponytail"]

_HAIR_FRONT = {
    # daoist top-knot: domed cap, centre-parted fringe, short side locks
    "topknot": {
        4: [(12, 15)],
        5: [(11, 15)],
        6: [(10, 15)],
        7: [(10, 15)],
        8: [(10, 15)],
        9: [(10, 11)],
        10: [(10, 11)],
        11: [(10, 10)],
    },
    # long hair falling past the shoulders, wide curtain fringe
    "flow": {
        4: [(13, 15)],
        5: [(11, 15)],
        6: [(10, 15)],
        7: [(9, 15)],
        8: [(9, 15)],
        9: [(9, 11)],
        10: [(9, 10)],
        11: [(9, 10)],
    },
    # smooth cap with a short veil fringe; twin loops sit on the crown
    "bun": {
        4: [(13, 15)],
        5: [(11, 15)],
        6: [(10, 15)],
        7: [(10, 15)],
        8: [(10, 15)],
        9: [(10, 11)],
        10: [(10, 11)],
        11: [(10, 10)],
    },
    # wild mane: wide, jagged, shaggy tips
    "mane": {
        3: [(13, 15)],
        4: [(11, 15)],
        5: [(9, 15)],
        6: [(9, 15)],
        7: [(8, 15)],
        8: [(8, 15)],
        9: [(8, 9), (11, 11)],
        10: [(8, 9)],
        11: [(8, 9)],
        12: [(8, 8)],
    },
    # slicked-back ponytail: high hairline, short sides, tail behind
    "ponytail": {
        4: [(13, 15)],
        5: [(11, 15)],
        6: [(10, 15)],
        7: [(10, 15)],
        8: [(10, 15)],
        9: [(10, 11)],
        10: [(10, 11)],
        11: [(10, 10)],
    },
}

# how far the face-framing lock reaches down (row of its last pixel)
_LOCK_END = {
    "male": {"topknot": 13, "flow": 18, "bun": 12, "mane": 13, "ponytail": 11},
    "female": {"topknot": 17, "flow": 21, "bun": 16, "mane": 14, "ponytail": 14},
}


def hair_tables(style: str, ch: str) -> dict[int, list[tuple[int, int]]]:
    table = {y: list(s) for y, s in _HAIR_FRONT[style].items()}
    last = max(table)
    lock = min(x0 for (x0, _x1) in table[last])
    w = max(x1 for (x0, x1) in table[last] if x0 == lock) - lock + 1
    for y in range(last + 1, _LOCK_END[ch][style] + 1):
        table.setdefault(y, []).append((lock, lock + w - 1))
    return mirror_spans(table)


# --------------------------------------------------------------------------
# body
# --------------------------------------------------------------------------

def draw_body(c: Canvas, front: Canvas, ch: str, pose: dict) -> None:
    b = BUILDS[ch]
    dy = pose.get("bob", 0)
    sit = pose.get("sit")
    cast = pose.get("arms") == "cast"
    female = ch == "female"

    # ---- head ----------------------------------------------------------
    for y, r in b["head"].items():
        c.sym(y + dy, r, "s")
    # jaw: shade the bottom right, keep the chin lit
    for y in sorted(b["head"]):
        r = b["head"][y]
        if y >= 15:
            c.px(15 + r, y + dy, "S")
        if y >= 16:
            c.px(14 + r, y + dy, "S")
            c.px(15 - r, y + dy, "S")
    c.span(18 + dy, 14, 17, "S")
    # temple and cheekbone light
    c.px(10, 9 + dy, "l")
    c.px(11, 8 + dy, "l")
    c.px(11, 13 + dy, "l")

    # ---- neck -----------------------------------------------------------
    nx0, nx1, ny0, ny1 = b["neck"]
    for y in range(ny0, ny1 + 1):
        c.span(y + dy, nx0, nx1, "S")
        c.px(nx0, y + dy, "s")
    c.px(nx0, ny0 + dy, "s")

    # ---- legs, ankles, boots --------------------------------------------
    if not sit:
        offs = {0: (-1, 1), 1: (0, 0), 2: (1, -1), 3: (0, 0)}.get(
            pose.get("leg"), (0, 0))
        lifts = {0: (0, 0), 1: (0, -1), 2: (0, 0), 3: (-1, 0)}.get(
            pose.get("leg"), (0, 0))
        for i in (0, 1):
            ox, oy = offs[i], lifts[i]

            def col(x, y, key, i=i, ox=ox, oy=oy):
                if i == 0:
                    c.px(x + ox, y + oy, key)
                else:
                    c.px(31 - x - ox, y + oy, key)

            for y, (x0, x1) in b["ankle"].items():
                col(x0, y, "s")
                col(x1, y, "S")
            shaft = sorted(b["boot_shaft"])
            for y in shaft:
                if oy and y == shaft[0]:
                    continue
                x0, x1 = b["boot_shaft"][y]
                for x in range(x0, x1 + 1):
                    col(x, y, "v" if y == shaft[0] else "b")
                col(x0, y, "B")
            for y, (x0, x1) in b["boot_sole"].items():
                yy = y + (oy if oy >= 0 else oy - 1)
                for x in range(x0, x1 + 1):
                    col(x, yy, "B")
                col(x0, yy, "v")

    # ---- hands -----------------------------------------------------------
    hx0, hx1, hy0, hy1 = b["hand"]
    al = b["arm_line"]
    if sit:
        # hands gathered in the lap
        for x in range(13, 19):
            front.px(x, 30 + dy, "s")
            front.px(x, 31 + dy, "S")
        front.px(15, 30 + dy, "l")
        front.px(16, 30 + dy, "S")
        front.px(15, 31 + dy, "S")
        front.px(16, 31 + dy, "s")
        front.px(14, 31 + dy, "s")
        front.px(17, 31 + dy, "s")
        front.outline()
        front._outlined = True
    elif cast:
        # hands clasped at the chest - the arms stay inside the sleeves
        for x in range(12, 20):
            front.px(x, 26 + dy, "s")
            front.px(x, 27 + dy, "s")
        front.px(15, 26 + dy, "l")
        front.px(16, 26 + dy, "l")
        for x in range(13, 19):
            front.px(x, 28 + dy, "S")
        front.px(12, 27 + dy, "S")
        front.px(19, 27 + dy, "S")
        front.outline()
        front._outlined = True
        if pose.get("orb"):
            r = 1 + pose["orb"]
            for y in range(int(23 + dy - r), int(29 + dy + r)):
                for x in range(int(13 - r), int(19 + r)):
                    d = math.hypot(x - 15.5, y - (25.5 + dy))
                    if d <= r - 0.7:
                        front.px(x, y, "g")
                    elif d <= r + 0.35:
                        front.px(x, y, "G")
    else:
        for y in range(hy0 + dy, hy1 + dy + 1):
            for x in range(hx0, hx1 + 1):
                front.px(x, y, "s")
                front.px(31 - x, y, "s")
            front.px(hx0, y, "l" if y == hy0 + dy else "s")
            front.px(hx1, y, "S")
            front.px(31 - hx0, y, "l" if y == hy0 + dy else "s")
            front.px(31 - hx1, y, "S")
        # outline the sides and the bottom, leave the top open to the sleeve
        for x in range(hx0 - 1, hx1 + 2):
            front.px(x, hy1 + dy + 1, "o")
            front.px(31 - x, hy1 + dy + 1, "o")
        for y in range(hy0 + dy, hy1 + dy + 1):
            front.px(hx0 - 1, y, "o")
            front.px(hx1 + 1, y, "o")
            front.px(31 - hx0 + 1, y, "o")
            front.px(31 - hx1 - 1, y, "o")
        front._outlined = True


# --------------------------------------------------------------------------
# face
# --------------------------------------------------------------------------

EXPRESSIONS = ["calm", "serene", "fierce"]
BROWS = True


def _eye(c: Canvas, x0: int, y: int, *, female: bool, fierce: bool,
         serene: bool, side: int) -> None:
    """A 4x3 eye.  side=0 draws it left-to-right and side=1 mirrored, so the
    sclera always sits in the outer corner and the iris nestles against the
    nose."""
    xs = [x0 + i for i in range(4)] if side == 0 else [x0 + 3 - i for i in range(4)]
    o, i1, i2, i3 = xs

    if serene:
        # closed: a shallow calm curve
        c.px(o, y, "p")
        c.px(i3, y, "p")
        c.px(i1, y + 1, "p")
        c.px(i2, y + 1, "p")
        c.px(o, y + 1, "S")
        c.px(i3, y + 1, "S")
        if female:
            c.px(o, y - 1, "p")
        return

    for x in xs:
        c.px(x, y, "p")
    if female or fierce:
        c.px(o, y - 1, "p")            # longer lash in the outer corner
    if fierce:
        c.px(i3, y - 1, "p")

    c.px(o, y + 1, "w")                # sclera in the outer corner
    c.px(i1, y + 1, "W")               # iris highlight
    c.px(i2, y + 1, "e")
    c.px(i3, y + 1, "e")
    c.px(o, y + 2, "S")                # lower lid, outer corner
    c.px(i1, y + 2, "e")
    c.px(i2, y + 2, "e")
    c.px(i3, y + 2, "p")
    if fierce:
        c.px(i1, y + 2, "p")
        c.px(i2, y + 2, "p")


def draw_face(c: Canvas, ch: str, pose: dict, expr: str) -> None:
    b = BUILDS[ch]
    dy = pose.get("bob", 0)
    female = ch == "female"
    serene = expr == "serene" or pose.get("sit")
    fierce = expr == "fierce"
    eye_y = b["face"]["eye"] + dy
    brow_y = b["face"]["brow"] + dy

    _eye(c, 11, eye_y, female=female, fierce=fierce, serene=serene, side=0)
    _eye(c, 17, eye_y, female=female, fierce=fierce, serene=serene, side=1)

    # ---- brows: one row above a skin gap, clear of the lash ---------------
    if not serene and BROWS:
        if fierce:
            c.px(13, brow_y, "H")
            c.px(14, brow_y + 1, "H")
            c.px(18, brow_y, "H")
            c.px(17, brow_y + 1, "H")
        else:
            for x in (13, 14):
                c.px(x, brow_y, "h")
            for x in (17, 18):
                c.px(x, brow_y, "h")

    # ---- nose + mouth ----------------------------------------------------
    c.px(15, b["face"]["nose"] + dy, "S")
    my = b["face"]["mouth"] + dy
    if fierce:
        c.span(my, 15, 16, "p")
    elif serene:
        c.px(15, my, "k") if female else c.px(15, my, "S")
        c.px(16, my, "k") if female else c.px(16, my, "S")
    elif female:
        c.px(15, my, "k")
        c.px(16, my, "k")
    else:
        c.px(15, my, "S")
        c.px(16, my, "S")

    if female:
        c.px(10, 15 + dy, "k")
        c.px(21, 15 + dy, "k")


# --------------------------------------------------------------------------
# hair layers
# --------------------------------------------------------------------------

def draw_hair_back(c: Canvas, ch: str, style: str, pose: dict) -> None:
    dy = pose.get("bob", 0)
    female = ch == "female"

    if style == "flow":
        end = 36 if female else 32
        rows = {6: 4, 7: 5, 8: 6, 9: 7}
        for y in range(10, 26):
            rows[y] = 7
        for y in range(26, 29):
            rows[y] = 7 if female else 6
        y = 29
        while y <= end:
            rows[y] = max(3, 7 - (y - 29))
            y += 1
        for y, r in rows.items():
            c.sym(y + dy, r, "h")
        for y in range(10, end):
            if y % 3 == 0:
                c.span(y + dy, 9, 10, "H")
            if y % 4 == 2:
                c.span(y + dy, 12, 12, "H")
        for x in range(9, 23, 3):
            c.px(x, end + 1 + dy, "h")
        for x in (10, 11):
            c.px(x, 9 + dy, "j")
        c.px(21, 11 + dy, "H")
    elif style == "mane":
        rows = {6: 5, 7: 6, 8: 7, 9: 7}
        for y in range(10, 20):
            rows[y] = 7
        rows.update({20: 7, 21: 6, 22: 6, 23: 5, 24: 4})
        for y, r in rows.items():
            c.sym(y + dy, r, "h")
        for y in range(10, 25, 3):
            c.span(y + dy, 9, 10, "H")
            c.span(y + dy, 13, 13, "H")
        for x, y in ((8, 18), (23, 18), (8, 21), (23, 21)):
            c.px(x, y + dy, "h")
    elif style == "ponytail":
        tail = {9: (20, 23), 10: (21, 24), 11: (22, 25), 12: (22, 25),
                13: (23, 26), 14: (23, 26), 15: (23, 26), 16: (24, 27),
                17: (24, 27), 18: (24, 27), 19: (24, 27), 20: (24, 27),
                21: (24, 27), 22: (24, 26), 23: (23, 26), 24: (23, 25),
                25: (23, 25), 26: (22, 25), 27: (22, 24), 28: (22, 24),
                29: (21, 23), 30: (21, 23), 31: (21, 22), 32: (21, 22),
                33: (22, 22)}
        for y, (x0, x1) in tail.items():
            c.span(y + dy, x0, x1, "h")
            c.px(x1, y + dy, "H")
        for y in (12, 16, 20, 24, 28, 31):
            c.px(23, y + dy, "H")
        c.px(22, 33 + dy, "H")
        for y in range(12, 31, 3):
            c.px(23, y + dy, "j")
    elif style in ("topknot", "bun"):
        for y, r in {19: 7, 20: 6, 21: 5}.items():
            c.sym(y + dy, r, "h")
    elif style == "bun":
        pass


def draw_hair(c: Canvas, ch: str, style: str, pose: dict) -> None:
    dy = pose.get("bob", 0)
    table = hair_tables(style, ch)
    paint_spans(c, table, "h", dy)

    # ---- shading --------------------------------------------------------
    ys = sorted(table)
    for y in ys:
        segs = table[y]
        lo = min(s[0] for s in segs)
        hi = max(s[1] for s in segs)
        c.px(lo, y + dy, "H")               # left rim falls dark...
        c.px(hi, y + dy, "H")               # ...and so does the right
    # the underside of every strand is in shadow
    for y in ys:
        nxt = table.get(y + 1, [])
        for (x0, x1) in table[y]:
            if not any(a <= x0 and b >= x1 for (a, b) in nxt):
                for x in range(x0, x1 + 1):
                    c.px(x, y + dy, "H")
    # rim light along the upper-left arc
    for x in (11, 12, 13, 14):
        top = None
        for y in ys:
            if any(a <= x <= b for (a, b) in table[y]):
                top = y
                break
        if top is not None:
            c.px(x, top + dy, "j")
    for x in (10, 11, 12):
        top = None
        for y in ys:
            if any(a <= x <= b for (a, b) in table[y]):
                top = y
                break
        if top is not None and top + 1 + dy < 48:
            c.px(x, top + 1 + dy, "h")

    # ---- style extras ---------------------------------------------------
    if style == "topknot":
        # the knot: a rounded bun tied with a band
        c.span(1 + dy, 15, 16, "h")
        c.span(2 + dy, 14, 17, "h")
        c.span(3 + dy, 14, 17, "h")
        c.px(17, 3 + dy, "H")
        c.px(15, 2 + dy, "j")
        c.span(4 + dy, 14, 17, "a")        # binding band
        c.px(14, 4 + dy, "y")
        c.px(17, 4 + dy, "A")
    elif style == "bun":
        # twin loops tied on the crown
        for cx in (11.0, 20.0):
            c.ellipse(cx, 4.0 + dy, 2.5, 2.2, "h")
        c.px(9, 3 + dy, "j")
        c.px(10, 2 + dy, "j")
        c.px(12, 5 + dy, "H")
        c.px(22, 3 + dy, "H")
        c.px(21, 5 + dy, "H")
        c.px(9, 6 + dy, "a")               # ties at the base of each loop
        c.px(10, 6 + dy, "A")
        c.px(22, 6 + dy, "a")
        c.px(21, 6 + dy, "A")
    elif style == "flow":
        for x in (10, 11):
            c.px(x, 6 + dy, "j")
        for y in range(13, 21):
            if y % 3 == 0:
                c.px(9, y + dy, "H")
        c.px(21, 12 + dy, "H")
    elif style == "mane":
        for x, y in ((7, 10), (24, 10), (7, 14), (24, 14)):
            c.px(x, y + dy, "h")
        c.px(11, 5 + dy, "j")
        c.px(12, 4 + dy, "j")
    elif style == "ponytail":
        c.px(21, 8 + dy, "a")              # tie
        c.px(22, 8 + dy, "A")
        c.px(20, 8 + dy, "H")
        c.px(11, 5 + dy, "j")


# --------------------------------------------------------------------------
# outfits
# --------------------------------------------------------------------------

OUTFITS = ["outer", "inner", "elder"]


def _sit_rows() -> dict[int, tuple[int, int]]:
    return {21: (10, 21), 22: (9, 22), 23: (9, 22), 24: (9, 22),
            25: (9, 22), 26: (9, 22), 27: (9, 22), 28: (9, 22),
            29: (8, 23), 30: (8, 23), 31: (7, 24), 32: (7, 24),
            33: (6, 25), 34: (6, 25), 35: (6, 25), 36: (6, 25)}


def _cast_rows() -> dict[int, tuple[int, int]]:
    return {21: (10, 21), 22: (9, 22), 23: (9, 22), 24: (9, 22),
            25: (9, 22), 26: (9, 22), 27: (9, 22), 28: (9, 22),
            29: (9, 22), 30: (8, 23), 31: (8, 23), 32: (8, 23),
            33: (8, 23), 34: (8, 23), 35: (7, 24), 36: (7, 24)}


def draw_outfit(c: Canvas, ch: str, style: str, pose: dict) -> None:
    b = BUILDS[ch]
    dy = pose.get("bob", 0)
    sit = pose.get("sit")
    cast = pose.get("arms") == "cast"

    rows = dict(b["robe"])
    if sit:
        rows = _sit_rows()
    elif cast:
        rows = _cast_rows()

    tx0, tx1 = b["torso"]
    cuff = min(b["cuff"], max(rows))
    if sit:
        cuff = 27
    sy = 25 if (sit or cast) else b["sash_y"]
    last = max(rows)
    hem = rows[last]
    top = min(rows)
    bu = (tx0 - 1, tx1 + 1)               # sleeve / torso boundary columns

    # ---- silhouette ------------------------------------------------------
    for y, (x0, x1) in rows.items():
        c.span(y + dy, x0, x1, "r")
    c.px(rows[top][0], top + dy, None)    # round the shoulders
    c.px(rows[top][1], top + dy, None)
    c.px(hem[0], last + dy, None)         # round the hem
    c.px(hem[1], last + dy, None)

    # ---- sleeves ---------------------------------------------------------
    for y in range(top + 1, cuff + 1):
        if y not in rows:
            continue
        x0, x1 = rows[y]
        yy = y + dy
        c.px(bu[0], yy, "o")              # the sleeve hangs beside the torso
        c.px(bu[1], yy, "o")
        c.px(bu[0] - 1, yy, "R")
        c.px(bu[1] + 1, yy, "R")
        c.px(x1, yy, "R")
        if y <= top + 5:
            c.px(x0, yy, "q")             # rim light down the lit side
        else:
            c.px(x0, yy, "r")
    # cuff: a darker band where the hand comes out
    if cuff in rows:
        x0, x1 = rows[cuff]
        for x in list(range(x0, bu[0])) + list(range(bu[1] + 1, x1 + 1)):
            c.px(x, cuff + dy, "R")
        for x in (x0, x0 + 1):
            c.px(x, cuff + dy, "q")

    # ---- torso -----------------------------------------------------------
    for y in range(top + 1, sy):
        if y in rows:
            c.px(rows[y][1], y + dy, "R")
            c.px(rows[y][1] - 1, y + dy, "R") if y > top + 3 else None

    # ---- collar: a V of under-robe, wrap crossing to the left ------------
    c.px(13, 21 + dy, "o")
    c.span(21 + dy, 14, 17, "q")
    c.px(18, 21 + dy, "o")
    c.px(14, 22 + dy, "o")
    c.span(22 + dy, 15, 16, "q")
    c.px(17, 22 + dy, "o")
    c.px(15, 23 + dy, "o")
    c.px(16, 23 + dy, "o")
    wrap = "a" if style != "outer" else "R"
    for i in range(3):
        y, x = 24 + i, 15 - i
        if y > last:
            break
        c.px(x, y + dy, "o")
        c.px(x + 1, y + dy, wrap)

    # ---- sash -------------------------------------------------------------
    if sy in rows:
        c.span(sy + dy, tx0 - 1, tx1 + 1, "a")
        c.span(sy + 1 + dy, tx0 - 1, tx1 + 1, "A")
        c.span(sy + dy, 15, 16, "y")
        c.px(tx0 - 1, sy + dy, "A")
        c.px(tx1 + 1, sy + dy, "A")
        c.px(tx0 - 1, sy + 1 + dy, "o")
        c.px(tx1 + 1, sy + 1 + dy, "o")
    tail = 2 if style == "outer" else 3
    for i in range(tail):
        y = sy + 2 + i
        if y > last:
            break
        c.px(15, y + dy, "a")
        c.px(16, y + dy, "A")
    c.px(15, sy + 2 + tail + dy, "A")
    c.px(16, sy + 2 + tail + dy, "a")
    if style == "inner":
        c.px(16, sy + 3 + tail + dy, "y")

    # ---- skirt: pleats + hem ---------------------------------------------
    for y in range(sy + 2, last + 1):
        if y not in rows:
            continue
        x0, x1 = rows[y]
        yy = y + dy
        c.px(x0, yy, "r")
        c.px(x0 + 1, yy, "R")
        c.px(x1, yy, "R")
        c.px(x1 - 1, yy, "R")
        if y >= sy + 2:
            for fx in (11, 20):
                if x0 < fx < x1:
                    c.px(fx, yy, "R")
    key = {"elder": "a", "inner": "q"}.get(style, "R")
    for x in range(hem[0] + 1, hem[1]):
        if c.p.get((x, last + dy)) in ("r", "R", "q"):
            c.px(x, last + dy, key)
    c.px(hem[0] + 1, last - 1 + dy, key)
    c.px(hem[1] - 1, last - 1 + dy, key)

    if sit:
        # crossed legs: a soft fold across the pooled robe
        for y in (33, 34):
            if y in rows:
                x0, x1 = rows[y]
                for x in range(x0 + 3, x1 - 2):
                    if c.p.get((x, y + dy)) == "r":
                        c.px(x, y + dy, "R")
        for x in range(rows[32][0] + 1, rows[32][1]):
            if c.p.get((x, 32 + dy)) == "r":
                c.px(x, 32 + dy, "q")

    # ---- elder: dark mantle over the shoulders ---------------------------
    if style == "elder":
        for y, r in {20: 6, 21: 7, 22: 7, 23: 7, 24: 6, 25: 5}.items():
            if y >= top:
                c.sym(y + dy, r, "R")
        for x, y in ((8, 22), (8, 23), (23, 22), (23, 23)):
            c.px(x, y + dy, "a")
        c.sym(25 + dy, 5, "o")
        c.sym(21 + dy, 7, "r")
        c.sym(22 + dy, 7, "r")
        c.sym(23 + dy, 7, "r")
        c.px(16, 21 + dy, "R")


# --------------------------------------------------------------------------
# equipment
# --------------------------------------------------------------------------

EQUIP_BACK = ["sword_back"]
EQUIP_FRONT = ["sword_waist", "fan", "gourd", "pendant", "hairpin"]
EQUIP_EXTRA = ["flying_sword", "aura"]
EQUIP = EQUIP_BACK + EQUIP_FRONT + EQUIP_EXTRA


def draw_equip(c: Canvas, ch: str, name: str, pose: dict) -> None:
    dy = pose.get("bob", 0)

    if name == "sword_back":
        # scabbard slung across the back: hilt above the right shoulder,
        # tip clear of the left hip
        for i in range(34):
            x = 23 - i * 0.62
            y = 3 + i * 0.92
            c.px(int(round(x)), int(round(y)), "U")
            c.px(int(round(x)) - 1, int(round(y)), "u")
        c.px(2, 34, "a")
        c.px(3, 34, "A")
        c.px(3, 33, "a")
        # grip + guard above the shoulder
        c.line(22, 4, 26, 1, "a")
        c.line(23, 4, 27, 1, "A")
        c.line(21, 5, 25, 2, "u")
        c.px(27, 1, "y")
        c.px(20, 6, "a")
        c.px(21, 6, "A")
    elif name == "sword_waist":
        for y in range(30, 39):
            c.px(24, y, "M")
            c.px(25, y, "m")
        c.px(24, 30, "a")
        c.px(25, 30, "A")
        c.px(24, 39, "a")
        c.px(23, 29, "a")
        c.px(26, 29, "a")
        for y in range(25, 30):
            c.px(24, y, "u")
            c.px(25, y, "U")
        c.px(24, 24, "a")
        c.px(25, 24, "y")
        c.px(23, 27, "A")
        c.px(26, 27, "a")
    elif name == "flying_sword":
        for x in range(5, 27):
            c.px(x, 45, "n")
        for x in range(7, 25):
            c.px(x, 46, "M")
        for x in range(4, 8):
            c.px(x, 46, "n")
        c.px(3, 45, "G")
        c.px(4, 46, "n")
        c.px(27, 45, "a")
        c.px(28, 45, "G")
        c.px(28, 46, "A")
        c.px(9, 46, "G")
        c.px(18, 46, "G")
        for x in range(10, 22, 3):
            c.px(x, 47, "G")
    elif name == "fan":
        cx, cy = 23.5, 30
        lo, hi = -2.45, -0.7
        steps = 36
        for i in range(steps + 1):
            ang = lo + (hi - lo) * i / steps
            panel = "q" if (int((ang - lo) * 7) % 2 == 0) else "y"
            for r in range(2, 7):
                x = cx + math.cos(ang) * r
                y = cy + math.sin(ang) * r
                c.px(int(round(x)), int(round(y)), panel if r < 6 else "a")
        for i in range(4):
            ang = lo + (hi - lo) * i / 3
            for r in range(2, 7):
                x = cx + math.cos(ang) * r
                y = cy + math.sin(ang) * r
                c.px(int(round(x)), int(round(y)), "A")
        c.px(cx, cy, "A")
        c.px(cx, cy - 1, "a")
    elif name == "gourd":
        c.ellipse(8.5, 31.0, 2.6, 2.8, "u")
        c.ellipse(9.0, 27.0, 1.6, 1.9, "u")
        c.px(7, 30, "V")
        c.px(7, 31, "V")
        c.px(8, 29, "V")
        c.px(9, 33, "U")
        c.px(9, 24, "A")
        c.px(10, 24, "a")
        c.px(10, 25, "a")
        c.px(11, 26, "A")
    elif name == "pendant":
        c.line(13, 19, 16, 24, "a")
        c.line(18, 19, 16, 24, "A")
        c.px(15, 25, "y")
        c.px(16, 25, "y")
        c.px(15, 26, "y")
        c.px(16, 26, "a")
        c.px(17, 26, "A")
        c.px(16, 27, "a")
    elif name == "hairpin":
        c.span(4 + dy, 11, 20, "m")
        for x in range(11, 20, 3):
            c.px(x, 4 + dy, "n")
        c.px(21, 4 + dy, "y")
        c.px(21, 3 + dy, "V")
        c.px(21, 5 + dy, "U")
        c.px(10, 4 + dy, "M")
    elif name == "aura":
        for y in range(2, 46):
            for x in range(1, 31):
                d = math.hypot((x - 15.5) / 11.5, (y - 24) / 19.5)
                if 0.92 <= d < 1.0:
                    c.px(x, y, "G")
                elif 0.99 <= d < 1.06 and (x + y) % 3 != 0:
                    c.px(x, y, "G")


# --------------------------------------------------------------------------
# shadow
# --------------------------------------------------------------------------

def draw_shadow(c: Canvas, pose: dict) -> None:
    sit = bool(pose.get("sit"))
    rx = 10 if sit else 8
    for y in ((40, 41) if sit else (44, 45)):
        for x in range(int(16 - rx), int(15 + rx) + 1):
            edge = abs(x - 15.5) / rx
            if y == 45 and edge > 0.55:
                continue
            c.px(x, y, "z")
