"""Bộ vẽ nhân vật theo ảnh mẫu — vẽ ở 3× rồi thu về khung 20×24 (nhân vật cao 24px).

Vẽ chi tiết ở 60×72 rồi hạ mẫu (box filter) nên nét mềm, tóc/áo có khối như ảnh mẫu:
tóc bạc dài buộc chỏm, áo choàng đen viền đỏ, đai đỏ, mắt đỏ, kiếm đỏ cầm tay.

    im = render_mini(style, dir=0, mode='walk', phase=0)

Sheet: 4 hướng × 12 hàng = idle 2, walk 4, atk 4, dash 1, pose 1.
"""
from collections import Counter

from PIL import Image, ImageDraw

from spritelib import hexc, shade, light, deep, mix, outline_pass

SS = 3                   # hệ số phóng khi vẽ
W, H = 20, 24            # khung thành phẩm
PW, PH = W * SS, H * SS  # khung vẽ chi tiết

# mốc theo đơn vị thiết kế (1 đơn vị = SS pixel chi tiết)
TOP = 0
BROW = 4
EYE = 5
NOSE = 7
MOUTH = 8
CHIN = 8
NECK = 9
SH = 10
CHEST = 12
WAIST = 13
SASH = 14
SKIRT = 15
LEG = 20
FOOT = 22
SOLE = 23

FL, FR = 6, 13
CX = 10


def u(v):
    return int(round(v * SS))


class Mini:
    """Bảng vẽ: `px/hr/vr/box` dùng đơn vị thiết kế, `h*` dùng pixel chi tiết."""

    def __init__(self):
        self.im = Image.new('RGBA', (PW, PH), (0, 0, 0, 0))
        self.d = ImageDraw.Draw(self.im)
        self.dx = 0                    # dịch ngang (pixel chi tiết)

    # --- pixel chi tiết
    def hpx(self, x, y, c):
        if 0 <= x < PW and 0 <= y < PH:
            self.im.putpixel((int(x), int(y)), c)

    def hr_(self, hx0, hy0, hx1, hy1, c):
        hx0, hx1 = min(hx0, hx1) + self.dx, max(hx0, hx1) + self.dx
        hy0, hy1 = min(hy0, hy1), max(hy0, hy1)
        hx0, hy0 = max(0, hx0), max(0, hy0)
        hx1, hy1 = min(PW - 1, hx1), min(PH - 1, hy1)
        if hx0 <= hx1 and hy0 <= hy1:
            self.d.rectangle([hx0, hy0, hx1, hy1], fill=c)

    def hbox(self, hx0, hy0, hx1, hy1, c):
        self.hr_(hx0, hy0, hx1, hy1, c)

    def hline(self, hx0, hx1, hy, c):
        self.hr_(hx0, hy, hx1, hy, c)

    def hcol(self, hx, hy0, hy1, c):
        self.hr_(hx, hy0, hx, hy1, c)

    # --- đơn vị thiết kế (1 đơn vị = SS pixel)
    def px(self, x, y, c):
        self.hr_(u(x), u(y), u(x) + SS - 1, u(y) + SS - 1, c)

    def hr(self, x0, x1, y, c):
        self.hr_(u(min(x0, x1)), u(y), u(max(x0, x1)) + SS - 1, u(y) + SS - 1, c)

    def vr(self, x, y0, y1, c):
        self.hr_(u(x), u(min(y0, y1)), u(x) + SS - 1, u(max(y0, y1)) + SS - 1, c)

    def box(self, x0, y0, x1, y1, c):
        self.hr_(u(min(x0, x1)), u(min(y0, y1)), u(max(x0, x1)) + SS - 1, u(max(y0, y1)) + SS - 1, c)


