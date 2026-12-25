"""Bộ vẽ nhân vật 20x24 theo ảnh mẫu (kiếm khách tóc bạc, áo choàng đen, đai đỏ).

Khung 20x24 — nhân vật cao 24px, đầu to 9 hàng (~38%), áo choàng dài phủ gần gót,
tóc bạc dài phủ sau lưng và hai bên má.

    im = render_mini(style, dir=0, mode='walk', phase=0)

Sheet: 4 hướng × 12 hàng = idle 2, walk 4, atk 4, dash 1, pose 1.
"""
from PIL import Image, ImageDraw

from spritelib import hexc, shade, light, deep, mix, outline_pass

W, H = 20, 24
CX = 10

TOP = 0        # đỉnh tóc
BROW = 4       # hàng lông mày / chân tóc
EYE = 5        # mắt 2 hàng (5-6)
NOSE = 7
MOUTH = 8
CHIN = 8
NECK = 9
SH = 10        # vai
CHEST = 12
WAIST = 13
SASH = 14      # đai lưng
SKIRT = 15     # vạt áo
LEG = 20       # chân / ủng
FOOT = 22
SOLE = 23

FL, FR = 5, 14     # mặt 10px
BL, BR = 6, 13     # thân 8px
HL0, HL1 = 3, 16   # hai lọn tóc dài hai bên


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
        if 0 <= y < H:
            self.d.rectangle([x0, y, x1, y], fill=c)

    def vr(self, x, y0, y1, c):
        if y1 < y0:
            y0, y1 = y1, y0
        if 0 <= x < W:
            self.d.rectangle([x, y0, x, y1], fill=c)

    def box(self, x0, y0, x1, y1, c):
        if x1 < x0:
            x0, x1 = x1, x0
        if y1 < y0:
            y0, y1 = y1, y0
        self.d.rectangle([x0, y0, x1, y1], fill=c)


def pal(st):
    skin = st['skin']
    hair = st['hair']
    cloth = st.get('cloth', hexc('#241d2b'))
    trim = st.get('trim', hexc('#7d2740'))
    return dict(
        skin=skin, sd=shade(skin, .84), sdd=mix(skin, shade(skin, .84), .45), sl=light(skin, .16),
        hair=hair, hd=shade(hair, .76), hdd=shade(hair, .58), hl=light(hair, .34),
        eye=st.get('eye', deep(skin)), lip=st.get('lip', shade(skin, .6)),
        cloth=cloth, cd=shade(cloth, .80), cl=light(cloth, .16), cdd=shade(cloth, .66),
        trim=trim, trl=light(trim, .24), trd=shade(trim, .70),
        boots=st.get('boots', shade(cloth, .5)), metal=st.get('metal', hexc('#c9a24a')),
    )


# ---------------------------------------------------------------------------
#  Tóc phía sau (vẽ trước thân để tóc phủ lên lưng)
# ---------------------------------------------------------------------------
def hair_back(cv, st, d, bob=0, mode='walk', phase=0):
    p = pal(st)
    hair, hd, hdd, hl = p['hair'], p['hd'], p['hdd'], p['hl']
    t = TOP + bob
    style = st.get('hair_style', 'flow')
    long = style in ('flow', 'long')
    sway = 1 if (mode in ('walk', 'dash') and phase in (1, 3)) else 0

    if d == 1:                                     # nhìn sau: tóc bạc phủ tới đai
        cv.box(5, t + 1, 14, 11 + sway, hair)
        cv.vr(5, t + 1, 11 + sway, hd)
        cv.vr(14, t + 1, 11 + sway, hd)
        cv.box(6, 12 + sway, 13, 13 + sway, hair)
        cv.hr(4, 15, 11 + sway, hd)
        cv.hr(6, 13, 13 + sway, hd)
        cv.px(8, 4 + sway, hl)
        cv.px(11, 9 + sway, hd)
        return

    if d in (2, 3):                                # nghiêng: tóc sau gáy
        near = 1 if d == 3 else -1
        bx = 12 if near > 0 else 3                 # mép tóc phía sau
        cv.box(bx, t + 1, bx + 3, 13 + sway, hair)
        cv.vr(bx + (3 if near > 0 else 0), t + 2, 13 + sway, hd)
        cv.hr(bx, bx + 1, 14 + sway, hd)
        if long:
            cv.vr(bx + (1 if near > 0 else 2), 14 + sway, 16 + sway, hair)
        return

    # nhìn thẳng: hai lọn dài sau lưng (mảnh, tối hơn khối tóc trên)
    cv.px(HL0, t + 3, hd)
    cv.px(HL1, t + 3, hd)
    if style == 'bun':
        cv.box(8, t - 1 if t else t, 11, t + 1, hair)


