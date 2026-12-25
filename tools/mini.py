"""Bộ vẽ nhân vật 40x40 (nhân vật cao 40px) bám ảnh mẫu kiếm khách tóc bạc.

Tỉ lệ theo ảnh mẫu: đầu ~30% chiều cao, vai rộng hơn đầu, áo choàng suông dài,
tóc bạc dài buộc búi xoã hai bên, hai thanh kiếm đỏ chĩa xuống, hào quang tím dưới chân.

    im = render_mini(style, dir=0, mode='walk', phase=0)

Sheet: 4 hướng × 26 khung = idle 4, walk 6, atk 6, cast 5, hurt 2, dead 3.
"""
from PIL import Image, ImageDraw

from spritelib import hexc, shade, light, deep, mix, outline_pass

W, H = 40, 40
CX = 20

# --- mốc dọc ---
TOP = 0        # đỉnh búi tóc
BROW = 9       # lông mày / chân tóc
EYE = 10       # mắt 2 hàng (10-11)
NOSE = 12
MOUTH = 13
CHIN = 15
NECK = 16
SH = 17        # vai
CHEST = 19
WAIST = 20
SASH = 21      # đai lưng 21-22
SKIRT = 23     # vạt áo
LEG = 34       # chân
FOOT = 36      # ủng
SOLE = 39

# --- mốc ngang ---
FL, FR = 13, 26      # đầu (kể cả tóc)
FFL, FFR = 15, 24    # mặt 10px
BL, BR = 13, 26      # thân 14px
SL, SR = 12, 27      # vai 16px
AXL, AXR = 11, 28    # ống tay


class Mini:
    def __init__(self):
        self.im = Image.new('RGBA', (W, H), (0, 0, 0, 0))
        self.d = ImageDraw.Draw(self.im)
        self.dx = 0

    def px(self, x, y, c):
        x += self.dx
        if 0 <= x < W and 0 <= y < H:
            self.im.putpixel((int(x), int(y)), c)

    def hr(self, x0, x1, y, c):
        x0, x1 = x0 + self.dx, x1 + self.dx
        if x1 < x0:
            x0, x1 = x1, x0
        if 0 <= y < H:
            self.d.rectangle([x0, y, x1, y], fill=c)

    def vr(self, x, y0, y1, c):
        x += self.dx
        if y1 < y0:
            y0, y1 = y1, y0
        if 0 <= x < W:
            self.d.rectangle([x, y0, x, y1], fill=c)

    def box(self, x0, y0, x1, y1, c):
        x0, x1 = x0 + self.dx, x1 + self.dx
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
    collar = st.get('collar') or light(cloth, .26)
    return dict(
        skin=skin, sd=shade(skin, .86), sdd=mix(skin, shade(skin, .86), .5), sl=light(skin, .16),
        hair=hair, hd=shade(hair, .78), hdd=shade(hair, .6), hl=light(hair, .32),
        eye=st.get('eye', deep(skin)), lip=st.get('lip', shade(skin, .6)),
        brow=st.get('brow', shade(st.get('hair', skin), .55)),
        cloth=cloth, cd=shade(cloth, .82), cl=light(cloth, .1), cdd=shade(cloth, .68),
        col=collar, cold=shade(collar, .78),
        trim=trim, trl=light(trim, .22), trd=shade(trim, .72),
        boots=st.get('boots', shade(cloth, .55)), metal=st.get('metal', hexc('#c9a24a')),
        blade=st.get('blade', hexc('#a82a3c')), blade_l=hexc('#ff6a6a'),
    )


# ---------------------------------------------------------------------------
#  Tóc phía sau (vẽ trước thân → thân và tay áo nằm trên)
# ---------------------------------------------------------------------------
def hair_back(cv, st, d, bob=0, mode='walk', phase=0):
    p = pal(st)
    hair, hd, hdd, hl = p['hair'], p['hd'], p['hdd'], p['hl']
    style = st.get('hair_style', 'flow')
    if style in ('bald', 'shaved'):
        return
    long = style in ('flow', 'long')
    sway = 1 if (mode in ('walk', 'dash') and phase in (1, 3)) else 0
    b = bob

    if d == 1:                                     # nhìn sau: head() vẽ toàn bộ
        return

    if d in (2, 3):                                # nghiêng: đuôi tóc sau lưng
        near = 1 if d == 3 else -1
        bx = 14 if near > 0 else 25
        cv.vr(bx, 12 + b, 24 + sway + b, hd)
        cv.vr(bx - near, 14 + b, 22 + sway + b, hair)
        cv.px(bx - near, 25 + sway + b, hdd)
        return

    # ---- nhìn thẳng: tóc dài xoã, bên trái dày và bay ra, bên phải gọn
    cv.hr(16, 23, 4 + b, hair)                     # sát đỉnh đầu
    cv.hr(15, 24, 3 + b, hair)
    # mảng tóc bay sang trái (gió thổi)
    cv.hr(11, 12, 6 + b, hair)
    cv.hr(10, 12, 7 + b, hair)
    cv.px(10, 7 + b, mix(hair, hd, .25))
    cv.px(9, 7 + b, mix(hair, hd, .45))
    cv.px(12, 5 + b, mix(hair, hl, .2))
    # tóc hai bên đầu (ngoài khuôn mặt, x<=14 / x>=25)
    cv.vr(13, 8 + b, 16 + b, hair)
    cv.px(13, 17 + b, mix(hair, hd, .3))
    cv.vr(14, 7 + b, 8 + b, mix(hair, hd, .12))
    cv.vr(26, 9 + b, 15 + b, mix(hair, hd, .2))
    cv.px(26, 16 + b, hd)
    if long:
        # khối tóc sau lưng (bị thân áo che phần giữa)
        for y in range(16, 23):
            cv.hr(15, 24, y + b + (sway if y >= 20 else 0), hair)
        cv.px(11, 14 + b, mix(hair, hd, .25))      # sợi tóc bay
        cv.px(11, 15 + b, mix(hair, hd, .45))
        cv.px(12, 13 + b, mix(hair, hl, .12))