def pal(st):
    skin = st['skin']
    hair = st['hair']
    cloth = st.get('cloth', hexc('#2b2333'))
    trim = st.get('trim', hexc('#8e2f47'))
    return dict(
        skin=skin, sd=shade(skin, .84), sdd=shade(skin, .68), sl=light(skin, .18),
        hair=hair, hd=shade(hair, .78), hdd=shade(hair, .62), hl=light(hair, .34),
        eye=st.get('eye', deep(skin)), lip=st.get('lip', shade(skin, .6)),
        cloth=cloth, cd=shade(cloth, .78), cl=light(cloth, .22), cdd=shade(cloth, .6),
        trim=trim, trl=light(trim, .26), trd=shade(trim, .68),
        boots=st.get('boots', shade(cloth, .5)), metal=st.get('metal', hexc('#c9a24a')),
        blade=st.get('blade', hexc('#b32b3c')), blade_l=hexc('#ff6a6a'),
    )


# ---------------------------------------------------------------------------
#  Tóc phía sau (vẽ trước thân)
# ---------------------------------------------------------------------------
def hair_back(cv, st, d, bob=0, mode='walk', phase=0):
    p = pal(st)
    hair, hd, hdd, hl = p['hair'], p['hd'], p['hdd'], p['hl']
    t = u(TOP + bob)
    sway = 1 if (mode in ('walk', 'dash') and phase in (1, 3)) else 0

    if d == 1:                                   # nhìn sau
        cv.hr_(16, t + 6, 44, u(12), hair)                       # tấm tóc phủ lưng
        cv.hr_(13, t + 9, 47, u(10), hair)
        cv.hbox(18, u(11), 42, u(13) + sway, hair)               # tóc dài
        cv.hbox(20, u(13), 40, u(15) + sway, hair)
        for x in (22, 30, 38):
            cv.hcol(x, t + 10, u(12) + sway, hdd)                # lọn tóc
        cv.hline(15, 46, u(11) + sway, hd)
        cv.hcol(16, t + 8, u(11) + sway, hd)
        cv.hcol(44, t + 8, u(11) + sway, hd)
        return

    if d in (2, 3):                              # nhìn nghiêng
        near = 1 if d == 3 else -1
        bx = 34 if near > 0 else 12              # khối tóc phía sau
        cv.hbox(bx, t + 5, bx + 12, u(13) + sway, hair)          # tóc phủ gáy
        cv.hbox(bx + (10 if near > 0 else 0), t + 7, bx + (12 if near > 0 else 2), u(13) + sway, hd)
        cv.hline(bx, bx + 12, u(13) + sway, hdd)
        cv.hbox(bx + (3 if near > 0 else 3), u(9), bx + 9, u(11), hair)
        return

    # nhìn thẳng: hai lọn tóc dài rủ tới gần gối
    cv.hbox(8, u(6), 16, u(16) + sway, hair)
    cv.hbox(44, u(6), 52, u(16) + sway, hair)
    cv.hbox(10, u(16) + sway, 14, u(18) + sway, hair)
    cv.hbox(46, u(16) + sway, 50, u(18) + sway, hair)
    cv.hcol(8, u(7), u(16) + sway, hdd)
    cv.hcol(51, u(7), u(16) + sway, hdd)
    cv.hbox(12, u(7), 16, u(11) + sway, hair)
    cv.hbox(44, u(7), 48, u(11) + sway, hair)
    cv.hcol(15, u(8), u(15) + sway, hdd)
    cv.hcol(44, u(8), u(15) + sway, hdd)


