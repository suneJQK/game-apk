"""Bộ vẽ sprite nhân vật 40x60 (tỉ lệ người lớn ~5,3 đầu) cho Bát Hoang Lục.

Khung 40x60; 4 cột hướng (0 xuống, 1 lên, 2 trái, 3 phải), 7 hàng:
  0..3 = chu kỳ bước, 4 = ra đòn, 5 = lướt, 6 = đứng thở.
Bàn chân ở hàng 55-56 để động cơ neo đúng mặt đất.

Nguyên tắc:
  * mỗi chất liệu 4 sắc độ (deep / dark / base / lit) → khối có chiều sâu;
  * trang phục nhiều lớp, lớp trên đổ bóng 1px xuống lớp dưới;
  * tay áo rộng loe dần, tách khỏi thân bằng 1px tối;
  * thân hình cao, eo thon, vai xuôi — không chibi.
"""
from PIL import Image, ImageDraw

W, H = 40, 60
CX = 20
FOOT = 56
OUTLINE = (14, 12, 20, 255)

# --- mốc dọc ---
HEAD_TOP = 4        # đỉnh tóc
FACE_TOP = 7
CHIN = 13
NECK = 14
SH = 16             # vai
CHEST = 20
WAIST = 26
HIP = 31
THIGH = 33
KNEE = 42
ANKLE = 51
HAND = 35


def hexc(s, a=255):
    s = s.lstrip('#')
    return (int(s[0:2], 16), int(s[2:4], 16), int(s[4:6], 16), a)


def mix(c1, c2, k):
    return tuple(int(round(c1[i] + (c2[i] - c1[i]) * k)) for i in range(4))


def shade(c, k=0.74):
    return (int(c[0] * k), int(c[1] * k), int(c[2] * k), c[3])


def deep(c, k=0.50):
    return (int(c[0] * k), int(c[1] * k * .96), int(c[2] * k * 1.08), c[3])


def light(c, k=0.20):
    return mix(c, (255, 255, 255, 255), k)


def warm(c, k=0.12):
    return mix(c, (255, 232, 196, 255), k)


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


def outline_pass(im, col=None, k=.42):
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


def rim_light(im, col=(255, 238, 205, 255), k=.16, max_y=20):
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
    if style not in ('long', 'wolf'):
        return
    hair = st['hair']
    hd = shade(hair, .74)
    hl = light(hair, .30)
    b = bob
    top = HEAD_TOP + b
    if d in (0, 1):
        cv.rect(15, top + 3, 16, 38 + b, hd)
        cv.rect(24, top + 3, 25, 38 + b, hd)
        cv.rect(15, top + 3, 15, 37 + b, hair)
        cv.rect(25, top + 3, 25, 37 + b, shade(hair, .88))
        cv.vline(16, top + 6, 33 + b, mix(hd, hl, .45))
        cv.rect(17, 32 + b, 23, 38 + b, hd)
        cv.hline(18, 22, 38 + b, deep(hair))
    else:
        near = 1 if d == 3 else -1
        far = -near
        bx0, bx1 = (15, 19) if far < 0 else (21, 25)
        cv.rect(bx0, top + 2, bx1, 41 + b, hd)
        cv.rect(bx0, top + 8, bx1 - (1 if far > 0 else 0), 40 + b, hair)
        cv.vline(bx0 + 1, top + 4, 36 + b, mix(hd, hl, .45))
        cv.hline(bx0, bx1, 41 + b, deep(hair))


# ---------------------------------------------------------------------------
#  Đầu kiểu anime (to hơn, mắt lớn) — theo ảnh mẫu nhân vật
# ---------------------------------------------------------------------------

BHT = 2      # đỉnh tóc
BFT = 6      # đỉnh trán
BCH = 16     # cằm
BL, BR = 15, 25   # mép mặt


