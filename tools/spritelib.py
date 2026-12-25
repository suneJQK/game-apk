"""Bộ vẽ sprite nhân vật 32x48 (tỉ lệ thật, không chibi) cho Bát Hoang Lục.

Khung 32x48; 4 cột hướng (0 xuống, 1 lên, 2 trái, 3 phải), 7 hàng:
  0..3 = chu kỳ bước, 4 = ra đòn, 5 = lướt, 6 = đứng thở.
Bàn chân ở hàng 45 để động cơ neo đúng mặt đất.

Nguyên tắc vẽ:
  * mỗi chất liệu có 4 sắc độ (deep / dark / base / lit) → khối có chiều sâu;
  * trang phục nhiều lớp, mỗi lớp có 1px tối phía dưới → nhìn ra lớp vải;
  * tay áo rộng loe dần (kiểu cổ trang) tách khỏi thân bằng 1px tối.
"""
from PIL import Image, ImageDraw

W, H = 32, 48
CX = 16
FOOT = 45
OUTLINE = (16, 14, 22, 255)

# --- mốc dọc ---
HEAD_TOP = 3        # đỉnh tóc
SKULL_TOP = 4
FACE_TOP = 7
CHIN = 12
NECK = 13
SH = 15             # vai
CHEST = 17
WAIST = 21
HIP = 25
THIGH = 27
KNEE = 33
ANKLE = 42
HAND = 29


def hexc(s, a=255):
    s = s.lstrip('#')
    return (int(s[0:2], 16), int(s[2:4], 16), int(s[4:6], 16), a)


def mix(c1, c2, k):
    return tuple(int(round(c1[i] + (c2[i] - c1[i]) * k)) for i in range(4))


def shade(c, k=0.74):
    return (int(c[0] * k), int(c[1] * k), int(c[2] * k), c[3])


def deep(c, k=0.50):
    """Bóng sâu, hơi ngả tím cho ấm."""
    return (int(c[0] * k), int(c[1] * k * .96), int(c[2] * k * 1.06), c[3])


def light(c, k=0.20):
    return mix(c, (255, 255, 255, 255), k)


def warm(c, k=0.12):
    return mix(c, (255, 236, 200, 255), k)


class Canvas:
    def __init__(self, w=W, h=H):
        self.im = Image.new('RGBA', (w, h), (0, 0, 0, 0))
        self.d = ImageDraw.Draw(self.im)

    def px(self, x, y, c):
        if 0 <= x < self.im.width and 0 <= y < self.im.height:
            self.im.putpixel((x, y), c)

    def erase(self, x, y):
        self.px(x, y, (0, 0, 0, 0))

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

    def get(self, x, y):
        return self.im.getpixel((x, y))


def outline_pass(im, col=None, k=.44):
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


def rim_light(im, col=(255, 240, 210, 255), k=.18, max_y=34):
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
#  Tóc buông sau lưng (vẽ trước thân)
# ---------------------------------------------------------------------------

def draw_hair_back(cv, st, d, bob=0):
    style = st.get('hair_style', 'tie')
    if style not in ('long', 'wolf', 'bun'):
        return
    hair = st['hair']
    hd = shade(hair, .74)
    hl = light(hair, .30)
    b = bob
    top = HEAD_TOP + b
    if style == 'bun':
        return
    if d in (0, 1):
        cv.rect(11, top + 2, 12, 28 + b, hd)
        cv.rect(19, top + 2, 20, 28 + b, hd)
        cv.rect(11, top + 2, 11, 27 + b, hair)
        cv.rect(20, top + 2, 20, 27 + b, shade(hair, .86))
        cv.vline(12, top + 5, 25 + b, mix(hd, hl, .45))
        cv.rect(12, 22 + b, 19, 28 + b, hd)
        cv.hline(13, 18, 28 + b, deep(hair))
    else:
        near = 1 if d == 3 else -1
        far = -near
        bx0, bx1 = (11, 14) if far < 0 else (17, 20)
        cv.rect(bx0, top + 1, bx1, 30 + b, hd)
        cv.rect(bx0, top + 6, bx1 - (1 if far > 0 else 0), 29 + b, hair)
        cv.vline(bx0 + 1, top + 3, 26 + b, mix(hd, hl, .45))
        cv.hline(bx0, bx1, 30 + b, deep(hair))


# ---------------------------------------------------------------------------
#  Đầu & tóc
# ---------------------------------------------------------------------------