# ---------------------------------------------------------------------------
#  Đầu
# ---------------------------------------------------------------------------
def head(cv, st, d, bob=0):
    p = pal(st)
    skin, sd, sdd, sl = p['skin'], p['sd'], p['sdd'], p['sl']
    hair, hd, hdd, hl = p['hair'], p['hd'], p['hdd'], p['hl']
    eye = p['eye']
    lip = mix(p['lip'], skin, .35)
    style = st.get('hair_style', 'flow')
    t = u(TOP + bob)
    brow = u(BROW + bob)
    eyeY = u(EYE + bob)
    chin = u(CHIN + bob)
    cy = u(9 + bob)                               # hàng cổ

    if d == 1:                                    # sau lưng
        cv.hbox(15, t + 3, 45, cy - 2, hair)
        cv.hcol(15, t + 4, cy - 2, hd)
        cv.hcol(45, t + 4, cy - 2, hd)
        for x in (23, 30, 37):
            cv.hcol(x, t + 6, cy - 4, hdd)
        cv.hline(19, 41, t + 4, hl)
        ponytail(cv, st, t, d)
        gear(cv, st, d, bob)
        return

    if d in (2, 3):                               # nghiêng
        near = 1 if d == 3 else -1
        fx0, fx1 = (21, 39) if near > 0 else (18, 36)
        nose = fx1 if near > 0 else fx0
        cv.hbox(fx0, brow + 2, fx1, chin - 4, skin)              # mặt
        cv.hbox(fx0 + (2 if near > 0 else 0), chin - 3, fx1 - (0 if near > 0 else 2), chin - 1, skin)
        cv.hcol(nose, brow + 5, chin - 6, sd)                    # sống mũi
        cv.hline(nose - (2 if near > 0 else 0), nose + (2 if near > 0 else 0), chin - 3, lip)
        cv.hpx(nose + (1 if near < 0 else -1), chin - 8, sdd)
        ex = fx1 - 10 if near > 0 else fx0 + 4
        cv.hbox(ex, eyeY + 2, ex + 7, eyeY + 7, deep(hair))       # mắt
        cv.hbox(ex + 1, eyeY + 3, ex + 6, eyeY + 6, eye)
        cv.hpx(ex + 2, eyeY + 4, light(eye, .7))
        # tóc trên đầu
        cv.hbox(fx0 - 6, t + 3, fx1 + 3, brow + 5, hair)
        cv.hcol(fx0 - 6 if near > 0 else fx1 + 3, t + 5, brow + 5, hd)
        cv.hline(fx0 - 4, fx1, t + 4, hl)
        cv.hpx(nose, brow, hair)                                  # lọn mái
        cv.hpx(nose + (1 if near < 0 else -1), brow + 1, hair)
        cv.hbox(fx0 if near < 0 else fx1 - 1, brow + 2, fx0 + 1 if near < 0 else fx1, chin + 3, hair)
        cv.hline(fx0 + 6, fx1 - 4, cy, mix(skin, sd, .45))        # cổ
        ponytail(cv, st, t, d)
        gear(cv, st, d, bob)
        return

    # ---- nhìn thẳng
    # khối tóc: đỉnh thuôn, hai bên xoè tới ngang má
    cv.hbox(21, t, 39, t + 4, hair)
    cv.hbox(16, t + 2, 44, t + 8, hair)
    cv.hbox(13, t + 6, 47, u(4), hair)
    cv.hcol(13, t + 8, u(4), hd)
    cv.hcol(46, t + 8, u(4), hd)
    cv.hline(21, 33, t + 2, hl)                    # ánh sáng trên tóc
    cv.hpx(22, t + 4, hl)
    cv.hline(18, 42, t + 5, mix(hair, hl, .5))
    # lọn tóc: đường tách tối trong khối tóc
    cv.hcol(20, t + 3, u(4) - 4, hd)
    cv.hcol(39, t + 3, u(4) - 4, hd)
    cv.hpx(21, t + 4, hd)
    cv.hpx(38, t + 4, hd)
    # mặt: 4..8 (5 hàng)
    cv.hbox(u(FL), u(4), u(FR) + 2, chin, skin)
    cv.hbox(u(FL) + 3, chin + 1, u(FR) - 1, chin + 1, skin)      # cằm thon
    cv.hcol(u(FR) + 2, u(4) + 2, chin - 1, mix(skin, sd, .45))
    cv.hcol(u(FL), u(4) + 2, chin - 1, mix(skin, sd, .18))
    cv.hline(u(FL) + 2, u(FL) + 5, u(4) + 1, sl)
    # tóc mai rủ hai bên má
    cv.hbox(13, u(4) - 1, 17, u(8), hair)
    cv.hbox(43, u(4) - 1, 47, u(8), hair)
    cv.hcol(13, u(4) + 2, u(8), hdd)
    cv.hcol(46, u(4) + 2, u(8), hdd)
    # mái răng cưa rủ xuống trán
    for hx0, hx1, hy in ((16, 20, u(4) - 2), (22, 25, u(4) - 3), (28, 31, u(4) - 2),
                         (34, 37, u(4) - 3), (40, 44, u(4) - 2)):
        cv.hbox(hx0, hy, hx1, u(4) + 1, hair)
    cv.hpx(20, u(4) + 2, hair)
    cv.hpx(34, u(4) + 2, hair)
    # lông mày + mắt đỏ to
    for ex in (u(FL) + 2, u(FR) - 8):
        cv.hline(ex, ex + 6, eyeY - 1, mix(skin, sd, .5))
        cv.hbox(ex, eyeY, ex + 6, eyeY + 6, deep(hair))          # viền mắt
        cv.hbox(ex + 1, eyeY + 1, ex + 5, eyeY + 5, eye)
        cv.hbox(ex + 1, eyeY + 4, ex + 5, eyeY + 5, mix(eye, deep(eye), .55))
        cv.hpx(ex + 2, eyeY + 1, mix(eye, light(eye, .95), .95))  # điểm sáng
        cv.hpx(ex + 1, eyeY + 1, light(eye, .6))
        cv.hpx(ex + 4, eyeY + 2, mix(eye, light(eye, .3), .5))
    # má hồng, mũi, miệng
    cv.hpx(u(FL) + 1, chin - 2, mix(skin, hexc('#e08f80'), .3))
    cv.hpx(u(FR) + 1, chin - 2, mix(skin, hexc('#e08f80'), .3))
    cv.hpx(CX * SS, u(NOSE) + 1, sd)
    cv.hline(CX * SS - 2, CX * SS + 2, u(MOUTH) + 1, lip)
    cv.hpx(CX * SS - 1, u(MOUTH), mix(lip, skin, .5))
    # cổ
    cv.hbox(26, cy - 1, 34, cy + 3, mix(skin, sd, .5))
    ponytail(cv, st, t, d)
    gear(cv, st, d, bob)