def draw_head_big(cv, st, d, b=0):
    skin = st['skin']
    sd = shade(skin, .80)
    sdd = deep(skin, .70)
    sl = light(skin, .17)
    hair = st['hair']
    hd = shade(hair, .74)
    hdd = deep(hair)
    hl = light(hair, .34)
    eye = st.get('eye', deep(skin))
    lip = st.get('lip', shade(skin, .56))
    scl = st.get('sclera', light(skin, .82))
    style = st.get('hair_style', 'tie')
    top = BHT + b
    ft = BFT + b
    ch = BCH + b
    ln, rn = BL, BR

    if d == 1:
        # ------------------- nhìn sau lưng -------------------
        cv.rect(ln + 1, top + 1, rn - 1, ft - 1, hair)
        cv.rect(ln, ft - 1, rn, ch - 1, hair)
        cv.rect(ln + 1, ch, rn - 1, ch, hair)
        cv.rect(ln + 2, ch + 1, rn - 2, ch + 1, hd)
        cv.vline(ln, ft - 1, ch - 1, hair)
        cv.vline(rn, ft - 1, ch - 1, hd)
        cv.vline(ln + 1, ft, ch - 2, hl)
        for x in (ln + 3, ln + 6, rn - 3):
            cv.vline(x, top + 2, ch - 2, hdd)
        cv.hline(ln + 3, rn - 3, top + 1, hl)
        if style == 'bun':
            cv.rect(ln + 2, top - 1, rn - 2, top, hair)
            cv.hline(ln + 3, rn - 3, top - 1, hl)
            cv.hline(ln + 2, rn - 2, top + 1, hd)
        cv.rect(ln + 3, ch + 1, rn - 3, ch + 2, sd)
        cv.erase(ln, top + 1)
        cv.erase(rn, top + 1)
        return

    if d in (2, 3):
        # ------------------- nhìn nghiêng -------------------
        near = 1 if d == 3 else -1
        # vùng đầu: tóc phía sau + mặt phía trước
        if near > 0:
            face0, face1 = ln + 3, rn + 1
            hair0, hair1 = ln - 1, ln + 4
            eye_x = rn - 2
        else:
            face0, face1 = ln - 1, rn - 3
            hair0, hair1 = rn - 4, rn + 1
            eye_x = ln
        cv.rect(hair0, top + 2, hair1, ft + 1, hair)      # khối tóc trên
        cv.hline(hair0 + 1, hair1 - 1, top + 1, hair)
        cv.hline(hair0 + 1, hair1 - 1, top + 2, hl)
        # lọn tóc buông sau gáy
        if near > 0:
            cv.rect(hair0, ft + 1, hair0 + 1, ch - 1, hair)
            cv.vline(hair0 + 1, ft + 2, ch - 2, hd)
            cv.px(hair0, ch - 1, hd)
        else:
            cv.rect(hair1 - 1, ft + 1, hair1, ch - 1, hair)
            cv.vline(hair1 - 1, ft + 2, ch - 2, hd)
            cv.px(hair1, ch - 1, hd)
        cv.vline(hair1 if near > 0 else hair0, top + 3, ft + 1, hd)
        # mặt
        cv.rect(face0, ft + 1, face1, ch - 1, skin)
        cv.rect(face0 + (1 if near > 0 else 0), ch, face1 - (0 if near > 0 else 1), ch, skin)
        cv.hline(face0, face1, ch, mix(skin, sd, .38))
        cv.vline(face1 if near > 0 else face0, ft + 1, ch - 1, mix(skin, sd, .5))
        # mũi + miệng
        nx = face1 if near > 0 else face0
        cv.px(nx, ft + 6, skin)
        cv.px(nx, ft + 7, mix(skin, sd, .45))
        cv.px(nx - near, ft + 9, mix(skin, sd, .20))
        cv.px(nx - near * 2, ft + 9, mix(lip, skin, .25))
        # mắt to
        cv.rect(eye_x, ft + 3, eye_x + 1, ft + 6, scl)
        cv.px(eye_x if near > 0 else eye_x + 1, ft + 3, hdd)
        cv.px(eye_x if near > 0 else eye_x + 1, ft + 6, hdd)
        cv.hline(eye_x, eye_x + 1, ft + 2, hdd)
        cv.rect(eye_x + (0 if near > 0 else 1), ft + 4, eye_x + (1 if near > 0 else 1), ft + 6, eye)
        cv.px(eye_x + (1 if near > 0 else 0), ft + 4, light(eye, .72))
        cv.hline(eye_x - 1, eye_x + 2, ft + 1, mix(hd, hdd, .5))
        # mái + tóc mai
        if near > 0:
            cv.hline(face0 - 1, face1, ft, hair)
            cv.hline(face0, face1, ft - 1, hair)
            cv.vline(face1, ft + 1, ft + 2, hair)
            cv.px(face1, ft, hd)
            cv.vline(hair0, top + 3, ch - 3, hair)
        else:
            cv.hline(face0, face1 + 1, ft, hair)
            cv.hline(face0, face1, ft - 1, hair)
            cv.vline(face0, ft + 1, ft + 2, hair)
            cv.px(face0, ft, hd)
            cv.vline(hair1, top + 3, ch - 3, hd)
        if style == 'spiky':
            for x0, hgt in ((hair0 + 1, 3), (hair0 + 4, 5), (hair0 + 7, 4)):
                cv.poly([(x0, top + 2), (x0 + 1, top + 2 - hgt), (x0 + 2, top + 2)], hair)
            cv.px(hair0 + 5, top + 1, hl)
            cv.px(face1 - near, ft, hd)
            cv.vline(face1 - near * 1, ft - 1, ft + 1, hair)
        if style == 'bun':
            bx0 = hair0 if near > 0 else hair0 + 1
            cv.rect(bx0, top - 2, bx0 + 5, top + 1, hair)
            cv.hline(bx0 + 1, bx0 + 4, top - 2, hl)
            cv.hline(bx0, bx0 + 5, top + 1, hd)
            if st.get('pin'):
                cv.hline(bx0, bx0 + 5, top, st['pin'])
        if style in ('long', 'wolf'):
            cv.rect(hair0, top + 2, hair0 + 2, ch + 5, hair if near > 0 else hd)
            cv.vline(hair0 + 2 if near > 0 else hair0, ft, ch + 4, hd)
        cv.rect(face0 + 1, ch + 1, face1 - 1, ch + 1, mix(skin, sd, .3))
        return

    # ------------------- nhìn thẳng -------------------
    # khối tóc phía sau
    cv.rect(ln, ft, rn, ch - 2, hair)
    # mặt
    cv.rect(ln + 1, ft, rn - 1, ft, skin)
    cv.rect(ln, ft + 1, rn, ch - 2, skin)
    cv.rect(ln + 1, ch - 1, rn - 1, ch - 1, skin)
    cv.rect(ln + 2, ch, rn - 2, ch, skin)
    cv.hline(ln + 2, rn - 2, ch, mix(skin, sd, .35))
    cv.vline(ln, ft + 1, ch - 2, mix(skin, sl, .55))
    cv.vline(rn, ft + 1, ch - 2, mix(skin, sd, .55))
    cv.px(ln + 1, ch - 1, sd)
    cv.px(rn - 1, ch - 1, sdd)
    # tai
    cv.rect(ln - 1, ft + 4, ln - 1, ft + 5, mix(skin, sd, .25))
    cv.rect(rn + 1, ft + 4, rn + 1, ft + 5, mix(skin, sd, .35))
    # má hồng
    cv.px(ln + 1, ft + 5, mix(skin, hexc('#e8836a'), .22))
    cv.px(rn - 1, ft + 5, mix(skin, hexc('#e8836a'), .26))
    # mắt to 3x4
    for ex, inward in ((ln + 1, 1), (rn - 3, -1)):
        cv.rect(ex, ft + 2, ex + 2, ft + 5, scl)
        cv.rect(ex if inward > 0 else ex + 1, ft + 2, ex + 1 if inward > 0 else ex + 2, ft + 5, eye)
        cv.px(ex if inward > 0 else ex + 2, ft + 2, light(eye, .78))
        cv.px(ex if inward > 0 else ex + 2, ft + 3, light(eye, .55))
        cv.px(ex if inward > 0 else ex + 2, ft + 5, shade(eye, .45))
        cv.hline(ex, ex + 2, ft + 1, hdd)
        cv.hline(ex, ex + 2, ft + 6, mix(sd, hdd, .35))
        cv.px(ex + (2 if inward > 0 else 0), ft + 1, hdd)
        cv.px(ex + (2 if inward > 0 else 0), ft + 2, hdd)
        cv.px(ex + (2 if inward > 0 else 0), ft + 5, hdd)
        cv.px(ex + (0 if inward > 0 else 2), ft + 2, mix(sd, skin, .45))
    # lông mày
    cv.hline(ln - 1, ln + 2, ft, hdd)
    cv.hline(rn - 2, rn + 1, ft, hdd)
    cv.px(ln + 3, ft, mix(skin, hdd, .35))
    cv.px(rn - 3, ft, mix(skin, hdd, .35))
    # mũi, miệng
    cv.px(CX - 1, ft + 7, mix(skin, sd, .40))
    cv.px(CX, ft + 7, mix(skin, sd, .22))
    cv.px(CX - 1, ft + 8, mix(lip, skin, .18))
    cv.px(CX, ft + 8, mix(lip, skin, .30))
    cv.px(CX + 1, ft + 8, shade(lip, .9))
    cv.hline(CX - 1, CX, ft + 9, mix(skin, sd, .32))
    # tóc
    if style == 'spiky':
        # khối tóc sau gáy
        cv.rect(ln - 1, top + 2, rn + 1, ft + 1, hair)
        # mũi nhọn trên đỉnh
        for x0, tp in ((ln - 2, 3), (ln + 1, 5), (ln + 4, 6), (ln + 7, 5), (rn - 1, 3)):
            x0 = min(max(x0, ln - 2), rn - 1)
            cv.poly([(x0, top + 3), (x0 + 1, top + 3 - tp), (x0 + 2, top + 3)], hair)
            cv.px(x0 + 1, top + 2, mix(hair, hl, .42) if tp >= 5 else mix(hair, hl, .22))
        cv.hline(ln - 1, rn + 1, top + 2, hair)
        cv.hline(ln - 1, rn + 1, top + 3, hd)
        cv.px(ln - 1, top + 3, mix(hair, hl, .5))
        cv.px(ln + 2, top + 2, mix(hair, hl, .35))
        cv.px(rn - 3, top + 2, mix(hair, hl, .3))
        # mái răng cưa phủ trán
        cv.hline(ln - 1, rn + 1, ft - 2, hair)
        cv.hline(ln - 1, rn + 1, ft - 3, hd)
        for i, x in enumerate(range(ln - 1, rn + 1)):
            cv.vline(min(x, rn + 1), ft - 2, ft + (0 if i % 3 else 1) - (1 if i % 5 == 2 else 0), hair)
        cv.px(ln + 3, ft, hd)
        cv.px(rn - 3, ft, hd)
        # tóc mai hai bên
        cv.vline(ln - 1, ft - 2, ch - 4, hair)
        cv.vline(rn + 1, ft - 2, ch - 5, hd)
        cv.px(ln - 1, ch - 5, hd)
        cv.px(rn + 1, ch - 6, hd)
    elif style == 'bun':
        cv.rect(ln - 1, top + 2, rn + 1, top + 3, hair)
        cv.hline(ln - 1, rn + 1, top + 2, hl)
        cv.hline(ln, rn, ft - 1, hair)
        cv.hline(ln, rn, ft - 2, hd)
        cv.rect(ln + 1, top - 2, rn - 1, top + 1, hair)
        cv.hline(ln + 2, rn - 2, top - 2, hl)
        cv.hline(ln + 1, rn - 1, top + 1, hd)
        cv.px(ln + 3, top - 2, light(hair, .55))
        cv.px(rn - 3, top - 1, hd)
        if st.get('pin'):
            pin = st['pin']
            cv.hline(ln + 3, rn - 5, top, pin)
            cv.px(ln + 3, top, light(pin, .35))
            cv.px(rn - 5, top, shade(pin, .7))
            cv.px(rn - 4, top - 1, pin)
            cv.vline(rn - 6, top + 2, top + 5, mix(pin, hair, .35))
        cv.vline(ln - 1, ft, ch - 3, hair)
        cv.vline(rn + 1, ft, ch - 4, hd)
        cv.px(ln - 1, ch - 3, hd)
    else:
        cv.rect(ln - 1, top + 2, rn + 1, top + 4, hair)
        cv.hline(ln - 1, rn + 1, top + 2, hl)
        cv.hline(ln, rn, ft - 1, hair)
        cv.hline(ln, rn, ft - 2, hd)
        cv.vline(ln - 1, ft - 1, ch - 3, hair)
        cv.vline(rn + 1, ft - 1, ch - 4, hd)
        if style in ('long', 'wolf'):
            cv.vline(ln - 1, ch - 2, ch + 3, hair)
            cv.vline(rn + 1, ch - 2, ch + 3, hd)
    # cổ
    cv.rect(CX - 2, ch + 1, CX + 1, ch + 1, sd)
    cv.px(CX - 2, ch + 1, sdd)


# ---------------------------------------------------------------------------
#  Đầu & tóc
# ---------------------------------------------------------------------------

