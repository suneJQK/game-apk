"""Bộ vẽ nhân vật cỡ nhỏ 20x30 (một nửa khung 40x60).

Vẽ thẳng ở cỡ nhỏ, đầu to kiểu chibi (12 hàng), thân 8px, tay chân thon có
đường phân cách; dùng bảng màu trong `tools/styles.py` nên ngoại trang vẫn
đổi màu đúng.

    im = render_mini(style, dir=0, mode='walk', phase=0)

Sheet: 4 hướng × 12 hàng = idle 2, walk 4, atk 4, dash 1, pose 1.
"""
from PIL import Image, ImageDraw

from spritelib import hexc, shade, light, deep, mix, outline_pass

W, H = 20, 30
CX = 10

TOP = 1         # đỉnh tóc
HAIR_END = 4    # hàng cuối của khối tóc
BROW = 5        # lông mày
EYE = 7         # mắt (2 hàng: 7-8)
NOSE = 9
MOUTH = 10
CHIN = 10
NECK = 11
SH = 12         # vai
CHEST = 14
WAIST = 17
HIP = 18
LEG = 21        # chân bắt đầu
KNEE = 24
FOOT = 28

FL, FR = 6, 13  # mép mặt / thân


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
#  Đầu (12 hàng, rộng 12px)
# ---------------------------------------------------------------------------