def ponytail(cv, st, t, d):
    """Chỏm tóc buộc trên đỉnh đầu (như ảnh mẫu)."""
    p = pal(st)
    hair, hd, hl = p['hair'], p['hd'], p['hl']
    if st.get('hair_style', 'flow') not in ('flow', 'long', 'bun'):
        return
    if d == 1:
        cv.hbox(25, t - 4, 35, t + 4, hair)
        cv.hcol(25, t - 3, t + 3, hd)
        cv.hline(27, 33, t - 2, hl)
    else:
        cv.hbox(26, t - 5, 34, t + 3, hair)
        cv.hpx(28, t - 4, hl)
        cv.hpx(29, t - 3, hl)
        cv.hbox(24, t - 6, 28, t - 1, hd)          # lọn tóc vểnh
    cv.hline(25, 35, t - 6 if d != 1 else t - 5, hair)


# ---------------------------------------------------------------------------
#  Mũ / mão / sừng
# ---------------------------------------------------------------------------
def gear(cv, st, d, bob=0):
    g = st.get('headgear')
    if not g:
        return
    t, brow = u(TOP + bob), u(BROW + bob)
    metal = st.get('metal', hexc('#c9a24a'))
    hat = st.get('hat', st.get('cloth', metal))
    if g == 'strawhat':
        cv.hbox(2, brow - 9, 58, brow - 4, hat)
        cv.hbox(8, brow - 13, 52, brow - 9, hat)
        cv.hline(2, 58, brow - 3, shade(hat, .74))
        cv.hline(10, 50, brow - 12, light(hat, .2))
    elif g == 'crown':
        cv.hbox(20, t - 4, 40, t + 1, metal)
        for x in (21, 28, 35):
            cv.hpx(x, t - 6, light(metal, .3))
    elif g == 'circlet':
        cv.hline(18, 42, brow - 1, metal)
        cv.hpx(30, brow - 2, st.get('gem', metal))
    elif g == 'horns':
        horn = st.get('horn', hexc('#e8d0a8'))
        cv.hbox(12, t - 2, 16, t + 6, horn)
        cv.hbox(44, t - 2, 48, t + 6, horn)
    elif g == 'foxears':
        cv.hbox(10, t - 6, 18, t + 4, hat)
        cv.hbox(42, t - 6, 50, t + 4, hat)


