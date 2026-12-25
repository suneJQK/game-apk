"""Bộ vẽ sprite nhân vật 32x48 (tỉ lệ thật, không chibi) cho Bát Hoang Lục.

Khung 32x48; 4 cột hướng (0 xuống, 1 lên, 2 trái, 3 phải), 7 hàng:
  0..3 = chu kỳ bước, 4 = ra đòn, 5 = lướt, 6 = đứng thở.
Bàn chân ở hàng 45 để động cơ neo đúng mặt đất.
"""
from PIL import Image, ImageDraw

W, H = 32, 48
CX = 16
FOOT = 45
OUTLINE = (16, 14, 22, 255)

# --- mốc dọc ---
HEAD_TOP = 4        # đỉnh tóc
SKULL_TOP = 5
FACE_TOP = 7
CHIN = 13
NECK = 14
SH = 15             # vai
CHEST = 17
WAIST = 22
HIP = 26
THIGH = 28
KNEE = 36
ANKLE = 43
HAND = 29


def hexc(s, a=255):
    s = s.lstrip('#')
    return (int(s[0:2], 16), int(s[2:4], 16), int(s[4:6], 16), a)


def mix(c1, c2, k):
    return tuple(int(round(c1[i] + (c2[i] - c1[i]) * k)) for i in range(4))


def shade(c, k=0.74):
    return (int(c[0] * k), int(c[1] * k), int(c[2] * k), c[3])


def light(c, k=0.20):
    return mix(c, (255, 255, 255, 255), k)


class Canvas:
    def __init__(self, w=W, h=H):
        self.im = Image.new('RGBA', (w, h), (0, 0, 0, 0))
        self.d = ImageDraw.Draw(self.im)

    def px(self, x, y, c):
        if 0 <= x < self.im.width and 0 <= y < self.im.height:
            self.im.putpixel((x, y), c)

    def rect(self, x0, y0, x1, y1, c):
        if x1 < x0:
            x0, x1 = x1, x0
        if y1 < y0:
            y0, y1 = y1, y0
        self.d.rectangle([x0, y0, x1, y1], fill=c)

    def poly(self, pts, c):
        self.d.polygon([(int(round(x)), int(round(y))) for x, y in pts], fill=c)

    def hline(self, x0, x1, y, c):
        self.rect(x0, y, x1, y, c)

    def vline(self, x, y0, y1, c):
        self.rect(x, y0, x, y1, c)


def outline_pass(im, col=None, k=.46):
    """Viền 1px màu tối pha theo màu kề cạnh (mềm, hợp tông pixel art)."""
    w, h = im.size
    px = im.load()
    out = im.copy()
    o = out.load()
    for y in range(h):
        for x in range(w):
            if px[x, y][3] == 0:
                best = None
                for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                    nx, ny = x + dx, y + dy
                    if 0 <= nx < w and 0 <= ny < h and px[nx, ny][3] > 40:
                        c = px[nx, ny]
                        if best is None or sum(c[:3]) < sum(best[:3]):
                            best = c
                if best is not None:
                    o[x, y] = col if col else (int(best[0] * k), int(best[1] * k), int(best[2] * k), 255)
    return out


def rim_light(im, col=(255, 244, 218, 255), k=.40, max_y=32):
    w, h = im.size
    px = im.load()
    out = im.copy()
    o = out.load()
    for y in range(h):
        for x in range(w):
            c = px[x, y]
            if c[3] == 0 or y > max_y:
                continue
            up = px[x, y - 1] if y > 0 else (0, 0, 0, 0)
            left = px[x - 1, y] if x > 0 else (0, 0, 0, 0)
            if up[3] == 0 or left[3] == 0:
                o[x, y] = mix(c[:3] + (c[3],), col, k)
    return out


# ---------------------------------------------------------------------------
#  Đầu & tóc
# ---------------------------------------------------------------------------