def head(cv, st, d, bob=0):
    skin = st['skin']
    sd = shade(skin, .84)
    sdd = mix(skin, sd, .45)
    sl = light(skin, .18)
    hair = st['hair']
    hd = shade(hair, .72)
    hl = mix(hair, light(hair, .30), .5)
    eye = st.get('eye', deep(skin))
    lip = st.get('lip', shade(skin, .62))
    style = st.get('hair_style', 'tie')
    pin = st.get('pin') or st.get('metal')
    t = TOP + bob
    browY = BROW + bob
    eyeY = EYE + bob
    chin = CHIN + bob

    if d == 1:                                   # ---------- nhìn sau lưng
        cv.box(5, t + 1, 14, chin, hair)
        cv.px(7, t + 1, hl)
        cv.px(8, t + 1, mix(hair, hl, .5))
        cv.hr(5, 14, chin, hd)
        cv.vr(9, t + 2, chin - 1, hd)
        cv.vr(10, t + 2, chin - 1, hd)
        cv.box(4, t + 2, 5, chin - 2, hair)
        cv.box(14, t + 2, 15, chin - 2, hd)
        if style == 'bun':
            cv.box(8, t - 1, 11, t, hair)
            cv.hr(9, 10, t - 1, hl)
        if style in ('long', 'wolf'):
            cv.box(6, chin, 13, chin + 2, hair)
        cv.box(9, chin + 1, 10, chin + 1, sd)
        gear(cv, st, d, bob)
        return

    if d in (2, 3):                              # ---------- nhìn nghiêng
        near = 1 if d == 3 else -1               # near = 1: quay sang phải
        fx0, fx1 = (8, 13) if near > 0 else (6, 11)          # mặt 6px
        nose = fx1 if near > 0 else fx0                      # sống mũi phía trước
        bk = fx0 - 1 if near > 0 else fx1 + 1                # khối tóc sau đầu
        cv.box(fx0, browY, fx1, chin - 1, skin)              # mặt
        cv.hr(fx0, fx1 - (1 if near > 0 else -1), chin, skin)  # cằm
        cv.vr(nose, eyeY + 1, chin - 2, mix(skin, sd, .35))  # sống mũi
        cv.px(nose, eyeY + 2, sdd)
        cv.px(nose, chin - 1, mix(lip, skin, .5))            # môi
        cv.px(nose, browY, sl)                               # trán
        ex = fx1 - 2 if near > 0 else fx0 + 1                # mắt gần mũi
        cv.hr(ex, ex + 1, eyeY - 1, deep(hair))              # mi
        cv.hr(ex, ex + 1, eyeY, eye)                         # tròng
        cv.px(ex + (1 if near > 0 else 0), eyeY, light(eye, .55))
        cv.px(ex, eyeY + 1, mix(skin, sd, .26))              # bọng mắt
        # tóc: đỉnh + khối sau đầu + tóc mai
        cv.hr(fx0 - 1, fx1 + 1, t, hair)
        cv.hr(fx0, fx1, t + 1, hair)
        cv.px(fx0 + 2, t + 1, hl)
        cv.px(fx0 + 3, t + 1, mix(hair, hl, .35))
        cv.box(bk - 1, t + 1, bk + 1, chin - 3, hair)        # gáy
        cv.vr(bk + (1 if near > 0 else -1), t + 2, chin - 3, hd)
        cv.px(fx0 if near < 0 else fx1, browY, hair)         # lọn mái
        cv.px(fx0 + 1 if near < 0 else fx1 - 1, browY, hair)
        cv.px(fx1 if near < 0 else fx0, browY, skin)
        for x in (fx0 + 1, fx0 + 4):
            cv.px(x, t - 1, hair)                            # đỉnh hơi nhọn
        if style in ('bun', 'tie'):
            cv.hr(fx0 + 2, fx0 + 4, t - 1, hair)
            cv.px(fx0 + 3, t - 1, hl)
        if style in ('long', 'wolf'):
            cv.box(bk - 1, browY + 2, bk + 1, chin + 2, hair)
        cv.hr(fx0 + 2, fx1 - 2, chin + 1, sd)                # cổ
        gear(cv, st, d, bob)
        return

    # ------------------- nhìn thẳng -------------------
    # tóc: đỉnh nhọn + khối tóc 10px + mái ba lọn
    for x in (6, 9, 12):
        cv.px(x, t, hair)
    cv.hr(5, 14, t + 1, hair)
    cv.px(7, t + 1, hl)
    cv.px(8, t + 1, mix(hair, hl, .5))
    cv.hr(5, 14, t + 2, hair)
    cv.box(5, t + 3, 14, HAIR_END + bob, hair)
    cv.px(6, t + 3, hl)
    cv.px(14, t + 4, hd)
    cv.hr(5, 14, HAIR_END + bob, hd)
    cv.vr(5, HAIR_END + bob, HAIR_END + bob + 1, hair)   # tóc mai ngắn
    cv.vr(14, HAIR_END + bob, HAIR_END + bob + 1, hd)
    # mặt 8px
    cv.box(FL, browY + 1, FR, chin - 1, skin)
    cv.hr(FL + 1, FR - 1, chin, skin)
    cv.px(FL, browY + 1, sl)
    cv.px(FR, browY + 1, mix(skin, sd, .35))
    cv.vr(FR, browY + 2, chin - 2, mix(skin, sd, .3))
    cv.px(FR, chin - 1, sdd)
    cv.px(FL, chin - 1, mix(skin, sd, .35))
    # mái: hai bên + hai lọn nhỏ, trán để lộ
    cv.px(5, browY, hair)
    cv.px(6, browY, hair)
    cv.px(13, browY, hair)
    cv.px(14, browY, hair)
    cv.px(8, browY, hair)
    cv.px(11, browY, hair)
    cv.px(9, browY, skin)
    # mắt
    for ex in (7, 11):
        cv.hr(ex, ex + 1, eyeY, deep(hair))
        cv.hr(ex, ex + 1, eyeY + 1, eye)
        cv.px(ex, eyeY + 1, mix(eye, light(eye, .6), .65))
        cv.px(ex + 1, eyeY + 1, mix(eye, deep(eye), .4))
        cv.px(ex, eyeY + 2, mix(skin, sd, .3))
        cv.px(ex + 1, eyeY + 2, mix(skin, sd, .16))
    # má hồng, mũi, miệng
    cv.px(FL, eyeY + 2, mix(skin, hexc('#e8836a'), .16))
    cv.px(FR, eyeY + 2, mix(skin, hexc('#e8836a'), .18))
    cv.px(9, NOSE + bob, mix(skin, sd, .4))
    cv.px(10, NOSE + bob, mix(skin, sd, .18))
    cv.hr(9, 10, MOUTH + bob, mix(lip, skin, .45))
    cv.px(9, MOUTH + bob, mix(lip, skin, .65))
    if style == 'bun':
        cv.box(8, t - 1, 11, t + 1, hair)
        cv.hr(9, 10, t - 1, hl)
        if pin:
            cv.hr(8, 11, t, pin)
            cv.px(12, t - 1, pin)
    elif style in ('long', 'wolf'):
        cv.box(5, chin - 2, 14, chin + 1, hair)
        cv.px(6, chin + 1, hd)
    cv.box(9, chin + 1, 10, chin + 1, sd)
    gear(cv, st, d, bob)