# ---------------------------------------------------------------------------
#  Thân, áo choàng, tay, chân, kiếm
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
    sh, waist, sash = u(SH + b), u(WAIST + b), u(SASH + b)
    side = d in (2, 3)
    near = 1 if d == 3 else -1
    swing = (0, 1, 1, 0, -1, -1)[phase % 6] if mode == 'walk' else 0

    if side:
        bx0, bx1 = (18, 42) if near > 0 else (20, 44)
    else:
        bx0, bx1 = 18, 42

    main = cloth if not bare else skin
    main_d = cd if not bare else mix(skin, sd, .3)

    # ---- thân trên
    cv.hbox(bx0, sh, bx1, waist, main)
    cv.hcol(bx1, sh, waist, main_d)
    cv.hcol(bx0, sh, waist, cl if not bare else mix(skin, sd, .2))
    cv.hline(bx0 + 2, bx1 - 2, sh, light(main, .28))
    if bare:
        cv.hline(bx0 + 3, bx1 - 3, u(CHEST + b), mix(skin, sd, .3))
        cv.hpx(bx0 + 5, u(CHEST + b), mix(skin, hexc('#c98a6a'), .2))
        cv.hpx(bx1 - 5, u(CHEST + b), mix(skin, hexc('#c98a6a'), .2))
        if garment == 'halter':
            cv.hbox(bx0, u(CHEST + b) - 3, bx1, u(CHEST + b) + 4, cloth)
            cv.hline(bx0, bx1, u(CHEST + b) + 2, shade(cloth, .8))
    else:
        # cổ áo chéo đỏ như áo choàng
        cv.hbox(27, sh - 1, 33, sh + 1, mix(skin, sd, .6))
        cv.hline(21, 27, sh + 1, trim)
        cv.hline(33, 39, sh + 1, trim)
        cv.hbox(bx0 + 4, sh + 2, bx0 + 7, waist - 1, trim)
        cv.hbox(bx0 + 7, sh + 2, bx0 + 9, waist - 1, trd)
        cv.hcol(bx0 + 4, sh + 2, waist - 1, trl)
        cv.hpx(bx1 - 4, sh + 3, p['metal'])
        cv.hline(bx0, bx1, sh + 1, mix(main, light(main, .3), .5))
        # nếp gấp áo
        cv.hcol(28, u(CHEST + b), waist - 2, main_d)
        cv.hcol(33, u(CHEST + b) + 2, waist - 2, main_d)
        # đai lưng
        cv.hbox(bx0 - 2, sash, bx1 + 2, sash + 5, trim)
        cv.hline(bx0 - 2, bx1 + 2, sash + 4, trd)
        cv.hline(bx0, bx1 - 2, sash + 1, trl)
        cv.hbox(bx0 - 5, sash + 1, bx0 - 2, sash + 12, trim)     # vạt đai buông
        cv.hline(bx0 - 5, bx0 - 2, sash + 11, trd)

    # ---- vạt áo / khố
    if bare:
        cv.hbox(bx0 + 2, sash + 6, bx1 - 2, u(LEG + b) - 2, st.get('pants', cloth))
        cv.hline(bx0, bx1, sash + 6, trim)
    else:
        for i, hy in enumerate(range(sash + 6, u(LEG + b))):
            k = i / max(1, u(LEG + b) - sash - 7)
            out = int(k * 5)
            cv.hbox(bx0 - out, hy, bx1 + out, hy, main)
            cv.hcol(bx0 - out, hy, hy, cl)
            cv.hcol(bx1 + out, hy, hy, main_d)
        sway = swing * 2 if mode == 'walk' else 0
        cv.hbox(bx0 - 5 + sway, u(LEG + b) - 3, bx1 + 5 + sway, u(LEG + b) - 1, cd)
        cv.hline(bx0 - 4 + sway, bx1 + 4 + sway, u(LEG + b) - 1, cl)
        cv.hcol(29, sash + 6, u(LEG + b) - 2, cdd)               # đường xẻ trước
        cv.hcol(31, sash + 6, u(LEG + b) - 2, cdd)

    # ---- tay áo rộng
    if mode == 'atk':
        ph = (phase or 0)
        for s, ax in ((-1, bx0 - 9), (1, bx1 + 1)):
            if s < 0:
                cv.hbox(ax + 3, sh + 2, ax + 9, sh + 12, main_d)
                cv.hbox(ax + 4, sh + 12, ax + 8, sh + 15, mix(skin, sd, .25))
                continue
            if ph == 0:      # lấy đà: tay co sau lưng
                cv.hbox(ax - 2, sh + 1, ax + 4, sh + 8, main_d)
                cv.hbox(ax + 2, sh + 8, ax + 6, sh + 11, mix(skin, sd, .25))
            elif ph == 1:    # giữ đà
                cv.hbox(ax, sh + 1, ax + 6, sh + 9, main_d)
                cv.hbox(ax + 5, sh + 8, ax + 9, sh + 11, mix(skin, sd, .25))
            elif ph == 2:    # vung ngang
                cv.hbox(ax, sh + 3, ax + 12, sh + 8, main_d)
                cv.hbox(ax + 10, sh + 6, ax + 15, sh + 9, mix(skin, sd, .25))
            elif ph == 3:    # duỗi hết
                cv.hbox(ax, sh + 4, ax + 14, sh + 8, main_d)
                cv.hbox(ax + 12, sh + 5, ax + 17, sh + 8, mix(skin, sd, .25))
            elif ph == 4:    # theo đà chéo xuống
                cv.hbox(ax, sh + 6, ax + 12, sh + 12, main_d)
                cv.hbox(ax + 10, sh + 11, ax + 15, sh + 14, mix(skin, sd, .25))
            else:            # thu tay
                cv.hbox(ax, sh + 2, ax + 7, sh + 9, main_d)
                cv.hbox(ax + 5, sh + 8, ax + 9, sh + 11, mix(skin, sd, .25))
    else:
        for s, ax in ((-1, bx0 - 9), (1, bx1 + 1)):
            if side and s != near:
                continue
            bot = waist + 8 + (3 if (swing and s == swing) else 0)
            cuff = light(cloth, .12)
            ax0 = ax - 2 if s < 0 else ax
            cv.hbox(ax0, sh + 2, ax0 + 10, bot, cuff if s < 0 else shade(cloth, .84))   # tay áo rộng
            cv.hcol(ax0 if s < 0 else ax0 + 9, sh + 4, bot - 1, cl if s < 0 else cdd)
            cv.hbox(ax0 + 3, bot + 1, ax0 + 6, bot + 4, mix(skin, sd, .25))  # bàn tay
            cv.hline(ax0, ax0 + 9, bot, trd)                                 # gấu tay áo

    # ---- chân / ủng
    legy = u(LEG + b)
    if side:
        fxs = [(20, 0), (32, 1)] if near > 0 else [(18, 0), (30, 1)]
    else:
        fxs = [(19, 0), (33, 1)]
    for lx, i in fxs:
        lift = 0
        if mode == 'walk' and swing:
            lift = 1 if i == (0 if swing > 0 else 1) else 0
        hy = legy - u(lift)
        cv.hbox(lx, hy, lx + 7, u(FOOT + b), st.get('pants', cdd))
        cv.hbox(lx, u(FOOT + b) - 4, lx + 8, u(SOLE + b) - u(lift), boots)
        cv.hline(lx, lx + 8, u(FOOT + b) - 5, light(boots, .45))
        cv.hpx(lx + 1, u(SOLE + b) - u(lift), light(boots, .5))

    # ---- bị thương: hai tay giơ lên đỡ
    if mode == 'hurt':
        for s_, ax in ((-1, bx0 - 9), (1, bx1 + 1)):
            cv.hbox(ax + 2, sh - 2, ax + 8, waist + 2, main if s_ < 0 else main_d)
            cv.hbox(ax + 3, sh - 5, ax + 7, sh - 1, mix(skin, sd, .25))
        cv.hbox(bx0 - 2, sash + 6, bx1 + 2, u(LEG) - 2, main)
        cv.hline(bx0 - 2, bx1 + 2, u(LEG) - 2, cdd)

    # ---- vận công: hai tay giơ, ngọn lửa đỏ trong tay
    if mode == 'cast':
        ph = phase or 0
        k = ph / 4
        for s, ax in ((-1, bx0 - 9), (1, bx1 + 1)):
            tip = int(sh + 6 - 8 * k)
            cv.hbox(ax + 2, tip, ax + 8, waist + 2, main if s < 0 else main_d)
            cv.hbox(ax + 3, tip - 3, ax + 7, tip + 1, mix(skin, sd, .22))   # bàn tay giơ
            r = 2 + int(3 * k)
            cx0, cy0 = ax + 5, tip - 5
            cv.hbox(cx0 - r, cy0 - r, cx0 + r, cy0 + r, mix(p['blade'], hexc('#000000'), .3 * (1 - k)))
            cv.hbox(cx0 - r + 1, cy0 - r + 1, cx0 + r - 1, cy0 + r - 1, p['blade'])
            cv.hbox(cx0 - 1, cy0 - 1, cx0 + 1, cy0 + 1, p['blade_l'])
            cv.hpx(cx0, cy0, light(p['blade_l'], .5))
        # vạt áo bay
        cv.hbox(bx0 - 3, sash + 6, bx1 + 3, u(LEG) - 2, main)
        cv.hline(bx0 - 3, bx1 + 3, u(LEG) - 2, cdd)

    # ---- kiếm đỏ cầm tay (trừ khung chém: engine tự vẽ vũ khí)
    if mode not in ('atk', 'cast', 'hurt') and st.get('sword', True):
        sword(cv, st, d, mode, phase, bx1, waist)