def draw_head(cv, st, d, bob=0):
    skin = st['skin']
    sd = shade(skin, .82)
    sdd = deep(skin, .70)
    sl = light(skin, .16)
    hair = st['hair']
    hd = shade(hair, .72)
    hdd = deep(hair)
    hl = light(hair, .30)
    hhl = warm(hl, .3)
    eye = st['eye']
    lip = st.get('lip', shade(skin, .58))
    style = st.get('hair_style', 'tie')
    b = bob
    top = HEAD_TOP + b
    fy = FACE_TOP + b
    chin = CHIN + b
    neck = NECK + b

    if d == 1:
        # ---------------- nhìn sau lưng ----------------
        cv.rect(12, top + 1, 19, top + 1, hair)
        cv.hline(13, 18, top + 1, hl)
        cv.rect(11, top + 2, 20, chin - 1, hair)
        cv.rect(12, chin, 19, chin, hair)
        cv.rect(13, chin + 1, 18, chin + 1, hd)
        cv.vline(11, top + 2, chin - 1, hair)
        cv.vline(12, top + 3, chin - 1, hl)
        cv.px(12, chin - 2, hd)
        cv.vline(19, top + 3, chin - 1, hd)
        cv.vline(20, top + 2, chin - 1, hd)
        cv.vline(15, top + 4, chin - 1, hdd)
        cv.px(16, top + 4, mix(hair, hl, .22))
        cv.hline(15, 16, top + 2, hl)
        cv.rect(14, chin + 2, 17, neck, sd)
        cv.px(14, neck, sdd)
        cv.px(17, neck, sdd)
        cv.erase(12, top + 1)
        cv.erase(19, top + 1)
    elif d in (2, 3):
        # ---------------- nhìn nghiêng ----------------
        near = 1 if d == 3 else -1
        ch = chin + 1
        nk = neck + 1
        fx0, fx1 = (15, 20) if near > 0 else (11, 16)
        bx0, bx1 = (11, 14) if near > 0 else (17, 20)
        # tóc sau gáy + nắp tóc
        cv.rect(bx0, top + 1, bx1, ch, hair)
        cv.rect(12, top, 19, top, hair)
        cv.erase(12, top)
        cv.erase(19, top)
        cv.rect(11, top + 1, 20, fy - 2, hair)
        cv.hline(13, 18, top + 1, hl)
        cv.vline(bx0 + 1 if near > 0 else bx1 - 1, fy, ch, hd)
        cv.hline(bx0, bx1, ch, hd)
        cv.erase(11 if near > 0 else 20, ch)
        cv.erase(11 if near > 0 else 20, top + 1)
        # khối mặt
        cv.rect(fx0, fy, fx1, ch, skin)
        cv.vline(fx0 if near > 0 else fx1, fy, ch, mix(skin, sd, .52))
        cv.hline(fx0, fx1, ch, mix(skin, sd, .45))
        cv.vline(fx1 if near > 0 else fx0, fy + 2, fy + 3, sl)
        cv.px(fx1 - near if near > 0 else fx0 - near, fy + 4, mix(skin, sd, .18))
        # mũi
        nx = fx1 + 1 if near > 0 else fx0 - 1
        cv.px(nx, fy + 4, skin)
        cv.px(nx, fy + 5, mix(skin, sd, .32))
        cv.px(fx1 if near > 0 else fx0, fy + 5, mix(skin, sd, .45))
        cv.px(fx1 if near > 0 else fx0, fy + 3, mix(skin, sd, .20))
        # mắt
        ex = fx1 - 3 if near > 0 else fx0 + 1
        cv.rect(ex, fy + 2, ex + 1, fy + 3, eye)
        cv.px(ex + (1 if near > 0 else 0), fy + 2, light(eye, .55))
        cv.px(ex + (0 if near > 0 else 1), fy + 3, shade(eye, .82))
        cv.hline(ex, ex + 1, fy + 1, mix(hd, eye, .45))
        # miệng
        mx = fx1 - 2 if near > 0 else fx0 + 1
        cv.px(mx, fy + 5, lip)
        cv.px(mx - near, fy + 5, shade(lip, .85))
        # tai
        cv.px(fx0 + 1 if near > 0 else fx1 - 1, fy + 2, mix(skin, sd, .55))
        cv.px(fx0 + 1 if near > 0 else fx1 - 1, fy + 3, mix(skin, sd, .35))
        # mái + tóc mai
        if near > 0:
            cv.hline(15, 20, fy - 1, hair)
            cv.hline(17, 20, fy, hair)
            cv.px(19, fy + 1, hd)
            cv.px(16, fy, mix(skin, sd, .20))
            cv.vline(15, fy - 1, fy + 2, hair)
            cv.px(15, fy + 2, hd)
        else:
            cv.hline(11, 16, fy - 1, hair)
            cv.hline(11, 14, fy, hair)
            cv.px(12, fy + 1, hair)
            cv.px(15, fy, mix(skin, sd, .20))
            cv.vline(16, fy - 1, fy + 2, hd)
            cv.px(16, fy + 2, hd)
        # cổ
        cv.rect(14, nk, 17, nk, mix(skin, sd, .72))
        cv.px(15, nk, mix(skin, sd, .50))
        cv.px(16, nk, mix(skin, sd, .88))
    else:
        # ---------------- nhìn thẳng ----------------
        cv.rect(12, fy, 19, chin, skin)
        cv.vline(19, fy, chin - 1, mix(skin, sd, .42))
        cv.vline(12, fy, chin - 1, mix(skin, sl, .22))
        cv.hline(13, 18, chin, mix(skin, sd, .46))
        cv.px(12, chin - 1, mix(skin, sd, .30))
        cv.px(19, chin - 1, mix(skin, sd, .52))
        # tai
        cv.px(11, fy + 3, mix(skin, sd, .25))
        cv.px(20, fy + 3, mix(skin, sd, .48))
        cv.px(11, fy + 2, mix(skin, sl, .3))
        # cổ
        cv.rect(14, neck, 17, neck, sd)
        cv.px(14, neck, sdd)
        cv.px(17, neck, sdd)
        cv.px(15, neck, mix(sd, skin, .4))
        # --- tóc: đỉnh sáng, thân tối, 2 bên ôm má ---
        cv.rect(12, top, 19, top, hl)
        cv.erase(12, top)
        cv.erase(19, top)
        cv.rect(11, top + 1, 20, top + 1, hair)
        cv.erase(11, top + 1)
        cv.erase(20, top + 1)
        cv.hline(11, 20, top + 2, hair)
        cv.px(12, top + 2, hl)
        cv.px(13, top + 2, mix(hair, hl, .45))
        cv.rect(11, top + 3, 11, fy + 3, hair)
        cv.rect(20, top + 3, 20, fy + 3, hd)
        # --- mái so le ---
        cv.hline(11, 20, fy - 1, hair)
        cv.rect(12, fy - 1, 13, fy + 1, hair)
        cv.rect(18, fy - 1, 19, fy + 1, hair)
        cv.rect(19, fy, 19, fy + 1, hd)
        cv.rect(15, fy - 1, 16, fy, hair)
        cv.px(17, fy - 1, mix(hair, hd, .5))
        cv.hline(12, 19, fy - 1, hd)
        cv.px(14, fy - 1, hl)
        cv.px(13, fy - 1, mix(hair, hl, .55))
        cv.hline(14, 17, fy - 1, mix(hair, hd, .35))
        cv.px(14, fy, mix(skin, sd, .22))
        cv.px(17, fy, mix(skin, sd, .30))
        cv.px(15, fy, mix(skin, sd, .14))
        cv.px(16, fy, mix(skin, sd, .18))
        # --- mắt ---
        cv.hline(13, 14, fy + 1, mix(hd, eye, .45))
        cv.hline(17, 18, fy + 1, mix(hd, eye, .45))
        cv.px(14, fy + 1, hd)
        cv.px(17, fy + 1, hd)
        cv.rect(13, fy + 2, 14, fy + 3, eye)
        cv.rect(17, fy + 2, 18, fy + 3, eye)
        cv.px(13, fy + 2, light(eye, .55))
        cv.px(18, fy + 2, light(eye, .55))
        cv.px(14, fy + 3, shade(eye, .82))
        cv.px(17, fy + 3, shade(eye, .82))
        cv.hline(13, 14, fy + 4, mix(sd, skin, .58))
        cv.hline(17, 18, fy + 4, mix(sd, skin, .58))
        # --- mũi, miệng ---
        cv.px(15, fy + 4, sl)
        cv.px(16, fy + 4, sd)
        cv.px(16, fy + 5, mix(sd, skin, .55))
        cv.hline(15, 16, fy + 5, lip)
        cv.px(15, fy + 5, shade(lip, .86))
        cv.px(12, fy + 3, mix(skin, sl, .5))
        cv.px(19, fy + 3, mix(skin, sd, .45))

    # ---------------- kiểu tóc ----------------
    if style == 'tie':
        cv.rect(15, top - 2, 17, top - 1, hair)
        cv.px(15, top - 2, hl)
        cv.px(16, top - 1, st.get('tie', hair))
        cv.px(17, top - 1, shade(st.get('tie', hair), .82))
        cv.px(16, top - 2, mix(hair, hl, .5))
    elif style == 'bun':
        cv.rect(14, top - 1, 17, top, hair)
        cv.hline(15, 16, top - 1, hl)
        cv.px(17, top, hd)
        cv.px(13, top + 1, hd)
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
        cv.hline(12, 19, top, (0, 0, 0, 0))
        for s in (-1, 1):
            x = 11 if s < 0 else 20
            cv.rect(x, fy + 1, x, fy + 3, sd if s > 0 else sl)

    if st.get('beard'):
        bc = st['beard']
        if d == 0:
            cv.rect(13, fy + 5, 18, fy + 6, bc)
            cv.hline(13, 18, fy + 5, light(bc, .18))
            cv.hline(15, 16, fy + 4, bc)
            cv.hline(13, 18, fy + 6, shade(bc, .84))
        elif d in (2, 3):
            near = 1 if d == 3 else -1
            cv.rect(13 if near > 0 else 15, fy + 5, 15 if near > 0 else 18, fy + 6, bc)

    if st.get('skull'):
        bone = st['skin']
        dk = deep(bone, .58)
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

    # ---------------- phụ kiện đầu ----------------
    gear = st.get('headgear')
    metal = st.get('metal', hexc('#e9c46a'))
    gem = st.get('gem', hexc('#d84a3a'))
    if gear == 'strawhat':
        hat = st.get('hat', hexc('#c9b071'))
        hl_hat = light(hat, .22)
        cv.poly([(CX - 11, fy - 2), (CX + 10, fy - 2), (CX + 3, top - 3), (CX - 4, top - 3)], hat)
        cv.poly([(CX - 11, fy - 2), (CX + 10, fy - 2), (CX + 10, fy - 1), (CX - 11, fy - 1)], shade(hat, .74))
        cv.poly([(CX - 3, top - 2), (CX + 1, top - 2), (CX + 1, fy - 2), (CX - 3, fy - 2)], shade(hat, .86))
        cv.poly([(CX - 8, fy - 3), (CX - 2, fy - 3), (CX - 2, fy - 2), (CX - 8, fy - 2)], hl_hat)
        cv.hline(CX - 11, CX + 10, fy - 2, hl_hat)
    elif gear == 'crown':
        cv.rect(CX - 4, top - 1, CX + 3, top, metal)
        cv.hline(CX - 4, CX + 3, top - 1, light(metal, .3))
        for x in (CX - 4, CX - 1, CX + 2):
            cv.px(x, top - 2, metal)
            cv.px(x, top - 3, light(metal, .2))
        cv.px(CX, top, gem)
        cv.px(CX - 1, top, shade(metal, .7))
        cv.px(CX + 2, top, shade(metal, .8))
    elif gear == 'circlet':
        cv.hline(CX - 4, CX + 3, top + 1, metal)
        cv.hline(CX - 4, CX + 3, top + 2, shade(metal, .74))
        cv.px(CX, top + 1, gem)
        cv.px(CX, top + 2, shade(metal, .6))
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
        cv.px(CX, top + 2, gem if st.get('gem') else metal)
        cv.px(CX + 2, top + 1, shade(hat, .88))
        cv.px(13, top + 1, shade(hat, .88))
    elif gear == 'hood':
        hat = st.get('hat', hexc('#2c2c38'))
        cv.rect(10, top, 21, fy, hat)
        cv.rect(10, top + 1, 11, chin, hat)
        cv.rect(20, top + 1, 21, chin, hat)
        cv.hline(10, 21, top, light(hat, .22))
        cv.hline(10, 21, fy, shade(hat, .7))
        cv.vline(11, top + 2, chin - 1, shade(hat, .82))


