"""art.py - the layer painters for the xianxia character set.

Frame 32 x 48, mirrored around x = 15.5.  Male layout:

    y 1..4    top-knot / buns / hair pin
    y 5..8    hair cap
    y 6..18   head (14 wide)
    y 8..13   fringe
    y 9..10   brows
    y 12..15  eyes
    y 16      nose
    y 17      mouth
    y 19..20  neck
    y 21..27  torso + sleeves
    y 26..27  sash
    y 28..34  skirt
    y 35..36  ankles
    y 37..42  boots
    y 43..44  ground shadow

Painters fill a Canvas of material keys; build.py turns each (layer, variant)
into a strip of frames and the manifest stacks the strips in z order, so hair,
robe and weapons are independent, swappable layers.

Key light is upper left: light keys (l/j/q/n/v/y) sit on the top-left of a
shape, shade keys (S/H/R/M/B/U) on the bottom-right.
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


def sym_table(left: dict[int, int]) -> dict[int, int]:
    t = dict(left)
    for x, v in left.items():
        t[31 - x] = v
    return t


# --------------------------------------------------------------------------
# builds - the anatomy of the two characters
# --------------------------------------------------------------------------

MALE = {
    "id": "male",
    "head": {6: 3, 7: 4, 8: 6, 9: 7, 10: 7, 11: 7, 12: 7, 13: 7, 14: 7,
             15: 7, 16: 6, 17: 4, 18: 2},
    "neck": (15, 16, 19, 20),
    "face": {"brow": 11, "eye": 13, "nose": 16, "mouth": 17},
    "sleeve": 7,
    "arm_line": 10,
    "hand": (7, 9, 30, 32),
    "sash_y": 28,
    "robe": {21: (10, 21), 22: (8, 23), 23: (7, 24), 24: (7, 24),
             25: (7, 24), 26: (7, 24), 27: (7, 24), 28: (7, 24),
             29: (8, 23), 30: (9, 22), 31: (9, 22), 32: (8, 23),
             33: (8, 23), 34: (8, 23), 35: (8, 23), 36: (8, 23)},
    "ankle": {37: (13, 14), 38: (13, 14)},
    "boots": {39: (12, 14), 40: (11, 14), 41: (11, 14), 42: (11, 14)},
    "lash": 0,
}

FEMALE = {
    "id": "female",
    "head": {6: 3, 7: 4, 8: 6, 9: 7, 10: 7, 11: 7, 12: 7, 13: 7, 14: 7,
             15: 7, 16: 6, 17: 4, 18: 2},
    "neck": (15, 16, 19, 20),
    "face": {"brow": 11, "eye": 13, "nose": 16, "mouth": 17},
    "sleeve": 8,
    "arm_line": 11,
    "hand": (8, 10, 29, 31),
    "sash_y": 27,
    "robe": {21: (10, 21), 22: (9, 22), 23: (8, 23), 24: (8, 23),
             25: (8, 23), 26: (8, 23), 27: (8, 23), 28: (9, 22),
             29: (9, 22), 30: (8, 23), 31: (8, 23), 32: (7, 24),
             33: (7, 24), 34: (6, 25), 35: (6, 25), 36: (6, 25)},
    "ankle": {37: (13, 14), 38: (13, 14)},
    "boots": {39: (12, 14), 40: (11, 14), 41: (11, 14), 42: (11, 14)},
    "lash": 1,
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
# hair tables
# --------------------------------------------------------------------------

HAIR_STYLES = ["topknot", "flow", "bun", "mane", "ponytail"]

# fringe bottom row per column, left half only (mirrored).  x8/x9 are the
# side locks that frame the face, x15 is the centre part.
_FRINGE = {
    "topknot":  {8: 15, 9: 12, 10: 9, 11: 8, 12: 7, 13: 8, 14: 7, 15: 9},
    "flow":     {8: 21, 9: 14, 10: 10, 11: 9, 12: 8, 13: 9, 14: 8, 15: 10},
    "bun":      {8: 14, 9: 12, 10: 10, 11: 8, 12: 7, 13: 8, 14: 7, 15: 9},
    "mane":     {8: 17, 9: 14, 10: 11, 11: 9, 12: 8, 13: 10, 14: 8, 15: 10},
    "ponytail": {8: 12, 9: 11, 10: 8, 11: 7, 12: 6, 13: 7, 14: 6, 15: 8},
}


def hair_tables(style: str, ch: str) -> tuple[dict[int, int], dict[int, int]]:
    head = BUILDS[ch]["head"]
    top: dict[int, int] = {}
    for x in range(8, 24):
        for y in sorted(head):
            if 16 - head[y] <= x <= 15 + head[y]:
                top[x] = max(0, y - 2)
                break
    fringe = sym_table(dict(_FRINGE[style]))
    if ch == "female":
        for x in (8, 9, 22, 23):
            fringe[x] += 2
        if style == "flow":
            fringe[8] += 2
            fringe[23] += 2
    return top, fringe


# --------------------------------------------------------------------------
# body
# --------------------------------------------------------------------------

def draw_body(c: Canvas, front: Canvas, ch: dict, pose: dict) -> None:
    b = BUILDS[ch]
    dy = pose.get("bob", 0)
    sit = pose.get("sit")
    cast = pose.get("arms") == "cast"

    # ---- head ----------------------------------------------------------
    for y, r in b["head"].items():
        c.sym(y + dy, r, "s")
    for y in (16, 17):
        r = b["head"][y]
        c.px(15 + r, y + dy, "S")
        c.px(14 + r, y + dy, "S")
    for x in range(12, 20):
        c.px(x, 18 + dy, "S")
    c.px(9, 9 + dy, "l")
    c.px(9, 10 + dy, "l")
    c.px(10, 8 + dy, "l")

    # ---- neck (in the chin's shadow) ------------------------------------
    nx0, nx1, ny0, ny1 = b["neck"]
    for y in range(ny0, ny1 + 1):
        c.span(y + dy, nx0, nx1, "S")
        c.px(nx1, y + dy, "s")

    # ---- legs, ankles, boots -------------------------------------------
    if not sit:
        offs = {0: (-1, 1), 1: (0, 0), 2: (1, -1), 3: (0, 0)}.get(
            pose.get("leg"), (0, 0))
        lifts = {0: (0, 0), 1: (0, -1), 2: (0, 0), 3: (-1, 0)}.get(
            pose.get("leg"), (0, 0))
        for i in (0, 1):
            ox, oy = offs[i], lifts[i]

            def col(x, y, key, i=i, ox=ox):
                # i == 0 draws the character's right leg, i == 1 mirrors it
                if i == 0:
                    c.px(x + ox, y, key)
                else:
                    c.px(31 - x - ox, y, key)

            for y, (x0, x1) in b["ankle"].items():
                col(x0, y + oy, "s")
                col(x1, y + oy, "S")
            rows = sorted(b["boots"])
            for y in rows:
                x0, x1 = b["boots"][y]
                if oy and y <= rows[1]:
                    continue          # the lifted foot leaves the ground
                yy = y + (oy if y in rows[:3] else 0)
                for x in range(x0, x1 + 1):
                    key = "b"
                    if y == rows[-1]:
                        key = "B"
                    elif y == rows[0]:
                        key = "v"
                    col(x, yy, key)
                col(x1, yy, "B")

    # ---- arms -----------------------------------------------------------
    sl = b["sleeve"]
    hx0, hx1, hy0, hy1 = b["hand"]
    if sit:
        # palms stacked in the lap (dhyana mudra), over the robe -> front layer
        for x in range(12, 20):
            front.px(x, 33, "S")
        for x in range(13, 19):
            front.px(x, 32, "s")
        for x in range(14, 18):
            front.px(x, 31, "l")
        front.px(13, 32, "s")
        front.px(18, 32, "s")
        front.px(15, 31, "W")
        front.px(16, 31, "W")
        front.outline()
        front._outlined = True
    elif cast:
        # arms bent, palms turned up in front of the chest, gathering qi
        for y in range(22 + dy, 27 + dy):
            c.px(sl + 1, y, "s")
            c.px(sl + 2, y, "S")
            c.px(31 - sl - 1, y, "s")
            c.px(31 - sl - 2, y, "S")
        # forearms rising inward from the elbow to the wrist
        for i in range(4):
            c.px(9 - i, 26 - i + dy, "s")
            c.px(10 - i, 26 - i + dy, "S")
            c.px(22 + i, 26 - i + dy, "s")
            c.px(21 + i, 26 - i + dy, "S")
        # palms up, drawn over the cuffs
        for x in range(13, 15):
            front.px(x, 26 + dy, "l")
            front.px(x, 27 + dy, "s")
            front.px(31 - x, 26 + dy, "l")
            front.px(31 - x, 27 + dy, "s")
        front.px(14, 27 + dy, "S")
        front.px(17, 27 + dy, "S")
        front.outline()
        front._outlined = True
        if pose.get("orb"):
            r = 1 + pose["orb"]
            for y in range(24 + dy - r, 30 + dy + r):
                for x in range(int(14 - r), int(17 + r) + 1):
                    d = math.hypot(x - 15.5, y - (26.5 + dy))
                    if d <= r - 0.6:
                        front.px(x, y, "g")
                    elif d <= r + 0.3:
                        front.px(x, y, "G")

    else:
        for y in range(21 + dy, hy0 + dy):
            c.px(sl + 1, y, "s")
            c.px(sl + 2, y, "S")
            c.px(31 - sl - 1, y, "s")
            c.px(31 - sl - 2, y, "S")
        # hands hang in front of the robe, so they are painted on the front layer
        for y in range(hy0 + dy, hy1 + dy + 1):
            for x in (hx0, hx1):
                front.px(x, y, "l" if y == hy0 + dy else "s")
                front.px(31 - x, y, "l" if y == hy0 + dy else "s")
            front.px(hx1, y, "S")
            front.px(31 - hx1, y, "S")
        front.outline()
        front._outlined = True


# --------------------------------------------------------------------------
# face
# --------------------------------------------------------------------------

EXPRESSIONS = ["calm", "serene", "fierce"]


def _eye(c: Canvas, x0: int, y: int, *, female: bool, fierce: bool,
         serene: bool) -> None:
    xs = [x0, x0 + 1, x0 + 2, x0 + 3]
    if serene:
        c.px(xs[0], y + 2, "p")
        c.px(xs[1], y + 3, "p")
        c.px(xs[2], y + 3, "p")
        c.px(xs[3], y + 2, "p")
        if female:
            c.px(xs[3], y + 1, "p")
        return
    for x in xs:
        c.px(x, y, "p")                 # upper lash
    if fierce:
        c.px(xs[0], y - 1, "p")
    for i, x in enumerate(xs):
        if i == 3:
            c.px(x, y + 1, "p")         # outer corner
            c.px(x, y + 2, "p")
            continue
        c.px(x, y + 1, "e")
        c.px(x, y + 2, "e")
    c.px(xs[1], y + 1, "W")             # highlight, upper left of the iris
    if fierce:
        c.px(xs[1], y + 2, "p")
        c.px(xs[2], y + 2, "p")
    c.px(xs[1], y + 3, "S")
    c.px(xs[2], y + 3, "S")
    if female:
        c.px(xs[3], y - 1, "p")


def draw_face(c: Canvas, ch: dict, pose: dict, expr: str) -> None:
    b = BUILDS[ch]
    dy = pose.get("bob", 0)
    female = ch == "female"
    serene = expr == "serene" or pose.get("sit")
    fierce = expr == "fierce"
    eye_y = b["face"]["eye"] + dy
    brow_y = b["face"]["brow"] + dy

    _eye(c, 11, eye_y, female=female, fierce=fierce, serene=serene)
    _eye(c, 17, eye_y, female=female, fierce=fierce, serene=serene)

    if not serene:
        shift = 1 if fierce else 0
        for i, x in enumerate((10, 11, 12, 13)):
            c.px(x, brow_y + (shift if (fierce and i >= 2) else 0),
                 "H" if fierce else "h")
        for i, x in enumerate((21, 20, 19, 18)):
            c.px(x, brow_y + (shift if (fierce and i >= 2) else 0),
                 "H" if fierce else "h")

    c.px(15, b["face"]["nose"] + dy, "S")
    my = b["face"]["mouth"] + dy
    if fierce:
        c.span(my, 15, 16, "p")
    elif female:
        c.px(15, my, "k")
        c.px(16, my, "k")
    else:
        c.px(15, my, "S")
        c.px(16, my, "k")

    if female:
        c.px(10, 15 + dy, "k")
        c.px(21, 15 + dy, "k")


# --------------------------------------------------------------------------
# hair
# --------------------------------------------------------------------------

def draw_hair_back(c: Canvas, ch: dict, style: str, pose: dict) -> None:
    dy = pose.get("bob", 0)

    if style == "flow":
        end = 36 if ch == "female" else 33
        rows = {8: 6, 9: 7, 10: 8}
        for y in range(11, 26):
            rows[y] = 8
        for y in range(26, 30):
            rows[y] = 7
        y = 30
        while y <= end:
            rows[y] = max(3, 7 - (y - 30))
            y += 1
        for y, r in rows.items():
            c.sym(y + dy, r, "h")
        for y in range(11, end):
            if y % 3 == 0:
                mpx(c, 16 - 8, y + dy, "H")
            if y % 4 == 2:
                mpx(c, 16 - 5, y + dy, "H")
        for x in range(9, 23):
            if x % 3 == 0:
                c.px(x, end + 1 + dy, "h")
        for x in (11, 12):
            c.px(x, 10 + dy, "j")
    elif style == "mane":
        rows = {8: 6, 9: 7, 10: 8}
        for y in range(11, 20):
            rows[y] = 8
        rows.update({20: 8, 21: 7, 22: 6, 23: 5, 24: 3})
        for y, r in rows.items():
            c.sym(y + dy, r, "h")
        for y in range(11, 25, 3):
            mpx(c, 16 - 8, y + dy, "H")
            mpx(c, 16 - 4, y + dy, "H")
        for x, y in ((6, 19), (25, 19), (7, 22), (24, 22)):
            c.px(x, y + dy, "h")
    elif style == "ponytail":
        for i in range(20):
            y = 8 + i + dy
            x = 22 + int(i * 0.30)
            c.px(x, y, "h")
            c.px(x + 1, y, "h")
            c.px(x + 2, y, "H" if i % 3 == 0 else "h")
        for i in range(12):
            y = 27 + i + dy
            x = 26 - int(i * 0.4)
            c.px(x, y, "h")
            c.px(x + 1, y, "H" if i % 3 else "h")
        c.px(22, 9 + dy, "a")
        c.px(23, 9 + dy, "A")
    elif style in ("topknot", "bun"):
        for y, r in {19: 8, 20: 7, 21: 5}.items():
            c.sym(y + dy, r, "h")


def draw_hair(c: Canvas, ch: dict, style: str, pose: dict) -> None:
    dy = pose.get("bob", 0)
    top, fringe = hair_tables(style, ch)
    cols = sorted(fringe)

    for x in cols:
        if x not in top:
            continue
        for y in range(top[x], fringe[x] + 1):
            c.px(x, y + dy, "h")

    # ---- shading --------------------------------------------------------
    for x in cols:
        if x not in top:
            continue
        f = fringe[x]
        c.px(x, f + dy, "H")                       # shadow along the fringe
        if x <= 9 or x >= 22:
            c.px(x, f - 1 + dy, "H")
        if top[x] <= 7 and 10 <= x <= 16:
            c.px(x, top[x] + dy, "j")              # rim light, upper left
        if x >= 22:
            for y in range(top[x] + 1 + dy, f + dy):
                c.px(x, y, "H")
    for x in (12, 13):
        c.px(x, top[x] + 1 + dy, "j")
    # a few loose strands that break the fringe edge
    for x, extra in ((10, 1), (13, 1), (18, 1), (21, 1)):
        if x in fringe:
            f = fringe[x]
            for k in range(1, extra + 1):
                c.px(x, f + k + dy, "h")
            c.px(x, f + extra + 1 + dy, "H")

    # ---- style extras ---------------------------------------------------
    if style == "topknot":
        c.ellipse(15.5, 2.4 + dy, 2.5, 1.9, "h")
        c.px(14, 1 + dy, "j")
        c.px(15, 1 + dy, "j")
        c.px(17, 2 + dy, "H")
        c.span(4 + dy, 13, 18, "a")
        c.px(13, 4 + dy, "A")
        c.px(18, 4 + dy, "A")
        c.px(12, 3 + dy, "h")
        c.px(11, 5 + dy, "h")
    elif style == "bun":
        c.ellipse(12.0, 3.5 + dy, 2.3, 1.8, "h")
        c.ellipse(19.0, 3.5 + dy, 2.3, 1.8, "h")
        c.px(11, 2 + dy, "j")
        c.px(18, 2 + dy, "j")
        c.px(13, 5 + dy, "A")
        c.px(18, 5 + dy, "A")
        c.px(14, 4 + dy, "a")
        c.px(17, 4 + dy, "a")
    elif style == "flow":
        for x in (11, 12):
            c.px(x, 5 + dy, "j")
        for y in range(16, fringe[8]):
            if y % 3 == 0:
                c.px(8, y + dy, "H")
        c.px(21, 11 + dy, "H")
    elif style == "mane":
        for x, y in ((7, 11), (24, 11), (7, 15), (24, 15)):
            c.px(x, y + dy, "h")
        c.px(10, 5 + dy, "j")
    elif style == "ponytail":
        c.px(21, 8 + dy, "H")
        c.px(20, 7 + dy, "j")


# --------------------------------------------------------------------------
# outfits
# --------------------------------------------------------------------------

OUTFITS = ["outer", "inner", "elder"]


def draw_outfit(c: Canvas, ch: dict, style: str, pose: dict) -> None:
    b = BUILDS[ch]
    dy = pose.get("bob", 0)
    sit = pose.get("sit")
    cast = pose.get("arms") == "cast"

    rows = dict(b["robe"])
    if sit:
        rows = {21: (10, 21), 22: (9, 22), 23: (9, 22), 24: (9, 22),
                25: (9, 22), 26: (9, 22), 27: (10, 21), 28: (9, 22),
                29: (8, 23), 30: (7, 24), 31: (6, 25), 32: (6, 25),
                33: (5, 26), 34: (5, 26), 35: (5, 26), 36: (5, 26)}
    elif cast:
        rows = {21: (10, 21), 22: (9, 22), 23: (9, 22), 24: (9, 22),
                25: (9, 22), 26: (10, 21), 27: (10, 21), 28: (9, 22),
                29: (9, 22), 30: (8, 23), 31: (8, 23), 32: (8, 23),
                33: (8, 23), 34: (8, 23), 35: (8, 23), 36: (8, 23)}

    last = max(rows)
    sy = b["sash_y"]
    al = b["arm_line"]
    arm_end = b["hand"][2] - 1 if not (sit or cast) else sy

    # ---- silhouette -----------------------------------------------------
    for y, (x0, x1) in rows.items():
        c.span(y + dy, x0, x1, "r")

    # rounded shoulder caps
    for x in (rows[min(rows)][0], rows[min(rows)][1]):
        c.px(x, min(rows) + dy, None)

    # ---- shading --------------------------------------------------------
    for y, (x0, x1) in rows.items():
        yy = y + dy
        if y >= 21:
            c.px(x0, yy, "R")
            c.px(x1, yy, "R")
        # internal outline: the sleeve reads as a limb against the body
        if 23 <= y <= arm_end:
            c.px(al, yy, "o")
            c.px(31 - al, yy, "o")
        elif 22 <= y <= arm_end:
            c.px(al, yy, "R")
            c.px(31 - al, yy, "R")
        # fold lines on the skirt
        if y > sy + 1:
            for x in (x0 + 2, x1 - 2):
                if x0 + 2 < 16 or x1 - 2 > 15:
                    c.px(x, yy, "R")
    # highlight across the shoulders
    for x in range(rows[min(rows)][0] + 3, 13):
        c.px(x, min(rows) + dy, "q")

    # sleeve hems: a soft shadow line under the sleeves
    if not (sit or cast):
        for x in list(range(b["sleeve"], b["sleeve"] + 3)):
            c.px(x, arm_end + 1 + dy, "q")
            c.px(31 - x, arm_end + 1 + dy, "q")
    if cast:
        # wide sleeve draping from the elbow towards the ground
        slx = b["sleeve"]
        for i in range(6):
            y = 24 + i + dy
            for x in range(slx - 1, slx + 3):
                c.px(x, y, "r")
                c.px(31 - x, y, "r")
            c.px(slx - 1, y, "R")
            c.px(31 - slx + 1, y, "R")
            c.px(slx + 2, y, "R")
            c.px(31 - slx - 2, y, "R")
        for x in range(slx - 1, slx + 3):
            c.px(x, 29 + dy, "q")
            c.px(31 - x, 29 + dy, "q")

    # ---- collar: crossing wrap -----------------------------------------
    cy0 = min(rows)
    # under-robe V
    for y in range(cy0, cy0 + 5):
        half = max(0.0, 2.4 - (y - cy0) * 0.55)
        if half < 0.5:
            continue
        yy = y + dy
        xa, xb = int(round(15.5 - half)), int(round(15.5 + half))
        c.span(yy, xa, xb, "q")
        c.px(xa - 1, yy, "R")
        c.px(xb + 1, yy, "R")
    # the right lapel crossing over to the left hip
    n = sy + 2 - cy0
    for i in range(n):
        y = cy0 + i
        x = int(round(19 - i * (7.0 / max(1, n - 1))))
        yy = y + dy
        if c.p.get((x, yy)) is None:
            continue
        c.px(x, yy, "q")
        c.px(x - 1, yy, "R")
        if style != "outer":
            c.px(x + 1, yy, "a")

    # ---- sash -----------------------------------------------------------
    x0, x1 = rows[sy]
    c.span(sy + dy, x0, x1, "a")
    c.span(sy + 1 + dy, x0, x1, "A")
    for x in range(14, 18):
        c.px(x, sy + dy, "y")

    if style == "inner":
        for i, y in enumerate((sy + 2, sy + 3, sy + 4)):
            c.px(17, y + dy, "a" if i % 2 == 0 else "A")
        c.px(17, sy + 5 + dy, "y")
        c.px(16, sy + 2 + dy, "y")
    elif style == "elder":
        # shoulder mantle
        for y, r in {20: 6, 21: 7, 22: 7, 23: 6, 24: 5}.items():
            c.sym(y + dy, r, "q")
        for y in (22, 23):
            c.px(16 - 7, y + dy, "R")
            c.px(15 + 7, y + dy, "R")
        c.sym(24 + dy, 5, "R")
        c.sym(20 + dy, 6, "a")
        for x in range(rows[last][0] + 2, rows[last][1] - 1, 3):
            c.px(x, last + dy, "a")

    # ---- hem ------------------------------------------------------------
    if style != "elder":
        key = "a" if style == "inner" else "q"
        hx0, hx1 = rows[last]
        for x in range(hx0 + 1, hx1):
            if c.p.get((x, last + dy)) == "r":
                c.px(x, last + dy, key)


# --------------------------------------------------------------------------
# equipment
# --------------------------------------------------------------------------

EQUIP_BACK = ["sword_back"]
EQUIP_FRONT = ["sword_waist", "fan", "gourd", "pendant", "hairpin"]
EQUIP_EXTRA = ["flying_sword", "aura"]
EQUIP = EQUIP_BACK + EQUIP_FRONT + EQUIP_EXTRA


def draw_equip(c: Canvas, ch: dict, name: str, pose: dict) -> None:
    b = BUILDS[ch]
    dy = pose.get("bob", 0)
    sit = pose.get("sit")
    hand_x = 31 - b["hand"][0]          # screen-right hand column

    if name == "sword_back":
        # great sword slung across the back: only the two ends clear the body
        for i in range(34):
            x = 20 - i * 0.5
            y = 8 + i * 0.85
            c.px(int(round(x)), int(round(y)), "U")
            c.px(int(round(x)) + 1, int(round(y)), "u")
            c.px(int(round(x)) + 2, int(round(y)), "U")
        c.px(4, 35, "a")
        c.px(5, 35, "A")
        c.px(1, 37, "a")
        # grip, guard, pommel above the right shoulder
        c.line(20, 8, 25, 1, "m")
        c.line(21, 8, 26, 1, "M")
        c.line(18, 9, 23, 3, "a")
        c.line(19, 8, 24, 2, "A")
        c.px(26, 0, "a")
        c.px(25, 0, "y")
    elif name == "sword_waist":
        # jian hanging at the character's left hip, hilt up
        for y in range(28, 39):
            c.px(25, y, "M")
            c.px(26, y, "m")
            c.px(27, y, "M")
        c.px(25, 28, "a")
        c.px(26, 28, "y")
        c.px(27, 28, "A")
        c.px(25, 37, "a")
        c.px(26, 37, "A")
        c.px(27, 38, "a")
        for y in range(22, 28):         # grip
            c.px(25, y, "u")
            c.px(26, y, "U")
            c.px(27, y, "u")
        c.px(25, 21, "a")               # pommel
        c.px(26, 21, "y")
        c.px(24, 24, "A")               # guard
        c.px(28, 24, "a")
        c.line(22, 27, 24, 27, "A")     # belt strap
    elif name == "flying_sword":
        # spirit blade hovering under the feet, point to the left
        for x in range(2, 30):
            c.px(x, 44, "G")
        for x in range(5, 28):
            c.px(x, 45, "n")
        for x in range(6, 27):
            c.px(x, 46, "M")
        for x in range(2, 5):
            c.px(x, 45, "n")            # point tapering to the left
        c.px(1, 45, "n")
        c.px(29, 45, "a")               # pommel
        c.px(30, 44, "G")
        for x in range(8, 24, 4):
            c.px(x, 47, "G")
    elif name == "fan":
        # opened folding fan, held out to the character's left
        cx, cy = hand_x, b["hand"][2] + 1
        cx, cy = 23, 30
        lo, hi = -2.55, -0.6            # radians, sweeping up and out
        steps = 42
        for i in range(steps + 1):
            ang = lo + (hi - lo) * i / steps
            for r in range(2, 9):
                x = cx + math.cos(ang) * r * 1.0
                y = cy + math.sin(ang) * r * 1.0
                panel = "q" if (int((ang - lo) * 8) % 2 == 0) else "y"
                c.px(int(round(x)), int(round(y)), panel if r < 7 else "a")
        # ribs
        for i in range(0, 5):
            ang = lo + (hi - lo) * i / 4
            for r in range(2, 9):
                x = cx + math.cos(ang) * r
                y = cy + math.sin(ang) * r
                c.px(int(round(x)), int(round(y)), "A")
        c.px(cx, cy, "A")
        c.px(cx, cy - 1, "a")
    elif name == "gourd":
        # wine gourd hanging from the sash, with a red cord
        c.ellipse(8.5, 32.0, 2.8, 3.0, "u")
        c.ellipse(9.0, 27.8, 1.7, 2.0, "u")
        c.px(7, 31, "V")
        c.px(7, 32, "V")
        c.px(8, 30, "V")
        c.px(9, 34, "U")
        c.px(10, 34, "U")
        c.px(9, 25, "A")                # cork
        c.px(10, 25, "a")
        c.px(10, 26, "a")
        c.px(11, 27, "A")
    elif name == "pendant":
        # jade pendant on a silk cord
        c.line(13, 20, 16, 24, "a")
        c.line(18, 20, 16, 24, "A")
        c.px(15, 25, "y")
        c.px(16, 25, "y")
        c.px(16, 26, "a")
        c.px(15, 26, "y")
        c.px(17, 26, "A")
        c.px(16, 27, "a")
        c.px(16, 28, "A")
    elif name == "hairpin":
        # jade pin through the crown
        c.span(3 + dy, 10, 21, "m")
        for x in range(11, 21, 3):
            c.px(x, 3 + dy, "n")
        c.px(22, 3 + dy, "y")
        c.px(22, 2 + dy, "V")
        c.px(22, 4 + dy, "U")
        c.px(9, 3 + dy, "M")
    elif name == "aura":
        # slow drifting spirit haze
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
    rx = 8 if not pose.get("sit") else 10
    for y in (43, 44):
        for x in range(int(16 - rx), int(15 + rx) + 1):
            edge = abs(x - 15.5) / rx
            if y == 44 and edge > 0.55:
                continue
            c.px(x, y, "z")