def sword(cv, st, d, mode, phase, bx1, waist):
    p = pal(st)
    blade, bl = p['blade'], p['blade_l']
    grip = st.get('metal', hexc('#c9a24a'))
    if d in (2, 3):
        near = 1 if d == 3 else -1
        x = bx1 + 4 if near > 0 else bx1 - 6
        cv.hbox(x, waist + 2, x + 3, waist + 16, blade)
        cv.hpx(x + 1, waist + 4, bl)
        cv.hpx(x + 2, waist + 8, bl)
        cv.hline(x, x + 3, waist + 17, light(blade, .2))
        cv.hline(x - 1, x + 4, waist + 1, grip)
        return
    # chéo từ tay phải xuống mũi chân trái, như ảnh mẫu
    for i in range(24):
        hx = int(48 - i * 1.0)
        hy = int(waist + 6 + i * 0.8)
        cv.hbox(hx, hy, hx + 3, hy + 1, blade)
        cv.hcol(hx + 1, hy, hy + 1, mix(blade, bl, .5))
        cv.hpx(hx + 1, hy, bl)
        if i % 6 == 2:
            cv.hpx(hx, hy, light(bl, .5))
    cv.hbox(47, waist + 2, 50, waist + 7, grip)          # chuôi
    cv.hline(45, 51, waist + 8, light(grip, .3))         # chắn tay