def gear(cv, st, d, bob=0):
    """Mũ / mão / sừng cỡ nhỏ."""
    g = st.get('headgear')
    if not g:
        return
    t, browY = TOP + bob, BROW + bob
    metal = st.get('metal', hexc('#c9a24a'))
    hat = st.get('hat', st.get('cloth', metal))
    if g == 'strawhat':
        cv.hr(2, 17, browY - 2, hat)
        cv.hr(4, 15, browY - 3, light(hat, .18))
        cv.hr(6, 13, browY - 4, hat)
        cv.hr(2, 17, browY - 1, shade(hat, .74))
    elif g == 'crown':
        cv.hr(6, 13, t - 2, metal)
        for x in (6, 10, 13):
            cv.px(x, t - 3, light(metal, .25))
    elif g == 'circlet':
        cv.hr(6, 13, browY - 2, metal)
        cv.px(9, browY - 3, st.get('gem', metal))
    elif g == 'horns':
        horn = st.get('horn', hexc('#e8d0a8'))
        cv.vr(4, t - 2, t - 1, horn)
        cv.vr(15, t - 2, t - 1, horn)
        cv.px(4, t - 2, light(horn, .2))
        cv.px(15, t - 2, shade(horn, .8))
    elif g == 'foxears':
        cv.px(5, t - 1, hat)
        cv.px(5, t - 2, light(hat, .22))
        cv.px(14, t - 1, hat)
        cv.px(14, t - 2, light(hat, .22))


# ---------------------------------------------------------------------------
#  Thân, tay, chân
# ---------------------------------------------------------------------------

