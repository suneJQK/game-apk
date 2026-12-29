#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Sinh strip rồng Thanh Long phương đông (px_dragon.png): 8 frame 160x64.
Đầu lớn sừng hươu phân nhánh, bờm sư tử, râu phất phơ, bụng vàng chia đốt,
4 chân vuốt, vây lưng + đuôi lửa, mây vờn. Chạy: python tools/dragon_gen.py"""
import math, random
from PIL import Image, ImageDraw

SS = 2
FW, FH, N = 160, 64, 8
W, H = FW * SS, FH * SS
OUT   = (9, 28, 42, 255)
DEEP  = (15, 80, 114, 255)
BODY  = (28, 136, 196, 255)
LIGHT = (84, 205, 240, 255)
BELLY = (245, 226, 160, 255)
GOLD  = (255, 207, 106, 255)
BONE  = (242, 214, 148, 255)
FIN   = (110, 224, 255, 215)
TEAL  = (18, 116, 150, 255)
MOUTH = (140, 32, 48, 255)
TONGUE= (238, 110, 128, 255)

def spine(u, ph):
    x = 54 + u * (246 - 54)
    amp = 4 + 26 * (1 - u) ** 1.15
    y = 64 + amp * math.sin(ph + u * 5.2)
    r = 2 + 19 * (math.sin(math.pi * (0.10 + 0.58 * u)) ** 1.12)
    if u < 0.12: r *= 0.28 + 0.72 * (u / 0.12)
    return x, y, r

def disc(d, x, y, r, col):
    d.ellipse([x - r, y - r, x + r, y + r], fill=col)

def opoly(d, pts, col, grow=1.12):
    cx = sum(p[0] for p in pts) / len(pts); cy = sum(p[1] for p in pts) / len(pts)
    d.polygon([(cx + (x - cx) * grow, cy + (y - cy) * grow) for x, y in pts], fill=OUT)
    d.polygon(pts, fill=col)

def tri(d, pts, col, grow=1.18):
    opoly(d, pts, col, grow)

def thick_line(d, pts, w0, w1, col):
    for i in range(len(pts) - 1):
        (x1, y1), (x2, y2) = pts[i], pts[i + 1]
        for s in range(8):
            k = s / 8; w = (w0 + (w1 - w0) * (i + k) / (len(pts) - 1)) / 2
            disc(d, x1 + (x2 - x1) * k, y1 + (y2 - y1) * k, max(0.8, w), col)

def rot(p, c, a):
    x, y = p[0] - c[0], p[1] - c[1]
    return (c[0] + x * math.cos(a) - y * math.sin(a), c[1] + x * math.sin(a) + y * math.cos(a))

def tuft(d, base, ang, ln, wd, col1, col2, flut=0.0, alf=255):
    tip = (base[0] + math.cos(ang) * ln, base[1] + math.sin(ang) * ln * .85 + flut)
    perp = ang + math.pi / 2
    m1 = (base[0] + math.cos(perp) * wd * 1.15 + math.cos(ang) * ln * .42, base[1] + math.sin(perp) * wd * .85 + math.sin(ang) * ln * .36 + flut * .4)
    m2 = (base[0] - math.cos(perp) * wd * 1.15 + math.cos(ang) * ln * .42, base[1] - math.sin(perp) * wd * .85 + math.sin(ang) * ln * .36 + flut * .4)
    pts = [base, m1, tip, m2]
    cx = base[0] + math.cos(ang) * ln * .3; cy = base[1] + math.sin(ang) * ln * .25
    d.polygon([(cx + (x - cx) * 1.18, cy + (y - cy) * 1.18) for x, y in pts], fill=(*OUT[:3], alf))
    d.polygon(pts, fill=(*col1[:3], alf))
    inner = [(base[0] + math.cos(ang) * ln * .3, base[1] + math.sin(ang) * ln * .25 + flut * .2),
             (m1[0] * .5 + tip[0] * .5, m1[1] * .5 + tip[1] * .5),
             (base[0] + math.cos(ang) * ln * .86, base[1] + math.sin(ang) * ln * .74 + flut * .9),
             (m2[0] * .5 + tip[0] * .5, m2[1] * .5 + tip[1] * .5)]
    d.polygon(inner, fill=(*col2[:3], alf))

def leg(d, sx, sy, fwd, ph2, main_col, sc=1.0, dark=False):
    knee = (sx + 7 * fwd * sc, sy + 15 * sc)
    foot = (sx + (13 + fwd * 3) * sc, sy + 27 * sc + math.sin(ph2) * 3 * sc)
    oc = DEEP if dark else OUT
    thick_line(d, [(sx, sy), knee, foot], 13.5 * sc, 13.5 * sc, oc)
    thick_line(d, [(sx, sy), knee, foot], 8.5 * sc, 6.5 * sc, main_col)
    for da in (-.55, 0, .55):
        tip = (foot[0] + (math.cos(da) * 10 + 4) * sc, foot[1] + (math.sin(da) * 6 + 5) * sc)
        thick_line(d, [foot, tip], 4.6 * sc, 4.6 * sc, oc)
        thick_line(d, [foot, tip], 2.7 * sc, 1.1 * sc, GOLD if not dark else main_col)

def frame(f):
    ph = f / N * math.tau
    img = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(img, 'RGBA')
    pts = [spine(u / 70, ph) for u in range(71)]
    # hào quang
    for x, y, r in pts[::4]:
        disc(d, x, y, r * 2.0, (58, 200, 255, 28))
    # mây vờn dưới bụng
    for ci in range(4):
        u0 = .14 + ci * .24
        i0 = int(u0 * 70)
        x, y, r = pts[max(2, i0)]
        drift = ((ph / math.tau + ci * .37) % 1) * 26
        cxp, cyp = x - drift, y + r + 9 + 4 * math.sin(ph * 2 + ci * 1.7)
        for dx, dy, rr in ((-9, 2, 6), (0, -2, 9), (9, 2, 6.5)):
            disc(d, cxp + dx, cyp + dy, rr, (225, 245, 255, 125))
    # vây đuôi lửa nhiều lớp
    x0, y0, _ = pts[0]; x1, y1, _ = pts[5]
    ang = math.atan2(y0 - y1, x0 - x1)
    for da, ln, col in ((-0.72, 34, FIN), (-0.36, 46, GOLD), (0., 52, GOLD), (0.36, 46, GOLD), (0.72, 34, FIN)):
        a = ang + da + math.sin(ph * 2) * 0.08
        tip = (x0 + math.cos(a) * ln, y0 + math.sin(a) * ln)
        perp = a + math.pi / 2
        tri(d, [(x0 + math.cos(perp) * 4, y0 + math.sin(perp) * 4),
                (x0 - math.cos(perp) * 4, y0 - math.sin(perp) * 4), tip], col)
    # chân xa (tối, sau thân)
    xf, yf, rf = pts[57]; leg(d, xf - 8, yf + rf * .3, 1, ph * 2 + 1.2, DEEP, sc=.8, dark=True)
    xb, yb, rb = pts[27]; leg(d, xb - 8, yb + rb * .3, -1, ph * 2, DEEP, sc=.8, dark=True)
    # vây lưng liên tục
    sail = []
    for i in range(10, 67, 4):
        x, y, r = pts[i]
        hgt = (15 + 9 * math.sin(i * 0.9 + ph * 2)) * (0.5 + 0.55 * math.sin(math.pi * min(1, i / 67)))
        sail.append((x - 3, y - r * 0.8 - hgt, x, y))
    for i in range(len(sail) - 1):
        tri(d, [(sail[i][0], sail[i][1]), (sail[i][2], sail[i][3]), (sail[i + 1][0], sail[i + 1][1])],
            GOLD if i % 2 else FIN, grow=1.12)
    # thân: viền -> bóng -> thân -> sáng -> bụng vàng chia đốt
    for x, y, r in pts: disc(d, x, y, r + 3.2, OUT)
    for x, y, r in pts: disc(d, x + 1, y + r * 0.34, r * 0.78, DEEP)
    for x, y, r in pts: disc(d, x, y, r, BODY)
    for x, y, r in pts: disc(d, x - 2, y - r * 0.44, r * 0.48, LIGHT)
    for j, (x, y, r) in enumerate(pts):
        if j > 20: disc(d, x, y + r * 0.56, r * 0.42, BELLY)
    for j in range(22, 69, 3):
        x, y, r = pts[j]
        d.arc([x - r * .62, y - r * .08, x + r * .62, y + r * 1.06], 18, 162, fill=(16, 88, 118, 160), width=2)
    R0 = random.Random(77)
    for _ in range(30):
        x, y, r = pts[R0.randrange(12, 66)]
        sx, sy = x + R0.uniform(-5, 5), y - r * R0.uniform(0.1, 0.8)
        d.ellipse([sx - 2.4, sy - 1.7, sx + 2.4, sy + 1.7], fill=(14, 84, 116, 160))
    # chân gần
    xf, yf, rf = pts[57]; leg(d, xf, yf + rf * .45, 1, ph * 2 + 1.2, BODY)
    xb, yb, rb = pts[27]; leg(d, xb, yb + rb * .45, -1, ph * 2, BODY)
    # bờm cổ phất phơ dọc gáy
    for k, i in enumerate(range(44, 69, 4)):
        x, y, r = pts[i]
        ln = 17 + 15 * math.sin(math.pi * (i - 44) / 25) + 4 * math.sin(ph * 2 + k * 1.4)
        tuft(d, (x - 2, y - r * .82), -2.35 + math.sin(ph * 2 + k) * .12, ln, 6.5, TEAL, GOLD, flut=math.sin(ph * 2 + k * 2) * 3)
    # ---- đầu rồng uy phong ----
    hx, hy, hr = pts[70]
    px_, py_, _ = pts[64]
    slope = math.atan2(hy - py_, hx - px_)
    C = (hx, hy)
    def P(x, y): return rot((hx + x, hy + y), C, slope)
    jawA = 0.16 + 0.2 * (0.5 + 0.5 * math.sin(ph * 2 + 1.2))
    sway = math.sin(ph * 2 + 0.8) * 5
    # bờm sư tử sau đầu (nhiều lớp ngọn lửa)
    for adeg, ln, c1, c2 in ((-158, 40, TEAL, GOLD), (-178, 46, TEAL, GOLD), (178, 44, DEEP, TEAL),
                             (158, 38, TEAL, GOLD), (138, 30, DEEP, TEAL)):
        a = math.radians(adeg)
        tuft(d, P(-10, -2), a, ln, 8.5, c1, c2, flut=math.sin(ph * 2 + adeg) * 3)
    # sừng xa tối hơn
    far = [P(-4, -9), P(-14, -20), P(-26, -25), P(-36, -23)]
    thick_line(d, far, 8, 8, OUT); thick_line(d, far, 4.6, 1.8, (150, 116, 62, 255))
    thick_line(d, [P(-16, -21), P(-20, -32)], 5, 5, OUT); thick_line(d, [P(-16, -21), P(-20, -32)], 2.6, 1.2, (150, 116, 62, 255))
    # râu xa
    fw_pts = [P(44, 4), P(56, 1 - sway * .5), P(63, -5 - sway)]
    thick_line(d, fw_pts, 4.4, 4.4, OUT); thick_line(d, fw_pts, 2.2, 1.0, (90, 170, 205, 255))
    # tai vây
    opoly(d, [P(-8, 2), P(-22, 8), P(-13, 15), P(-5, 11)], FIN, grow=1.22)
    # hộp sọ + mõm rộng
    skull = [P(-16,-6), P(-10,-16), P(2,-19), P(13,-17), P(23,-13), P(35,-11), P(47,-7), P(53,-2), P(49,3), P(38,4), P(24,3), P(8,4), P(-4,6), P(-15,3)]
    opoly(d, skull, BODY, grow=1.07)
    opoly(d, [P(-12,-5), P(-7,-13), P(2,-15), P(12,-13), P(21,-10), P(32,-8), P(44,-5), P(49,-2), P(45,1), P(34,2), P(20,1), P(4,2), P(-8,2)], LIGHT, grow=1.0)
    d.polygon([P(-3,-14), P(12,-13), P(22,-10), P(8,-7), P(-4,-9)], fill=(210, 245, 255, 255))
    d.polygon([P(30,-9), P(46,-6), P(50,-2), P(36,0)], fill=BELLY)
    # hàm dưới há + khoang miệng + lưỡi
    hinge = P(0, 5)
    jaw = [rot(P(x, y), hinge, jawA) for x, y in [(-9,4),(14,5),(36,7),(46,10),(40,15),(12,14),(-7,10)]]
    opoly(d, jaw, BODY, grow=1.1)
    jm = [rot(P(x, y), hinge, jawA) for x, y in [(-3,6),(18,7),(38,9),(30,12),(2,11)]]
    d.polygon(jm, fill=MOUTH)
    tj = [rot(P(x, y), hinge, jawA) for x, y in [(16,9),(34,10),(38,12),(22,13)]]
    d.polygon(tj, fill=TONGUE)
    # răng nanh + răng nhỏ
    for tx, tl in ((35, 9), (45, 7)):
        d.polygon([P(tx, 2), P(tx + 4, 1), P(tx + 1.5, 2 + tl)], fill=(255, 255, 255, 255))
    for tx in (18, 24, 30):
        d.rectangle([P(tx, 2)[0] - 1.2, P(tx, 2)[1], P(tx, 2)[0] + 1.2, P(tx, 2)[1] + 3.4], fill=(255, 255, 255, 255))
    # mày rậm + mắt vàng
    opoly(d, [P(0,-14), P(15,-14), P(29,-9), P(26,-5), P(11,-8), P(-1,-10)], (248, 242, 222, 255), grow=1.08)
    ex, ey = P(15, -4)
    d.ellipse([ex - 7.5, ey - 6.5, ex + 7.5, ey + 6.5], fill=OUT)
    d.ellipse([ex - 5.6, ey - 5.0, ex + 5.6, ey + 5.0], fill=(255, 190, 60, 255))
    d.ellipse([ex - 1.2, ey - 3.4, ex + 4.4, ey + 2.2], fill=(8, 16, 24, 255))
    d.ellipse([ex + 1.2, ey - 4.6, ex + 3.4, ey - 2.4], fill=(255, 255, 255, 255))
    d.line([(ex - 7, ey - 5.5), (ex + 7, ey - 4.5)], fill=OUT, width=2)
    # lỗ mũi phình
    disc(d, *P(45, -7), 4.2, BODY)
    nx, ny = P(47, -5); d.ellipse([nx - 2.8, ny - 2.2, nx + 2.8, ny + 2.2], fill=OUT)
    # sừng gần phân nhánh
    horn = [P(2, -14), P(-9, -27), P(-23, -33), P(-37, -32)]
    thick_line(d, horn, 9.5, 9.5, OUT); thick_line(d, horn, 6, 2.2, BONE)
    thick_line(d, [P(-10, -26), P(-15, -40), P(-23, -45)], 6.5, 6.5, OUT); thick_line(d, [P(-10, -26), P(-15, -40), P(-23, -45)], 3.6, 1.3, BONE)
    thick_line(d, [P(-25, -32), P(-33, -42)], 5.5, 5.5, OUT); thick_line(d, [P(-25, -32), P(-33, -42)], 3, 1.2, BONE)
    thick_line(d, [P(-2, -12), P(-12, -22)], 4.5, 4.5, (242, 214, 148, 255))
    # râu rồng dài phất phơ
    wpts = [P(48, 2), P(63, 6 + sway * .5), P(73, 14 + sway), P(71, 26 + sway * 1.5)]
    thick_line(d, wpts, 5, 5, OUT); thick_line(d, wpts, 2.7, 1.0, (250, 240, 205, 255))
    # râu cằm
    for dx in (26, 33, 40):
        b0 = P(dx, 9); b1 = P(dx - 3, 20 + (dx % 3) + sway * .4)
        thick_line(d, [b0, b1], 4.2, 4.2, OUT); thick_line(d, [b0, b1], 2.2, 0.9, GOLD)
    # tia sáng quanh thân
    R = random.Random(1000 + f)
    for _ in range(6):
        x, y, r = pts[R.randrange(10, 66)]
        sx, sy = x + R.uniform(-16, 16), y - r - R.uniform(6, 24)
        s = R.uniform(3, 6)
        col = (191, 240, 255, R.randrange(140, 230))
        d.rectangle([sx - s, sy - 1.4, sx + s, sy + 1.4], fill=col)
        d.rectangle([sx - 1.4, sy - s, sx + 1.4, sy + s], fill=col)
    return img.resize((FW, FH), Image.NEAREST)

strip = Image.new('RGBA', (FW * N, FH), (0, 0, 0, 0))
sheet = Image.new('RGBA', (FW * N * 2, FH * 2), (32, 34, 48, 255))
for f in range(N):
    fr = frame(f)
    strip.paste(fr, (f * FW, 0))
    big = fr.resize((FW * 2, FH * 2), Image.NEAREST)
    sheet.paste(big, (f * FW * 2, 0), big)
strip.save('game/assets/fx/px_dragon.png')
sheet.save('/tmp/dragon_sheet3.png')
print('px_dragon.png', strip.size)