def dying(cv, st, d, phase):
    """Ba khung gục: 0 quỵ gối, 1 ngã nghiêng, 2 nằm sấp."""
    p = pal(st)
    skin, sd = p['skin'], p['sd']
    hair, hd, hdd = p['hair'], p['hd'], p['hdd']
    cloth, cd, cdd = p['cloth'], p['cd'], p['cdd']
    trim, trd = p['trim'], p['trd']
    boots = p['boots']
    blade = p['blade']

    if phase == 0:                                   # quỵ gối, đầu cúi
        cv.hbox(16, 44, 44, 62, cloth)                        # thân
        cv.hbox(14, 58, 46, 64, cd)
        cv.hcol(16, 46, 62, cd)
        cv.hline(18, 42, 50, trim)                            # đai
        cv.hline(18, 42, 51, trd)
        cv.hbox(18, 58, 26, 70, boots)                        # gối quỳ
        cv.hbox(34, 62, 42, 70, boots)
        cv.hbox(22, 28, 38, 44, skin)                         # mặt cúi
        cv.hbox(18, 22, 42, 32, hair)                         # tóc phủ
        cv.hcol(18, 24, 32, hd)
        cv.hcol(42, 24, 32, hd)
        cv.hline(23, 37, 34, deep(hair))
        cv.hpx(26, 36, deep(hair))
        cv.hpx(33, 36, deep(hair))
        cv.hbox(10, 44, 18, 60, cdd)                          # tay chống
        cv.hbox(42, 44, 50, 60, cdd)
        cv.hbox(8, 58, 16, 64, mix(skin, sd, .3))
    elif phase == 1:                                 # ngã nghiêng
        cv.hbox(20, 36, 50, 60, cloth)                        # thân
        cv.hbox(18, 54, 54, 62, cd)
        cv.hline(22, 48, 44, trim)
        cv.hbox(6, 26, 28, 44, hair)                          # tóc
        cv.hbox(10, 34, 24, 44, skin)                         # mặt
        cv.hpx(14, 38, deep(hair))
        cv.hpx(20, 38, deep(hair))
        cv.hcol(6, 28, 44, hd)
        cv.hline(8, 26, 30, hl_of(p))
        cv.hbox(46, 54, 58, 62, boots)
        cv.hbox(12, 44, 20, 52, cdd)                          # tay
        cv.hbox(38, 40, 46, 46, mix(skin, sd, .3))
        cv.hbox(30, 60, 50, 62, blade)                        # kiếm rơi
    else:                                            # nằm sấp
        cv.hbox(2, 44, 34, 54, hair)                          # tóc xoà
        cv.hbox(4, 46, 30, 52, hd)
        cv.hbox(6, 40, 18, 48, skin)                          # mặt nghiêng
        cv.hpx(10, 43, deep(hair))
        cv.hpx(15, 43, deep(hair))
        cv.hbox(16, 44, 48, 58, cloth)                        # lưng áo
        cv.hbox(18, 54, 46, 58, cd)
        cv.hline(18, 46, 50, trim)                            # đai
        cv.hline(18, 46, 51, trd)
        cv.hbox(40, 46, 52, 54, boots)
        cv.hbox(52, 44, 58, 50, mix(skin, sd, .3))            # tay duỗi
        cv.hbox(24, 60, 56, 62, blade)                        # kiếm rơi
        cv.hline(22, 54, 62, cd)