def draw_head(cv, st, d, bob=0):
    skin = st['skin']
    sd = shade(skin, .84)
    sl = light(skin, .14)
    hair = st['hair']
    hd = shade(hair, .74)
    hl = light(hair, .28)
    eye = st['eye']
    lip = st.get('lip', shade(skin, .58))
    style = st.get('hair_style', 'tie')
    b = bob
    top = 4 + b          # hàng tóc trên cùng
    fy = 7 + b           # trán
    chin = 12 + b
    neck = 13 + b
    style_long = style in ('long', 'wolf')

    # ---------- tóc dài phía sau thân ----------
    if style_long:
        if d in (0, 1):
            cv.rect(11, top + 2, 12, 28 + b, hd)
            cv.rect(19, top + 2, 20, 28 + b, hd)
            cv.rect(11, top + 2, 11, 27 + b, hair)
            cv.rect(20, top + 2, 20, 27 + b, hd)
            cv.rect(12, 20 + b, 19, 28 + b, hd)
        else:
            near = 1 if d == 3 else -1
            far = -near
            bx0, bx1 = (11, 14) if far < 0 else (17, 20)
            cv.rect(bx0, top + 1, bx1, 30 + b, hd)
            cv.rect(bx0, top + 6, bx1 - (1 if far > 0 else 0), 29 + b, hair)

    # ---------- khối đầu ----------
    if d == 0:
        cv.rect(12, fy, 19, chin, skin)
        cv.rect(19, fy, 19, chin - 1, sd)
        cv.rect(12, chin, 19, chin, mix(skin, sd, .45))
        cv.rect(14, neck, 17, neck, sd)
        # mũ tóc
        cv.rect(11, top + 1, 20, fy - 2, hair)
        cv.hline(12, 19, top + 1, hl)
        cv.rect(11, top + 2, 11, fy + 2, hair)
        cv.rect(20, top + 2, 20, fy + 2, hd)
        cv.px(11, top + 1, (0, 0, 0, 0))
        cv.px(20, top + 1, (0, 0, 0, 0))
        # mái
        cv.rect(12, fy - 1, 13, fy, hair)
        cv.rect(17, fy - 1, 19, fy, hd)
        # lông mày + mắt
        cv.hline(13, 14, fy + 1, hd)
        cv.hline(17, 18, fy + 1, hd)
        cv.rect(13, fy + 2, 14, fy + 3, eye)
        cv.rect(17, fy + 2, 18, fy + 3, eye)
        cv.px(13, fy + 2, light(eye, .45))
        cv.px(18, fy + 2, light(eye, .45))
        cv.hline(13, 14, fy + 4, mix(sd, skin, .5))
        cv.hline(17, 18, fy + 4, mix(sd, skin, .5))
        # mũi, miệng
        cv.px(16, fy + 4, sd)
        cv.px(15, fy + 4, sl)
        cv.hline(15, 16, fy + 5, lip)
    elif d == 1:
        cv.rect(12, top + 1, 19, fy, hair)
        cv.rect(11, top + 2, 20, chin, hair)
        cv.rect(12, top + 2, 13, chin + 1, hl)
        cv.rect(18, top + 2, 19, chin + 1, hd)
        cv.rect(20, top + 2, 20, chin + 1, hd)
        cv.rect(11, top + 2, 11, chin + 1, hair)
        cv.rect(13, chin, 18, chin + 1, hd)
        cv.rect(14, chin + 1, 17, neck, sd)
        cv.px(12, top + 1, (0, 0, 0, 0))
        cv.px(19, top + 1, (0, 0, 0, 0))
    else:
        near = 1 if d == 3 else -1
        # vùng mặt
        fx0, fx1 = (15, 20) if near > 0 else (11, 16)
        cv.rect(fx0, fy, fx1, chin, skin)
        cv.rect(fx1 if near > 0 else fx0, fy, fx1 if near > 0 else fx0, chin, mix(skin, sd, .5))
        cv.rect(14, neck, 17, neck, sd)
        # mũi nhô
        cv.px(fx1 + near if near > 0 else fx0 + near, fy + 3, sl)
        cv.px(fx1 + near if near > 0 else fx0 + near, fy + 4, sd)
        cv.px(fx1 if near > 0 else fx0, fy + 3, sd)
        # tóc sau đầu
        bx0, bx1 = (12, 16) if near > 0 else (15, 19)
        cv.rect(bx0 + 1, top, bx1 - 1, top, hair)
        cv.rect(bx0, top + 1, bx1, chin, hair)
        cv.rect(bx0, top + 1, bx1 - 1, top + 1, hl)
        cv.rect(bx1 if near > 0 else bx0, top + 2, bx1 if near > 0 else bx0, chin - 1, hd)
        cv.rect(bx0 if near > 0 else bx1, chin - 1, bx1 if near > 0 else bx0, chin - 1, hd)
        # mắt
        ex = fx1 - 2 if near > 0 else fx0 + 2
        cv.rect(ex if near > 0 else ex, fy + 2, ex + (1 if near < 0 else 0), fy + 3, eye)
        cv.px(ex, fy + 2, light(eye, .5))
        # miệng
        cv.px(fx1 - 1 if near > 0 else fx0 + 1, fy + 5, lip)
        # tai
        cv.px(bx1 if near > 0 else bx0, fy + 3, sd)

    # ---------- kiểu tóc ----------
    if style == 'tie':
        cv.rect(15, top - 2, 17, top - 1, hair)
        cv.px(15, top - 2, hl)
        cv.px(16, top - 1, st.get('tie', hair))
        cv.px(17, top - 1, shade(st.get('tie', hair), .82))
    elif style == 'long':
        if d == 0:
            cv.rect(11, fy, 12, chin + 4, hair)
            cv.rect(19, fy, 20, chin + 4, hd)
            cv.px(11, fy, hl)
        elif d == 2:
            cv.rect(19, fy, 20, chin + 3, hd)
        elif d == 3:
            cv.rect(11, fy, 12, chin + 3, hd)
    elif style == 'wolf':
        for s in (-1, 1):
            bx = CX + s * 3
            cv.poly([(bx, fy - 1), (bx + s * 3, top - 4), (bx + s * 4, fy - 1)], hair)
            cv.poly([(bx + s, fy - 1), (bx + s * 3, top - 2), (bx + s * 3, fy - 1)], light(hair, .38))
    elif style == 'spiky':
        for x in (11, 14, 17, 20):
            cv.poly([(x, top + 1), (x + 1, top - 2), (x + 2, top + 1)], hair)
    elif style == 'short':
        cv.rect(11, fy, 11, fy + 2, hair)
        cv.rect(20, fy, 20, fy + 2, hd)
    elif style == 'bald':
        cv.rect(11, top + 1, 20, fy - 1, skin)
        cv.hline(12, 19, top + 1, sl)
        cv.rect(12, top, 19, top, (0, 0, 0, 0))
        for s in (-1, 1):
            x = 11 if s < 0 else 20
            cv.rect(x, fy + 1, x, fy + 3, sd if s > 0 else sl)
    if st.get('beard'):
        bc = st['beard']
        if d == 0:
            cv.rect(13, fy + 5, 18, fy + 6, bc)
            cv.hline(15, 16, fy + 4, bc)
        elif d in (2, 3):
            near = 1 if d == 3 else -1
            cv.rect(13 if near > 0 else 15, fy + 5, 15 if near > 0 else 18, fy + 6, bc)

    if st.get('skull'):
        bone = st['skin']
        dk = shade(bone, .45)
        # hốc mắt, mũi, hàm răng
        if d == 0:
            cv.rect(12, fy + 1, 19, fy + 6, bone)
            cv.rect(13, fy + 2, 14, fy + 3, dk)
            cv.rect(17, fy + 2, 18, fy + 3, dk)
            cv.px(16, fy + 4, dk)
            cv.hline(13, 18, fy + 5, dk)
            for x in (13, 15, 17):
                cv.px(x, fy + 5, bone)
            cv.px(14, fy + 2, mix(dk, bone, .4))
            cv.px(18, fy + 2, mix(dk, bone, .4))
        elif d in (2, 3):
            near = 1 if d == 3 else -1
            fx0, fx1 = (15, 20) if near > 0 else (11, 16)
            cv.rect(fx0, fy + 1, fx1, fy + 6, bone)
            ex = fx1 - 2 if near > 0 else fx0 + 2
            cv.rect(ex, fy + 2, ex + 1, fy + 3, dk)
            cv.px(fx1 - 1 if near > 0 else fx0 + 1, fy + 5, dk)

    # ---------- phụ kiện ----------
    gear = st.get('headgear')
    metal = st.get('metal', hexc('#e9c46a'))
    if gear == 'strawhat':
        hat = st.get('hat', hexc('#c9b071'))
        cv.poly([(CX - 11, fy - 2), (CX + 10, fy - 2), (CX + 3, top - 3), (CX - 4, top - 3)], hat)
        cv.poly([(CX - 11, fy - 2), (CX + 10, fy - 2), (CX + 10, fy - 1), (CX - 11, fy - 1)], shade(hat, .76))
        cv.poly([(CX - 3, top - 2), (CX + 1, top - 2), (CX + 1, fy - 2), (CX - 3, fy - 2)], shade(hat, .86))
        cv.poly([(CX - 6, fy - 3), (CX - 3, fy - 3), (CX - 3, fy - 2), (CX - 6, fy - 2)], light(hat, .26))
    elif gear == 'crown':
        cv.rect(CX - 4, top - 1, CX + 3, top, metal)
        cv.hline(CX - 4, CX + 3, top - 1, light(metal, .3))
        for x in (CX - 4, CX - 1, CX + 2):
            cv.px(x, top - 2, metal)
        cv.px(CX, top, st.get('gem', hexc('#d84a3a')))
        cv.px(CX - 1, top, shade(metal, .7))
    elif gear == 'circlet':
        cv.hline(CX - 4, CX + 3, top + 1, metal)
        cv.px(CX, top + 1, st.get('gem', light(metal, .4)))
    elif gear == 'horns':
        horn = st.get('horn', hexc('#c9b8a0'))
        for s in (-1, 1):
            bx = CX + s * 4
            cv.poly([(bx, top + 1), (bx + s * 3, top - 4), (bx + s * 3, top - 2), (bx + s * 2, top + 1)], horn)
            cv.px(bx + s * 2, top - 3, light(horn, .34))
    elif gear == 'foxears':
        for s in (-1, 1):
            bx = CX + s * 3
            cv.poly([(bx, top + 1), (bx + s * 3, top - 4), (bx + s * 4, top + 1)], hair)
            cv.poly([(bx + s, top + 1), (bx + s * 3, top - 2), (bx + s * 3, top + 1)], light(hair, .42))
    elif gear == 'turban':
        hat = st.get('hat', hexc('#c9b071'))
        cv.rect(11, top, 20, top + 2, hat)
        cv.hline(11, 20, top, light(hat, .28))
        cv.hline(11, 20, top + 2, shade(hat, .74))
        cv.px(CX, top + 2, st.get('gem', metal))
        cv.px(CX + 2, top + 1, shade(hat, .88))
    elif gear == 'hood':
        hat = st.get('hat', hexc('#2c2c38'))
        cv.rect(10, top, 21, fy, hat)
        cv.rect(10, top + 1, 11, chin, hat)
        cv.rect(20, top + 1, 21, chin, hat)
        cv.hline(10, 21, top, light(hat, .22))
        cv.hline(10, 21, fy, shade(hat, .7))