# ---------------------------------------------------------------------------
#  Đầu
# ---------------------------------------------------------------------------
def head(cv, st, d, bob=0, arm_out=False):
    p = pal(st)
    skin, sd = p['skin'], p['sd']
    hair, hd, hdd, hl = p['hair'], p['hd'], p['hdd'], p['hl']
    eye, lip, brow = p['eye'], p['lip'], p['brow']
    style = st.get('hair_style', 'flow')
    bald = style in ('bald', 'shaved')
    band = mix(hair, p['cdd'], .6)
    b = bob

    if d == 1:                                     # ---- nhìn sau
        cv.hr(19, 20, 0 + b, hair)                 # búi tóc
        cv.px(19, 0 + b, hl)
        cv.hr(18, 21, 1 + b, hair)
        cv.hr(17, 22, 2 + b, hair)
        cv.hr(19, 20, 2 + b, band)                 # dây buộc
        cv.hr(16, 23, 3 + b, hair)                 # vòm sau đầu
        cv.hr(15, 24, 4 + b, hair)
        cv.hr(14, 25, 5 + b, hair)
        cv.hr(13, 26, 6 + b, hair)
        cv.hr(13, 26, 7 + b, hair)
        cv.box(13, 8 + b, 26, 14 + b, hair)        # khối tóc sau gáy
        cv.hr(14, 25, 15 + b, hair)                # thuôn vào gáy
        cv.hr(13, 26, 16 + b, hair)
        cv.hr(13, 26, 17 + b, hair)                # xoè ra vai
        cv.hr(14, 25, 4 + b, mix(hair, hl, .16))   # vệt sáng
        cv.hr(15, 24, 5 + b, mix(hair, hl, .08))
        cv.px(14, 6 + b, hd)
        cv.px(25, 6 + b, hd)
        cv.vr(13, 6 + b, 17 + b, mix(hair, hd, .5))    # mép tối hai bên
        cv.vr(26, 6 + b, 17 + b, mix(hair, hd, .5))
        cv.vr(17, 8 + b, 16 + b, mix(hair, hd, .16))   # sợi tóc
        cv.vr(21, 9 + b, 17 + b, mix(hair, hd, .2))
        cv.vr(19, 6 + b, 15 + b, mix(hair, hd, .3))    # đường ngôi
        cv.vr(20, 8 + b, 16 + b, mix(hair, hd, .12))
        cv.vr(14, 18 + b, 20 + b, hair)            # đuôi lọn trái
        cv.px(14, 21 + b, hd)
        cv.vr(25, 18 + b, 19 + b, mix(hair, hd, .2))
        cv.px(25, 20 + b, hd)
        cv.px(16, 17 + b, hair)
        cv.px(23, 17 + b, mix(hair, hd, .15))
        gear(cv, st, d, bob)
        return

    if d in (2, 3):                                # ---- nghiêng
        near = 1 if d == 3 else -1
        M = (lambda x: W - 1 - x) if near < 0 else (lambda x: x)

        def H(x0, x1, y, c, M=M):
            cv.hr(min(M(x0), M(x1)), max(M(x0), M(x1)), y + b, c)

        def V(x, y0, y1, c, M=M):
            cv.vr(M(x), y0 + b, y1 + b, c)

        def P(x, y, c, M=M):
            cv.px(M(x), y + b, c)

        # búi tóc
        H(20, 22, 0, hair)
        P(21, 0, hl)
        H(19, 23, 1, hair)
        H(20, 22, 2, band)
        H(17, 24, 2, hair)
        H(15, 25, 3, hair)
        H(14, 25, 4, hair)
        H(14, 24, 5, hair)
        # khối tóc + đuôi sau lưng
        cv.box(min(M(12), M(15)), 6 + b, max(M(12), M(15)), 12 + b, hair)
        H(12, 23, 6, hair)
        H(12, 23, 7, hair)
        H(13, 22, 8, hair)
        H(13, 21, 9, hair)
        H(14, 20, 10, mix(hair, hd, .15))
        H(12, 15, 11, hair)
        H(11, 15, 12, hair)
        H(11, 14, 13, hair)
        H(11, 14, 14, mix(hair, hd, .15))
        V(13, 5, 13, mix(hair, hd, .28))
        V(11, 12, 15, hd)
        H(15, 18, 4, hl)
        P(19, 6, mix(hair, hd, .25))
        # mặt nghiêng
        cv.box(min(M(21), M(27)), 6 + b, max(M(21), M(27)), 10 + b, skin)
        H(21, 26, 11, skin)
        V(21, 6, 8, hair)                          # mái trước trán
        H(20, 21, 6, hair)
        H(22, 23, 7, deep(eye, .5))                # mắt
        H(22, 23, 8, eye)
        P(23, 8, light(eye, .45))
        P(27, 9, mix(skin, sd, .35))               # mũi
        P(26, 10, mix(lip, skin, .35))             # môi
        P(25, 9, mix(skin, hexc('#e08f80'), .18))  # má
        P(23, 6, brow)                             # lông mày
        H(21, 24, 12, mix(skin, sd, .6))           # cổ
        gear(cv, st, d, bob)
        return

    # ---- nhìn thẳng -------------------------------------------------------
    # búi tóc buộc + dây buộc tối
    cv.hr(19, 20, 0 + b, hair)                     # búi tóc
    cv.px(19, 0 + b, hl)
    cv.hr(18, 21, 1 + b, hair)
    cv.px(18, 1 + b, mix(hair, hl, .4))
    cv.hr(17, 22, 2 + b, hair)
    cv.hr(19, 20, 2 + b, band)                     # dây buộc tối
    cv.hr(17, 22, 3 + b, hair)
    cv.hr(15, 24, 4 + b, hair)                     # vòm đầu
    cv.hr(14, 25, 5 + b, hair)
    cv.hr(14, 25, 6 + b, hair)                     # mái dày
    cv.hr(14, 25, 7 + b, hair)                     # mái phủ trán
    cv.hr(16, 22, 4 + b, mix(hair, hl, .18))       # vệt sáng trên tóc
    cv.hr(15, 23, 5 + b, mix(hair, hl, .08))
    cv.px(14, 4 + b, hd)
    cv.px(25, 4 + b, hd)
    cv.px(14, 6 + b, mix(hair, hl, .22))
    cv.px(25, 6 + b, mix(hair, hd, .3))
    # lọn mái nhọn rủ xuống trán
    cv.px(16, 8 + b, hair)
    cv.px(19, 8 + b, mix(hair, hd, .22))
    cv.px(20, 8 + b, mix(hair, hd, .14))
    cv.px(23, 8 + b, hair)
    cv.px(17, 8 + b, mix(hair, hd, .3))
    cv.px(22, 8 + b, mix(hair, hd, .38))
    # mặt 16..23, hàng 8..15
    cv.box(16, 8 + b, 23, 14 + b, skin)
    cv.hr(17, 22, 15 + b, skin)                    # cằm thu
    cv.hr(16, 23, 8 + b, mix(skin, hair, .26))     # bóng mái trên trán
    if bald:
        cv.hr(13, 26, 5 + b, mix(skin, hair, .3))
    else:
        cv.vr(14, 7 + b, 14 + b, hair)             # tóc mai trái
        cv.px(14, 15 + b, mix(hair, hd, .3))
        cv.vr(15, 7 + b, 13 + b, mix(hair, hd, .1))
        cv.px(15, 14 + b, mix(hair, hd, .35))
        cv.vr(25, 7 + b, 14 + b, mix(hair, hd, .22))
        cv.px(25, 15 + b, mix(hair, hd, .4))
        cv.vr(24, 7 + b, 13 + b, mix(hair, hd, .1))
        cv.px(24, 14 + b, mix(hair, hd, .28))
        # lọn mái nhọn rủ xuống trán
        cv.px(16, 7 + b, mix(hair, hd, .15))
        cv.px(23, 7 + b, mix(hair, hd, .3))
        cv.px(16, 8 + b, mix(hair, hd, .25))
        cv.px(23, 8 + b, mix(hair, hd, .2))
    # lông mày
    cv.hr(16, 17, 9 + b, brow)
    cv.hr(22, 23, 9 + b, brow)
    # mắt 3px: mí tối, tròng đỏ, điểm sáng
    for ex in (16, 21):
        cv.hr(ex, ex + 2, 10 + b, deep(eye, .5))
        cv.hr(ex, ex + 2, 11 + b, eye)
        cv.px(ex + 2, 11 + b, mix(eye, hexc('#ffffff'), .4))
        cv.px(ex, 11 + b, mix(eye, deep(eye), .45))
        cv.px(ex + 1, 10 + b, mix(deep(eye, .5), hexc('#ffffff'), .12))
    cv.px(19, 12 + b, mix(skin, sd, .5))           # sống mũi
    cv.px(20, 12 + b, mix(skin, sd, .2))
    cv.px(16, 12 + b, mix(skin, hexc('#e08f80'), .22))   # má
    cv.px(23, 12 + b, mix(skin, hexc('#e08f80'), .22))
    cv.hr(19, 20, 13 + b, mix(lip, skin, .22))    # miệng
    cv.px(18, 13 + b, mix(skin, sd, .18))
    cv.px(21, 13 + b, mix(skin, sd, .18))
    cv.hr(17, 22, 15 + b, mix(skin, sd, .22))      # bóng cằm
    gear(cv, st, d, bob)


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
        cv.hr(3, 36, max(0, browY - 3), hat)
        cv.hr(7, 32, max(0, browY - 4), light(hat, .18))
        cv.hr(1, 38, max(0, browY - 2), shade(hat, .74))
        cv.hr(9, 30, max(0, browY - 1), shade(hat, .86))
    elif g == 'crown':
        cv.hr(15, 24, max(0, t - 1), metal)
        for x in (15, 19, 24):
            cv.px(x, max(0, t - 2), light(metal, .25))
    elif g == 'circlet':
        cv.hr(13, 26, browY - 1, metal)
        cv.px(19, browY - 1, st.get('gem', metal))
    elif g == 'horns':
        horn = st.get('horn', hexc('#e8d0a8'))
        cv.vr(13, 4, 7, horn)
        cv.vr(26, 4, 7, horn)
        cv.px(12, 4, horn)
        cv.px(27, 4, horn)
        cv.px(12, 3, light(horn, .18))
        cv.px(27, 3, light(horn, .18))
    elif g == 'foxears':
        cv.box(12, 3, 14, 5, hat)
        cv.box(25, 3, 27, 5, hat)
        cv.px(12, 2, light(hat, .2))
        cv.px(27, 2, light(hat, .2))
    elif g == 'hood':
        cv.hr(13, 26, browY - 1, shade(hat, .8))
        cv.vr(13, browY - 1, EYE + bob, shade(hat, .8))
        cv.vr(26, browY - 1, EYE + bob, shade(hat, .8))
    elif g == 'band':
        cv.hr(13, 26, browY, st.get('ribbon', hat))
        cv.px(26, browY + 1, shade(st.get('ribbon', hat), .8))
        cv.px(27, browY + 2, shade(st.get('ribbon', hat), .7))