# ---------------------------------------------------------------------------
#  Thân
# ---------------------------------------------------------------------------

def rows_shape(cv, rows, base, lit, dark, flip=False, deepc=None):
    """Vẽ khối thân theo bảng độ rộng từng hàng: [(y, xl, xr), ...]."""
    first = True
    if flip:
        lit, dark = dark, lit
    for y, xl, xr in rows:
        cv.rect(xl, y, xr, y, base)
        cv.px(xr if flip else xl, y, lit)
        cv.px(xl if flip else xr, y, dark)
        if xr - xl >= 5:
            cv.px((xl + 1) if not flip else (xr - 1), y, mix(base, lit, .55))
        if first:
            cv.hline(xl + 1, xr - 1, y, mix(base, lit, .28))
            cv.px(xr - 1, y, base)
            first = False


def torso_rows(st, d, b=0):
    fem = st.get('female', False)
    side = d in (2, 3)
    o = []
    if side:
        prof = [(0, 12, 19), (1, 12, 20), (2, 12, 20), (3, 13, 19), (4, 13, 19), (5, 13, 18),
                (6, 13, 18), (7, 13, 18), (8, 13, 18), (9, 13, 18), (10, 13, 18), (11, 13, 18)]
        if d == 2:
            prof = [(y, 31 - xr, 31 - xl) for y, xl, xr in prof]
    elif fem:
        prof = [(0, 10, 21), (1, 9, 22), (2, 9, 22), (3, 10, 21), (4, 10, 21), (5, 11, 20),
                (6, 12, 19), (7, 13, 18), (8, 13, 18), (9, 13, 18), (10, 12, 19), (11, 11, 20)]
    else:
        prof = [(0, 10, 21), (1, 9, 22), (2, 9, 22), (3, 10, 21), (4, 10, 21), (5, 11, 20),
                (6, 12, 19), (7, 12, 19), (8, 13, 18), (9, 13, 18), (10, 12, 19), (11, 11, 20)]
    for i, (dy, xl, xr) in enumerate(prof):
        o.append((SH + dy + b, xl, xr))
    return o