# ---------------------------------------------------------------------------
#  Thân
# ---------------------------------------------------------------------------

def rows_shape(cv, rows, base, lit, dark):
    """Vẽ khối thân theo bảng độ rộng từng hàng: [(y, xl, xr), ...]."""
    for y, xl, xr in rows:
        cv.rect(xl, y, xr, y, base)
        cv.px(xl, y, lit)
        cv.px(xr, y, dark)
        if xr - xl >= 5:
            cv.px(xl + 1, y, mix(base, lit, .55))


def torso_rows(st, d, b=0):
    fem = st.get('female', False)
    side = d in (2, 3)
    o = []
    if side:
        prof = [(0, 11, 19), (1, 10, 20), (2, 10, 20), (3, 11, 19), (4, 11, 19), (5, 12, 18),
                (6, 12, 18), (7, 12, 18), (8, 12, 18), (9, 12, 18), (10, 11, 19), (11, 11, 19)]
    elif fem:
        prof = [(0, 10, 21), (1, 9, 22), (2, 9, 22), (3, 10, 21), (4, 10, 21), (5, 11, 20),
                (6, 11, 20), (7, 12, 19), (8, 13, 18), (9, 13, 18), (10, 12, 19), (11, 11, 20)]
    else:
        prof = [(0, 10, 21), (1, 9, 22), (2, 9, 22), (3, 10, 21), (4, 10, 21), (5, 11, 20),
                (6, 11, 20), (7, 12, 19), (8, 12, 19), (9, 12, 19), (10, 12, 19), (11, 11, 20)]
    for i, (dy, xl, xr) in enumerate(prof):
        o.append((SH + dy + b, xl, xr))
    return o