# ---------------------------------------------------------------------------
#  Đầu: 9 hàng (0-8) + cổ hàng 9
# ---------------------------------------------------------------------------
def head(cv, st, d, bob=0):
    p = pal(st)
    skin, sd, sdd, sl = p['skin'], p['sd'], p['sdd'], p['sl']
    hair, hd, hdd, hl = p['hair'], p['hd'], p['hdd'], p['hl']
    eye, lip = p['eye'], p['lip']
    style = st.get('hair_style', 'flow')
    t, browY, eyeY, chin = TOP + bob, BROW + bob, EYE + bob, CHIN + bob

    if d == 1:                                     # sau lưng
        cv.box(5, t, 14, chin, hair)
        cv.vr(5, t + 1, chin, hd)
        cv.vr(14, t + 1, chin, hd)
        cv.vr(7, t + 2, chin - 1, mix(hair, hd, .45))     # lọn tóc
        cv.vr(11, t + 2, chin - 1, mix(hair, hd, .45))
        cv.px(8, t + 1, hl)
        cv.px(9, t + 1, hl)
        cv.hr(6, 13, chin, hd)
        gear(cv, st, d, bob)
        return

    if d in (2, 3):                                # nghiêng
        near = 1 if d == 3 else -1
        fx0, fx1 = (7, 13) if near > 0 else (6, 12)
        nose = fx1 if near > 0 else fx0
        cv.box(fx0, browY, fx1, chin - 1, skin)          # mặt
        cv.hr(fx0, fx1 - (1 if near > 0 else -1), chin, skin)
        cv.vr(nose, eyeY + 1, chin - 2, mix(skin, sd, .35))
        cv.px(nose, chin - 1, mix(lip, skin, .45))       # môi
        cv.px(nose, eyeY + 2, sdd)
        ex = fx1 - 3 if near > 0 else fx0 + 1
        cv.hr(ex, ex + 1, eyeY - 1, deep(hair))          # mi
        cv.hr(ex, ex + 1, eyeY, eye)
        cv.px(ex + (1 if near > 0 else 0), eyeY, light(eye, .5))
        # tóc trên đầu + mái
        bx0, bx1 = (3, 8) if near > 0 else (11, 16)
        cv.box(bx0, t, bx1, browY + 1, hair)
        cv.vr(bx0 if near > 0 else bx1, t + 2, browY + 1, hd)
        cv.px(bx0 + 2, t + 1, hl)
        cv.hr(fx0, fx1, t + 1, hair)
        cv.px(nose, browY, hair)                          # lọn mái trước trán
        cv.px(nose + (1 if near < 0 else -1), browY, hair)
        if style in ('flow', 'long'):
            cv.vr(fx0 if near < 0 else fx1, browY + 1, chin + 1, hair)
            cv.px(fx0 if near < 0 else fx1, chin, hd)
        cv.hr(fx0 + 2, fx1 - 2, chin + 1, sd)             # cổ
        gear(cv, st, d, bob)
        return

    # ---- nhìn thẳng
    cv.hr(7, 12, t, hair)                     # đỉnh (hẹp)
    cv.hr(5, 14, t + 1, hair)
    cv.hr(4, 15, t + 2, hair)
    cv.hr(4, 15, t + 3, hair)
    cv.px(6, t + 1, hair)
    cv.px(13, t + 1, hair)
    cv.px(9, t - 1 if t else t, hair)         # chỏm tóc
    cv.px(7, t + 1, hl)
    cv.px(8, t + 1, mix(hair, hl, .45))
    cv.px(12, t + 2, hd)
    cv.px(4, t + 2, hd)
    cv.px(15, t + 3, hd)
    # mặt 8px
    cv.box(FL, browY, FR, chin - 1, skin)
    cv.hr(FL + 1, FR - 1, chin, skin)
    cv.px(FL, chin, mix(skin, sd, .4))
    cv.px(FR, chin, mix(skin, sd, .55))
    cv.px(FL, browY, sl)
    cv.vr(FR, browY + 1, chin - 1, mix(skin, sd, .32))
    cv.px(FR, chin - 1, sdd) if False else None
    cv.px(FL, chin - 1, mix(skin, sd, .3))
    cv.box(4, browY, 5, chin + 2, hair)         # tóc phủ hai bên má + vai
    cv.box(14, browY, 15, chin + 2, hair)
    cv.vr(4, browY + 1, chin + 2, hd)
    cv.vr(15, browY + 1, chin + 2, hd)
    # mái: hai bên + hai lọn nhọn, trán lộ
    cv.hr(4, 5, browY, hair)
    cv.hr(14, 15, browY, hair)
    cv.px(6, browY, hair)
    cv.px(13, browY, hair)
    cv.px(7, browY + 1, hair)     # lọn nhọn hai bên thái dương
    cv.px(12, browY + 1, hair)
    cv.hr(8, 11, browY, skin)
    cv.px(4, browY + 1, hr_ := hair) if False else None
    # mắt: 2x2 + điểm sáng
    for ex in (7, 11):
        cv.hr(ex, ex + 1, eyeY - 1, mix(skin, sd, .45))    # bóng mi
        cv.hr(ex, ex + 1, eyeY, eye)
        cv.hr(ex, ex + 1, eyeY + 1, mix(eye, deep(eye), .5))
        cv.px(ex, eyeY, mix(eye, light(eye, .85), .9))     # điểm sáng
        cv.px(ex + 1, eyeY + 1, deep(eye))
    cv.px(6, chin - 1, mix(skin, hexc('#e08f80'), .22))   # má hồng
    cv.px(13, chin - 1, mix(skin, hexc('#e08f80'), .22))
    cv.hr(9, 10, NOSE + bob, mix(skin, sd, .3))           # mũi
    cv.hr(9, 9, MOUTH + bob, mix(lip, skin, .25))         # miệng
    cv.px(10, MOUTH + bob - 1, mix(lip, skin, .18))
    cv.hr(8, 11, NECK + bob, mixed(skin, sd))             # cổ
    gear(cv, st, d, bob)