def draw_torso(cv, st, d, bob=0):
    skin = st['skin']
    sd = shade(skin, .82)
    sdd = deep(skin, .72)
    sl = light(skin, .14)
    cloth = st['cloth']
    cd = shade(cloth, .78)
    cdd = deep(cloth, .74)
    cl = light(cloth, .18)
    chl = light(cloth, .34)
    inner = st.get('inner', light(cloth, .35))
    idk = shade(inner, .80)
    trim = st.get('trim', cd)
    td = shade(trim, .74)
    metal = st.get('metal', hexc('#e9c46a'))
    garment = st.get('garment', 'tunic')
    b = bob
    side = d in (2, 3)
    near = 1 if d == 3 else -1
    R = torso_rows(st, d, b)
    flip = side and d == 3

    if garment == 'bare':
        rows_shape(cv, R, skin, sl, sd, flip)
        if not side:
            for s2 in (-1, 1):
                cx0, cx1 = (CX - 4, CX - 1) if s2 < 0 else (CX + 1, CX + 3)
                cv.rect(cx0, CHEST + b, cx1, CHEST + b + 1, light(skin, .12))
                cv.hline(cx0, cx1, CHEST + b + 2, sd)
                cv.px(cx0, CHEST + b + 2, mix(sd, skin, .3))
            cv.px(CX - 1, CHEST + b, mix(sd, skin, .35))
            cv.px(CX, CHEST + b, mix(sd, skin, .35))
            cv.px(CX - 1, CHEST + b + 1, mix(sd, skin, .25))
            cv.px(CX, CHEST + b + 1, mix(sd, skin, .25))
            for i in range(2):
                cv.px(CX - 2, CHEST + b + 4 + i * 2, shade(skin, .90))
                cv.px(CX + 1, CHEST + b + 4 + i * 2, shade(skin, .90))
                cv.hline(CX - 2, CX + 1, CHEST + b + 5 + i * 2, shade(skin, .93))
            cv.vline(CX - 1, CHEST + b + 3, WAIST + b - 2, shade(skin, .88))
            cv.hline(CX - 3, CX - 1, SH + b + 1, sd)
            cv.hline(CX + 1, CX + 3, SH + b + 1, sd)
            cv.hline(13, 16, SH + b, mix(skin, sl, .5))
            cv.px(CX + 2, WAIST + b - 2, shade(skin, .88))
        else:
            fe = 20 if near > 0 else 11
            cv.vline(fe - near * 2, CHEST + b, WAIST + b - 1, sd)
            cv.hline(fe - near * 6, fe - near, CHEST + b + 3, shade(skin, .9))
            cv.px(fe - near, SH + b + 2, shade(skin, .85))
    elif garment == 'armor':
        arm = st.get('armor', cloth)
        ad = shade(arm, .72)
        al = light(arm, .26)
        rows_shape(cv, R, arm, al, ad, flip)
        x0, x1 = (11, 20) if not side else ((13, 19) if near > 0 else (12, 18))
        cv.rect(x0, CHEST + b + 1, x1, CHEST + b + 4, al)
        cv.hline(x0, x1, CHEST + b + 1, light(arm, .40))
        cv.hline(x0, x1, CHEST + b + 4, ad)
        cv.vline(CX, CHEST + b + 2, CHEST + b + 3, ad)
        for s2 in (-1, 1):
            if side and s2 != near:
                continue
            px0 = (CX - 6) if s2 < 0 else (CX + 3)
            cv.rect(px0, SH + b - 1, px0 + 3, SH + b + 1, arm)
            cv.hline(px0, px0 + 3, SH + b - 1, light(arm, .42))
            cv.hline(px0, px0 + 3, SH + b + 1, ad)
            cv.px(px0 + (0 if s2 < 0 else 3), SH + b - 2, al)
        cv.rect(x0, WAIST + b + 3, x1, HIP + b - 1, trim)
        cv.hline(x0, x1, WAIST + b + 3, light(trim, .3))
        cv.px(CX, WAIST + b + 4, metal)
    else:
        # ---------- áo (robe / tunic / gown) ----------
        rows_shape(cv, R, cloth, cl, cd, flip)
        if side:
            fe = 20 if near > 0 else 11
            be = 11 if near > 0 else 20
            cv.vline(fe, SH + b + 1, HIP + b - 1, chl)
            cv.vline(be, SH + b + 1, HIP + b - 1, cdd)
            # cổ áo chéo phía trước
            for i in range(3):
                cv.px(fe - near * (1 + i), SH + b + i, inner)
                cv.px(fe - near * (2 + i), SH + b + i, trim if i < 2 else idk)
            cv.px(fe - near * 4, SH + b + 3, cd)
            # nếp gấp eo
            cv.px(fe - near, WAIST + b - 2, cd)
            cv.px(fe - near * 3, HIP + b - 1, cd)
        else:
            y = SH + b
            # --- cổ mở: hõm cổ lộ da, viền áo chéo + chỉ màu ---
            cv.rect(14, y, 17, y, sd)
            cv.hline(15, 16, y + 1, mix(sd, skin, .45))
            cv.px(15, y + 2, mix(sd, skin, .2))
            # vạt trái (đè lên): viền chỉ chéo
            cv.px(13, y, td)
            cv.px(13, y + 1, trim)
            cv.px(14, y + 2, td)
            cv.px(12, y + 1, cd)
            cv.px(12, y + 2, cd)
            # vạt phải: viền chỉ chéo ngược
            cv.px(18, y, shade(trim, .78))
            cv.px(18, y + 1, shade(trim, .7))
            cv.px(17, y + 2, shade(trim, .72))
            cv.px(19, y + 1, cdd)
            cv.px(19, y + 2, cdd)
            # khoá nhỏ ở đáy chữ V
            cv.px(15, y + 3, mix(metal, trim, .30))
            cv.px(16, y + 3, shade(cloth, .80))
            # --- vạt chéo hai bên (lớp vải thứ 2) ---
            for i in range(6):
                cv.px(10 - (1 if i > 3 else 0), y + 2 + i, cd)
                cv.px(21 + (1 if i > 3 else 0), y + 2 + i, cdd)
            cv.vline(11, y + 3, HIP + b - 1, cd)
            cv.vline(20, y + 3, HIP + b - 1, cdd)
            # --- nếp gấp / đường may ---
            cv.hline(12, 15, CHEST + b + 4, cd)
            cv.hline(17, 21, CHEST + b + 4, cd)
            cv.px(13, CHEST + b + 5, cl)
            cv.px(18, CHEST + b + 5, cd)
            cv.px(CX + 3, WAIST + b - 2, cd)
    # đai lưng vẽ sau vạt áo (xem draw_sash)