def draw_torso(cv, st, d, bob=0):
    skin = st['skin']
    sd = shade(skin, .82)
    sl = light(skin, .13)
    cloth = st['cloth']
    cd = shade(cloth, .76)
    cdd = shade(cloth, .58)
    cl = light(cloth, .18)
    inner = st.get('inner', light(cloth, .35))
    idk = shade(inner, .80)
    trim = st.get('trim', cd)
    metal = st.get('metal', hexc('#e9c46a'))
    garment = st.get('garment', 'tunic')
    b = bob
    side = d in (2, 3)
    near = 1 if d == 3 else -1
    R = torso_rows(st, d, b)

    if garment == 'bare':
        rows_shape(cv, R, skin, sl, sd)
        if not side:
            for s2 in (-1, 1):
                cx0, cx1 = (CX - 4, CX - 1) if s2 < 0 else (CX + 1, CX + 3)
                cv.rect(cx0, CHEST + b, cx1, CHEST + b + 2, light(skin, .10))
                cv.hline(cx0, cx1, CHEST + b + 3, sd)
            cv.px(CX - 1, CHEST + b + 1, shade(skin, .88))
            cv.px(CX, CHEST + b + 1, shade(skin, .88))
            for i in range(2):
                cv.hline(CX - 2, CX + 1, CHEST + b + 5 + i * 2, shade(skin, .90))
            cv.vline(CX - 1, CHEST + b + 4, WAIST + b - 1, shade(skin, .86))
            cv.hline(CX - 3, CX - 1, SH + b + 1, sd)
            cv.hline(CX + 1, CX + 3, SH + b + 1, sd)
        else:
            cv.vline(CX + near * 2, CHEST + b, WAIST + b - 1, sd)
            cv.hline(CX - 2, CX + 2, CHEST + b + 3, shade(skin, .9))
    elif garment == 'armor':
        arm = st.get('armor', cloth)
        ad = shade(arm, .72)
        al = light(arm, .26)
        rows_shape(cv, R, arm, al, ad)
        cv.rect(11, CHEST + b + 1, 20, CHEST + b + 4, al)
        cv.hline(11, 20, CHEST + b + 1, light(arm, .40))
        cv.hline(11, 20, CHEST + b + 4, ad)
        cv.vline(CX, CHEST + b + 2, CHEST + b + 3, ad)
        for s2 in (-1, 1):
            if side and s2 != near:
                continue
            px0 = (CX - 6) if s2 < 0 else (CX + 3)
            cv.rect(px0, SH + b - 1, px0 + 3, SH + b + 1, arm)
            cv.hline(px0, px0 + 3, SH + b - 1, light(arm, .42))
            cv.hline(px0, px0 + 3, SH + b + 1, ad)
            cv.px(px0 + (0 if s2 < 0 else 3), SH + b - 2, al)
        cv.rect(11, WAIST + b + 3, 20, HIP + b - 1, trim)
        cv.hline(11, 20, WAIST + b + 3, light(trim, .3))
        cv.px(CX, WAIST + b + 4, metal)
    elif garment == 'gown':
        rows_shape(cv, R, cloth, cl, cd)
        if side:
            cv.rect(13, SH + b, 17, WAIST + b - 1, inner)
            cv.vline(13, SH + b, WAIST + b - 1, trim)
            cv.vline(17, SH + b, WAIST + b - 1, idk)
            cv.vline(12, SH + b + 1, HIP + b - 1, cl)
            cv.vline(18, SH + b + 1, HIP + b - 1, cd)
        else:
            cv.rect(14, SH + b, 17, WAIST + b - 1, inner)
            cv.vline(14, SH + b, WAIST + b - 1, trim)
            cv.vline(17, SH + b, WAIST + b - 1, idk)
            # hai vạt chéo phủ lên yếm
            cv.poly([(10, SH + b + 1), (13, SH + b), (13, WAIST + b - 2), (11, WAIST + b - 1)], cloth)
            cv.poly([(21, SH + b + 1), (18, SH + b), (18, WAIST + b - 2), (20, WAIST + b - 1)], cd)
            cv.vline(13, SH + b + 1, WAIST + b - 2, trim)
            cv.vline(18, SH + b + 1, WAIST + b - 2, shade(trim, .8))
            cv.px(12, SH + b + 2, cl)
            cv.px(19, SH + b + 2, cd)
        cv.rect(12, WAIST + b + 1, 19, WAIST + b + 2, trim)
        cv.px(CX - 1, WAIST + b + 2, metal)
    else:  # tunic / robe
        rows_shape(cv, R, cloth, cl, cd)
        if side:
            fx = 18 if near > 0 else 12
            cv.vline(fx, SH + b, SH + b + 4, inner)
            cv.px(fx, SH + b + 4, idk)
            cv.vline(fx, SH + b, SH + b + 4, inner)
            cv.px(fx + (1 if near > 0 else -1), SH + b + 1, trim)
            cv.vline(11 if near > 0 else 19, SH + b + 1, HIP + b - 1, cd)
        else:
            # cổ chữ V
            cv.poly([(13, SH + b), (14, SH + b), (16, SH + b + 3), (15, SH + b + 3)], inner)
            cv.poly([(18, SH + b), (19, SH + b), (17, SH + b + 3), (16, SH + b + 3)], idk)
            cv.vline(15, SH + b, SH + b + 3, trim)
            cv.vline(16, SH + b, SH + b + 3, trim)
            cv.px(11, SH + b + 1, trim)
            cv.px(20, SH + b + 1, shade(trim, .8))
            # đường may ngực
            cv.hline(12, 15, SH + b + 5, cd)
            cv.hline(17, 20, SH + b + 5, cd)
            cv.px(12, SH + b + 6, cl)
    # đai lưng vẽ sau vạt áo (xem draw_sash)