def hl_of(p):
    return mix(p['hair'], light(p['hair'], .3), .5)


def downscale(im, ss=SS, cut=.42):
    """Thu 3× về 1× bằng màu trội trong mỗi ô — nét cứng như pixel art."""
    src = im.load()
    out = Image.new('RGBA', (im.width // ss, im.height // ss), (0, 0, 0, 0))
    dst = out.load()
    for oy in range(out.height):
        for ox in range(out.width):
            cnt = Counter()
            solid = 0
            for y in range(oy * ss, oy * ss + ss):
                for x in range(ox * ss, ox * ss + ss):
                    c = src[x, y]
                    if c[3] >= 110:
                        cnt[c] += 1
                        solid += 1
            if solid >= ss * ss * cut:
                dst[ox, oy] = cnt.most_common(1)[0][0]
    return out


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
        bob = 0
    elif mode == 'dead':
        dying(cv, st, d, min(2, phase))
        im = downscale(cv.im)
        return outline_pass(im, k=.5) if outline else im
    elif mode == 'pose':
        bob = -1
    if mode == 'hurt':
        cv.dx = -3 if phase == 0 else (3 if phase == 1 else 0)
    hair_back(cv, st, d, bob, mode, phase)
    body(cv, st, d, bob, phase, mode)
    head(cv, st, d, bob)
    cv.dx = 0
    im = downscale(cv.im)                         # hạ mẫu 3× giữ nét
    if outline:
        im = outline_pass(im, k=.5)
    return im