def draw_sash(cv, st, d, bob=0, phase=0):
    garment = st.get('garment', 'tunic')
    if garment == 'armor':
        return
    trim = st.get('trim', shade(st['cloth'], .76))
    metal = st.get('metal', hexc('#e9c46a'))
    b = bob
    side = d in (2, 3)
    near = 1 if d == 3 else -1
    sway = (0, 1, 0, -1)[phase]
    y0 = WAIST + b + 2
    if side:
        x0, x1 = 13, 18
    else:
        x0, x1 = 12, 19
    cv.rect(x0, y0, x1, y0 + 1, trim)
    cv.hline(x0, x1, y0, light(trim, .34))
    cv.hline(x0, x1, y0 + 1, shade(trim, .70))
    kx = (x1 - 2) if not side else (x1 - 2 if near > 0 else x0 + 1)
    cv.rect(kx, y0 - 1, kx + 1, y0 + 2, trim)
    cv.px(kx, y0 - 1, light(trim, .36))
    cv.px(kx + 1, y0 + 2, shade(trim, .64))
    for i in range(4):
        yy = y0 + 3 + i
        xx = kx + (1 if i > 1 else 0) + (sway if i > 2 else 0)
        cv.px(xx, yy, trim if i % 2 == 0 else shade(trim, .84))
        cv.px(xx + 1, yy, shade(trim, .70))
    cv.px(CX - 1, y0, metal)
    cv.px(CX + 1, y0 + 1, shade(metal, .68))