def body(cv, st, d, bob=0, phase=0, mode='walk'):
    skin = st['skin']
    sd = shade(skin, .84)
    cloth = st['cloth']
    cd = shade(cloth, .78)
    cl = light(cloth, .16)
    trim = st.get('trim', cd)
    garment = st.get('garment', 'tunic')
    bare = garment in ('bare', 'halter')
    sleeve = st.get('sleeve', True) and not bare
    arm_c = cloth if sleeve else skin
    arm_s = cd if sleeve else mix(skin, sd, .3)
    b = bob
    sh, waist, hip = SH + b, WAIST + b, HIP + b
    side = d in (2, 3)
    near = 1 if d == 3 else -1
    swing = (0, 1, 0, -1)[phase]

    # ---------- thân
    t = skin if bare else cloth
    t_sh = mix(skin, sd, .5) if bare else cd
    if side:
        x0, x1 = (7, 13) if near > 0 else (6, 12)
    else:
        x0, x1 = FL, FR
    cv.box(x0, sh, x1, waist - 1, t)
    if not bare:
        cv.vr(x0, sh, waist - 1, cl)
    cv.vr(x1, sh, waist - 1, t_sh if not bare else mix(t, sd, .22))
    cv.box(x0 + 1, waist, x1 - 1, hip - 1, t)
    cv.vr(x1 - 1, waist, hip - 1, t_sh if not bare else mix(t, sd, .22))
    if bare:
        cv.hr(x0 + 1, x1 - 1, CHEST + b, mix(skin, sd, .35))       # đường ngực
        cv.px(x0 + 2, CHEST + b, mix(skin, hexc('#c98a6a'), .22))
        cv.px(x1 - 2, CHEST + b, mix(skin, hexc('#c98a6a'), .22))
        cv.px(CX, CHEST + b + 2, mix(skin, sd, .45))               # rốn
        cv.hr(x0 + 2, x1 - 2, CHEST + b + 1, mix(skin, sd, .18))
        if garment == 'halter':
            cv.hr(x0, x1, CHEST + b, cloth)
            cv.hr(x0, x1, CHEST + b + 1, cloth)
            cv.hr(x0, x1, CHEST + b + 2, shade(cloth, .84))
            cv.px(x0, sh, cloth)
            cv.px(x1, sh, cloth)
    else:
        cv.hr(x0 + 1, x1 - 1, sh, light(cloth, .3))                # cổ áo
        cv.px(CX - 1, sh, trim)
        cv.px(CX, sh, trim)
        cv.vr(CX - 1, sh + 1, waist - 1, trim)
        cv.hr(x0 + 1, x1 - 1, waist, trim if garment != 'armor' else cd)
        if garment == 'armor':
            cv.hr(x0, x1, sh + 1, light(cloth, .34))
            cv.hr(x0, x1, sh + 4, cd)
            cv.px(x0 + 1, sh + 2, trim)
            cv.px(x1 - 1, sh + 2, trim)

    # ---------- tay
    main = 1 if not side else near
    for s in (-1, 1):
        if side and s != near:
            continue
        if side:
            ax = 13 if near > 0 else 6
            ay0, ay1 = sh + 1, hip
        else:
            ax = x0 - 2 if s < 0 else x1 + 1
            ay0, ay1 = sh + 1, hip
            if s * swing > 0:
                ay1 -= 1
            elif s * swing < 0:
                ay1 += 1
        pose = ''
        if mode == 'atk':
            pose = ('wind', 'swing', 'follow', 'rest')[phase]
        elif mode == 'dash':
            pose = 'dash'
        elif mode == 'pose':
            pose = 'cast'
        # tay cầm vũ khí có tư thế riêng
        if s == main and pose in ('wind', 'swing', 'follow'):
            sgn = 1 if s > 0 else -1
            if pose == 'wind':                      # lấy đà: tay co sau lưng
                cv.vr(ax - sgn, ay0, ay0 + 2, arm_c)
                cv.px(ax - sgn, ay0 + 3, skin)
                cv.px(ax - sgn, ay0 + 3, skin)
            elif pose == 'swing':                   # vung ngang ngực
                cv.hr(ax, ax + sgn * 4, CHEST + b, arm_c)
                cv.px(ax + sgn * 4, CHEST + b, skin)
                if sleeve:
                    cv.px(ax + sgn * 3, CHEST + b, trim)
            else:                                   # theo đà, hạ thấp
                cv.hr(ax, ax + sgn * 4, CHEST + b + 2, arm_c)
                cv.px(ax + sgn * 4, CHEST + b + 2, skin)
            continue
        if s == main and pose == 'cast':
            cv.vr(ax, sh - 2, sh + 2, arm_c)
            cv.px(ax, sh - 3, skin)
            continue
        cv.vr(ax, ay0, ay1 - 1, arm_c)
        cv.vr(ax + (1 if s < 0 else 0), ay0, ay1 - 1, arm_s)
        if not sleeve:
            cv.vr(ax + (1 if s > 0 else 0), ay0 + 1, ay1 - 1, mix(skin, sd, .45))
        cv.px(ax, ay1, skin)                       # bàn tay
        if sleeve:
            cv.px(ax, ay1 - 1, trim)

    # ---------- khố / váy / quần
    c = st.get('pants', cloth)
    if bare:
        cv.box(x0 - 1, hip, x1 + 1, LEG - 1, cloth)
        cv.hr(x0 - 1, x1 + 1, hip, light(cloth, .2))
        cv.hr(x0 - 1, x1 + 1, LEG - 1, shade(cloth, .74))
        cv.vr(x1, hip, LEG - 2, shade(cloth, .9))
        cv.px(x0 - 2, hip, light(cloth, .28))      # nút buộc
        cv.px(x0 - 2, hip + 1, cloth)
        cv.vr(x0 + 1, hip, LEG - 2, shade(cloth, .92))
        cv.px(x0 + 4, hip + 1, light(cloth, .26))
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
        cv.vr(x1 - 1, hip + 1, hem - 1, shade(cloth, .9))
        cv.px(CX, hip + 1, trim)

    # ---------- chân
    bareleg = st.get('bare_legs', False)
    boot = st.get('boots', shade(c, .55))
    for s in (-1, 1):
        if side:
            if s != near:
                continue
            lx = 8 if near > 0 else 5
        else:
            lx = 6 if s < 0 else 11
        lift = 1 if (mode == 'walk' and phase in (1, 3) and s * swing > 0) else 0
        if mode == 'dash':
            lift = 2 if (s > 0 or side) else 0
        y1 = FOOT - lift + b
        lc = skin if bareleg else c
        cv.box(lx, LEG + b, lx + 2, y1, lc)
        cv.vr(lx, LEG + b, y1, light(lc, .16))
        cv.vr(lx + 2, LEG + b, y1, shade(lc, .84))
        cv.px(lx + 1, KNEE + b, shade(lc, .88))     # đầu gối
        if bareleg:
            cv.hr(lx - 1, lx + 3, y1 + 1, skin)        # bàn chân
            cv.hr(lx - 1, lx + 3, y1 + 2, shade(skin, .74))
        else:
            cv.hr(lx - 1, lx + 3, y1 + 1, boot)
            cv.hr(lx - 1, lx + 3, y1 + 2, shade(boot, .6))


# ---------------------------------------------------------------------------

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
    body(cv, st, d, bob, phase, mode)
    head(cv, st, d, bob if mode != 'atk' else (1 if phase == 0 else 0))
    im = cv.im
    if outline:
        im = outline_pass(im, k=.5)
    return im
