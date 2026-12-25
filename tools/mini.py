"""Bộ vẽ nhân vật cỡ nhỏ 20x30 (một nửa khung 40x60 cũ).

Vẽ thẳng ở cỡ nhỏ nên giữ được mắt, tóc, khố/váy; dùng chung bảng màu trong
`tools/styles.py` nên mọi ngoại trang vẫn đổi màu đúng.

    im = render_mini(style, dir=0, mode='walk', phase=0)
"""
from PIL import Image, ImageDraw

from spritelib import hexc, shade, light, deep, mix, outline_pass

W, H = 20, 30
CX = 10

HEAD = 1        # đỉnh tóc
FACE = 4        # mép tóc / trán
CHIN = 10
NECK = 11
SH = 12         # vai
WAIST = 16
HIP = 18
KNEE = 22
FOOT = 27       # hàng bàn chân


class Mini:
    def __init__(self):
        self.im = Image.new('RGBA', (W, H), (0, 0, 0, 0))
        self.d = ImageDraw.Draw(self.im)

    def px(self, x, y, c):
        if 0 <= x < W and 0 <= y < H:
            self.im.putpixel((int(x), int(y)), c)

    def hr(self, x0, x1, y, c):
        if x1 < x0:
            x0, x1 = x1, x0
        self.d.rectangle([x0, y, x1, y], fill=c)

    def vr(self, x, y0, y1, c):
        if y1 < y0:
            y0, y1 = y1, y0
        self.d.rectangle([x, y0, x, y1], fill=c)

    def box(self, x0, y0, x1, y1, c):
        if x1 < x0:
            x0, x1 = x1, x0
        if y1 < y0:
            y0, y1 = y1, y0
        self.d.rectangle([x0, y0, x1, y1], fill=c)


# ---------------------------------------------------------------------------
#  Đầu
# ---------------------------------------------------------------------------