def draw_arms(cv, st, d, bob=0, phase=0, atk=False, dash=False, which='both'):
    cloth = st['cloth']
    cd = shade(cloth, .76)
    cdd = deep(cloth, .72)
    cl = light(cloth, .20)
    chl = light(cloth, .36)
    skin = st['skin']
    sd = shade(skin, .80)
    sl = light(skin, .16)
    sleeve = st.get('sleeve', True)
    wrap = st.get('wraps')
    cuff = st.get('cuff', st.get('trim', cd))
    b = bob
    swing = (0, 1, 0, -1)[phase]
    side = d in (2, 3)
    near = 1 if d == 3 else -1

    def hand(x0, x1, y1, c=skin):
        cv.rect(x0, y1 + 1, x1, y1 + 2, c)
        cv.px(x0, y1 + 1, sl)
        cv.px(x1, y1 + 2, shade(c, .72))
        cv.hline(x0, x1, y1 + 2, shade(c, .76))
        cv.px(x0, y1 + 1, mix(c, sl, .6))

    for s in (-1, 1):
        far = side and s == -near
        if which == 'far' and not far:
            continue
        if which == 'near' and far:
            continue
        if far:
            x0, x1 = (12, 13) if near > 0 else (18, 19)
            y0, y1 = SH + b + 3, HAND + b - 2
            if s * swing > 0:
                y1 -= 1
            cv.rect(x0, y0, x1, y1, cdd)
            cv.rect(x0, y1 + 1, x1, y1 + 2, shade(skin, .78))
            continue
        if side:
            axis = 17 if near > 0 else 15
            y0, y1 = SH + b + 2, HAND + b
            if not atk and not dash:
                if s * swing > 0:
                    y0, y1 = y0 - 1, y1 - 2
                elif s * swing < 0:
                    y0, y1 = y0 + 1, y1 + 1
            if atk:
                y0, y1 = SH + b + 3, SH + b + 5
            if dash:
                y0, y1 = y0 + 1, y1 - 3
            for y in range(y0, y1 + 1):
                t = (y - y0) / max(1, (y1 - y0))
                hw = 1 if t < .55 else 2
                cv.rect(axis - hw, y, axis + hw, y, cloth)
            cv.vline(axis + near, y0, y1, cl)
            cv.vline(axis - near, y0, y1, cdd)
            if sleeve:
                cv.hline(axis - 2, axis + 2, y1, cuff)
                cv.px(axis - 2, y1, light(cuff, .3))
                cv.px(axis + 2, y1, shade(cuff, .7))
            hand(axis - 1, axis + 1, y1)
            cv.vline(axis - near * 2, y0 - 1, y1 + 2, deep(cloth, .70) if sleeve else sd)
            continue
        # ------- nhìn thẳng / nhìn lưng -------
        axis = 8 if s < 0 else 23
        if st.get('female'):
            axis = 9 if s < 0 else 22
        y0, y1 = SH + b + 1, HAND + b
        hx0, hx1 = axis - 1, axis + 1
        if not atk and not dash:
            if s * swing > 0:
                y0, y1 = y0 - 1, y1 - 2
            elif s * swing < 0:
                y0, y1 = y0 + 1, y1 + 1
        if atk and s > 0:
            # tay phải đưa ra trước (cầm vũ khí)
            y0, y1 = SH + b + 2, SH + b + 3
            cv.rect(20, y0, 24, y1, cloth if sleeve else skin)
            cv.hline(20, 24, y0, cl if sleeve else sl)
            cv.hline(20, 24, y1, cdd if sleeve else sd)
            cv.px(20, y0 + 1, mix(cloth, cl, .5))
            hand(24, 26, y1)
            continue
        if dash:
            y0, y1 = y0 + 1, y1 - 3
        c = mix(cloth, cd, .38) if sleeve else skin
        # thân tay áo loe dần
        for y in range(y0, y1 + 1):
            t = (y - y0) / max(1, (y1 - y0))
            hw = 1 if t < .62 else 2
            drift = s * (1 if t > .62 else 0)
            cv.rect(axis - hw + drift, y, axis + hw + drift, y, c)
            cv.px(axis + s * (hw + 1) if False else (axis + hw + drift if s < 0 else axis - hw + drift), y,
                  cl if sleeve else sl)
            cv.px(axis + hw + drift if s < 0 else axis - hw + drift, y, cdd if sleeve else sd)
        if sleeve:
            # cổ tay áo màu viền chỉ
            cv.hline(axis - 1, axis + 1, y1, cuff)
            cv.px(axis + (1 if s < 0 else -1), y1, shade(cuff, .72))
            cv.px(axis - (1 if s < 0 else -1), y1, light(cuff, .28))
            cv.px(axis + (1 if s < 0 else -1), y1 - 2, chl)
        if wrap:
            cv.rect(axis - 1, y1 - 3, axis + 1, y1 - 1, wrap)
            cv.hline(axis - 1, axis + 1, y1 - 3, light(wrap, .2))
            cv.hline(axis - 1, axis + 1, y1 - 1, shade(wrap, .8))
        hand(hx0, hx1, y1)
        # 1px tối phía trong để tay tách khỏi thân áo
        cv.vline(axis + 2 if s < 0 else axis - 2, y0 - 1, y1 + 2,
                 deep(cloth, .70) if sleeve else shade(skin, .70))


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
            x0 = 10 if s < 0 else 17
            x1 = x0 + 4
            far = False
        else:
            far = (s == -near)
            x0 = (12 if near > 0 else 14) + (slide if not far else -slide)
            x1 = x0 + 3
        top = THIGH + b
        bot = FOOT - lift
        c = skin if bare else pants
        if far:
            c = shade(c, .86)
        cv.rect(x0, top, x1, bot, c)
        cv.vline(x0, top, bot, light(c, .14))
        cv.vline(x1, top, bot, shade(c, .74))
        cv.hline(x0, x1, KNEE - 2 + b, shade(c, .88))
        cv.px(x0 + 1, KNEE - 1 + b, light(c, .16))
        cv.px(x0, bot - 3, (0, 0, 0, 0))
        # giày
        if d == 3:
            cv.rect(x0, bot - 2, x1 + 1, bot, boot)
            cv.hline(x0, x1 + 1, bot - 2, bl)
            cv.hline(x0, x1 + 1, bot, shade(boot, .5))
            cv.px(x1 + 1, bot - 1, shade(boot, .8))
        elif d == 2:
            cv.rect(x0 - 1, bot - 2, x1, bot, boot)
            cv.hline(x0 - 1, x1, bot - 2, bl)
            cv.hline(x0 - 1, x1, bot, shade(boot, .5))
            cv.px(x0 - 1, bot - 1, shade(boot, .8))
        else:
            cv.rect(x0, bot - 3, x1, bot, boot)
            cv.hline(x0, x1, bot - 3, bl)
            cv.hline(x0, x1, bot - 2, mix(boot, bl, .35))
            cv.hline(x0, x1, bot, shade(boot, .46))
            cv.vline(x1, bot - 3, bot - 1, shade(boot, .74))
        if bare:
            cv.rect(x0, top, x1, bot - 6, skin)
            cv.vline(x1, top, bot - 6, shade(skin, .78))
            if st.get('wraps'):
                cv.rect(x0, bot - 6, x1, bot - 3, st['wraps'])
                cv.hline(x0, x1, bot - 6, light(st['wraps'], .2))
                cv.hline(x0, x1, bot - 5, shade(st['wraps'], .8))