# ---------------------------------------------------------------------------
#  Thân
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
    swing = (0, 1, 1, 0, -1, -1)[phase % 6] if mode == 'walk' else 0

    if side:
        x0, x1 = (16, 26) if near > 0 else (13, 24)
        axl, axr = ((26, 28) if near > 0 else (11, 13))
    else:
        x0, x1 = BL, BR
        axl, axr = AXL, AXR
    main = cloth if not bare else skin
    main_d = cd if not bare else mix(skin, sd, .3)

    # ---- cổ
    cv.hr(19, 20, NECK + b, mix(skin, sd, .65))
    cv.hr(18, 21, NECK + b, mix(skin, sd, .8))
    # ---- vai xuôi, bo tròn
    cv.hr(x0 + 1, x1 - 1, sh, main)
    cv.hr(x0 - 1, x1 + 1, sh + 1, main)
    cv.px(x0 - 1, sh, mix(main, cl, .2))
    cv.px(x1 + 1, sh, mix(main, cd, .5))
    # ---- thân trên
    cv.box(x0, sh + 1, x1, waist, main)
    cv.vr(x1, sh + 1, waist, main_d)
    cv.vr(x0, sh + 1, waist, cl if not bare else mix(skin, sd, .16))
    cv.hr(x0 + 1, x1 - 1, sh + 1, mix(main, cd, .3))       # bóng dưới cổ
    cv.px(x0 + 1, sh + 1, mix(main, cl, .28))               # rim sáng
    cv.px(x1 - 1, sh + 2, mix(main, cl, .1))
    if not bare:
        col, cold = p['col'], p['cold']
        cv.hr(x0 + 2, x0 + 3, sh + 1, col)                  # vạt cổ trái
        cv.hr(x1 - 3, x1 - 2, sh + 1, cold)                 # vạt cổ phải
        cv.hr(x0 + 3, x0 + 4, sh + 2, col)
        cv.hr(x1 - 4, x1 - 3, sh + 2, cold)
        cv.hr(x0 + 4, x0 + 5, sh + 3, col)                  # chéo vào giữa
        cv.hr(x1 - 5, x1 - 4, sh + 3, cold)
        cv.px(x0 + 5, sh + 3, mix(col, cold, .4))
        cv.px(x1 - 5, sh + 3, cold)
        cv.px(CX - 1, waist, col)                           # chụm ở eo
        cv.px(CX, waist, cold)
        cv.px(x0 + 1, sh + 1, light(col, .3))
        cv.px(x1 - 1, sh + 1, p['metal'])                   # khoá áo
        cv.px(x1 - 1, sh + 2, mix(main, cd, .4))
    else:
        cv.hr(x0 + 1, x1 - 1, CHEST + b, mix(skin, sd, .3))
        cv.px(x0 + 2, CHEST + b, mix(skin, hexc('#c98a6a'), .2))
        cv.px(x1 - 2, CHEST + b, mix(skin, hexc('#c98a6a'), .2))
        if garment == 'halter':
            cv.hr(x0, x1, CHEST + b - 1, st.get('inner', cloth))
            cv.hr(x0, x1, CHEST + b, cloth)
            cv.hr(x0, x1, CHEST + b + 1, shade(cloth, .84))

    # ---- đai lưng đỏ 3 hàng
    cv.hr(x0 - 2, x1 + 2, sash, trim)
    cv.hr(x0 - 2, x1 + 2, sash + 1, trim)
    cv.hr(x0 - 2, x1 + 2, sash + 2, trd)
    cv.px(x0 - 1, sash, trl)
    cv.hr(CX - 2, CX + 1, sash, mix(trim, hexc('#ffffff'), .18))   # nút đai
    cv.px(CX - 2, sash + 1, trd)
    cv.px(CX + 1, sash + 1, trd)
    cv.vr(x1, sash + 3, sash + 6, trim)                            # dải buông phải
    cv.px(x1, sash + 6, trd)
    cv.px(x1 + 1, sash + 5, trd)

    # ---- vạt áo dài, xẻ giữa, xoè dần về gấu
    f = sash + 3
    n = (LEG + b) - f
    for y in range(f, LEG + b):
        k = y - f
        flare = 0 if k < n - 4 else (1 if k < n - 1 else 0)
        w = 1 if k < 3 else 0
        cv.hr(x0 + w - flare, x1 - w + flare, y, main)
        cv.px(x0 + w - flare, y, cl)                           # viền sáng trái
        cv.px(x1 - w + flare, y, main_d)
        if k % 4 == 0:
            cv.px(x0 + 2 + w - flare, y, mix(main, cd, .4))    # nếp áo
            cv.px(x1 - 2 - w + flare, y, mix(main, cd, .25))
    cv.vr(CX - 1, f, LEG + b - 1, mix(main, cdd, .55))         # đường xẻ giữa
    cv.vr(CX, f, LEG + b - 1, cd)
    if st.get('skirt'):
        cv.vr(x0 + 1, f, LEG + b - 1, main_d)
    cv.hr(x0 - 1, x1 + 1, LEG + b - 1, cdd)                    # gấu áo tối
    cv.hr(x0 - 1, x0, LEG + b - 2, mix(main, cl, .12))
    cv.hr(x1, x1 + 1, LEG + b - 2, main_d)
    # lớp lót đỏ lộ ra ở đường xẻ
    cv.px(CX - 1, LEG + b - 2, p['trim'])
    cv.px(CX, LEG + b - 2, p['trd'])

    # ---- ống tay 2px
    def sleeve(xa, y0, y1, lit, w=3, inward=1):
        cv.vr(xa, y0, y1, main if lit else main_d)
        cv.vr(xa + inward, y0, y1, main_d if lit else cd)
        cv.px(xa, y0, mix(main, cl, .34) if lit else mix(main_d, cl, .18))
        cv.px(xa + inward, y0, mix(main, cl, .12))
        if w > 2:
            cv.vr(xa + 2 * inward, y0, y1, cd)

    arms = [(axl, True), (axr, False)]
    if mode == 'atk':
        ph = phase or 0
        xs = axr
        if ph in (0, 1):
            cv.hr(xs, xs + 4, sh + 1, main)
            cv.hr(xs, xs + 4, sh + 2, main_d)
            cv.px(xs + 5, sh + 1, skin)
        elif ph in (2, 3):
            cv.hr(xs, xs + 7, sh + 3, main)
            cv.hr(xs, xs + 6, sh + 4, main_d)
            cv.px(xs + 8, sh + 3, skin)
        elif ph == 4:
            cv.hr(xs, xs + 8, sh + 4, main)
            cv.hr(xs, xs + 7, sh + 5, main_d)
            cv.px(xs + 9, sh + 4, skin)
        else:
            cv.hr(xs, xs + 4, sh + 3, main)
            cv.px(xs + 5, sh + 4, skin)
        sleeve(axl, sh + 2, sash + 1, True, 3, 1)              # tay trái buông
        cv.px(axl + 1, sash + 2, mix(skin, sd, .3))
    elif mode == 'cast':
        k = (phase or 0) / 4
        for i, (xa, lit) in enumerate(arms):
            top = sh + 2 - int(4 * k)
            sleeve(xa, top, sash + 1, lit, 3, 1 if i == 0 else -1)
            cv.px(xa + 1, top - 1, mix(skin, sd, .3))
    elif mode == 'hurt':
        for i, (xa, lit) in enumerate(arms):
            sleeve(xa, sh - 1, sash + 1, lit, 3, 1 if i == 0 else -1)
            cv.px(xa + 1, sh - 2, mix(skin, sd, .25))
    else:
        for i, (xa, lit) in enumerate(arms):
            y0, y1 = sh + 2, sash + 1
            if swing and ((i == 0 and swing < 0) or (i == 1 and swing > 0)):
                y1 += 1
            inward = 1 if i == 0 else -1
            sleeve(xa, y0, y1, lit, 3, inward)
            cv.px(xa + inward, y1, mix(skin, sd, .25))
            cv.px(xa + inward, y1 + 1, skin)                   # bàn tay
            cv.px(xa + 2 * inward, y1 + 1, mix(skin, sd, .3))

    # ---- hai thanh kiếm (khung chém do động cơ vẽ vệt chém)
    if mode in ('idle', 'walk', 'pose', 'dash') and st.get('sword', False):
        sword(cv, st, d, axl, axr, sash + 2)

    # ---- chân / ủng
    leg_y = LEG + b
    if side:
        fxs = [(CX - 1, 0), (CX + 2, 1)] if near > 0 else [(CX - 3, 0), (CX, 1)]
    else:
        fxs = [(CX - 2, 0), (CX + 2, 1)]
    for lx, i in fxs:
        lift = 0
        if mode == 'walk' and swing:
            lift = 1 if i == (0 if swing > 0 else 1) else 0
        y0 = leg_y - lift
        cv.hr(lx, lx + 1, y0, st.get('pants', cdd))            # đùi
        cv.vr(lx, y0, FOOT + b - 1, st.get('pants', cdd))
        cv.vr(lx + 1, y0, FOOT + b - 1, boots)
        cv.hr(lx - 2, lx + 2, FOOT + b - lift, light(boots, .18))   # cổ ủng
        cv.hr(lx - 2, lx + 2, FOOT + b - lift + 1, boots)
        cv.hr(lx - 2, lx + 2, FOOT + b - lift + 2, boots)
        cv.px(lx - 2, FOOT + b - lift + 1, light(boots, .1))
        cv.hr(lx - 2, lx + 3, SOLE + b - lift, shade(boots, .74))   # đế
        cv.px(lx - 2, SOLE + b - lift, mix(boots, p['cl'], .2))
    # ---- hào quang tím đỏ dưới chân
    if not bare and st.get('sword', False) and d == 0 and mode in ('idle', 'pose'):
        aura = hexc('#8a3a7c')
        aurb = mix(aura, p['blade_l'], .3)
        cv.hr(13, 15, SOLE + b, aura)
        cv.hr(26, 28, SOLE + b, aura)
        cv.px(12, SOLE + b - 1, mix(aura, p['cloth'], .4))
        cv.px(29, SOLE + b - 1, mix(aura, p['cloth'], .4))
        cv.px(14, SOLE + b, aurb)
        cv.px(27, SOLE + b, aurb)
        cv.px(15, SOLE + b - 1, aura)
        cv.px(26, SOLE + b - 1, aura)