def draw_head(cv, st, d, bob=0):
    skin = st['skin']
    sd = shade(skin, .82)
    sdd = deep(skin, .72)
    sl = light(skin, .16)
    hair = st['hair']
    hd = shade(hair, .72)
    hdd = deep(hair)
    hl = light(hair, .30)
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
        cv.rect(18, top + 1, 23, top + 1, hair)
        cv.hline(19, 22, top + 1, hl)
        cv.rect(16, top + 2, 25, chin - 1, hair)
        cv.rect(17, chin, 24, chin, hair)
        cv.rect(18, chin + 1, 23, chin + 1, hd)
        cv.vline(16, top + 2, chin - 1, hair)
        cv.vline(17, top + 3, chin - 1, hl)
        cv.px(17, chin - 2, hd)
        cv.vline(24, top + 3, chin - 1, hd)
        cv.vline(25, top + 2, chin - 1, hd)
        cv.vline(20, top + 5, chin - 1, hdd)
        cv.px(21, top + 5, mix(hair, hl, .20))
        cv.hline(20, 21, top + 2, hl)
        cv.rect(19, chin + 2, 22, neck, sd)
        cv.px(19, neck, sdd)
        cv.px(22, neck, sdd)
        cv.erase(16, top + 1)
        cv.erase(25, top + 1)
    elif d in (2, 3):
        # ---------------- nhìn nghiêng ----------------
        near = 1 if d == 3 else -1
        ch = chin + 1
        nk = neck + 1
        fx0, fx1 = (19, 25) if near > 0 else (14, 20)
        bx0, bx1 = (14, 18) if near > 0 else (21, 25)
        cv.rect(bx0, top + 1, bx1, ch, hair)
        cv.rect(16, top, 23, top, hair)
        cv.erase(16, top)
        cv.erase(23, top)
        cv.rect(15, top + 1, 24, fy - 2, hair)
        cv.hline(17, 22, top + 1, hl)
        cv.vline(bx0 + 1 if near > 0 else bx1 - 1, fy, ch, hd)
        cv.hline(bx0, bx1, ch, hd)
        cv.erase(14 if near > 0 else 25, ch)
        cv.erase(14 if near > 0 else 25, top + 1)
        # khối mặt
        cv.rect(fx0, fy, fx1, ch, skin)
        cv.vline(fx0 if near > 0 else fx1, fy, ch, mix(skin, sd, .52))
        cv.hline(fx0, fx1, ch, mix(skin, sd, .45))
        cv.vline(fx1 if near > 0 else fx0, fy + 2, fy + 3, sl)
        cv.px(fx1 - near if near > 0 else fx0 - near, fy + 5, mix(skin, sd, .18))
        # mũi
        nx = fx1 + 1 if near > 0 else fx0 - 1
        cv.px(nx, fy + 4, skin)
        cv.px(nx, fy + 5, mix(skin, sd, .32))
        cv.px(fx1 if near > 0 else fx0, fy + 5, mix(skin, sd, .45))
        cv.px(fx1 if near > 0 else fx0, fy + 4, mix(skin, sd, .20))
        # mắt 2x2 + lông mày
        ex = fx1 - 3 if near > 0 else fx0 + 2
        if st.get('big_eye'):
            scl = st.get('sclera', light(skin, .82))
            cv.rect(ex, fy + 1, ex + 1, fy + 3, scl)
            cv.rect(ex + (1 if near > 0 else 0), fy + 1, ex + (1 if near > 0 else 0), fy + 3, eye)
            cv.px(ex + (1 if near > 0 else 0), fy + 1, light(eye, .7))
            cv.hline(ex, ex + 1, fy, deep(hair))
            cv.px(ex + (0 if near > 0 else 1), fy, deep(hair))
            cv.px(ex + 1, fy + 4, mix(skin, sd, .28))
            cv.hline(ex - 1, ex + 2, fy - 1, deep(hair))
        else:
            cv.rect(ex, fy + 2, ex + 1, fy + 3, eye)
            cv.px(ex + (1 if near > 0 else 0), fy + 2, light(eye, .55))
            cv.px(ex + (0 if near > 0 else 1), fy + 3, shade(eye, .82))
            cv.hline(ex, ex + 1, fy + 1, mix(hd, eye, .45))
        # miệng
        mx = fx1 - 2 if near > 0 else fx0 + 2
        cv.px(mx, fy + 6, lip)
        cv.px(mx - near, fy + 6, shade(lip, .85))
        # tai
        cv.px(fx0 + 1 if near > 0 else fx1 - 1, fy + 2, mix(skin, sd, .5))
        cv.px(fx0 + 1 if near > 0 else fx1 - 1, fy + 3, mix(skin, sd, .32))
        # mái + tóc mai
        if near > 0:
            cv.hline(19, 25, fy - 1, hair)
            cv.hline(22, 25, fy, hair)
            cv.px(24, fy + 1, hd)
            cv.px(20, fy, mix(skin, sd, .20))
            cv.vline(19, fy - 1, fy + 2, hair)
            cv.px(19, fy + 2, hd)
        else:
            cv.hline(14, 20, fy - 1, hair)
            cv.hline(14, 17, fy, hair)
            cv.px(15, fy + 1, hair)
            cv.px(19, fy, mix(skin, sd, .20))
            cv.vline(20, fy - 1, fy + 2, hd)
            cv.px(20, fy + 2, hd)
        # cổ
        cv.rect(18, nk, 21, nk, mix(skin, sd, .72))
        cv.px(19, nk, mix(skin, sd, .50))
        cv.px(21, nk, mix(skin, sd, .88))
    else:
        # ---------------- nhìn thẳng ----------------
        cv.rect(17, fy, 24, chin, skin)
        cv.vline(24, fy, chin - 1, mix(skin, sd, .42))
        cv.vline(17, fy, chin - 1, mix(skin, sl, .22))
        cv.hline(18, 23, chin, mix(skin, sd, .46))
        cv.px(17, chin - 1, mix(skin, sd, .30))
        cv.px(24, chin - 1, mix(skin, sd, .52))
        # tai
        cv.px(16, fy + 3, mix(skin, sd, .25))
        cv.px(25, fy + 3, mix(skin, sd, .48))
        cv.px(16, fy + 2, mix(skin, sl, .3))
        # cổ
        cv.rect(19, neck, 22, neck, sd)
        cv.px(19, neck, sdd)
        cv.px(22, neck, sdd)
        cv.px(20, neck, mix(sd, skin, .4))
        # --- tóc ---
        cv.rect(17, top, 24, top, hl)
        cv.erase(17, top)
        cv.erase(24, top)
        cv.rect(16, top + 1, 25, top + 1, hair)
        cv.erase(16, top + 1)
        cv.erase(25, top + 1)
        cv.hline(16, 25, top + 2, hair)
        cv.px(17, top + 2, hl)
        cv.px(18, top + 2, mix(hair, hl, .45))
        cv.rect(16, top + 3, 16, fy + 3, hair)
        cv.rect(25, top + 3, 25, fy + 3, hd)
        # --- mái so le ---
        cv.hline(16, 25, fy - 1, hair)
        cv.rect(17, fy - 1, 18, fy + 1, hair)
        cv.rect(23, fy - 1, 24, fy + 1, hair)
        cv.rect(24, fy, 24, fy + 1, hd)
        cv.rect(20, fy - 1, 21, fy, hair)
        cv.px(22, fy - 1, mix(hair, hd, .5))
        cv.hline(17, 24, fy - 1, hd)
        cv.px(19, fy - 1, hl)
        cv.px(18, fy - 1, mix(hair, hl, .55))
        cv.hline(19, 22, fy - 1, mix(hair, hd, .35))
        cv.px(19, fy, mix(skin, sd, .22))
        cv.px(22, fy, mix(skin, sd, .30))
        cv.px(20, fy, mix(skin, sd, .14))
        cv.px(21, fy, mix(skin, sd, .18))
        # --- mắt ---
        if st.get('big_eye'):
            scl = st.get('sclera', light(skin, .82))
            for ex, inward in ((17, 1), (22, -1)):
                ins = ex + 1 if inward > 0 else ex + 1
                cv.rect(ex, fy + 1, ex + 2, fy + 3, scl)             # lòng trắng 3x3
                cv.rect(ex + (1 if inward > 0 else 0), fy + 1,
                        ex + (2 if inward > 0 else 1), fy + 3, eye)   # tròng
                cv.px(ex + (1 if inward > 0 else 1), fy + 1, light(eye, .70))
                cv.px(ex + (2 if inward > 0 else 0), fy + 3, shade(eye, .55))
                cv.hline(ex, ex + 2, fy, deep(hair))                  # mi trên
                cv.px(ex + (2 if inward > 0 else 0), fy, deep(hair))
                cv.px(ex + (2 if inward > 0 else 0), fy + 1, deep(hair))  # đuôi mắt
                cv.px(ex + (0 if inward > 0 else 2), fy + 1, mix(scl, sd, .45))
                cv.px(ex + 1, fy + 4, mix(skin, sd, .30))
            cv.hline(15, 19, fy - 1, deep(hair))                      # cung mày
            cv.hline(21, 25, fy - 1, deep(hair))
            cv.px(19, fy - 1, mix(skin, deep(hair), .45))
            cv.px(21, fy - 1, mix(skin, deep(hair), .45))
        else:
            cv.hline(18, 19, fy + 1, mix(hd, eye, .45))
            cv.hline(22, 23, fy + 1, mix(hd, eye, .45))
            cv.px(19, fy + 1, hd)
            cv.px(22, fy + 1, hd)
            cv.rect(18, fy + 2, 19, fy + 3, eye)
            cv.rect(22, fy + 2, 23, fy + 3, eye)
            cv.px(18, fy + 2, light(eye, .55))
            cv.px(23, fy + 2, light(eye, .55))
            cv.px(19, fy + 3, shade(eye, .82))
            cv.px(22, fy + 3, shade(eye, .82))
            cv.hline(18, 19, fy + 4, mix(sd, skin, .58))
            cv.hline(22, 23, fy + 4, mix(sd, skin, .58))
        # --- mũi, miệng ---
        cv.px(20, fy + 4, sl)
        cv.px(21, fy + 4, sd)
        cv.px(21, fy + 5, mix(sd, skin, .55))
        cv.hline(20, 21, fy + 5, lip)
        cv.px(20, fy + 5, shade(lip, .86))
        cv.px(17, fy + 3, mix(skin, sl, .5))
        cv.px(24, fy + 3, mix(skin, sd, .45))

    # ---------------- kiểu tóc ----------------
    if style == 'tie':
        cv.rect(20, top - 2, 22, top - 1, hair)
        cv.px(20, top - 2, hl)
        cv.px(21, top - 1, st.get('tie', hair))
        cv.px(22, top - 1, shade(st.get('tie', hair), .82))
        cv.px(21, top - 2, mix(hair, hl, .5))
    elif style == 'bun':
        bun = st.get('bun', hair)
        bl = light(bun, .26)
        cv.rect(17, top - 3, 23, top - 1, bun)            # búi cao
        cv.hline(17, 23, top - 3, bl)
        cv.px(18, top - 3, light(bun, .40))
        cv.hline(17, 23, top - 1, shade(bun, .74))
        cv.rect(18, top, 22, top, hair)                   # chân búi
        cv.hline(16, 25, top + 1, hair)
        cv.hline(16, 25, top + 2, hd)
        pin = st.get('pin') or st.get('metal')
        if pin:
            cv.hline(16, 22, top - 2, pin)                # trâm cài ngang
            cv.px(16, top - 2, light(pin, .35))
            cv.px(22, top - 2, shade(pin, .7))
            cv.px(23, top - 3, pin)
            cv.px(18, top - 4, light(pin, .2))
        for s in (-1, 1):                                  # lọn tóc mai hai bên
            x = 15 if s < 0 else 26
            cv.vline(x, top + 3, fy + 3, hair if s < 0 else hd)
            cv.px(x, fy + 4, hd)
    elif style == 'long':
        if d == 0:
            cv.rect(16, fy, 17, chin + 5, hair)
            cv.rect(24, fy, 25, chin + 5, hd)
            cv.px(16, fy, hl)
            cv.px(17, fy + 1, hair)
        elif d == 2:
            cv.rect(24, fy, 25, chin + 4, hd)
        elif d == 3:
            cv.rect(16, fy, 17, chin + 4, hd)
    elif style == 'wolf':
        for s in (-1, 1):
            bx = CX + s * 4
            cv.poly([(bx, fy - 1), (bx + s * 3, top - 4), (bx + s * 4, fy - 1)], hair)
            cv.poly([(bx + s, fy - 1), (bx + s * 3, top - 2), (bx + s * 3, fy - 1)], light(hair, .38))
    elif style == 'spiky':
        if d == 1:
            for x in (16, 19, 22, 25):
                cv.poly([(x, top + 2), (x + 1, top - 1), (x + 2, top + 2)], hair)
            cv.hline(16, 25, top + 2, hd)
        else:
            for x, tp, hg in ((15, 3, 0), (18, 5, 1), (21, 6, 0), (24, 4, 1)):
                cv.poly([(x, top + 3), (x + 1, top + 3 - tp), (x + 2, top + 3)], hair)
                if hg:
                    cv.px(x + 1, top + 2 - tp // 2, hl)
            cv.hline(16, 25, top + 3, hair)
            cv.hline(16, 25, top + 4, hd)
            for x in (17, 20, 23):
                cv.vline(x, top + 4, fy - 2, mix(hair, hl, .18) if x == 20 else hd)
            cv.px(18, top + 2, hl)
            cv.px(22, top + 1, hl)
            cv.rect(15, top + 4, 15, fy - 1, hair)
            cv.rect(26, top + 4, 26, fy - 1, hd)
            cv.px(15, fy - 2, hd)
            cv.px(26, fy - 1, hd)
    elif style == 'short':
        cv.rect(16, fy, 16, fy + 2, hair)
        cv.rect(25, fy, 25, fy + 2, hd)
    elif style == 'bald':
        cv.rect(16, top + 1, 25, fy - 1, skin)
        cv.hline(17, 24, top + 1, sl)
        cv.hline(17, 24, top, (0, 0, 0, 0))
        for s in (-1, 1):
            x = 16 if s < 0 else 25
            cv.rect(x, fy + 1, x, fy + 3, sd if s > 0 else sl)

    if st.get('beard'):
        bc = st['beard']
        if d == 0:
            cv.rect(18, fy + 5, 23, fy + 6, bc)
            cv.hline(18, 23, fy + 5, light(bc, .18))
            cv.hline(20, 21, fy + 4, bc)
            cv.hline(18, 23, fy + 6, shade(bc, .84))
        elif d in (2, 3):
            near = 1 if d == 3 else -1
            cv.rect(18 if near > 0 else 20, fy + 5, 20 if near > 0 else 23, fy + 6, bc)

    if st.get('skull'):
        bone = st['skin']
        dk = deep(bone, .58)
        if d == 0:
            cv.rect(17, fy + 1, 24, fy + 6, bone)
            cv.rect(18, fy + 2, 19, fy + 3, dk)
            cv.rect(22, fy + 2, 23, fy + 3, dk)
            cv.px(21, fy + 4, dk)
            cv.hline(18, 23, fy + 5, dk)
            for x in (18, 20, 22):
                cv.px(x, fy + 5, bone)
            cv.px(19, fy + 2, mix(dk, bone, .4))
            cv.px(23, fy + 2, mix(dk, bone, .4))
        elif d in (2, 3):
            near = 1 if d == 3 else -1
            fx0, fx1 = (19, 25) if near > 0 else (14, 20)
            cv.rect(fx0, fy + 1, fx1, fy + 6, bone)
            ex = fx1 - 3 if near > 0 else fx0 + 2
            cv.rect(ex, fy + 2, ex + 1, fy + 3, dk)
            cv.px(fx1 - 1 if near > 0 else fx0 + 1, fy + 5, dk)

    # ---------------- phụ kiện đầu ----------------
    gear = st.get('headgear')
    metal = st.get('metal', hexc('#c9a24a'))
    gem = st.get('gem', hexc('#d84a3a'))
    if gear == 'strawhat':
        hat = st.get('hat', hexc('#c9b071'))
        hl_hat = light(hat, .22)
        cv.poly([(CX - 14, fy - 2), (CX + 13, fy - 2), (CX + 4, top - 3), (CX - 5, top - 3)], hat)
        cv.poly([(CX - 14, fy - 2), (CX + 13, fy - 2), (CX + 13, fy - 1), (CX - 14, fy - 1)], shade(hat, .74))
        cv.poly([(CX - 4, top - 2), (CX + 2, top - 2), (CX + 2, fy - 2), (CX - 4, fy - 2)], shade(hat, .86))
        cv.poly([(CX - 10, fy - 3), (CX - 3, fy - 3), (CX - 3, fy - 2), (CX - 10, fy - 2)], hl_hat)
        cv.hline(CX - 14, CX + 13, fy - 2, hl_hat)
    elif gear == 'crown':
        cv.rect(CX - 5, top - 1, CX + 4, top, metal)
        cv.hline(CX - 5, CX + 4, top - 1, light(metal, .3))
        for x in (CX - 5, CX - 1, CX + 3):
            cv.px(x, top - 2, metal)
            cv.px(x, top - 3, light(metal, .2))
        cv.px(CX, top, gem)
        cv.px(CX - 1, top, shade(metal, .7))
        cv.px(CX + 3, top, shade(metal, .8))
    elif gear == 'circlet':
        cv.hline(CX - 5, CX + 4, top + 1, metal)
        cv.hline(CX - 5, CX + 4, top + 2, shade(metal, .74))
        cv.px(CX, top + 1, gem)
        cv.px(CX, top + 2, shade(metal, .6))
    elif gear == 'horns':
        horn = st.get('horn', hexc('#c9b8a0'))
        for s in (-1, 1):
            bx = CX + s * 5
            cv.poly([(bx, top + 1), (bx + s * 3, top - 5), (bx + s * 3, top - 2), (bx + s * 2, top + 1)], horn)
            cv.px(bx + s * 2, top - 4, light(horn, .34))
    elif gear == 'foxears':
        for s in (-1, 1):
            bx = CX + s * 4
            cv.poly([(bx, top + 1), (bx + s * 3, top - 5), (bx + s * 5, top + 1)], hair)
            cv.poly([(bx + s, top + 1), (bx + s * 3, top - 3), (bx + s * 4, top + 1)], light(hair, .42))
    elif gear == 'turban':
        hat = st.get('hat', hexc('#c9b071'))
        cv.rect(16, top, 25, top + 2, hat)
        cv.hline(16, 25, top, light(hat, .28))
        cv.hline(16, 25, top + 2, shade(hat, .74))
        cv.px(CX, top + 2, gem if st.get('gem') else metal)
        cv.px(CX + 2, top + 1, shade(hat, .88))
        cv.px(18, top + 1, shade(hat, .88))
    elif gear == 'hood':
        hat = st.get('hat', hexc('#2c2c38'))
        cv.rect(15, top, 26, fy, hat)
        cv.rect(15, top + 1, 16, chin, hat)
        cv.rect(25, top + 1, 26, chin, hat)
        cv.hline(15, 26, top, light(hat, .22))
        cv.hline(15, 26, fy, shade(hat, .7))
        cv.vline(16, top + 2, chin - 1, shade(hat, .82))
        cv.vline(25, top + 2, chin - 1, shade(hat, .82))


# ---------------------------------------------------------------------------
#  Thân
# ---------------------------------------------------------------------------

def rows_shape(cv, rows, base, lit, dark, flip=False):
    first = True
    if flip:
        lit, dark = dark, lit
    for y, xl, xr in rows:
        cv.rect(xl, y, xr, y, base)
        cv.px(xr if flip else xl, y, lit)
        cv.px(xl if flip else xr, y, dark)
        if xr - xl >= 6:
            cv.px((xl + 1) if not flip else (xr - 1), y, mix(base, lit, .55))
        if first:
            cv.hline(xl + 1, xr - 1, y, mix(base, lit, .28))
            cv.px(xr - 1, y, base)
            first = False


def torso_rows(st, d, b=0):
    fem = st.get('female', False)
    side = d in (2, 3)
    slim = st.get('big_head', False)
    o = []
    if slim:
        if side:
            prof = [(0, 16, 23), (1, 15, 24), (2, 15, 24), (3, 16, 23), (4, 16, 23), (5, 16, 23),
                    (6, 16, 23), (7, 17, 23), (8, 17, 23), (9, 17, 22), (10, 17, 22), (11, 17, 22),
                    (12, 16, 23), (13, 16, 23), (14, 15, 24), (15, 15, 24)]
            if d == 2:
                prof = [(y, 39 - xr, 39 - xl) for y, xl, xr in prof]
        elif fem:
            prof = [(0, 17, 23), (1, 16, 24), (2, 16, 24), (3, 17, 23), (4, 17, 23), (5, 17, 23),
                    (6, 17, 23), (7, 18, 22), (8, 18, 22), (9, 18, 22), (10, 18, 22), (11, 18, 22),
                    (12, 18, 22), (13, 17, 23), (14, 17, 23), (15, 16, 24)]
        else:
            prof = [(0, 17, 23), (1, 16, 24), (2, 16, 24), (3, 17, 23), (4, 17, 23), (5, 17, 23),
                    (6, 17, 23), (7, 18, 22), (8, 18, 22), (9, 18, 22), (10, 18, 22), (11, 18, 22),
                    (12, 18, 22), (13, 17, 23), (14, 17, 23), (15, 16, 24)]
        for i, (dy2, xl, xr) in enumerate(prof):
            o.append((SH + b + i - 3, xl, xr))
        return o
    if side:
        prof = [(0, 15, 24), (1, 14, 25), (2, 14, 25), (3, 15, 24), (4, 15, 24), (5, 15, 24),
                (6, 15, 24), (7, 16, 24), (8, 16, 24), (9, 16, 23), (10, 16, 23), (11, 16, 23),
                (12, 15, 24), (13, 15, 24), (14, 14, 25), (15, 14, 25)]
        if d == 2:
            prof = [(y, 39 - xr, 39 - xl) for y, xl, xr in prof]
    elif fem:
        prof = [(0, 13, 27), (1, 12, 28), (2, 12, 28), (3, 13, 27), (4, 13, 27), (5, 14, 26),
                (6, 14, 26), (7, 15, 25), (8, 15, 25), (9, 16, 24), (10, 16, 24), (11, 17, 23),
                (12, 16, 24), (13, 15, 25), (14, 14, 26), (15, 14, 26)]
    else:
        prof = [(0, 13, 27), (1, 12, 28), (2, 12, 28), (3, 13, 27), (4, 13, 27), (5, 14, 26),
                (6, 14, 26), (7, 15, 25), (8, 15, 25), (9, 16, 24), (10, 16, 24), (11, 16, 24),
                (12, 15, 25), (13, 15, 25), (14, 14, 26), (15, 14, 26)]
    for i, (dy, xl, xr) in enumerate(prof):
        o.append((SH + dy + b, xl, xr))
    return o


def draw_torso(cv, st, d, bob=0):
    skin = st['skin']
    sd = shade(skin, .82)
    sl = light(skin, .14)
    cloth = st['cloth']
    cd = shade(cloth, .78)
    cdd = deep(cloth, .76)
    cl = light(cloth, .18)
    chl = light(cloth, .34)
    inner = st.get('inner', light(cloth, .35))
    idk = shade(inner, .80)
    trim = st.get('trim', cd)
    td = shade(trim, .74)
    metal = st.get('metal', hexc('#c9a24a'))
    garment = st.get('garment', 'tunic')
    b = bob
    side = d in (2, 3)
    near = 1 if d == 3 else -1
    R = torso_rows(st, d, b)
    flip = side and d == 3

    if garment in ('bare', 'halter'):
        soft_l = mix(skin, sl, .45)
        soft_d = mix(skin, sd, .62)
        rows_shape(cv, R, skin, soft_l, soft_d, flip)
        if not side:
            for s2 in (-1, 1):
                cx0, cx1 = (CX - 5, CX - 1) if s2 < 0 else (CX + 1, CX + 4)
                cv.rect(cx0, CHEST + b, cx1, CHEST + b + 1, light(skin, .12))
                cv.hline(cx0, cx1, CHEST + b + 2, sd)
                cv.px(cx0, CHEST + b + 2, mix(sd, skin, .3))
            cv.px(CX - 1, CHEST + b, mix(sd, skin, .35))
            cv.px(CX, CHEST + b, mix(sd, skin, .35))
            cv.px(CX - 1, CHEST + b + 1, mix(sd, skin, .25))
            cv.px(CX, CHEST + b + 1, mix(sd, skin, .25))
            for i in range(3):
                cv.px(CX - 3, CHEST + b + 5 + i * 2, shade(skin, .90))
                cv.px(CX + 2, CHEST + b + 5 + i * 2, shade(skin, .90))
                cv.hline(CX - 3, CX + 2, CHEST + b + 6 + i * 2, shade(skin, .93))
            cv.vline(CX - 1, CHEST + b + 4, WAIST + b - 3, shade(skin, .88))
            cv.hline(CX - 4, CX - 1, SH + b + 1, sd)
            cv.hline(CX + 1, CX + 4, SH + b + 1, sd)
            cv.hline(17, 21, SH + b, mix(skin, sl, .5))
            cv.px(CX + 3, WAIST + b - 3, shade(skin, .88))
            if garment == 'halter':
                y0 = CHEST + b + 1
                cl2 = light(cloth, .10)
                cv.rect(CX - 4, y0, CX + 3, y0 + 2, cloth)          # dải yếm
                cv.hline(CX - 4, CX + 3, y0, cl2)
                cv.hline(CX - 4, CX + 3, y0 + 2, shade(cloth, .76))
                cv.vline(CX - 1, y0 + 1, y0 + 2, shade(cloth, .85))
                cv.vline(CX + 2, y0 + 1, y0 + 2, shade(cloth, .90))
                cv.px(CX - 4, y0 + 1, cl2)
                for sx in (CX - 4, CX + 3):                          # dây lên cổ
                    cv.vline(sx, y0 - 3, y0 - 1, cloth)
                cv.px(CX, y0 - 1, st.get('tie', light(cloth, .18)))
                cv.hline(CX - 4, CX - 1, WAIST + b - 2, mix(skin, sd, .35))
                cv.hline(CX + 1, CX + 4, WAIST + b - 2, mix(skin, sd, .35))
        else:
            if garment == 'halter':
                y0 = CHEST + b + 1
                cv.rect(CX - 3, y0, CX + 3, y0 + 2, cloth)
                cv.hline(CX + (-3 if near > 0 else 0), CX + (3 if near > 0 else 0), y0 + 2, shade(cloth, .78))
                cv.px(CX - near * 3, y0 - 2, cloth)
            fe = 25 if near > 0 else 14
            cv.vline(fe - near * 3, CHEST + b, WAIST + b - 1, sd)
            cv.hline(fe - near * 8, fe - near, CHEST + b + 3, shade(skin, .9))
            cv.px(fe - near, SH + b + 2, shade(skin, .85))
            cv.px(fe - near * 2, CHEST + b + 6, shade(skin, .92))
    elif garment == 'armor':
        arm = st.get('armor', cloth)
        ad = shade(arm, .72)
        al = light(arm, .26)
        rows_shape(cv, R, arm, al, ad, flip)
        x0, x1 = (14, 25) if not side else ((16, 24) if near > 0 else (15, 23))
        cv.rect(x0, CHEST + b + 1, x1, CHEST + b + 5, al)
        cv.hline(x0, x1, CHEST + b + 1, light(arm, .40))
        cv.hline(x0, x1, CHEST + b + 5, ad)
        cv.vline(CX, CHEST + b + 2, CHEST + b + 4, ad)
        for s2 in (-1, 1):
            if side and s2 != near:
                continue
            px0 = (CX - 8) if s2 < 0 else (CX + 4)
            cv.rect(px0, SH + b - 1, px0 + 4, SH + b + 2, arm)
            cv.hline(px0, px0 + 4, SH + b - 1, light(arm, .42))
            cv.hline(px0, px0 + 4, SH + b + 2, ad)
            cv.px(px0 + (0 if s2 < 0 else 4), SH + b - 2, al)
        cv.rect(x0, WAIST + b + 3, x1, HIP + b - 1, trim)
        cv.hline(x0, x1, WAIST + b + 3, light(trim, .3))
        cv.px(CX, WAIST + b + 4, metal)
    else:
        rows_shape(cv, R, cloth, cl, cd, flip)
        if side:
            fe = 25 if near > 0 else 14
            be = 14 if near > 0 else 25
            y0s = SH + b
            # áo lót trong lộ ở mép trước
            cv.vline(fe - near, y0s + 3, WAIST + b - 2, inner)
            cv.vline(fe - near * 2, y0s + 3, WAIST + b - 2, shade(inner, .84))
            cv.vline(fe - near * 3, y0s + 2, WAIST + b - 1, trim)
            cv.px(fe - near * 3, y0s + 2, light(trim, .3))
            # cổ chéo
            for i in range(3):
                cv.px(fe - near * (1 + i), y0s + i, mix(sd, skin, .3) if i == 0 else inner)
                cv.px(fe - near * (4 + i), y0s + i, trim if i < 2 else idk)
            # mép trước / sau
            cv.vline(fe, y0s + 1, HIP + b - 1, chl)
            cv.vline(be, y0s + 1, HIP + b - 1, cdd)
            cv.px(fe - near * 5, y0s + 4, cd)
            cv.px(fe - near * 5, WAIST + b - 3, cd)
            cv.px(fe - near * 6, HIP + b - 1, cd)
            cv.px(be + near * 2, CHEST + b + 6, cdd)
        else:
            y = SH + b
            # --- áo lót trong (inner) lộ dọc giữa ngực ---
            cv.rect(18, y + 1, 21, WAIST + b - 2, inner)
            cv.vline(18, y + 1, WAIST + b - 2, idk)
            cv.vline(21, y + 1, WAIST + b - 2, shade(inner, .82))
            cv.hline(18, 21, WAIST + b - 2, shade(inner, .88))
            # --- cổ mở: hõm cổ lộ da ---
            cv.rect(18, y, 21, y, sd)
            cv.hline(19, 20, y + 1, mix(sd, skin, .45))
            cv.px(19, y + 2, mix(sd, skin, .25))
            cv.px(20, y + 2, mix(sd, skin, .3))
            # --- vạt ngoài đè lên áo lót 1px + viền chỉ vàng ---
            for s2 in (-1, 1):
                xa = 17 if s2 < 0 else 22
                cv.vline(xa, y + 1, HIP + b - 1, cloth)
                cv.px(xa, y + 1, light(cloth, .28))
                cv.vline(xa + s2, y + 2, WAIST + b - 1, trim if s2 < 0 else shade(trim, .78))
                cv.px(xa + s2, y + 2, light(trim, .3))
            cv.px(19, y + 3, mix(metal, trim, .30))
            cv.px(20, y + 3, shade(metal, .70))
            # --- vai xuôi: viền cổ chéo ---
            cv.px(15, y + 1, cd)
            cv.px(16, y + 2, cd)
            cv.px(24, y + 1, cdd)
            cv.px(23, y + 2, cdd)
            # --- nếp gấp / đường may hai bên ---
            cv.vline(15, y + 3, HIP + b - 1, cd)
            cv.vline(25, y + 3, HIP + b - 1, cdd)
            cv.hline(14, 17, CHEST + b + 5, cd)
            cv.hline(22, 26, CHEST + b + 5, cd)
            cv.px(15, CHEST + b + 6, cl)
            cv.px(25, CHEST + b + 6, cd)
            cv.px(CX + 5, WAIST + b - 3, cd)
            cv.px(CX - 5, WAIST + b - 2, cl)


def draw_sash(cv, st, d, bob=0, phase=0):
    garment = st.get('garment', 'tunic')
    if garment == 'armor':
        return
    trim = st.get('trim', shade(st['cloth'], .76))
    metal = st.get('metal', hexc('#c9a24a'))
    b = bob
    side = d in (2, 3)
    near = 1 if d == 3 else -1
    sway = (0, 1, 0, -1)[phase]
    y0 = WAIST + b + 2
    if side:
        x0, x1 = 15, 24
    else:
        x0, x1 = 16, 23
    bare = garment == 'bare'
    kx = (x1 - 2) if not side else (x1 - 2 if near > 0 else x0 + 1)
    if bare:
        cv.rect(x0 - 1, y0 - 1, x1 + 1, y0 + 1, trim)
        cv.hline(x0 - 1, x1 + 1, y0 - 1, light(trim, .42))
        cv.hline(x0 - 1, x1 + 1, y0, trim)
        cv.hline(x0 - 1, x1 + 1, y0 + 1, shade(trim, .62))
        cv.rect(kx, y0 - 2, kx + 1, y0 + 1, light(trim, .1))
        cv.px(kx, y0 - 2, light(trim, .5))
        cv.vline(kx, y0 + 2, y0 + 3, shade(trim, .8))
        cv.vline(kx + 1, y0 + 2, y0 + 2, shade(trim, .6))
        cv.px(CX - 1, y0, metal)
        cv.px(CX + 1, y0 + 1, shade(metal, .68))
        return
    cv.rect(x0, y0, x1, y0 + 1, trim)
    cv.hline(x0, x1, y0, light(trim, .34))
    cv.hline(x0, x1, y0 + 1, shade(trim, .70))
    kx = (x1 - 2) if not side else (x1 - 2 if near > 0 else x0 + 1)
    cv.rect(kx, y0 - 1, kx + 1, y0 + 2, trim)
    cv.px(kx, y0 - 1, light(trim, .36))
    cv.px(kx + 1, y0 + 2, shade(trim, .64))
    for i in range(5):
        yy = y0 + 3 + i
        xx = kx + (1 if i > 1 else 0) + (sway if i > 2 else 0)
        cv.px(xx, yy, trim if i % 2 == 0 else shade(trim, .84))
        cv.px(xx + 1, yy, shade(trim, .70))
    cv.px(CX - 1, y0, metal)
    cv.px(CX + 1, y0 + 1, shade(metal, .68))
    cv.px(CX, y0 + 1, light(metal, .2))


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
            x0, x1 = (15, 16) if near > 0 else (23, 24)
            y0, y1 = SH + b + 4, HAND + b - 3
            if s * swing > 0:
                y1 -= 1
            cv.rect(x0, y0, x1, y1, cdd)
            cv.rect(x0, y1 + 1, x1, y1 + 3, shade(skin, .78))
            continue
        if side:
            axis = 22 if near > 0 else 17
            if st.get('big_head'):
                axis = 23 if near > 0 else 15
            y0, y1 = SH + b + 2, HAND + b
            if not atk and not dash:
                if s * swing > 0:
                    y0, y1 = y0 - 1, y1 - 2
                elif s * swing < 0:
                    y0, y1 = y0 + 1, y1 + 1
            if atk:
                y0, y1 = SH + b + 3, SH + b + 6
            if dash:
                y0, y1 = y0 + 1, y1 - 4
            for y in range(y0, y1 + 1):
                t = (y - y0) / max(1, (y1 - y0))
                hw = 2 if t < .72 else 3
                cv.rect(axis - hw, y, axis + hw, y, cloth)
            cv.vline(axis + near, y0, y1, cl)
            cv.vline(axis - near, y0, y1, cdd)
            if sleeve:
                cv.hline(axis - 3, axis + 3, y1, cuff)
                cv.px(axis - 3, y1, light(cuff, .3))
                cv.px(axis + 3, y1, shade(cuff, .7))
            hand(axis - 1, axis + 1, y1)
            cv.vline(axis - near * 3, y0 - 1, y1 + 2, deep(cloth, .70) if sleeve else sd)
            continue
        # ------- nhìn thẳng / nhìn lưng -------
        axis = 11 if s < 0 else 28
        if st.get('female'):
            axis = 12 if s < 0 else 27
        if st.get('big_head'):
            axis = 12 if s < 0 else 27
        y0, y1 = SH + b + 1, HAND + b
        if not atk and not dash:
            if s * swing > 0:
                y0, y1 = y0 - 1, y1 - 3
            elif s * swing < 0:
                y0, y1 = y0 + 1, y1 + 1
        if atk and s > 0:
            y0, y1 = SH + b + 3, SH + b + 5
            cv.rect(25, y0, 30, y1, cloth if sleeve else skin)
            cv.hline(25, 30, y0, cl if sleeve else sl)
            cv.hline(25, 30, y1, cdd if sleeve else sd)
            cv.px(25, y0 + 1, mix(cloth, cl, .5))
            hand(30, 32, y1)
            continue
        if dash:
            y0, y1 = y0 + 1, y1 - 5
        c = shade(cloth, .84) if sleeve else skin
        for y in range(y0, y1 + 1):
            t = (y - y0) / max(1, (y1 - y0))
            hw = 1 if t < .3 else (2 if t < .86 else 1)
            drift = s * (1 if .3 < t < .86 else 0)
            cv.rect(axis - hw + drift, y, axis + hw + drift, y, c)
            cv.px(axis + hw + drift if s < 0 else axis - hw + drift, y, cl if sleeve else sl)
            cv.px(axis - hw + drift if s < 0 else axis + hw + drift, y, cdd if sleeve else sd)
            cv.px(axis + (hw + drift if s < 0 else -(hw + drift)), y, mix(c, cl, .45))
        if sleeve:
            cv.hline(axis - 2, axis + 2, y1, cuff)
            cv.px(axis + (2 if s < 0 else -2), y1, shade(cuff, .72))
            cv.px(axis + (-2 if s < 0 else 2), y1, light(cuff, .28))
            cv.px(axis + (2 if s < 0 else -1), y1 - 3, chl)
        else:
            cv.vline(axis + (2 if s < 0 else -2), y0 + 1, y1 - 1, mix(sd, skin, .25))
        if wrap:
            cv.rect(axis - 2, y1 - 4, axis + 2, y1 - 1, wrap)
            cv.hline(axis - 2, axis + 2, y1 - 4, light(wrap, .2))
            cv.hline(axis - 2, axis + 2, y1 - 1, shade(wrap, .8))
        hand(axis - 1, axis + 1, y1)
        cv.vline(axis + 3 if s < 0 else axis - 3, y0 - 1, y1 + 2, deep(cloth, .70) if sleeve else shade(skin, .70))
        cv.px(axis + (2 if s < 0 else -2), y0, light(c, .22))


def draw_legs(cv, st, d, bob=0, phase=0, dash=False):
    pants = st.get('pants', st['cloth'])
    boot = st.get('boots', shade(pants, .55))
    bl = light(boot, .22)
    bare = st.get('bare_legs', False)
    skin = st['skin']
    if st.get('barefoot'):
        boot = skin
        bl = light(skin, .18)
    b = bob
    near = 1 if d == 3 else -1
    for i, s in enumerate((-1, 1)):
        if dash:
            lift, slide = ((-3, 1)[i], (1, -1)[i])
        else:
            lift = (0, 2, 0, 0)[phase] if i == 0 else (0, 0, 0, 2)[phase]
            slide = (0, 1, 0, -1)[phase] if i == 0 else (0, -1, 0, 1)[phase]
        if d in (0, 1):
            x0 = 14 if s < 0 else 21
            x1 = x0 + 5
            if st.get('big_head'):
                x0 = 16 if s < 0 else 20
                x1 = x0 + 3
            far = False
        else:
            far = (s == -near)
            x0 = (15 if near > 0 else 18) + (slide if not far else -slide)
            x1 = x0 + 5
        top = THIGH + b
        bot = FOOT - lift
        c = skin if bare else pants
        if far:
            c = shade(c, .86)
        cv.rect(x0, top, x1, bot, c)
        cv.vline(x0, top, bot, light(c, .14))
        cv.vline(x1, top, bot, shade(c, .74))
        cv.px(x0 + 1, top, light(c, .22))
        cv.hline(x0, x1, KNEE - 3 + b, shade(c, .89))
        cv.px(x0 + 1, KNEE - 2 + b, light(c, .18))
        cv.px(x1 - 1, KNEE - 1 + b, shade(c, .82))
        cv.px(x0, bot - 4, (0, 0, 0, 0))
        # giày
        if d == 3:
            bx0, bx1 = x0, x1 + 1
        elif d == 2:
            bx0, bx1 = x0 - 1, x1
        else:
            bx0, bx1 = x0, x1
        cv.rect(bx0, bot - 3, bx1, bot, boot)
        cv.hline(bx0, bx1, bot - 3, bl)
        cv.hline(bx0, bx1, bot - 2, mix(boot, bl, .28))
        cv.hline(bx0, bx1, bot, shade(boot, .44))
        cv.vline(bx1, bot - 3, bot - 1, shade(boot, .72))
        cv.px(bx0, bot - 1, light(boot, .12))
        if bare:
            cv.rect(x0, top, x1, bot - 8, skin)
            cv.vline(x1, top, bot - 8, shade(skin, .78))
            if st.get('wraps'):
                cv.rect(x0, bot - 8, x1, bot - 4, st['wraps'])
                cv.hline(x0, x1, bot - 8, light(st['wraps'], .2))
                cv.hline(x0, x1, bot - 5, shade(st['wraps'], .82))


def draw_lower(cv, st, d, bob=0, phase=0, atk=False, dash=False):
    garment = st.get('garment', 'tunic')
    cloth = st['cloth']
    cd = shade(cloth, .78)
    cdd = deep(cloth, .76)
    cl = light(cloth, .18)
    trim = st.get('trim', cd)
    trd = shade(trim, .74)
    b = bob
    sway = (0, 1, 0, -1)[phase]
    if dash:
        sway = -1 if d in (2, 3) else 0
    near = 1 if d == 3 else -1

    if garment in ('tunic', 'robe'):
        hem = min(FOOT - 2, HIP + b + (14 if garment == 'tunic' else 12))
        if garment == 'robe':
            hem = min(KNEE - 2, hem)
        if d in (2, 3):
            cv.poly([(CX - 4, HIP - 1 + b), (CX + 4, HIP - 1 + b),
                     (CX + 5 + near * sway, hem), (CX - 4 + near * sway, hem)], cloth)
            cv.vline(CX - 4 + near * sway, HIP + b, hem, cl)
            cv.vline(CX + 5 + near * sway, HIP + b, hem, cdd)
            cv.px(CX + near * 5, HIP + b + 4, cd)
            cv.hline(CX - 4 + near * sway, CX + 5 + near * sway, hem, trim)
            cv.hline(CX - 4 + near * sway, CX + 5 + near * sway, hem - 1, trd)
            cv.px(CX - near * 3, HIP + 8 + b, cd)
            if garment == 'robe':
                cv.vline(CX - 4 + near * sway, hem - 6, hem - 1, cdd)
        else:
            cv.poly([(CX - 6, HIP - 1 + b), (CX + 6, HIP - 1 + b),
                     (CX + 8 + sway, hem), (CX - 8 + sway, hem)], cloth)
            cv.vline(CX - 6, HIP + b, hem - 1, cl)
            cv.poly([(CX + 4, HIP - 1 + b), (CX + 6, HIP - 1 + b),
                     (CX + 8 + sway, hem), (CX + 5 + sway, hem)], cdd)
            cv.hline(CX - 8 + sway, CX + 8 + sway, hem, trim)
            cv.hline(CX - 8 + sway, CX + 8 + sway, hem - 1, trd)
            cv.px(CX - 6, HIP + 5 + b, cl)
            cv.vline(CX - 3 + sway, HIP + 8 + b, hem - 2, cd)
            cv.vline(CX + 3 + sway, HIP + 8 + b, hem - 2, cd)
            cv.px(CX - 7 + sway, hem - 3, cl)
            if garment == 'robe':
                pants = st.get('pants', cloth)
                cv.poly([(CX - 1 + sway, HIP + 9 + b), (CX + 1 + sway, HIP + 9 + b),
                         (CX + 3 + sway, hem - 1), (CX - 3 + sway, hem - 1)], shade(pants, .92))
                cv.vline(CX - 1 + sway, HIP + 9 + b, hem - 1, cl)
                # đường xẻ giữa vạt áo
                cv.vline(CX + sway, hem - 6, hem, cdd)
    elif garment == 'gown':
        hem = min(FOOT - 1, HIP + b + 20)
        if d in (2, 3):
            cv.poly([(CX - 4, HIP - 1 + b), (CX + 4, HIP - 1 + b),
                     (CX + 6 + near * sway, hem), (CX - 4 + near * sway, hem)], cloth)
            cv.vline(CX - 4 + near * sway, HIP + b, hem, cl)
            cv.poly([(CX + near * 1, HIP + 5 + b), (CX + near * 4, HIP + 5 + b),
                     (CX + near * 5 + near * sway, hem), (CX + near * 1 + near * sway, hem)],
                    shade(st['inner'], .9))
            cv.hline(CX - 4 + near * sway, CX + 6 + near * sway, hem, trim)
        else:
            cv.poly([(CX - 6, HIP - 1 + b), (CX + 6, HIP - 1 + b),
                     (CX + 8 + sway, hem), (CX - 8 + sway, hem)], cloth)
            cv.vline(CX - 6, HIP + b, hem, cl)
            cv.vline(CX + 6 + sway, HIP + b, hem, cdd)
            cv.poly([(CX - 1, HIP + 3 + b), (CX + 1, HIP + 3 + b),
                     (CX + 2 + sway, hem), (CX - 2 + sway, hem)], shade(st['inner'], .9))
            cv.vline(CX - 1, HIP + 3 + b, hem - 1, trim)
            cv.vline(CX + 1, HIP + 3 + b, hem - 1, trd)
            cv.px(CX - 5, HIP + 12 + b, cl)
            cv.px(CX + 5, HIP + 15 + b, cd)
            cv.hline(CX - 8 + sway, CX + 8 + sway, hem, trim)
            cv.px(CX - 5, HIP + 6 + b, cl)
            cv.px(CX + 5, HIP + 8 + b, cd)
    elif garment == 'armor':
        hem = min(FOOT - 2, HIP + b + 8)
        cv.poly([(CX - 6, HIP - 1 + b), (CX + 6, HIP - 1 + b),
                 (CX + 6 + sway, hem), (CX - 6 + sway, hem)], cloth)
        cv.hline(CX - 6 + sway, CX + 6 + sway, hem, trim)
        for x in (-4, 0, 4):
            cv.vline(CX + x + (sway if x > 0 else 0), HIP + 1 + b, hem - 1, shade(cloth, .78))
    elif garment == 'bare':
        hem = min(FOOT - 2, HIP + b + 6)
        cv.poly([(CX - 4, HIP - 1 + b), (CX + 4, HIP - 1 + b),
                 (CX + 5 + sway, hem), (CX - 5 + sway, hem)], cloth)
        cv.hline(CX - 5 + sway, CX + 5 + sway, hem, shade(cloth, .7))
        cv.hline(CX - 4, CX + 4, HIP, light(cloth, .1))
        cv.px(CX - 2, HIP + 3 + b, shade(cloth, .9))
        cv.px(CX + 2, HIP + 4 + b, shade(cloth, .9))
        cv.px(CX - 5, HIP + 3 + b, light(cloth, .12))
        # khố trắng: nút buộc bên hông + vạt rủ
        kx = CX - 6
        cv.rect(kx, HIP - 1 + b, kx + 1, HIP + 2 + b, light(cloth, .16))
        cv.px(kx, HIP + 2 + b, shade(cloth, .72))
        cv.poly([(kx, HIP + 2 + b), (kx - 1, HIP + 6 + b), (kx + 1, HIP + 7 + b),
                 (kx + 1, HIP + 3 + b)], light(cloth, .05))
        cv.vline(kx - 1, HIP + 3 + b, HIP + 6 + b, shade(cloth, .80))
        for i in (2, 5, 8):
            cv.px(CX + 1, HIP + i + b, light(cloth, .22))
            cv.px(CX - 2, HIP + i + b - 1, shade(cloth, .88))
    elif garment == 'halter':
        hem = min(FOOT - 2, HIP + b + 5)
        cv.poly([(CX - 4, HIP - 1 + b), (CX + 4, HIP - 1 + b),
                 (CX + 5 + sway, hem), (CX - 5 + sway, hem)], cloth)
        cv.hline(CX - 6 + sway, CX + 6 + sway, HIP, light(cloth, .14))
        cv.poly([(CX - 3, hem + 1), (CX + 3, hem + 1), (CX + 1, hem - 3),
                 (CX - 1, hem - 3)], shade(cloth, .80))       # chữ V trước
        cv.hline(CX - 6 + sway, CX - 4 + sway, hem, shade(cloth, .74))
        cv.hline(CX + 4 + sway, CX + 6 + sway, hem, shade(cloth, .74))
        cv.vline(CX - 4, HIP + 2 + b, hem - 2, shade(cloth, .9))
        cv.vline(CX + 3, HIP + 2 + b, hem - 2, shade(cloth, .9))
        cv.hline(CX - 6, CX + 6, HIP + 4 + b, st.get('tie', shade(cloth, .82)))   # dây lưng
        cv.px(CX - 6, HIP + 4 + b, light(cloth, .3))
    if st.get('ribbon'):
        rc = st['ribbon']
        side_d = d in (2, 3)
        for s in (-1, 1):
            if side_d and s != (-1 if d == 3 else 1):
                continue
            x = CX + s * 5
            cv.poly([(x, HIP + b), (x + s * 1, HIP + 3 + b),
                     (x + s * (2 - sway), 45), (x + s * 1, 45)], rc)
            cv.vline(x + s, HIP + 4 + b, 44, shade(rc, .74))
            cv.px(x, HIP + 2 + b, light(rc, .32))
            cv.px(x + s, 45, shade(rc, .6))


def render_frame(st, d, mode='walk', phase=0, outline=True):
    cv = Canvas()
    atk = mode == 'atk'
    dash = mode == 'dash'
    bob = 0
    if mode == 'walk' and phase in (1, 3):
        bob = 1
    if dash:
        bob = -1
    big = st.get('big_head', False)
    dy = st.get('dy', 0) + (2 if big else 0)
    ub = bob + dy
    side = d in (2, 3)
    if not big:
        draw_hair_back(cv, st, d, ub)
    if side:
        draw_arms(cv, st, d, ub, phase, atk=atk, dash=dash, which='far')
        draw_legs(cv, st, d, ub, phase, dash=dash)
        draw_torso(cv, st, d, ub)
        draw_lower(cv, st, d, ub, phase, atk, dash)
        draw_sash(cv, st, d, ub, phase)
        if st.get('cape'):
            c = st['cape']
            cv.poly([(CX - 5, SH + ub), (CX + 7, SH + ub), (CX + 8, 48), (CX - 7, 48)], shade(c, .68))
        (draw_head_big if big else draw_head)(cv, st, d, ub)
        draw_arms(cv, st, d, ub, phase, atk=atk, dash=dash, which='near')
    else:
        draw_legs(cv, st, d, ub, phase, dash=dash)
        draw_torso(cv, st, d, ub)
        draw_lower(cv, st, d, ub, phase, atk, dash)
        draw_sash(cv, st, d, ub, phase)
        if st.get('cape'):
            c = st['cape']
            cv.poly([(CX - 9, SH + ub), (CX + 9, SH + ub), (CX + 11, 49), (CX - 11, 49)], shade(c, .68))
            cv.poly([(CX - 9, SH + ub), (CX - 4, SH + ub), (CX - 5, 48), (CX - 11, 48)], c)
        (draw_head_big if big else draw_head)(cv, st, d, ub)
        draw_arms(cv, st, d, ub, phase, atk=atk, dash=dash)
    im = cv.im
    if outline:
        im = outline_pass(im)
        im = rim_light(im, k=.16, max_y=18 + dy)
    return im


def down2(im):
    """Thu nhỏ 2 lần kiểu pixel-art: mỗi ô 2x2 giữ màu xuất hiện nhiều nhất (bỏ trong suốt)."""
    w, h = im.size
    px = im.load()
    out = Image.new('RGBA', (w // 2, h // 2), (0, 0, 0, 0))
    o = out.load()
    for y in range(0, h, 2):
        for x in range(0, w, 2):
            cnt = {}
            for dy in (0, 1):
                for dx in (0, 1):
                    c = px[x + dx, y + dy]
                    if c[3] > 110:
                        cnt[c] = cnt.get(c, 0) + 1
            if not cnt:
                continue
            o[x // 2, y // 2] = max(cnt.items(), key=lambda kv: kv[1])[0]
    return out


def render_small(st, d, mode='walk', phase=0, outline=True):
    """Vẽ ở khung đầy rồi thu 1/2 — sprite 20x30, viền vẽ lại cho sắc nét."""
    im = render_frame(st, d, mode, phase, outline=False)
    im = down2(im)
    if outline:
        im = outline_pass(im, k=.5)
    return im


def sheet(build, dirs=4, rows=7):
    cells = [[build(r, c) for c in range(dirs)] for r in range(rows)]
    fw, fh = cells[0][0].size
    im = Image.new('RGBA', (fw * dirs, fh * rows), (0, 0, 0, 0))
    for r in range(rows):
        for c in range(dirs):
            im.paste(cells[r][c], (c * fw, r * fh), cells[r][c])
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
