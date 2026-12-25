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
CHIN = 9
NECK = 10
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
    return dict(
        skin=skin, sd=shade(skin, .84), sdd=mix(skin, shade(skin, .84), .45), sl=light(skin, .16),
        hair=hair, hd=shade(hair, .76), hdd=shade(hair, .58), hl=light(hair, .34),
        eye=st.get('eye', deep(skin)), lip=st.get('lip', shade(skin, .6)),
        cloth=cloth, cd=shade(cloth, .80), cl=light(cloth, .16), cdd=shade(cloth, .66),
        trim=trim, trl=light(trim, .24), trd=shade(trim, .70),
        boots=st.get('boots', shade(cloth, .5)), metal=st.get('metal', hexc('#c9a24a')),
        blade=st.get('blade', hexc('#a82a3c')), blade_l=hexc('#ff6a6a'),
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

    if d in (2, 3):                                # nghiêng: đuôi tóc sau gáy
        if not long:
            return
        near = 1 if d == 3 else -1
        bx = 11 if near > 0 else 8                 # mép tóc phía sau, sát thân
        cv.vr(bx, 10 + sway, 12 + sway, hd)
        return

    # nhìn thẳng: lọn dài hai bên được vẽ đè lên vai trong head()
    if style == 'bun':
        cv.box(8, t - 1 if t else t, 11, t + 1, hair)


# ---------------------------------------------------------------------------
#  Đầu: 10 hàng (0-9)
# ---------------------------------------------------------------------------
def head(cv, st, d, bob=0):
    p = pal(st)
    skin, sd, sdd, sl = p['skin'], p['sd'], p['sdd'], p['sl']
    hair, hd, hdd, hl = p['hair'], p['hd'], p['hdd'], p['hl']
    eye, lip = p['eye'], p['lip']
    style = st.get('hair_style', 'flow')
    long = style in ('flow', 'long')
    bald = style in ('bald', 'shaved')

    if d == 1:                                       # ---- sau lưng
        tie = st.get('trim', hexc('#9b3350'))
        cv.hr(9, 10, 0, hair)                        # chỏm buộc
        cv.hr(8, 11, 1, hair)
        cv.hr(8, 11, 2, tie)                         # dây buộc tóc
        cv.hr(5, 14, 3, hair)                        # đỉnh đầu (bo góc)
        cv.hr(4, 15, 4, hair)
        cv.box(4, 5, 15, 9, hair)                    # mảng tóc chính
        cv.hr(5, 14, 10, hair)
        cv.hr(5, 14, 11, mix(hair, hd, .35))
        cv.hr(6, 13, 12, hair)                       # đuôi tóc thuôn
        cv.hr(7, 12, 13, hd)
        cv.hr(8, 11, 14, hd)
        cv.vr(4, 5, 10, hd)                          # mép tối
        cv.vr(15, 5, 10, hd)
        cv.vr(5, 6, 11, mix(hair, hd, .3))
        cv.vr(14, 6, 11, mix(hair, hd, .3))
        cv.vr(9, 5, 12, mix(hair, hd, .55))          # đường ngôi giữa
        cv.vr(10, 6, 12, mix(hair, hd, .25))
        cv.hr(6, 9, 5, hl)                           # vệt sáng
        cv.px(12, 5, light(hair, .12))
        gear(cv, st, d, bob)
        return

    if d in (2, 3):                                  # ---- nghiêng
        near = 1 if d == 3 else -1
        M = (lambda x: 19 - x) if near < 0 else (lambda x: x)

        def H(x0, x1, y, c):
            cv.hr(min(M(x0), M(x1)), max(M(x0), M(x1)), y, c)

        def V(x, y0, y1, c):
            cv.vr(M(x), y0, y1, c)

        def P(x, y, c):
            cv.px(M(x), y, c)

        # khối tóc liền: đỉnh → gáy → đuôi tóc
        H(6, 12, 1, hair)
        H(5, 13, 2, hair)
        H(4, 14, 3, hair)
        cv.box(min(M(5), M(8)), 4, max(M(5), M(8)), 9, hair)     # khối tóc sau
        H(4, 5, 5, hair)                             # gáy thuôn
        H(4, 6, 6, hair)
        H(4, 7, 7, hair)
        H(4, 8, 8, hair)
        H(5, 8, 10, hair)
        H(5, 8, 11, mix(hair, hd, .3))
        H(6, 8, 12, hair)
        H(6, 8, 13, hd)                              # đuôi tóc
        V(5, 4, 9, mix(hair, hd, .25))
        V(6, 7, 10, hd)
        H(7, 10, 1, hl)                              # vệt sáng đỉnh
        P(6, 2, hl)
        # mặt nghiêng
        cv.box(min(M(9), M(14)), 4, max(M(9), M(14)), 8, skin)
        H(9, 13, 9, skin)
        V(9, 4, 8, hair)                             # lọn mái trước trán
        P(10, 4, mix(hair, hd, .4))
        H(11, 12, 5, eye)                            # mắt
        P(11, 5, light(eye, .6))
        H(11, 12, 6, mix(eye, deep(eye), .45))
        P(14, 7, sdd)                                # mũi
        P(13, 8, mix(lip, skin, .35))                # môi
        P(12, 7, mix(skin, hexc('#e08f80'), .3))     # má
        H(10, 12, 10, mix(skin, sd, .85))            # cổ
        gear(cv, st, d, bob)
        return

    # ---- nhìn thẳng
    # tóc: chỏm buộc + khối trên đầu bo tròn
    cv.hr(9, 10, 0, hair)                         # chóp buộc
    cv.hr(8, 11, 1, hair)
    cv.hr(6, 13, 2, hair)
    cv.hr(5, 14, 3, hair)
    cv.hr(5, 14, 4, hair)                         # mái phủ trán
    cv.px(9, 0, hl)
    cv.px(9, 1, hl)
    cv.px(8, 2, mix(hair, hl, .6))
    cv.px(6, 3, hd)                               # góc bo tối
    cv.px(13, 3, hd)
    cv.hr(7, 9, 4, mix(hair, hd, .45))            # tách mái
    cv.px(13, 4, mix(hair, hd, .35))
    cv.hr(6, 13, 2, mix(hair, hl, .3))            # vệt sáng đỉnh (mềm)
    cv.px(7, 2, mix(hair, hl, .18))
    cv.hr(6, 13, 4, mix(hair, hd, .22))           # chân tóc tối nhẹ
    # mặt: 6..13, cằm thu 7..12
    cv.box(6, 5, 13, 8, skin)
    cv.hr(7, 12, 9, skin)                         # cằm thu (mềm)
    cv.px(6, 9, mix(skin, sd, .45))               # góc hàm mềm
    cv.px(13, 9, mix(skin, sd, .5))
    cv.hr(6, 13, 5, mix(skin, hair, .18))         # bóng mái trên trán
    cv.px(5, 5, hair)                             # tóc mai phủ mép
    cv.px(14, 5, mix(hair, hd, .5))
    if bald:
        cv.hr(5, 14, 4, mix(skin, hair, .35))
        cv.hr(6, 13, 3, mix(hair, skin, .35))
    elif style == 'short':
        cv.vr(5, 4, 7, hair)                      # tóc ngắn sát gáy
        cv.vr(14, 4, 7, mix(hair, hd, .45))
        cv.px(5, 8, mix(hair, hd, .5))
        cv.px(14, 8, mix(hair, hd, .6))
        cv.hr(5, 14, 5, mix(hair, hd, .25))
    else:
        cv.vr(5, 4, 9, hair)                      # lọn tóc mai
        cv.vr(14, 4, 9, mix(hair, hd, .45))
        cv.px(5, 8, mix(hair, hd, .35))
        cv.px(14, 9, mix(hair, hd, .6))
        # lọn tóc dài rủ qua vai (vẽ sau thân nên nằm trên áo)
        cv.vr(5, 10, 13 + (1 if st.get('_sway') else 0), hair)
        cv.vr(14, 10, 13, mix(hair, hd, .4))
        cv.px(5, 14, hd)
        cv.px(14, 14, hd)
        cv.px(5, 11, mix(hair, hd, .25))
        cv.px(14, 11, hd)
    # mắt to 2x2 + điểm sáng, mí mềm
    for ex in (7, 11):
        cv.hr(ex, ex + 1, 5, eye)
        cv.px(ex, 5, light(eye, .6))
        cv.hr(ex, ex + 1, 6, mix(eye, deep(eye), .55))
        cv.px(ex + 1, 6, deep(eye))
        cv.px(ex, 7, mix(skin, sd, .22))          # bọng mắt nhẹ
        cv.px(ex + 1, 7, mix(skin, sd, .22))
    cv.px(6, 7, mix(skin, hexc('#e08f80'), .32))  # má hồng
    cv.px(13, 7, mix(skin, hexc('#e08f80'), .32))
    cv.px(9, 7, mix(skin, sd, .4))                # mũi
    cv.px(10, 7, mix(skin, sd, .18))
    cv.hr(9, 10, 8, mix(lip, skin, .32))          # miệng
    cv.hr(8, 11, 9, mix(skin, sd, .35))           # bóng cằm
    cv.hr(9, 10, 10, mix(skin, sd, .6))           # cổ thon
    cv.px(8, 9, mix(skin, sd, .5))                # góc hàm mềm
    cv.px(11, 9, mix(skin, sd, .5))
    cv.px(6, 8, mix(skin, sd, .3))
    cv.px(13, 8, mix(skin, sd, .35))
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
        cv.hr(1, 18, max(0, browY - 2), hat)
        cv.hr(3, 16, max(0, browY - 3), light(hat, .18))
        cv.hr(0, 19, max(0, browY - 1), shade(hat, .74))
    elif g == 'crown':
        cv.hr(6, 13, max(0, t - 1), metal)
        for x in (6, 10, 13):
            cv.px(x, max(0, t - 2), light(metal, .25))
    elif g == 'circlet':
        cv.hr(6, 13, browY - 1, metal)
        cv.px(9, browY - 1, st.get('gem', metal))
    elif g == 'horns':
        horn = st.get('horn', hexc('#e8d0a8'))
        cv.vr(4, 2, 4, horn)
        cv.vr(15, 2, 4, horn)
        cv.px(4, 1, light(horn, .15))
        cv.px(15, 1, light(horn, .15))
    elif g == 'foxears':
        cv.px(5, 2, hat)
        cv.px(14, 2, hat)
        cv.px(5, 1, light(hat, .2))
        cv.px(14, 1, light(hat, .2))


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
    swing = (0, 1, 1, 0, -1, -1)[phase % 6] if mode == 'walk' else 0

    if side:
        x0, x1 = (7, 13) if near > 0 else (6, 12)
    else:
        x0, x1 = BL, BR
    main = cloth if not bare else skin
    main_d = cd if not bare else mix(skin, sd, .3)

    # ---- vai bo tròn (mềm, rộng bằng đai)
    cv.hr(x0 - 1, x1 + 1, sh + 1, main)
    cv.hr(x0 - 1, x1 + 1, sh + 2, main)
    cv.px(x0 - 1, sh + 1, mix(main, cd, .5))       # góc vai mềm
    cv.px(x1 + 1, sh + 1, main_d)
    cv.px(x0 - 1, sh + 2, mix(main, cl, .45) if not bare else skin)
    cv.px(x1 + 1, sh + 2, cd)
    # ---- thân trên
    cv.box(x0, sh, x1, waist, main)
    cv.vr(x1, sh, waist, main_d)
    cv.vr(x0, sh, waist, cl if not bare else mix(skin, sd, .16))
    cv.hr(x0 + 1, x1 - 1, sh, light(main, .22))
    if not bare:
        cv.px(x0, sh, mix(main, cl, .3))           # rim sáng nhẹ mép trái
        cv.px(x0 - 1, sh + 1, mix(main, cl, .18))
        cv.px(x1, sh, mix(main, cd, .5))
        cv.px(x1 + 1, sh + 1, mix(main, cd, .45))
        cv.hr(x0 + 1, x1 - 1, sh + 1, mix(main, cd, .3))    # bóng dưới cổ
        cv.px(x0 + 2, sh + 1, main)
        cv.px(x1 - 2, sh + 1, main)
        if x1 - x0 >= 6:
            cv.px(x0 + 3, sh + 2, mix(main, cd, .3))        # nếp áo mềm
            cv.px(x1 - 3, sh + 2, mix(main, cl, .22))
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
            if ph in (0, 1):        # lấy đà: tay co lên
                cv.hr(x1 + 1, x1 + 2, sh, main_d)
                cv.hr(x1 + 3, x1 + 3, sh + 1, skin)
            elif ph in (2, 3):      # vung ngang
                cv.hr(x1 + 1, x1 + 4, sh + 1, main_d)
                cv.hr(x1 + 5, x1 + 5, sh + 2, skin)
            elif ph == 4:           # duỗi hết đà
                cv.hr(x1 + 1, x1 + 5, sh + 2, main_d)
                cv.hr(x1 + 6, x1 + 6, sh + 3, skin)
            else:                   # thu tay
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
            cv.vr(ax, top, top + 2, mix(main, cl, .45) if s < 0 else mix(main_d, cd, .55))

    # ---- vận công / phép: hai tay nâng trước ngực (cầu lửa vẽ sau đầu)
    if mode == 'cast':
        ph = phase or 0
        k = ph / 4
        for s_, ax in ((-1, x0 - 1), (1, x1 + 1)):
            top = sh + 2 - int(3 * k)
            cv.vr(ax, top, waist, main if s_ < 0 else main_d)
            cv.px(ax, top - 1, mix(skin, sd, .3))    # bàn tay nâng
    # ---- bị thương: tay đỡ trước ngực
    if mode == 'hurt':
        for s_, ax in ((-1, x0 - 1), (1, x1 + 1)):
            cv.vr(ax, sh - 1, waist, main if s_ < 0 else main_d)
            cv.px(ax, sh - 2, mix(skin, sd, .25))

    # ---- kiếm đỏ chéo trước người (trừ khung chém do engine vẽ vũ khí)
    if mode in ('idle', 'walk', 'pose', 'dash') and st.get('sword', False):
        sword(cv, st, d, x1, waist)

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
        cv.vr(lx, y0, FOOT + b - 1, st.get('pants', cdd))
        cv.vr(lx + 1, y0, FOOT + b - 1, boots)
        cv.hr(lx - 1, lx + 1, FOOT + b - lift, boots)       # ủng rộng
        cv.hr(lx - 1, lx + 1, SOLE + b - lift, shade(boots, .8))
        cv.px(lx - 1, FOOT + b - lift, light(boots, .2))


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
    head(cv, st, d, bob if mode != 'atk' else (0 if phase == 0 else -1))
    if mode == 'cast':
        cast_orb(cv, st, d, phase)
    cv.dx = 0
    im = cv.im
    if outline:
        im = outline_pass(im, col=(38, 33, 47, 255))
    return im


def cast_orb(cv, st, d, phase):
    """Cầu lửa đỏ tụ trước ngực (vẽ sau đầu để không bị che)."""
    p = pal(st)
    k = (phase or 0) / 4
    r = 1 + int(k > .35) + int(k > .7)
    oy = WAIST - 1 - int(2 * k)
    cx = CX + (1 if d == 3 else -1 if d == 2 else 0)
    dark = mix(p['blade'], hexc('#2a0b12'), .5)
    cv.hr(cx - r, cx + r - 1, oy, dark)
    cv.hr(cx - r + 1, cx + r - 2, oy, p['blade'])
    cv.px(cx, oy - 1, p['blade'])
    cv.px(cx - r + 1, oy, p['blade_l'])
    cv.px(cx + r - 2, oy, p['blade_l'])
    if k > .6:
        cv.px(cx, oy + 1, mix(p['blade_l'], p['blade'], .4))


def sword(cv, st, d, x1, waist):
    """Kiếm đỏ cầm chéo: chuôi ở tay phải, mũi chĩa xuống trước chân trái."""
    p = pal(st)
    blade, bl = p['blade'], p['blade_l']
    grip = st.get('metal', hexc('#c9a24a'))
    if d in (2, 3):
        near = 1 if d == 3 else -1
        x = x1 + 2 if near > 0 else x1 - 6          # ngoài vạt áo, phía trước
        cv.vr(x, waist + 3, waist + 8, blade)       # lưỡi 1px
        cv.px(x, waist + 8, bl)                     # mũi sáng
        cv.hr(x - 1, x, waist + 2, grip)            # hộ thủ nối bàn tay
        cv.px(x, waist + 1, shade(grip, .8))        # chuôi
        return
    hy = waist + 2                       # hông phải
    for i in range(7):
        cv.px(x1 + 1 - i, hy + i, blade if i < 6 else bl)
    cv.px(x1 + 1, hy, bl)
    cv.hr(x1, x1 + 1, hy - 1, grip)      # hộ thủ
    cv.px(x1 + 1, hy - 2, grip)          # chuôi


def dying(cv, st, d, phase):
    """Ba khung gục: 0 quỵ gối, 1 ngã nghiêng, 2 nằm sấp."""
    p = pal(st)
    skin, sd = p['skin'], p['sd']
    hair, hd, hl = p['hair'], p['hd'], p['hl']
    cloth, cd, cdd = p['cloth'], p['cd'], p['cdd']
    trim = p['trim']
    boots = p['boots']
    blade = p['blade']
    if phase == 0:                                   # ---- quỵ gối
        cv.box(5, 6, 14, 13, hair)                   # tóc cúi
        cv.hr(5, 14, 6, hd)
        cv.box(7, 9, 12, 13, skin)                   # mặt
        cv.px(8, 10, mix(p['eye'], hd, .45))
        cv.px(11, 10, mix(p['eye'], hd, .45))
        cv.px(9, 12, mix(p['lip'], skin, .35))
        cv.vr(5, 7, 13, hd)
        cv.vr(14, 7, 13, hd)
        cv.box(6, 14, 13, 19, cloth)                 # thân
        cv.vr(6, 14, 19, p['cl'])
        cv.vr(13, 14, 19, cd)
        cv.hr(5, 14, 17, trim)                       # đai
        cv.hr(5, 14, 18, p['trd'])
        cv.box(4, 15, 5, 19, cd)                     # tay buông
        cv.box(14, 15, 15, 19, cd)
        cv.box(5, 19, 9, 23, boots)                  # chân quỳ
        cv.box(10, 20, 14, 23, boots)
        cv.hr(5, 14, 23, shade(boots, .75))
        cv.hr(3, 17, 21, blade)                      # kiếm rơi ngang
    elif phase == 1:                                 # ---- ngã nghiêng
        cv.box(1, 11, 8, 18, hair)                   # tóc xoà ngang
        cv.hr(1, 8, 11, hd)
        cv.vr(1, 11, 18, hd)
        cv.px(5, 11, hl)
        cv.box(3, 13, 8, 17, skin)                   # mặt nghiêng
        cv.px(4, 14, deep(hair))
        cv.px(6, 14, deep(hair))
        cv.px(3, 16, mix(p['lip'], skin, .35))
        cv.box(8, 13, 16, 19, cloth)                 # thân
        cv.vr(8, 14, 19, cdd)
        cv.hr(9, 16, 16, trim)                       # đai
        cv.hr(9, 16, 17, p['trd'])
        cv.hr(9, 16, 13, p['cl'])
        cv.box(7, 16, 9, 19, cd)                     # tay chống đất
        cv.box(15, 18, 19, 21, boots)                # chân co
        cv.hr(15, 19, 21, shade(boots, .8))
        cv.hr(2, 14, 21, blade)                      # kiếm rơi
        cv.px(2, 20, p['blade_l'])
        cv.hr(3, 12, 22, cdd)                        # vạt áo
    else:                                            # ---- nằm sấp
        cv.box(0, 14, 8, 19, hair)                   # tóc xoà sang trái
        cv.hr(0, 8, 14, hd)
        cv.vr(0, 14, 19, hd)
        cv.hr(3, 6, 14, hl)
        cv.box(1, 16, 7, 19, skin)                   # mặt nghiêng
        cv.px(2, 17, deep(hair))
        cv.px(4, 17, deep(hair))
        cv.hr(2, 5, 19, mix(skin, sd, .45))
        cv.box(7, 15, 16, 21, cloth)                 # thân
        cv.vr(7, 16, 21, cdd)
        cv.hr(8, 16, 18, trim)                       # đai
        cv.hr(8, 16, 19, p['trd'])
        cv.hr(8, 15, 15, p['cl'])
        cv.box(16, 16, 19, 21, boots)                # chân
        cv.hr(16, 19, 21, shade(boots, .8))
        cv.box(11, 22, 18, 23, cdd)                  # vạt áo xoè
        cv.hr(1, 12, 22, blade)                      # kiếm rơi
        cv.px(12, 22, p['blade_l'])