# ---------------------------------------------------------------------------
#  Kiếm
# ---------------------------------------------------------------------------
def sword(cv, st, d, axl, axr, hy):
    """Hai thanh kiếm đỏ dài, mũi chĩa xuống hai bên như ảnh mẫu."""
    p = pal(st)
    blade, bl = p['blade'], p['blade_l']
    grip = st.get('metal', hexc('#c9a24a'))
    dark = mix(blade, deep(blade), .35)
    edge = mix(blade, bl, .25)
    if d in (2, 3):
        near = 1 if d == 3 else -1
        hx = (axr + 1) if near > 0 else (axl + 1)
        cv.hr(hx - 1, hx, hy, mix(p['skin'], p['sd'], .3))
        cv.px(hx + near, hy, grip)
        for i in range(7):
            x = hx + near * (1 + i)
            cv.px(x, hy + 1 + i, dark)
            cv.px(x + near, hy + 1 + i, edge if i < 6 else bl)
        return
    for hx, sgn in ((axl + 1, -1), (axr + 1, 1)):
        cv.hr(hx - 1, hx, hy, mix(p['skin'], p['sd'], .35))     # bàn tay
        cv.px(hx + sgn, hy, grip)                               # hộ thủ
        cv.px(hx + sgn, hy + 1, shade(grip, .8))
        for i in range(8):
            x = hx + sgn * (1 + i)
            y = hy + 1 + i
            cv.px(x, y, dark)                                   # sống lưỡi
            cv.px(x, y + 1, edge if i < 7 else bl)               # thân lưỡi
            cv.px(x, y + 2, mix(blade, cdd if False else deep(blade), .5) if i < 7 else bl)