def head(cv, st, d, bob=0):
    skin = st['skin']
    sd = shade(skin, .82)
    hair = st['hair']
    hd = shade(hair, .72)
    hl = light(hair, .22)
    eye = st.get('eye', deep(skin))
    lip = st.get('lip', shade(skin, .6))
    style = st.get('hair_style', 'tie')
    top, fy, chin, neck = HEAD + bob, FACE + bob, CHIN + bob, NECK + bob

    if d == 1:                                    # nhìn sau lưng
        cv.box(6, top + 1, 13, chin - 1, hair)
        cv.hr(7, 12, top + 1, hl)
        cv.vr(9, top + 2, chin - 2, hd)
        cv.px(12, top + 3, hd)
        cv.box(6, chin - 1, 13, chin, hair)
        if style == 'bun':
            cv.box(8, top - 1, 11, top, hair)
            cv.hr(9, 10, top - 1, hl)
        if style in ('long', 'wolf'):
            cv.box(6, chin, 13, chin + 2, hair)
        cv.box(9, chin + 1, 10, chin + 1, sd)
        gear(cv, st, d, bob)
        return

    if d in (2, 3):                               # nhìn nghiêng
        near = 1 if d == 3 else -1
        fx0, fx1 = (10, 14) if near > 0 else (5, 9)
        cv.box(6, top + 1, 13, chin - 1, hair)    # khối tóc sau
        cv.hr(7, 12, top + 1, hl)
        cv.vr(9 if near > 0 else 10, top + 2, chin - 2, hd)
        cv.box(fx0, fy, fx1, chin, skin)          # mặt
        cv.box(fx0 + (1 if near > 0 else 0), chin, fx1, chin, skin)
        cv.vr(fx1 if near > 0 else fx0, fy + 1, chin, sd)
        cv.px(fx1 if near > 0 else fx0, fy + 3, skin)      # sống mũi
        ex = fx1 - 2 if near > 0 else fx0 + 1
        cv.px(ex, fy, deep(hair))                 # mi
        cv.px(ex, fy + 1, eye)
        cv.px(ex + (1 if near > 0 else 0), fy + 1, mix(eye, deep(eye), .5))
        cv.px(fx1 - near * 2, fy + 3, mix(lip, skin, .5))
        cv.hr(6, 13, fy - 1, hair)                # mái
        cv.box(6 if near > 0 else 12, fy - 1, 9 if near > 0 else 13, fy, hair)
        if style == 'spiky':
            for x in (6, 8, 10, 12):
                cv.px(x, top, hair)
            cv.px(9, top + 1, hl)
        if style == 'bun':
            cv.box(8, top - 1, 11, top, hair)
            cv.hr(9, 10, top - 1, hl)
        if style in ('long', 'wolf'):
            cv.box(6 if near > 0 else 11, fy, 8 if near > 0 else 13, chin + 2,
                   hair if near > 0 else hd)
        cv.box(9, chin + 1, 10, chin + 1, sd)
        gear(cv, st, d, bob)
        return

    # ------------------- nhìn thẳng -------------------
    cv.box(6, top + 1, 13, top + 2, hair)         # mũ tóc
    cv.hr(7, 8, top + 1, hl)
    cv.hr(6, 13, top + 3, hd)
    cv.box(7, top + 3, 12, top + 3, hair)
    cv.box(6, fy, 13, chin - 1, skin)             # mặt
    cv.hr(7, 12, chin, skin)
    cv.px(6, fy + 1, light(skin, .16))
    cv.vr(13, fy + 1, chin - 1, mix(skin, sd, .55))
    cv.px(6, chin - 1, mix(skin, sd, .45))
    # mắt 2x2
    for ex in (7, 11):
        cv.hr(ex, ex + 1, fy, deep(hair))
        cv.hr(ex, ex + 1, fy + 1, eye)
        cv.px(ex, fy + 1, light(eye, .40))
        cv.px(ex + 1, fy + 1, mix(eye, deep(eye), .55))
        cv.px(ex, fy + 2, mix(skin, sd, .22))
    cv.px(9, fy + 3, mix(skin, sd, .40))          # mũi
    cv.px(10, fy + 3, mix(skin, sd, .20))
    cv.hr(9, 10, fy + 4, mix(lip, skin, .5))      # miệng
    cv.px(7, fy + 4, mix(skin, hexc('#e8836a'), .16))
    cv.px(12, fy + 4, mix(skin, hexc('#e8836a'), .18))
    # mái + tóc mai
    cv.hr(6, 13, fy - 1, hair)
    cv.px(7, fy, hair)
    cv.px(11, fy, hair)
    cv.vr(6, fy - 1, fy + 2, hair)
    cv.vr(13, fy - 1, fy + 1, hd)
    if style == 'spiky':
        for x in (6, 8, 10, 12, 13):
            cv.px(x, top, hair)
        cv.px(9, top, hl)
    elif style == 'bun':
        cv.box(8, top - 1, 11, top, hair)
        cv.hr(9, 10, top - 1, hl)
        pin = st.get('pin') or st.get('metal')
        if pin:
            cv.hr(8, 11, top - 1, pin)
            cv.px(12, top, pin)
    elif style in ('long', 'wolf'):
        cv.box(6, chin, 13, chin + 1, hair)
        cv.px(7, chin + 1, hd)
    cv.box(9, chin + 1, 10, chin + 1, sd)
    gear(cv, st, d, bob)


def gear(cv, st, d, bob=0):
    """Mũ / mão / sừng cỡ nhỏ."""
    g = st.get('headgear')
    if not g:
        return
    top, fy = HEAD + bob, FACE + bob
    metal = st.get('metal', hexc('#c9a24a'))
    hat = st.get('hat', st.get('cloth', metal))
    if g == 'strawhat':
        cv.hr(3, 16, fy - 1, hat)
        cv.hr(5, 14, fy - 2, light(hat, .18))
        cv.hr(6, 13, fy - 3, hat)
        cv.hr(3, 16, fy, shade(hat, .74))
    elif g == 'crown':
        cv.hr(6, 13, top - 1, metal)
        for x in (6, 9, 13):
            cv.px(x, top - 2, light(metal, .25))
    elif g == 'circlet':
        cv.hr(6, 13, fy - 2, metal)
    elif g == 'horns':
        horn = st.get('horn', hexc('#e8d0a8'))
        cv.px(5, top - 1, horn)
        cv.px(5, top - 2, horn)
        cv.px(14, top - 1, horn)
        cv.px(14, top - 2, horn)
    elif g == 'foxears':
        cv.px(6, top - 1, hat)
        cv.px(6, top - 2, light(hat, .2))
        cv.px(13, top - 1, hat)
        cv.px(13, top - 2, light(hat, .2))


# ---------------------------------------------------------------------------
#  Thân, tay, chân
# ---------------------------------------------------------------------------