def draw_sash(cv, st, bob=0):
    garment = st.get('garment', 'tunic')
    if garment == 'armor':
        return
    trim = st.get('trim', shade(st['cloth'], .76))
    metal = st.get('metal', hexc('#e9c46a'))
    b = bob
    y0 = WAIST + b + 3
    cv.rect(11, y0, 20, y0 + 1, trim)
    cv.hline(11, 20, y0, light(trim, .30))
    cv.hline(11, 20, y0 + 1, shade(trim, .72))
    cv.px(CX, y0 + 1, metal)
    cv.px(CX - 1, y0 + 1, shade(metal, .68))
    cv.px(CX + 1, y0 + 1, shade(metal, .68))
    # nút thắt và dải buông
    cv.rect(CX + 2, y0 + 2, CX + 3, y0 + 4, trim)
    cv.px(CX + 2, y0 + 5, shade(trim, .8))
    cv.px(CX + 3, y0 + 5, shade(trim, .7))


def draw_arms(cv, st, d, bob=0, phase=0, atk=False, dash=False, which='both'):
    cloth = st['cloth']
    cd = shade(cloth, .70)
    cdd = shade(cloth, .56)
    cl = light(cloth, .20)
    skin = st['skin']
    sd = shade(skin, .80)
    sl = light(skin, .16)
    sleeve = st.get('sleeve', True)
    wrap = st.get('wraps')
    garment = st.get('garment', 'tunic')
    b = bob
    swing = (0, 1, 0, -1)[phase]
    side = d in (2, 3)
    near = 1 if d == 3 else -1

    def arm_pixels(x0, x1, y0, y1, c, light_c, dark_c, hand=True):
        cv.rect(x0, y0, x1, y1, c)
        cv.vline(x0, y0, y1, light_c)
        cv.vline(x1, y0, y1, dark_c)
        if hand:
            cv.rect(x0, y1 + 1, x1, y1 + 2, skin)
            cv.vline(x1, y1 + 1, y1 + 2, sd)
            cv.hline(x0, x1, y1 + 2, shade(skin, .74))

    for i, s in enumerate((-1, 1)):
        if which == 'far' and not (side and s == -near):
            continue
        if which == 'near' and (side and s == -near):
            continue
        if side and s == -near:
            # tay phía xa
            x0, x1 = (CX - 2, CX - 1) if near > 0 else (CX + 1, CX + 2)
            y0, y1 = SH + b + 2, HAND + b - 1
            c = cd
            if dash:
                y0, y1 = SH + b + 1, HAND + b - 3
            arm_pixels(x0, x1, y0, y1, c, shade(c, 1.1), cdd)
            continue
        if side:
            x0, x1 = (CX - 1, CX + 1) if near > 0 else (CX - 1, CX + 1)
            x0 = CX if near > 0 else CX - 2
            x1 = x0 + 2
        else:
            x0 = 7 if s < 0 else 22
            x1 = x0 + 2
            if st.get('female'):
                x0 = 8 if s < 0 else 21
                x1 = x0 + 2
        y0, y1 = SH + b + 1, HAND + b
        if not atk and not dash:
            if s * swing > 0:
                y0, y1 = y0 - 1, y1 - 2
            elif s * swing < 0:
                y0, y1 = y0 + 1, y1 + 1
        if atk:
            if (side and s == near) or (not side and s > 0):
                # tay cầm vũ khí đưa ra trước
                y0, y1 = SH + b + 2, SH + b + 3
                x0 = CX + (1 if near > 0 else -4)
                x1 = CX + (3 if near > 0 else -1)
                if not side:
                    x0 = 17 if s > 0 else 8
                    x1 = x0 + 3
                    y0, y1 = SH + b + 2, SH + b + 3
            else:
                y0, y1 = y0 - 1, y1 + 1
        if dash:
            y0, y1 = y0 + 1, y1 - 3
        c = cloth if sleeve else skin
        if sleeve and garment in ('tunic', 'robe', 'gown') and not side:
            arm_pixels(x0, x1, y0, y1, c, cl, cdd if garment != 'gown' else cd)
            cv.px(x0, y0 + 2, cl)
            cv.hline(x0, x1, y1 - 2, shade(c, .8))
            cv.hline(x0, x1, y1 - 1, light(c, .1))
        else:
            arm_pixels(x0, x1, y0, y1, c, cl if sleeve else sl, cdd if sleeve else sd)
        if wrap:
            cv.rect(x0, y1 - 3, x1, y1 - 1, wrap)
            cv.hline(x0, x1, y1 - 3, light(wrap, .2))
            cv.hline(x0, x1, y1 - 1, shade(wrap, .8))