# ---------------------------------------------------------------------------
#  Cầu lửa vận công
# ---------------------------------------------------------------------------
def cast_orb(cv, st, d, phase):
    p = pal(st)
    k = (phase or 0) / 4
    r = 2 + int(k > .35) + int(k > .7)
    oy = WAIST - 1 - int(2 * k)
    cx = CX + (2 if d == 3 else -2 if d == 2 else 0)
    dark = mix(p['blade'], hexc('#2a0b12'), .5)
    core = hexc('#ffd9a8')
    cv.hr(cx - r, cx + r - 1, oy, dark)                         # quầng
    cv.hr(cx - r + 1, cx + r - 2, oy, p['blade'])               # thân lửa
    cv.hr(cx - r + 1, cx + r - 2, oy - 1, mix(p['blade'], hexc('#2a0b12'), .3))
    cv.px(cx, oy - 1, p['blade'])
    cv.px(cx, oy - 2, p['blade_l'])
    cv.px(cx - r + 1, oy, p['blade_l'])
    cv.px(cx + r - 2, oy, p['blade_l'])
    cv.hr(cx - 1, cx, oy, core if k > .4 else p['blade_l'])     # lõi sáng
    if k > .3:
        cv.px(cx - 1, oy - 1, mix(p['blade_l'], core, .4))