def body(cv, st, d, bob=0, phase=0, atk=False, mode='walk', lean=0):
    skin = st['skin']
    sd = shade(skin, .82)
    cloth = st['cloth']
    cd = shade(cloth, .78)
    cl = light(cloth, .16)
    trim = st.get('trim', cd)
    garment = st.get('garment', 'tunic')
    bare = garment in ('bare', 'halter')
    sleeve = st.get('sleeve', True) and not bare
    arm_c = cloth if sleeve else skin
    b = bob
    swing = (0, 1, 0, -1)[phase]
    sh, waist, hip = SH + b, WAIST + b, HIP + b
    # tư thế tay theo hành động
    pose = None
    if mode == 'atk':
        pose = ('wind', 'swing', 'follow', 'rest')[phase]
    elif mode == 'dash':
        pose = 'dash'
    elif mode == 'pose':
        pose = 'cast'
    elif mode == 'idle':
        pose = 'idle'
    side = d in (2, 3)
    near = 1 if d == 3 else -1

    # ---- thân
    t = skin if bare else cloth
    tl = light(t, .16)
    tr_ = mix(skin, sd, .55) if bare else cd
    if side:
        x0, x1 = (8, 12) if near > 0 else (7, 11)
    else:
        x0, x1 = 7, 12
    cv.box(x0, sh, x1, waist - 1, t)
    cv.vr(x0, sh, waist - 1, tl)
    cv.vr(x1, sh, waist - 1, tr_)
    cv.box(x0 + 1, waist, x1 - 1, hip - 1, t)
    if bare:
        cv.hr(x0 + 1, x1 - 1, sh + 1, mix(skin, sd, .28))
        cv.px(x0 + 1, sh + 1, mix(skin, hexc('#c98a6a'), .20))
        cv.px(x1 - 1, sh + 1, mix(skin, hexc('#c98a6a'), .20))
        cv.hr(x0 + 1, x1 - 1, sh + 3, mix(skin, sd, .20))
        cv.px(CX, sh + 3, mix(skin, sd, .5))
        if garment == 'halter':
            cv.hr(x0, x1, sh + 1, cloth)
            cv.hr(x0, x1, sh + 2, cloth)
            cv.hr(x0, x1, sh + 3, shade(cloth, .84))
            cv.px(x0, sh, cloth)
            cv.px(x1, sh, light(cloth, .2))
    else:
        cv.hr(x0 + 1, x1 - 1, sh, tl)
        cv.px(CX - 1, sh, trim)
        cv.px(CX, sh, trim)
        cv.vr(CX - 1, sh + 1, waist - 1, trim)
        cv.vr(x0, sh + 2, waist - 2, cl)
        cv.hr(x0 + 1, x1 - 1, waist, trim if garment != 'armor' else cd)
        if garment == 'armor':
            cv.hr(x0, x1, sh + 1, light(cloth, .3))
            cv.hr(x0, x1, sh + 4, cd)
            cv.px(x1, sh + 2, trim)

    # ---- tay
    main = 1 if not side else near          # tay cầm vũ khí
    for s in (-1, 1):
        if side and s != near:
            continue
        if side:
            ax = 12 if near > 0 else 7
            ay0, ay1 = sh + 1, hip
        else:
            ax = 5 if s < 0 else 14
            ay0, ay1 = sh + 1, hip
            if s * swing > 0:
                ay1 -= 1
            elif s * swing < 0:
                ay1 += 1
        # ---- tư thế đặc biệt
        if pose == 'idle':
            ay1 -= 0 if phase == 0 else 1
        if pose in ('wind', 'swing', 'follow') and s == main:
            if pose == 'wind':                  # lấy đà: tay kéo về sau
                cv.vr(ax + (1 if s > 0 else -1), ay0, ay0 + 2, arm_c)
                cv.px(ax + (1 if s > 0 else -1), ay0 + 3, skin)
                if sleeve:
                    cv.px(ax + (1 if s > 0 else -1), ay0 + 2, trim)
            elif pose == 'swing':               # vung tới ngang ngực
                cv.hr(ax, ax + (4 if s > 0 else -4), sh + 2, arm_c)
                cv.px(ax + (4 if s > 0 else -4), sh + 2, skin)
                if sleeve:
                    cv.px(ax + (3 if s > 0 else -3), sh + 2, trim)
            else:                               # theo đà, hạ xuống
                cv.hr(ax, ax + (4 if s > 0 else -4), sh + 4, arm_c)
                cv.px(ax + (4 if s > 0 else -4), sh + 4, skin)
            continue
        if pose == 'cast' and (s == main or side):
            cv.vr(ax, sh, sh + 2, arm_c)                     # giơ tay vận công
            cv.px(ax, sh - 1, skin)
            continue
        cv.vr(ax, ay0, ay1 - 1, arm_c)
        cv.px(ax, ay0 + 1, light(arm_c, .16) if sleeve else mix(skin, sd, .5))
        cv.px(ax, ay1, skin)                       # bàn tay
        if sleeve:
            cv.px(ax, ay1 - 1, trim)

    # ---- khố / váy / quần
    c = st.get('pants', cloth)
    if bare:
        cv.box(x0 - 1, hip - 1, x1 + 1, hip + 2, cloth)
        cv.hr(x0 - 1, x1 + 1, hip - 1, light(cloth, .16))
        cv.hr(x0 - 1, x1 + 1, hip + 2, shade(cloth, .76))
        cv.px(x0 - 2, hip, light(cloth, .22))      # nút buộc
        cv.px(x0 - 2, hip + 1, cloth)
        cv.vr(x0, hip, hip + 2, shade(cloth, .88))
        cv.px(x1 - 1, hip + 1, light(cloth, .22))
    elif garment == 'armor':
        cv.box(x0, hip - 1, x1, hip + 2, cloth)
        cv.hr(x0, x1, hip - 1, trim)
        cv.hr(x0, x1, hip + 2, shade(cloth, .7))
    else:
        hem = hip + (4 if garment == 'tunic' else 6)
        if garment == 'gown':
            hem = FOOT + b
        fx0, fx1 = x0 - 1, x1 + 1
        if side:
            fx0, fx1 = (x0 - 1, x1) if near > 0 else (x0, x1 + 1)
        cv.box(fx0, hip - 1, fx1, hem, cloth)
        cv.vr(fx0, hip, hem, cl)
        cv.vr(fx1, hip, hem, cd)
        cv.hr(fx0, fx1, hip - 1, trim)
        cv.hr(fx0, fx1, hem, shade(cloth, .7))
        cv.vr(x1 - 1, hip + 1, hem - 1, shade(cloth, .88))
        cv.px(CX, hip + 1, trim)

    # ---- chân
    bareleg = st.get('bare_legs', False)
    boot = st.get('boots', shade(c, .55))
    for s in (-1, 1):
        if d in (0, 1):
            lx = 6 if s < 0 else 11
        else:
            if s != near:
                continue
            lx = 7 if near > 0 else 6
        lift = 0
        if mode == 'walk' and phase in (1, 3) and s * swing > 0:
            lift = 1
        if mode == 'dash':
            lift = 2 if s > 0 else 0
        y1 = FOOT - lift + b
        lc = skin if bareleg else c
        cv.box(lx, KNEE, lx + 2, y1 - 1, lc)
        cv.vr(lx, KNEE, y1 - 1, light(lc, .14))
        cv.vr(lx + 2, KNEE, y1 - 1, shade(lc, .82))
        if bareleg:
            cv.px(lx + 1, y1 - 3, mix(skin, sd, .35))
            cv.hr(lx - 1, lx + 3, y1, skin)        # bàn chân
            cv.hr(lx - 1, lx + 3, y1 + 1, shade(skin, .72))
        else:
            cv.hr(lx - 1, lx + 3, y1, boot)
            cv.hr(lx - 1, lx + 3, y1 + 1, shade(boot, .6))


# ---------------------------------------------------------------------------

ROWS = {
    'idle': 2,     # hàng 0-1  nhịp thở (ping-pong)
    'walk': 4,     # hàng 2-5  bước chân
    'atk': 4,      # hàng 6-9  chém: lấy đà → vung → theo đà → thu
    'dash': 1,     # hàng 10   lướt
    'pose': 1,     # hàng 11   vận công / tuyệt kỹ
}


def render_mini(st, d, mode='walk', phase=0, outline=True):
    cv = Mini()
    bob = 0
    if mode == 'walk' and phase in (1, 3):
        bob = -1
    elif mode == 'idle' and phase == 1:
        bob = -1
    elif mode == 'dash':
        bob = -1
    elif mode == 'atk':
        bob = (1, 0, 0, 0)[phase]
    elif mode == 'pose':
        bob = -1
    body(cv, st, d, bob, phase, atk=(mode == 'atk'), mode=mode)
    head(cv, st, d, bob if mode != 'atk' else (1 if phase == 0 else 0))
    im = cv.im
    if outline:
        im = outline_pass(im, k=.5)
    return im