def draw_legs(cv, st, d, bob=0, phase=0, dash=False):
    pants = st.get('pants', st['cloth'])
    pd = shade(pants, .72)
    boot = st.get('boots', shade(pants, .55))
    bl = light(boot, .22)
    bare = st.get('bare_legs', False)
    skin = st['skin']
    b = bob
    near = 1 if d == 3 else -1
    for i, s in enumerate((-1, 1)):
        if dash:
            lift, slide = ((-2, 1)[i], (1, -1)[i])
        else:
            lift = (0, 2, 0, 0)[phase] if i == 0 else (0, 0, 0, 2)[phase]
            slide = (0, 1, 0, -1)[phase] if i == 0 else (0, -1, 0, 1)[phase]
        if d in (0, 1):
            x0 = 11 if s < 0 else 17
            x1 = x0 + 3
            far = False
        else:
            far = (s == -near)
            x0 = (12 if near > 0 else 14) + (slide if not far else -slide)
            x1 = x0 + 3
        top = THIGH + b
        bot = FOOT - lift
        c = skin if bare else pants
        if far:
            c = shade(c, .88)
        cv.rect(x0, top, x1, bot, c)
        cv.vline(x0, top, bot, light(c, .14))
        cv.vline(x1, top, bot, shade(c, .74))
        cv.hline(x0, x1, KNEE - 2 + b, shade(c, .88))
        # thon dần ở cổ chân
        cv.px(x0, bot - 3, (0, 0, 0, 0))
        # giày
        if d == 3:
            cv.rect(x0, bot - 2, x1 + 1, bot, boot)
            cv.hline(x0, x1 + 1, bot - 2, bl)
            cv.hline(x0, x1 + 1, bot, shade(boot, .5))
        elif d == 2:
            cv.rect(x0 - 1, bot - 2, x1, bot, boot)
            cv.hline(x0 - 1, x1, bot - 2, bl)
            cv.hline(x0 - 1, x1, bot, shade(boot, .5))
        else:
            cv.rect(x0, bot - 2, x1, bot, boot)
            cv.hline(x0, x1, bot - 2, bl)
            cv.hline(x0, x1, bot, shade(boot, .5))
        if bare:
            cv.rect(x0, top, x1, bot - 6, skin)
            cv.vline(x1, top, bot - 6, shade(skin, .78))
            if st.get('wraps'):
                cv.rect(x0, bot - 6, x1, bot - 3, st['wraps'])
                cv.hline(x0, x1, bot - 6, light(st['wraps'], .2))


