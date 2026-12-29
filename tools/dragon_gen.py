#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Sinh strip rồng Thanh Long (px_dragon.png): 8 frame 160x64, thân lượn sóng bơi về phía trước.
Chạy: /tmp/v/bin/python tools/dragon_gen.py  (cần Pillow)"""
import math, random
from PIL import Image, ImageDraw

SS = 2
FW, FH, N = 160, 64, 8
W, H = FW * SS, FH * SS
OUT   = (9, 30, 44, 255)
DEEP  = (16, 82, 116, 255)
BODY  = (27, 138, 196, 255)
LIGHT = (84, 205, 240, 255)
BELLY = (178, 232, 245, 255)
GOLD  = (255, 207, 106, 255)
FIN   = (110, 224, 255, 215)
MOUTH = (122, 30, 52, 255)

def spine(u, ph):
    x = 30 + u * (250 - 30)
    amp = 3 + 21 * (1 - u) ** 1.2
    y = 64 + amp * math.sin(ph + u * 4.8)
    r = 1.5 + 15 * (math.sin(math.pi * (0.10 + 0.60 * u)) ** 1.15)
    if u < 0.12: r *= 0.28 + 0.72 * (u / 0.12)
    return x, y, r

def disc(d, x, y, r, col):
    d.ellipse([x - r, y - r, x + r, y + r], fill=col)

def tri(d, pts, col, outline=OUT, grow=1.18):
    ox = sum(p[0] for p in pts) / 3; oy = sum(p[1] for p in pts) / 3
    d.polygon([(ox + (px - ox) * grow, oy + (py - oy) * grow) for px, py in pts], fill=outline)
    d.polygon(pts, fill=col)

def thick_line(d, pts, w0, w1, col):
    for i in range(len(pts) - 1):
        (x1, y1), (x2, y2) = pts[i], pts[i + 1]
        for s in range(8):
            k = s / 8; w = (w0 + (w1 - w0) * (i + k) / (len(pts) - 1)) / 2
            disc(d, x1 + (x2 - x1) * k, y1 + (y2 - y1) * k, max(0.8, w), col)

def rot(p, c, a):
    x, y = p[0] - c[0], p[1] - c[1]
    return (c[0] + x * math.cos(a) - y * math.sin(a), c[1] + x * math.sin(a) + y * math.cos(a))

def frame(f):
    ph = f / N * math.tau
    img = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(img, 'RGBA')
    pts = [spine(u / 70, ph) for u in range(71)]
    for x, y, r in pts[::4]:
        disc(d, x, y, r * 2.0, (58, 200, 255, 30))
    # vây đuôi phiến to
    x0, y0, _ = pts[0]; x1, y1, _ = pts[5]
    ang = math.atan2(y0 - y1, x0 - x1)
    for da, ln, col in ((-0.62, 38, FIN), (-0.2, 50, GOLD), (0.22, 45, FIN), (0.6, 33, (84, 205, 240, 215))):
        a = ang + da + math.sin(ph * 2) * 0.08
        tip = (x0 + math.cos(a) * ln, y0 + math.sin(a) * ln)
        perp = a + math.pi / 2
        tri(d, [(x0 + math.cos(perp) * 4, y0 + math.sin(perp) * 4),
                (x0 - math.cos(perp) * 4, y0 - math.sin(perp) * 4), tip], col)
    # màng vây lưng răng cưa liên tục
    sail = []
    for i in range(10, 66, 4):
        x, y, r = pts[i]
        hgt = (13 + 8 * math.sin(i * 0.9 + ph * 2)) * (0.5 + 0.55 * math.sin(math.pi * min(1, i / 66)))
        sail.append((x - 3, y - r * 0.8 - hgt, x, y))
    for i in range(len(sail) - 1):
        ax, ay, bx, by = sail[i]; cx2, cy2, dx, dy = sail[i + 1]
        tri(d, [(ax, ay), (sail[i][2], sail[i][3]), (cx2, cy2)], FIN if i % 2 else (84, 205, 240, 215), grow=1.12)
    # thân
    for x, y, r in pts: disc(d, x, y, r + 3.2, OUT)
    for x, y, r in pts: disc(d, x + 1, y + r * 0.34, r * 0.78, DEEP)
    for x, y, r in pts: disc(d, x, y, r, BODY)
    for x, y, r in pts: disc(d, x - 2, y - r * 0.44, r * 0.48, LIGHT)
    for j, (x, y, r) in enumerate(pts):
        if j > 22: disc(d, x, y + r * 0.58, r * 0.40, BELLY)
    # đốm vảy dọc lưng
    R0 = random.Random(77)
    for _ in range(26):
        x, y, r = pts[R0.randrange(12, 66)]
        sx, sy = x + R0.uniform(-5, 5), y - r * R0.uniform(0.15, 0.75)
        d.ellipse([sx - 2.2, sy - 1.6, sx + 2.2, sy + 1.6], fill=(16, 96, 140, 150))
    # chân vuốt
    for u_i, bend in ((56, 0.5), (30, -0.4)):
        x, y, r = pts[u_i]
        knee = (x - 4, y + r * 0.95 + 7)
        foot = (x + 6 + bend * 4, y + r * 0.95 + 11 + math.sin(ph * 2 + u_i) * 2)
        thick_line(d, [(x, y + r * 0.4), knee, foot], 8.5, 8.5, OUT)
        thick_line(d, [(x, y + r * 0.4), knee, foot], 5.2, 3.4, DEEP)
        for cda in (-0.4, 0, 0.4):
            thick_line(d, [foot, (foot[0] + 7 + cda * 6, foot[1] + 4 - abs(cda) * 5)], 2.6, 2.6, OUT)
            thick_line(d, [foot, (foot[0] + 7 + cda * 6, foot[1] + 4 - abs(cda) * 5)], 1.3, 0.8, GOLD)
    # vây ngực
    x, y, r = pts[58]
    flap = math.sin(ph * 2 + 0.6) * 0.3
    base = (x - 2, y + r * 0.35)
    for da, ln, col in ((-0.45, 20, FIN), (-0.8, 26, (84, 205, 240, 215)), (-1.15, 21, FIN)):
        a = math.pi / 2 + 0.55 + da * 0.5 + flap
        tip = (base[0] + math.cos(a) * ln * 1.4, base[1] + math.sin(a) * ln)
        tri(d, [base, (base[0] + 7, base[1] - 2), tip], col)
    # ---- đầu rồng (tỉ lệ HS) ----
    HS = 1.32
    hx, hy, hr = pts[70]
    px_, py_, _ = pts[65]
    slope = math.atan2(hy - py_, hx - px_)
    C = (hx, hy)
    def P(x, y): return rot((hx + x * HS, hy + y * HS), C, slope)
    jawA = 0.15 + 0.18 * (0.5 + 0.5 * math.sin(ph * 2 + 1.2))
    for pts_m, col in [([(-9,-13),(-23,-19),(-15,-4)], GOLD),
                       ([(-12,-4),(-28,-5),(-16,3)], FIN),
                       ([(-11,5),(-26,10),(-13,13)], GOLD)]:
        tri(d, [P(*p) for p in pts_m], col)
    horn = [P(1, -11), P(-11, -22), P(-24, -28), P(-34, -27)]
    thick_line(d, horn, 8, 8, OUT); thick_line(d, horn, 5, 1.6, GOLD)
    thick_line(d, [P(-2, -8), P(-14, -17)], 5.5, 5.5, OUT)
    thick_line(d, [P(-2, -8), P(-14, -17)], 3, 1.2, (255, 226, 160, 255))
    skull = [P(-13,-8), P(-4,-14), P(9,-13), P(18,-9), P(28,-4), P(31,-1), P(26,3), P(15,4), P(2,5), P(-11,3)]
    d.polygon(skull, fill=OUT)
    inner = [P(-10,-6), P(-3,-11), P(8,-10), P(17,-6), P(26,-3), P(28,-1), P(24,1), P(14,2), P(1,2), P(-9,1)]
    d.polygon(inner, fill=BODY)
    d.polygon([P(-4,-11), P(8,-10), P(18,-6), P(9,-4), P(-2,-5)], fill=LIGHT)
    hinge = P(0, 4)
    jaw = [rot(P(x, y), hinge, jawA) for x, y in [(-7,4),(10,6),(27,6),(32,8),(25,11),(6,10),(-7,8)]]
    d.polygon(jaw, fill=OUT)
    d.polygon([rot(P(x, y), hinge, jawA) for x, y in [(-3,5),(10,7),(26,7),(21,9),(4,9)]], fill=MOUTH)
    for tx in (21, 28):
        d.polygon([P(tx, 2), P(tx + 3.6, 1), P(tx + 1.5, 7.5)], fill=(255, 255, 255, 255))
    tri(d, [P(-9, 2), P(-21, 7), P(-12, 11)], FIN)
    sway = math.sin(ph * 2 + 0.8) * 4
    wpts = [P(29, 1), P(42, 3 + sway * 0.5), P(51, 10 + sway), P(55, 19 + sway * 1.4)]
    thick_line(d, wpts, 3.6, 3.6, OUT); thick_line(d, wpts, 2, 0.9, (208, 244, 255, 255))
    wpts2 = [P(25, 4), P(36, 10 + sway * 0.4), P(43, 18 + sway)]
    thick_line(d, wpts2, 2.8, 2.8, OUT); thick_line(d, wpts2, 1.5, 0.8, LIGHT)
    ex, ey = P(11, -4)
    d.ellipse([ex - 6.4, ey - 6.4, ex + 6.4, ey + 6.4], fill=(180, 240, 255, 100))
    d.ellipse([ex - 5, ey - 5, ex + 5, ey + 5], fill=(255, 255, 255, 255))
    d.ellipse([ex - 1, ey - 4, ex + 4.4, ey + 1.4], fill=(20, 170, 220, 255))
    d.ellipse([ex - 0.2, ey - 3, ex + 3.2, ey + 0.4], fill=(8, 20, 30, 255))
    d.rectangle([ex - 6, ey - 9.5, ex + 7, ey - 7], fill=OUT)
    nx, ny = P(30, -1); d.ellipse([nx - 2.2, ny - 2.2, nx + 2.2, ny + 2.2], fill=OUT)
    for dx in (-1, 3, 7):
        b0 = P(dx, 9); b1 = P(dx - 2, 17 + (dx % 3))
        thick_line(d, [b0, b1], 3.6, 3.6, OUT); thick_line(d, [b0, b1], 1.9, 0.8, GOLD)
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
sheet.save('/tmp/dragon_sheet.png')
print('px_dragon.png', strip.size)