def draw_lower(cv, st, d, bob=0, phase=0, atk=False, dash=False):
    garment = st.get('garment', 'tunic')
    cloth = st['cloth']
    cd = shade(cloth, .78)
    cdd = deep(cloth, .74)
    cl = light(cloth, .18)
    trim = st.get('trim', cd)
    trd = shade(trim, .74)
    b = bob
    sway = (0, 1, 0, -1)[phase]
    if dash:
        sway = -1 if d in (2, 3) else 0
    near = 1 if d == 3 else -1

    if garment in ('tunic', 'robe'):
        hem = min(FOOT - 1, HIP + b + (10 if garment == 'tunic' else 13))
        if d in (2, 3):
            cv.poly([(CX - 3, HIP - 1 + b), (CX + 3, HIP - 1 + b),
                     (CX + 4 + near * sway, hem), (CX - 3 + near * sway, hem)], cloth)
            cv.vline(CX - 3 + near * sway, HIP + b, hem, cl)
            cv.vline(CX + 4 + near * sway, HIP + b, hem, cdd)
            cv.px(CX + near * 4, HIP + b + 3, cd)
            cv.hline(CX - 3 + near * sway, CX + 4 + near * sway, hem, trim)
            cv.hline(CX - 3 + near * sway, CX + 4 + near * sway, hem - 1, trd)
        else:
            # váy áo loe nhẹ, chẻ trước lộ quần
            cv.poly([(CX - 5, HIP - 1 + b), (CX + 5, HIP - 1 + b),
                     (CX + 6 + sway, hem), (CX - 6 + sway, hem)], cloth)
            cv.vline(CX - 5, HIP + b, hem - 1, cl)
            cv.poly([(CX + 3, HIP - 1 + b), (CX + 5, HIP - 1 + b),
                     (CX + 6 + sway, hem), (CX + 4 + sway, hem)], cdd)
            cv.hline(CX - 6 + sway, CX + 6 + sway, hem, trim)
            cv.hline(CX - 6 + sway, CX + 6 + sway, hem - 1, trd)
            cv.px(CX - 5, HIP + 4 + b, cl)
            cv.vline(CX - 2 + sway, HIP + 6 + b, hem - 2, cd)
            cv.vline(CX + 2 + sway, HIP + 6 + b, hem - 2, cd)
            if garment == 'robe':
                pants = st.get('pants', cloth)
                cv.poly([(CX - 1 + sway, HIP + 7 + b), (CX + 1 + sway, HIP + 7 + b),
                         (CX + 2 + sway, hem - 1), (CX - 2 + sway, hem - 1)], shade(pants, .92))
                cv.vline(CX - 1 + sway, HIP + 7 + b, hem - 1, cl)
    elif garment == 'gown':
        hem = min(FOOT - 1, HIP + b + 15)
        if d in (2, 3):
            cv.poly([(CX - 3, HIP - 1 + b), (CX + 3, HIP - 1 + b),
                     (CX + 5 + near * sway, hem), (CX - 3 + near * sway, hem)], cloth)
            cv.vline(CX - 3 + near * sway, HIP + b, hem, cl)
            cv.poly([(CX + near * 1, HIP + 4 + b), (CX + near * 4, HIP + 4 + b),
                     (CX + near * 6 + near * sway, hem), (CX + near * 3 + near * sway, hem)],
                    shade(st['inner'], .88))
            cv.hline(CX - 3 + near * sway, CX + 5 + near * sway, hem, trim)
        else:
            cv.poly([(CX - 5, HIP - 1 + b), (CX + 5, HIP - 1 + b),
                     (CX + 6 + sway, hem), (CX - 6 + sway, hem)], cloth)
            cv.vline(CX - 5, HIP + b, hem, cl)
            cv.vline(CX + 5 + sway, HIP + b, hem, cdd)
            cv.poly([(CX - 2, HIP + 2 + b), (CX + 2, HIP + 2 + b),
                     (CX + 2 + sway, hem), (CX - 2 + sway, hem)], shade(st['inner'], .88))
            cv.vline(CX - 2, HIP + 2 + b, hem - 1, trim)
            cv.vline(CX + 2, HIP + 2 + b, hem - 1, trd)
            cv.hline(CX - 6 + sway, CX + 6 + sway, hem, trim)
            cv.px(CX - 4, HIP + 5 + b, cl)
    elif garment == 'armor':
        hem = min(FOOT - 1, HIP + b + 6)
        cv.poly([(CX - 5, HIP - 1 + b), (CX + 5, HIP - 1 + b),
                 (CX + 5 + sway, hem), (CX - 5 + sway, hem)], cloth)
        cv.hline(CX - 5 + sway, CX + 5 + sway, hem, trim)
        for x in (-3, 0, 3):
            cv.vline(CX + x + (sway if x > 0 else 0), HIP + 1 + b, hem - 1, shade(cloth, .78))
    elif garment == 'bare':
        hem = min(FOOT - 1, HIP + b + 7)
        cv.poly([(CX - 5, HIP - 1 + b), (CX + 5, HIP - 1 + b),
                 (CX + 5 + sway, hem), (CX - 5 + sway, hem)], cloth)
        cv.hline(CX - 5 + sway, CX + 5 + sway, hem, shade(cloth, .7))
        cv.hline(CX - 5 + sway, CX + 5 + sway, HIP, light(cloth, .1))
        cv.px(CX - 4, HIP + 2 + b, light(cloth, .12))
    # dải lụa buông từ đai lưng
    if st.get('ribbon'):
        rc = st['ribbon']
        side_d = d in (2, 3)
        for s in (-1, 1):
            if side_d and s != (-1 if d == 3 else 1):
                continue
            x = CX + s * 4
            cv.poly([(x, HIP + b), (x + s * 1, HIP + 2 + b),
                     (x + s * (2 - sway), 37), (x + s * 1, 37)], rc)
            cv.vline(x + s, HIP + 3 + b, 36, shade(rc, .74))
            cv.px(x, HIP + 1 + b, light(rc, .32))
            cv.px(x + s, 37, shade(rc, .6))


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
    ub = bob + dy
    side = d in (2, 3)
    draw_hair_back(cv, st, d, ub)
    if side:
        draw_arms(cv, st, d, ub, phase, atk=atk, dash=dash, which='far')
        draw_legs(cv, st, d, ub, phase, dash=dash)
        draw_torso(cv, st, d, ub)
        draw_lower(cv, st, d, ub, phase, atk, dash)
        draw_sash(cv, st, d, ub, phase)
        if st.get('cape'):
            c = st['cape']
            cv.poly([(CX - 4, SH + ub), (CX + 6, SH + ub), (CX + 7, 38), (CX - 6, 38)], shade(c, .68))
        draw_head(cv, st, d, ub)
        draw_arms(cv, st, d, ub, phase, atk=atk, dash=dash, which='near')
    else:
        draw_legs(cv, st, d, ub, phase, dash=dash)
        draw_torso(cv, st, d, ub)
        draw_lower(cv, st, d, ub, phase, atk, dash)
        draw_sash(cv, st, d, ub, phase)
        if st.get('cape'):
            c = st['cape']
            cv.poly([(CX - 7, SH + ub), (CX + 7, SH + ub), (CX + 9, 39), (CX - 9, 39)], shade(c, .68))
            cv.poly([(CX - 7, SH + ub), (CX - 3, SH + ub), (CX - 4, 38), (CX - 9, 38)], c)
        draw_head(cv, st, d, ub)
        draw_arms(cv, st, d, ub, phase, atk=atk, dash=dash)
    im = cv.im
    if outline:
        im = outline_pass(im)
        im = rim_light(im, k=.18, max_y=13 + dy)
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