def draw_lower(cv, st, d, bob=0, phase=0, atk=False, dash=False):
    garment = st.get('garment', 'tunic')
    cloth = st['cloth']
    cd = shade(cloth, .74)
    cdd = shade(cloth, .58)
    cl = light(cloth, .18)
    trim = st.get('trim', cd)
    b = bob
    sway = (0, 1, 0, -1)[phase]
    if dash:
        sway = -1 if d in (2, 3) else 0
    near = 1 if d == 3 else -1

    if garment in ('tunic', 'robe'):
        hem = min(FOOT - 1, HIP + b + (11 if garment == 'tunic' else 13))
        if d in (2, 3):
            cv.poly([(CX - 4, HIP - 1 + b), (CX + 4, HIP - 1 + b), (CX + 4 + near * sway, hem), (CX - 4 + near * sway, hem)], cloth)
            cv.vline(CX - 4 + near * sway, HIP + b, hem, cl)
            cv.vline(CX + 4 + near * sway, HIP + b, hem, cdd)
            cv.hline(CX - 4 + near * sway, CX + 4 + near * sway, hem, trim)

        else:
            cv.poly([(CX - 5, HIP - 1 + b), (CX + 5, HIP - 1 + b), (CX + 5 + sway, hem), (CX - 5 + sway, hem)], cloth)
            cv.vline(CX - 5, HIP + b, hem, cl)
            cv.poly([(CX + 3, HIP - 1 + b), (CX + 5, HIP - 1 + b), (CX + 5 + sway, hem), (CX + 3 + sway, hem)], cdd)
            # nếp gấp + chẻ trước (lộ quần trong)
            cv.hline(CX - 5 + sway, CX + 5 + sway, hem, trim)
            cv.px(CX - 4, HIP + 4 + b, cl)
            if garment == 'robe':
                pants = st.get('pants', cloth)
                cv.poly([(CX - 1 + sway, HIP + 6 + b), (CX + 1 + sway, HIP + 6 + b), (CX + 2 + sway, hem), (CX - 2 + sway, hem)], pants)
                cv.vline(CX - 2 + sway, HIP + 6 + b, hem, shade(pants, .6))
                cv.vline(CX + 2 + sway, HIP + 6 + b, hem, shade(pants, .6))
                cv.vline(CX + sway, HIP + 6 + b, hem, shade(cloth, .8))
            else:
                cv.vline(CX + sway, HIP + 4 + b, hem - 1, shade(cloth, .84))
    elif garment == 'gown':
        hem = min(FOOT - 1, HIP + b + 15)
        if d in (2, 3):
            cv.poly([(CX - 4, HIP - 1 + b), (CX + 4, HIP - 1 + b), (CX + 5 + near * sway, hem), (CX - 4 + near * sway, hem)], cloth)
            cv.vline(CX - 4 + near * sway, HIP + b, hem, cl)
            cv.poly([(CX + near * 1, HIP + 4 + b), (CX + near * 4, HIP + 4 + b), (CX + near * 6 + near * sway, hem + 1), (CX + near * 3 + near * sway, hem + 1)], shade(st['inner'], .86))
            cv.hline(CX - 4 + near * sway, CX + 5 + near * sway, hem, trim)
        else:
            cv.poly([(CX - 5, HIP - 1 + b), (CX + 5, HIP - 1 + b), (CX + 6 + sway, hem), (CX - 6 + sway, hem)], cloth)
            cv.vline(CX - 5, HIP + b, hem, cl)
            cv.vline(CX + 5 + sway, HIP + b, hem, cdd)
            # chẻ váy giữa lộ yếm
            cv.poly([(CX - 2, HIP + 2 + b), (CX + 2, HIP + 2 + b), (CX + 2 + sway, hem), (CX - 2 + sway, hem)], shade(st['inner'], .86))
            cv.hline(CX - 6 + sway, CX + 6 + sway, hem, trim)
            cv.vline(CX - 2, HIP + 2 + b, hem - 1, trim)
            cv.vline(CX + 2, HIP + 2 + b, hem - 1, trim)
    elif garment == 'armor':
        hem = min(FOOT - 1, HIP + b + 6)
        cv.poly([(CX - 5, HIP - 1 + b), (CX + 5, HIP - 1 + b), (CX + 5 + sway, hem), (CX - 5 + sway, hem)], cloth)
        cv.hline(CX - 5 + sway, CX + 5 + sway, hem, trim)
        for x in (-3, 0, 3):
            cv.vline(CX + x + (sway if x > 0 else 0), HIP + 1 + b, hem - 1, shade(cloth, .78))
    elif garment == 'bare':
        hem = min(FOOT - 1, HIP + b + 7)
        cv.poly([(CX - 5, HIP - 1 + b), (CX + 5, HIP - 1 + b), (CX + 5 + sway, hem), (CX - 5 + sway, hem)], cloth)
        cv.hline(CX - 5 + sway, CX + 5 + sway, hem, shade(cloth, .7))
        cv.hline(CX - 5 + sway, CX + 5 + sway, HIP, light(cloth, .1))
    # dải lụa
    if st.get('ribbon'):
        rc = st['ribbon']
        for s in (-1, 1):
            x = CX + s * 6
            cv.poly([(x, HIP - 2 + b), (x + s * 2, HIP + 2 + b), (x + s * (3 - sway), 39), (x + s * 1, 39)], rc)
            cv.px(x + s * 2, HIP + 3 + b, light(rc, .3))