# ---------------------------------------------------------------------------
#  Khung gục
# ---------------------------------------------------------------------------
def dying(cv, st, d, phase):
    """Ba khung gục: 0 quỵ gối, 1 ngã nghiêng, 2 nằm sấp."""
    p = pal(st)
    skin, sd = p['skin'], p['sd']
    hair, hd, hl = p['hair'], p['hd'], p['hl']
    cloth, cd, cdd, cl = p['cloth'], p['cd'], p['cdd'], p['cl']
    trim, trd = p['trim'], p['trd']
    boots = p['boots']
    blade = p['blade']
    head_g = mix(hair, hd, .3)

    def lock(x0, x1, y0, y1, c=hair):
        cv.hr(x0, x1, y0, c)
        cv.hr(x0 - 1, x1 + 1, y0 + 1, c)
        cv.box(x0 - 1, y0 + 1, x1 + 1, y1, c)
        cv.hr(x0, x1, y1 + 1, mix(c, hd, .35))

    if phase == 0:                                   # ---- quỵ gối, đầu cúi
        # búi tóc + vòm đầu
        cv.hr(18, 19, 0, hair)
        cv.hr(17, 20, 1, hair)
        cv.px(18, 0, hl)
        cv.hr(16, 21, 2, hair)
        cv.hr(15, 22, 3, hair)                       # vòm
        cv.hr(14, 23, 4, hair)
        cv.hr(14, 23, 5, hair)                       # mái phủ trán
        cv.hr(15, 22, 6, hair)
        cv.px(14, 4, hd)
        cv.px(23, 4, hd)
        cv.px(15, 6, hair)
        cv.px(22, 6, mix(hair, hd, .2))
        cv.px(17, 6, mix(hair, hd, .25))             # lọn mái
        cv.px(20, 6, mix(hair, hd, .15))
        cv.hr(16, 21, 3, mix(hair, hl, .18))
        # mặt cúi, mắt nhắm
        cv.box(16, 6, 21, 10, skin)
        cv.hr(16, 21, 6, head_g)
        cv.hr(17, 20, 11, mix(skin, sd, .4))
        cv.hr(17, 18, 8, mix(skin, sd, .55))         # mắt nhắm
        cv.hr(20, 21, 8, mix(skin, sd, .55))
        cv.px(18, 9, mix(skin, sd, .2))
        cv.px(19, 10, mix(p['lip'], skin, .35))
        # tóc rủ hai bên má, lọn nhọn
        cv.vr(15, 7, 15, hair)
        cv.vr(22, 7, 15, mix(hair, hd, .2))
        cv.vr(14, 5, 17, mix(hair, hd, .12))
        cv.vr(23, 5, 16, mix(hair, hd, .3))
        cv.px(14, 18, hair)
        cv.px(23, 17, mix(hair, hd, .25))
        cv.px(14, 18, mix(hair, hd, .35))
        cv.px(23, 17, hd)
        cv.px(16, 12, hair)
        cv.px(21, 12, mix(hair, hd, .25))
        cv.hr(12, 16, 17, hair)
        cv.hr(23, 27, 17, mix(hair, hd, .18))
        # thân gập
        cv.hr(13, 26, 11, cloth)
        cv.box(12, 12, 27, 22, cloth)
        cv.vr(12, 12, 22, cl)
        cv.vr(27, 12, 22, cd)
        cv.hr(12, 27, 18, trim)
        cv.hr(12, 27, 19, trd)
        cv.hr(14, 25, 12, mix(cloth, cl, .18))
        # tay chống đất
        cv.box(9, 14, 12, 24, cd)
        cv.box(27, 14, 30, 24, cd)
        cv.hr(9, 12, 24, mix(skin, sd, .3))
        cv.hr(27, 30, 24, mix(skin, sd, .3))
        # vạt áo xoè + đùi quỳ
        cv.hr(11, 28, 23, cloth)
        cv.hr(10, 29, 24, cloth)
        cv.box(10, 25, 18, 33, cloth)
        cv.box(21, 25, 29, 33, mix(cloth, cd, .4))
        cv.hr(10, 29, 33, cdd)
        cv.box(11, 34, 19, 38, boots)
        cv.box(21, 34, 29, 38, boots)
        cv.hr(11, 29, 39, shade(boots, .72))
        cv.hr(3, 34, 36, blade)                      # kiếm rơi ngang
        cv.hr(3, 34, 37, mix(blade, deep(blade), .4))
        cv.px(3, 35, p['blade_l'])
    elif phase == 1:                                 # ---- ngã nghiêng
        lock(2, 15, 10, 20)                          # tóc xoà ngang
        cv.hr(2, 14, 11, hair)
        cv.px(6, 11, hl)
        cv.vr(2, 11, 20, hd)
        # đầu nghiêng, mặt hướng lên
        cv.box(7, 15, 14, 21, skin)
        cv.hr(7, 14, 15, head_g)
        cv.hr(7, 13, 21, mix(skin, sd, .3))
        cv.hr(8, 9, 18, mix(skin, sd, .55))          # mắt nhắm
        cv.hr(12, 13, 18, mix(skin, sd, .55))
        cv.px(14, 17, mix(skin, sd, .3))             # mũi
        cv.px(9, 20, mix(p['lip'], skin, .3))
        cv.hr(4, 14, 13, mix(hair, hd, .2))          # mái phủ
        cv.hr(3, 13, 14, hair)
        cv.px(6, 15, hair)
        cv.px(12, 15, mix(hair, hd, .2))
        cv.vr(5, 14, 21, mix(hair, hd, .1))
        cv.px(8, 13, hl)
        # thân ngả
        cv.box(14, 20, 30, 31, cloth)
        cv.hr(13, 31, 21, mix(cloth, cl, .14))
        cv.vr(14, 21, 31, cl)
        cv.hr(15, 30, 26, trim)
        cv.hr(15, 30, 27, trd)
        cv.hr(16, 29, 31, cdd)
        cv.box(13, 27, 16, 34, cd)                   # tay chống
        cv.hr(13, 16, 34, mix(skin, sd, .3))
        cv.box(26, 30, 34, 36, boots)                # chân co
        cv.hr(26, 34, 36, shade(boots, .74))
        cv.hr(16, 34, 32, cdd)
        cv.hr(3, 24, 35, blade)                      # kiếm rơi
        cv.hr(3, 24, 36, mix(blade, deep(blade), .45))
        cv.px(3, 35, p['blade_l'])
    else:                                            # ---- nằm sấp
        lock(1, 13, 25, 33)                          # tóc xoà sang trái
        cv.px(5, 26, hl)
        cv.vr(1, 26, 33, hd)
        cv.vr(9, 27, 33, mix(hair, hd, .2))
        # mặt nghiêng sát đất
        cv.box(5, 29, 12, 33, skin)
        cv.hr(5, 12, 29, head_g)
        cv.hr(5, 11, 33, mix(skin, sd, .35))
        cv.hr(6, 7, 31, mix(skin, sd, .55))          # mắt nhắm
        cv.hr(10, 11, 31, mix(skin, sd, .55))
        cv.px(12, 31, mix(skin, sd, .35))            # mũi
        cv.px(8, 32, mix(p['lip'], skin, .3))
        cv.hr(2, 13, 27, mix(hair, hd, .22))         # mái phủ
        cv.hr(2, 12, 28, hair)
        cv.px(5, 29, head_g)
        cv.px(10, 29, head_g)
        cv.vr(12, 29, 33, mix(hair, hd, .35))
        cv.px(4, 26, hl)
        # thân nằm
        cv.box(13, 26, 29, 34, cloth)
        cv.hr(12, 30, 27, mix(cloth, cl, .12))
        cv.vr(13, 27, 34, cl)
        cv.hr(14, 29, 30, trim)
        cv.hr(14, 29, 31, trd)
        cv.hr(13, 29, 34, cdd)
        cv.box(30, 28, 37, 34, boots)                # chân duỗi
        cv.hr(30, 37, 34, shade(boots, .74))
        cv.box(16, 34, 30, 38, mix(cloth, cd, .5))   # vạt áo xoè
        cv.hr(16, 30, 38, cdd)
        cv.hr(4, 22, 36, blade)                      # kiếm rơi
        cv.hr(4, 22, 37, mix(blade, deep(blade), .45))
        cv.px(4, 36, p['blade_l'])