def mixed(a, b):
    return mix(a, b, .5)


# ---------------------------------------------------------------------------
#  Mũ / mão / sừng
# ---------------------------------------------------------------------------
def gear(cv, st, d, bob=0):
    g = st.get('headgear')
    if not g:
        return
    t, browY = TOP + bob, BROW + bob
    metal = st.get('metal', hexc('#c9a24a'))
    hat = st.get('hat', st.get('cloth', metal))
    if g == 'strawhat':
        cv.hr(1, 18, browY - 2, hat)
        cv.hr(3, 16, browY - 3, light(hat, .18))
        cv.hr(0, 19, browY - 1, shade(hat, .74))
    elif g == 'crown':
        cv.hr(6, 13, t - 1, metal)
        for x in (6, 10, 13):
            cv.px(x, t - 2, light(metal, .25))
    elif g == 'circlet':
        cv.hr(6, 13, browY - 1, metal)
        cv.px(9, browY - 1, st.get('gem', metal))
    elif g == 'horns':
        horn = st.get('horn', hexc('#e8d0a8'))
        cv.vr(4, t - 1, t + 1, horn)
        cv.vr(15, t - 1, t + 1, horn)
    elif g == 'foxears':
        cv.px(5, t - 1, hat)
        cv.px(14, t - 1, hat)