def render_frame(st, d, mode='walk', phase=0, outline=True):
    cv = Canvas()
    atk = mode == 'atk'
    dash = mode == 'dash'
    bob = 0
    if mode == 'walk' and phase in (1, 3):
        bob = 1
    if dash:
        bob = -1
    dy = st.get('dy', 0)
    ub = bob + dy                      # dịch thân trên xuống (trẻ em, người lùn)
    side = d in (2, 3)
    if side:
        draw_arms(cv, st, d, ub, phase, atk=atk, dash=dash, which='far')
        draw_legs(cv, st, d, ub, phase, dash=dash)
        draw_torso(cv, st, d, ub)
        draw_lower(cv, st, d, ub, phase, atk, dash)
        draw_sash(cv, st, ub)
        if st.get('cape'):
            c = st['cape']
            cv.poly([(CX - 4, SH + ub), (CX + 6, SH + ub), (CX + 7, 38), (CX - 6, 38)], shade(c, .68))
        draw_head(cv, st, d, ub)
        draw_arms(cv, st, d, ub, phase, atk=atk, dash=dash, which='near')
    else:
        draw_legs(cv, st, d, ub, phase, dash=dash)
        draw_torso(cv, st, d, ub)
        draw_lower(cv, st, d, ub, phase, atk, dash)
        draw_sash(cv, st, ub)
        if st.get('cape'):
            c = st['cape']
            cv.poly([(CX - 7, SH + ub), (CX + 7, SH + ub), (CX + 9, 39), (CX - 9, 39)], shade(c, .68))
            cv.poly([(CX - 7, SH + ub), (CX - 3, SH + ub), (CX - 4, 38), (CX - 9, 38)], c)
        draw_head(cv, st, d, ub)
        draw_arms(cv, st, d, ub, phase, atk=atk, dash=dash)
    im = cv.im
    if outline:
        im = outline_pass(im)
        im = rim_light(im, k=.20, max_y=13 + dy)
    return im


def sheet(build, dirs=4, rows=7):
    im = Image.new('RGBA', (W * dirs, H * rows), (0, 0, 0, 0))
    for r in range(rows):
        for c in range(dirs):
            f = build(r, c)
            im.paste(f, (c * W, r * H), f)
    return im


def frames_for(st):
    def build(row, col):
        if row < 4:
            return render_frame(st, col, 'walk', row)
        if row == 4:
            return render_frame(st, col, 'atk')
        if row == 5:
            return render_frame(st, col, 'dash')
        return render_frame(st, col, 'pose')
    return sheet(build)