# ---------------------------------------------------------------------------
#  Tóc phía trước (vẽ sau thân → buông trên vai và ngực như ảnh mẫu)
# ---------------------------------------------------------------------------
def hair_front(cv, st, d, bob=0, mode='walk', phase=0):
    p = pal(st)
    hair, hd, hl = p['hair'], p['hd'], p['hl']
    if st.get('hair_style', 'flow') not in ('flow', 'long'):
        return
    if d in (1, 2, 3):
        return
    b = bob
    sway = 1 if (mode in ('walk', 'dash') and phase in (1, 3)) else 0
    # lọn trái dài, buông trước ngực tới đai lưng
    cv.vr(13, 15 + b, 19 + sway + b, hair)
    cv.vr(12, 16 + b, 20 + sway + b, mix(hair, hd, .12))
    cv.px(12, 21 + sway + b, hair)
    cv.px(13, 20 + sway + b, hair)
    cv.px(12, 22 + sway + b, hd)                   # đuôi lọn nhọn
    cv.px(13, 21 + sway + b, mix(hair, hd, .25))
    cv.px(11, 18 + sway + b, mix(hair, hd, .2))    # sợi tóc bay
    cv.px(11, 19 + sway + b, mix(hair, hd, .45))
    cv.px(13, 16 + b, mix(hair, hl, .1))
    # lọn phải ngắn hơn
    cv.vr(26, 15 + b, 18 + sway + b, mix(hair, hd, .16))
    cv.px(25, 15 + b, mix(hair, hd, .1))
    cv.px(26, 19 + sway + b, hair)
    cv.px(27, 17 + sway + b, hd)
    cv.px(25, 16 + b, mix(hair, hd, .25))


# ---------------------------------------------------------------------------
#  Lắp ráp
# ---------------------------------------------------------------------------
def render_mini(st, d, mode='walk', phase=0, outline=True):
    cv = Mini()
    bob = 0
    if mode == 'walk' and phase in (1, 2, 4, 5):
        bob = -1
    elif mode == 'idle' and phase in (1, 3):
        bob = -1
    elif mode == 'cast':
        bob = -1 if phase >= 2 else 0
    elif mode == 'hurt':
        cv.dx = -1 if phase == 0 else 1
    elif mode == 'dead':
        dying(cv, st, d, min(2, phase))
        im = cv.im
        return outline_pass(im, col=(38, 33, 47, 255)) if outline else im
    elif mode == 'pose':
        bob = -1
    hair_back(cv, st, d, bob, mode, phase)
    body(cv, st, d, bob, phase, mode)
    hair_front(cv, st, d, bob, mode, phase)
    head(cv, st, d, bob if mode != 'atk' else (0 if phase == 0 else -1),
         arm_out=mode in ('atk', 'hurt'))
    if mode == 'cast':
        cast_orb(cv, st, d, phase)
    cv.dx = 0
    im = cv.im
    if outline:
        im = outline_pass(im, col=(38, 33, 47, 255))
    return im