# ---------------------------------------------------------------------------
#  Thân, áo choàng, tay, chân
# ---------------------------------------------------------------------------
def body(cv, st, d, bob=0, phase=0, mode='walk'):
    p = pal(st)
    skin, sd = p['skin'], p['sd']
    cloth, cd, cl, cdd = p['cloth'], p['cd'], p['cl'], p['cdd']
    trim, trl, trd = p['trim'], p['trl'], p['trd']
    boots = p['boots']
    garment = st.get('garment', 'robe')
    bare = garment in ('bare', 'halter')
    b = bob
    sh, waist, sash = SH + b, WAIST + b, SASH + b
    side = d in (2, 3)
    near = 1 if d == 3 else -1
    swing = (0, 1, 0, -1)[phase] if mode == 'walk' else 0

    if side:
        x0, x1 = (7, 13) if near > 0 else (6, 12)
    else:
        x0, x1 = BL, BR
    main = cloth if not bare else skin
    main_d = cd if not bare else mix(skin, sd, .3)

    # ---- thân trên
    cv.box(x0, sh, x1, waist, main)
    cv.vr(x1, sh, waist, main_d)
    cv.vr(x0, sh, waist, cl if not bare else mix(skin, sd, .16))
    cv.hr(x0 + 1, x1 - 1, sh, light(main, .22))
    if bare:
        cv.hr(x0 + 1, x1 - 1, CHEST + b, mix(skin, sd, .3))
        cv.px(x0 + 2, CHEST + b, mix(skin, hexc('#c98a6a'), .2))
        cv.px(x1 - 2, CHEST + b, mix(skin, hexc('#c98a6a'), .2))
        if garment == 'halter':
            cv.hr(x0, x1, CHEST + b - 1, st.get('inner', cloth))
            cv.hr(x0, x1, CHEST + b, cloth)
            cv.hr(x0, x1, CHEST + b + 1, shade(cloth, .84))
        cv.hr(x0, x1, sash, st.get('pants', trim))
        cv.hr(x0, x1, sash + 1, shade(st.get('pants', trim), .8))
    else:
        # cổ áo chéo kiểu áo choàng: viền đỏ chạy chéo
        cv.hr(x0 + 1, x1 - 1, sh, light(main, .3))
        cv.px(x0 + 2, sh + 1, trim)
        cv.px(x0 + 3, sh + 1, trim)
        cv.px(x0 + 4, sh + 1, trl)
        cv.vr(x0 + 2, sh + 2, waist, trim)
        cv.vr(x0 + 3, sh + 2, waist, trd)
        cv.px(x1 - 1, sh + 1, p['metal'])
        cv.hr(x0, x1, waist, cd)
        # đai lưng
        cv.hr(x0 - 1, x1 + 1, sash, trim)
        cv.hr(x0 - 1, x1 + 1, sash + 1, trd)
        cv.px(x0 + 2, sash, trl)
        cv.px(x1 - 2, sash + 1, trd)
        if not side or near < 0:
            cv.vr(x0 - 1, sash, sash + 2, trim)          # mối đai buông
            cv.px(x0 - 1, sash + 2, trd)

    # ---- vạt áo dài / khố
    if bare:
        for y in range(sash + 2, LEG + b):
            cv.hr(x0 + 1, x1 - 1, y, st.get('pants', cloth) if y < SKIRT + b + 3 else skin)
    else:
        f = sash + 2
        for y in range(f, LEG + b - 1):
            w = 0 if y < SKIRT + b + 2 else 1
            cv.hr(x0 - w, x1 + w, y, main)
            cv.px(x0 - w, y, cl)
            cv.px(x1 + w, y, main_d)
        cv.hr(x0 - 1, x1 + 1, LEG + b - 2, cdd)
        cv.hr(x0 - 2, x1 + 2, LEG + b - 1, cd)
        cv.vr(CX - 1, f, LEG + b - 1, cdd)
        if skirt := st.get('skirt'):
            cv.vr(x0 - 1, f, LEG + b - 2, main_d)

    # ---- tay áo rộng
    if mode == 'atk':
        ph = (phase or 0)
        for s, ax in ((-1, x0 - 1), (1, x1 + 1)):
            if s < 0:
                cv.vr(ax, sh + 1, sh + 2, main_d)
                cv.px(ax, sh + 3, skin)
                continue
            if ph == 0:
                cv.hr(x1 + 1, x1 + 2, sh + 1, main_d)
                cv.hr(x1 + 3, x1 + 3, sh + 2, skin)
            elif ph == 1:
                cv.hr(x1 + 1, x1 + 4, sh + 1, main_d)
                cv.hr(x1 + 4, x1 + 4, sh + 2, skin)
            elif ph == 2:
                cv.hr(x1 + 1, x1 + 4, sh + 2, main_d)
                cv.hr(x1 + 4, x1 + 5, sh + 3, skin)
            else:
                cv.hr(x1 + 1, x1 + 2, sh + 1, main_d)
                cv.px(x1 + 3, sh + 2, skin)
    else:
        for s, ax in ((-1, x0 - 1), (1, x1 + 1)):
            if side and s != near:
                continue
            top = sh + 1
            bot = waist + 1
            if swing and s == swing:
                bot += 1
            cv.vr(ax, top, bot, main_d if s > 0 else main)
            cv.px(ax, bot + 1, mix(skin, sd, .3))          # bàn tay nhỏ
            cv.vr(ax + s, top, top + 2, cd if s > 0 else cl)

    # ---- chân / ủng
    leg_y = LEG + b
    if side:
        fxs = [(CX - 1, 0), (CX + 1, 1)] if near > 0 else [(CX - 2, 0), (CX, 1)]
    else:
        fxs = [(CX - 3, 0), (CX + 1, 1)]
    for lx, i in fxs:
        lift = 0
        if mode == 'walk' and swing:
            lift = 1 if i == (0 if swing > 0 else 1) else 0
        y0 = leg_y - lift
        cv.vr(lx, y0, FOOT + b, st.get('pants', cdd))
        cv.vr(lx + 1, y0, FOOT + b, boots)
        cv.hr(lx, lx + 1, SOLE + b - lift, boots)
        cv.px(lx, SOLE + b - lift, light(boots, .22))


def render_mini(st, d, mode='walk', phase=0, outline=True):
    cv = Mini()
    bob = 0
    if mode == 'walk' and phase in (1, 3):
        bob = -1
    elif mode == 'idle' and phase == 1:
        bob = -1
    elif mode == 'dash':
        bob = 0
    elif mode == 'atk':
        bob = (0, -1, 0, 0)[phase]
    elif mode == 'pose':
        bob = -1
    hair_back(cv, st, d, bob, mode, phase)
    body(cv, st, d, bob, phase, mode)
    head(cv, st, d, bob if mode != 'atk' else (0 if phase == 0 else -1))
    im = cv.im
    if outline:
        im = outline_pass(im, k=.5)
    return im
