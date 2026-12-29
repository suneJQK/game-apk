#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Sinh strip rồng Thanh Long phương đông THON GỌN (px_dragon.png): 8 frame 160x64.
Thân rắn mảnh dài uốn sóng S mềm, đầu thon mõm dài, sừng hươu mảnh phân nhánh,
râu cong câu trước mõm, bờm dải lụa bay sau gáy, bụng vàng chia đốt ở đáy thân,
4 chân thon vuốt vàng đạp mây nhỏ, vây lưng nhỏ liên tục, đuôi dải lụa.
Chạy: python tools/dragon_gen.py"""
import math, random
from PIL import Image, ImageDraw

SS = 3
FW, FH, N = 160, 64, 8
W, H = FW * SS, FH * SS
OUT   = (10, 32, 50, 255)
DEEP  = (18, 92, 128, 255)
BODY  = (34, 142, 200, 255)
LIGHT = (126, 208, 242, 255)
BELLY = (248, 230, 168, 255)
GOLD  = (255, 198, 86, 255)
BONE  = (242, 224, 170, 255)
BONE_D= (178, 148, 96, 255)
FIN   = (110, 226, 255, 185)
TEAL  = (20, 138, 156, 255)
MOUTH = (134, 30, 46, 255)
TONGUE= (238, 112, 130, 255)

CTRL = [(0.0, 0.7), (0.06, 1.7), (0.14, 2.9), (0.28, 4.3), (0.48, 5.3),
        (0.68, 5.9), (0.82, 5.5), (0.92, 5.0), (1.0, 4.6)]

def radius(u):
    for i in range(len(CTRL) - 1):
        u0, r0 = CTRL[i]; u1, r1 = CTRL[i + 1]
        if u0 <= u <= u1:
            t = (u - u0) / max(1e-6, u1 - u0)
            mu = 0.5 - 0.5 * math.cos(math.pi * t)
            return r0 + (r1 - r0) * mu
    return CTRL[-1][1]

def spine(u, ph):
    x = 16 + u * 99
    amp = 2.2 + 8.5 * (1 - u) ** 1.5
    y = 32 + amp * math.sin(ph + u * 7.5 + 0.6)
    return x, y, radius(u)

def disc(d, x, y, r, col):
    r = max(0.3, r)
    d.ellipse([(x - r) * SS, (y - r) * SS, (x + r) * SS, (y + r) * SS], fill=col)

def opoly(d, pts, col, grow=0.7):
    cx = sum(p[0] for p in pts) / len(pts); cy = sum(p[1] for p in pts) / len(pts)
    ex = []
    for x, y in pts:
        dx, dy = x - cx, y - cy; L = math.hypot(dx, dy) or 1
        ex.append((x + dx / L * grow, y + dy / L * grow))
    d.polygon([(x * SS, y * SS) for x, y in ex], fill=OUT)
    d.polygon([(x * SS, y * SS) for x, y in pts], fill=col)

def thick_line(d, pts, w0, w1, col):
    segs = len(pts) - 1
    for i in range(segs):
        (x1, y1), (x2, y2) = pts[i], pts[i + 1]
        for s in range(7):
            k = s / 7; gt = (i + k) / segs
            w = (w0 + (w1 - w0) * gt) / 2
            disc(d, x1 + (x2 - x1) * k, y1 + (y2 - y1) * k, max(0.32, w), col)

def rot(p, c, a):
    x, y = p[0] - c[0], p[1] - c[1]
    return (c[0] + x * math.cos(a) - y * math.sin(a), c[1] + x * math.sin(a) + y * math.cos(a))

def ribbon(d, base, ang, ln, wd, col1, col2, flut=0.0):
    """Dải lụa mảnh hình ngọn lửa bay sau."""
    dx, dy = math.cos(ang), math.sin(ang)
    px_, py_ = -dy, dx
    tip = (base[0] + dx * ln + px_ * flut, base[1] + dy * ln * .9 + py_ * flut + flut * .5)
    m1 = (base[0] + px_ * wd + dx * ln * .42, base[1] + py_ * wd + dy * ln * .36 + flut * .3)
    m2 = (base[0] - px_ * wd + dx * ln * .42, base[1] - py_ * wd + dy * ln * .36 + flut * .3)
    opoly(d, [base, m1, tip, m2], col1, grow=0.55)
    inner = [(base[0] + dx * ln * .14, base[1] + dy * ln * .12),
             (m1[0] * .45 + tip[0] * .55, m1[1] * .45 + tip[1] * .55),
             (base[0] + dx * ln * .82 + px_ * flut, base[1] + dy * ln * .72 + py_ * flut + flut * .45),
             (m2[0] * .45 + tip[0] * .55, m2[1] * .45 + tip[1] * .55)]
    d.polygon([(x * SS, y * SS) for x, y in inner], fill=col2)

def leg(d, shoulder, knee_off, foot_off, main_col, phase=0.0, far=False, cloud=False):
    S = shoulder
    K = (S[0] + knee_off[0], S[1] + knee_off[1])
    F = (S[0] + foot_off[0] + math.sin(phase) * 1.1, S[1] + foot_off[1] + math.cos(phase) * 0.7)
    if cloud:
        for dx, dy, rr in ((-2.6, 2.2, 1.6), (0, 1.2, 2.1), (2.6, 2.2, 1.7)):
            disc(d, F[0] + dx, F[1] + dy, rr, (222, 244, 255, 135))
    oc = DEEP if far else OUT
    thick_line(d, [S, K, F], 3.2 if not far else 2.9, 2.4 if not far else 2.1, oc)
    thick_line(d, [S, K, F], 2.2 if not far else 1.9, 1.4 if not far else 1.15, main_col)
    fwd = 1 if foot_off[0] >= -2 else -1
    angs = (0.05, 0.5, 0.95) if fwd > 0 else (2.2, 2.62, 3.05)
    for a in angs:
        tip = (F[0] + math.cos(a) * 3.6, F[1] + math.sin(a) * 2.6 + 0.7)
        thick_line(d, [F, tip], 1.9, 1.9, oc)
        thick_line(d, [F, tip], 1.05, 0.5, (150, 122, 70, 255) if far else GOLD)
    return F

def frame(f):
    ph = f / N * math.tau
    img = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(img, 'RGBA')
    M = 80
    pts = [spine(i / M, ph) for i in range(M + 1)]

    def tang(i):
        i0 = max(0, i - 2); i1 = min(M, i + 2)
        return math.atan2(pts[i1][1] - pts[i0][1], pts[i1][0] - pts[i0][0])

    # đuôi dải lụa (3 dải mảnh xuôi xe sau, không quạt béo)
    x0, y0, _ = pts[1]; x1, y1, _ = pts[7]
    ang = math.atan2(y0 - y1, x0 - x1)
    for da, ln, c1, c2 in ((-0.38, 14, FIN, LIGHT), (0.0, 16, GOLD, BELLY), (0.38, 13, FIN, LIGHT)):
        a = ang + da + math.sin(ph * 2) * 0.07
        ribbon(d, (x0, y0), a, ln, 1.9, c1, c2, flut=math.sin(ph * 2 + da * 4) * 1.2)

    # chân xa tối (sau thân)
    xf, yf, rf = pts[56]; leg(d, (xf, yf + rf * .35), (1, 4.5), (3.5, 8.5), DEEP, ph * 2 + 1.2, far=True)
    xb, yb, rb = pts[21]; leg(d, (xb, yb + rb * .35), (-1, 4.5), (-4.5, 8.5), DEEP, ph * 2, far=True)

    # vây lưng nhỏ liên tục (tam giác mảnh quét ngược)
    for i in range(9, 74, 5):
        x, y, r = pts[i]; a = tang(i)
        hgt = 2.8 + 2.0 * math.sin(math.pi * i / 74) + math.sin(ph * 2 + i * .8) * .5
        up = (math.sin(a), -math.cos(a)); bk = (-math.cos(a), -math.sin(a)); tx = (math.cos(a), math.sin(a))
        c = (x + up[0] * r * .45, y + up[1] * r * .45)
        tip = (c[0] + up[0] * hgt + bk[0] * 2.4, c[1] + up[1] * hgt + bk[1] * 2.4)
        b1 = (c[0] + tx[0] * 2.0 - up[0] * r * .5, c[1] + tx[1] * 2.0 - up[1] * r * .5)
        b2 = (c[0] - tx[0] * 2.0 - up[0] * r * .5, c[1] - tx[1] * 2.0 - up[1] * r * .5)
        opoly(d, [b1, tip, b2], FIN if i % 10 else GOLD, grow=0.5)

    # thân mảnh: viền mỏng -> thân -> vệt sáng lưng mảnh -> bụng vàng đáy thân chia đốt
    for x, y, r in pts: disc(d, x, y, r + 0.85, OUT)
    for x, y, r in pts: disc(d, x, y, r, BODY)
    for x, y, r in pts: disc(d, x - .3, y - r * .58, r * .32, LIGHT)
    for i in range(12, M + 1):
        x, y, r = pts[i]; disc(d, x, y + r * .60, r * .35, BELLY)
    for i in range(14, 74, 7):
        x, y, r = pts[i]; a = tang(i)
        tx = (math.cos(a), math.sin(a)); nn = (-tx[1], tx[0])
        if nn[1] < 0: nn = (-nn[0], -nn[1])
        seg = []
        for k in (0, .5, 1):
            along = (k - .5) * r * .38
            seg.append((x + nn[0] * r * (.38 + .58 * k) + tx[0] * along,
                        y + nn[1] * r * (.38 + .58 * k) + tx[1] * along))
        thick_line(d, seg, .95, .95, (16, 88, 118, 185))

    # chân gần thon dài, đạp mây
    xf, yf, rf = pts[59]; leg(d, (xf, yf + rf * .5), (2, 5), (4.5, 9.5), BODY, ph * 2 + 1.2, cloud=True)
    xb, yb, rb = pts[24]; leg(d, (xb, yb + rb * .5), (-2, 5), (-6, 9), BODY, ph * 2, cloud=True)

    # ---- đầu rồng thon sắc nét ----
    hx, hy, hr = pts[M]
    px_, py_, _ = pts[M - 7]
    slope = math.atan2(hy - py_, hx - px_)
    C = (hx, hy)
    def P(x, y): return rot((hx + x, hy + y), C, slope)
    jawA = 0.02 + 0.07 * (0.5 + 0.5 * math.sin(ph * 2 + 1.2))
    sway = math.sin(ph * 2 + 0.8) * 1.6
    hinge = P(-3, 3.5)
    def Pj(x, y): return rot(P(x, y), hinge, jawA)

    # dải bờm sau đầu mảnh (2 dải lụa bay ngược trên/xuôi gáy)
    for (lx, ly), la, ln, c2 in (((-9, -1), -2.6, 12, LIGHT), ((-9.5, 2.5), 2.9, 10, GOLD)):
        ribbon(d, P(lx, ly), slope + la + math.sin(ph * 2 + lx) * .06, ln, 1.8, TEAL, c2,
               flut=math.sin(ph * 2 + ly * 2) * 1.1)
    # sừng xa tối mảnh ngắn
    far = [P(-3, -6), P(-9, -9.5), P(-15.5, -11)]
    thick_line(d, far, 2.7, 1.4, OUT); thick_line(d, far, 1.6, 0.6, BONE_D)
    # râu xa mảnh cong lên trước mõm
    fw_pts = [P(26, -1), P(31, -4 - sway * .3), P(35.5, -3.5 - sway * .6)]
    thick_line(d, fw_pts, 2.0, 2.0, OUT); thick_line(d, fw_pts, 1.05, 0.45, (120, 195, 225, 255))
    # hộp sọ thon: trán cao, mõm dài thuôn nhọn
    skull = [P(-11,-2), P(-7,-5.5), P(0,-7), P(8,-6.5), P(16,-5), P(23,-3),
             P(28.5,-0.8), P(30,0.8), P(26,2.2), P(16,2.8), P(4,3.2), P(-5,2.8), P(-11,1.5)]
    opoly(d, skull, BODY, grow=0.6)
    # khoang miệng hẹp + hàm dưới thon khép bớt
    thick_line(d, [P(5,3.1), P(15,2.8)], 0.9, 0.9, OUT)
    d.polygon([(x * SS, y * SS) for x, y in [P(15,2.7), P(25,2.3), Pj(23,5.2), Pj(16,5.3)]], fill=MOUTH)
    jaw = [Pj(-5,3.5), Pj(8,4.5), Pj(21,5), Pj(26,6.2), Pj(22,8.2), Pj(8,8.8), Pj(-4,7)]
    opoly(d, jaw, BODY, grow=0.55)
    d.polygon([(x * SS, y * SS) for x, y in [Pj(15,7.6), Pj(22,7.2), Pj(20,8.6), Pj(13,8.8)]], fill=BELLY)
    tj = [Pj(16,5.5), Pj(21,5.9), Pj(19.5,7.2), Pj(17,7.0)]
    d.polygon([(x * SS, y * SS) for x, y in tj], fill=TONGUE)
    # răng nanh mảnh sắc
    for tx, tl in ((20, 2.2), (24.5, 1.7)):
        d.polygon([(x * SS, y * SS) for x, y in [P(tx, 2.3), P(tx + 1.8, 2.1), P(tx + .65, 2.3 + tl)]], fill=(255, 255, 255, 255))
    lf = Pj(21, 6.1)
    d.polygon([(x * SS, y * SS) for x, y in [(lf[0] - .95, lf[1]), (lf[0] + .95, lf[1]), (lf[0] + .2, lf[1] - 2.0)]], fill=(255, 255, 255, 255))
    # mày sắc mảnh + mắt vàng hẹp uy nghiêm
    opoly(d, [P(6,-5.0), P(15,-4.6), P(18,-3.2), P(12,-2.7), P(7,-3.4)], (248, 240, 212, 255), grow=0.35)
    ex, ey = P(13, -1.4)
    d.ellipse([(ex - 2.85) * SS, (ey - 2.0) * SS, (ex + 2.85) * SS, (ey + 2.0) * SS], fill=OUT)
    d.ellipse([(ex - 2.05) * SS, (ey - 1.35) * SS, (ex + 2.05) * SS, (ey + 1.35) * SS], fill=(255, 192, 64, 255))
    d.ellipse([(ex - .25) * SS, (ey - 1.15) * SS, (ex + 1.45) * SS, (ey + 1.15) * SS], fill=(8, 16, 24, 255))
    disc(d, ex - .95, ey - .65, .5, (255, 255, 255, 255))
    # lỗ mũi nhỏ trên mõm thon
    nx, ny = P(25.5, -1.4)
    d.ellipse([(nx - 1.0) * SS, (ny - .8) * SS, (nx + 1.0) * SS, (ny + .8) * SS], fill=OUT)
    # sừng gần mảnh ngắn phân nhánh (kiểu hươu)
    horn = [P(1, -6.5), P(-6, -10.5), P(-13, -13), P(-19, -13.8)]
    thick_line(d, horn, 3.1, 1.5, OUT); thick_line(d, horn, 1.85, 0.65, BONE)
    thick_line(d, [P(-8, -11.5), P(-11, -16.5), P(-15, -18.5)], 2.3, 1.1, OUT)
    thick_line(d, [P(-8, -11.5), P(-11, -16.5), P(-15, -18.5)], 1.35, 0.45, BONE)
    thick_line(d, [P(-16, -13.6), P(-19, -17.5)], 1.9, 1.0, OUT)
    thick_line(d, [P(-16, -13.6), P(-19, -17.5)], 1.1, 0.4, BONE)
    # râu rồng cong câu trước mõm (một vòng cuốn thanh lịch, ngọn cong ngược)
    wpts = [P(28, .5), P(33, -1.5 + sway * .3), P(38, -1 + sway * .6), P(40, 3 + sway), P(37, 7 + sway * 1.2)]
    thick_line(d, wpts, 2.3, 2.3, OUT); thick_line(d, wpts, 1.25, 0.45, (250, 240, 205, 255))
    # râu cằm 2 sợi mảnh bay ngược dọc hàm dưới
    s1 = [Pj(19, 8.2), Pj(13, 10.4), Pj(7, 11.0)]
    s1[1] = (s1[1][0], s1[1][1] + sway * .3); s1[2] = (s1[2][0], s1[2][1] + sway * .6)
    thick_line(d, s1, 1.9, 1.9, OUT); thick_line(d, s1, 1.05, 0.45, GOLD)
    s2 = [Pj(16, 8.6), Pj(11, 11.2), Pj(6, 12.0)]
    s2[1] = (s2[1][0], s2[1][1] + sway * .3); s2[2] = (s2[2][0], s2[2][1] + sway * .6)
    thick_line(d, s2, 1.8, 1.8, OUT); thick_line(d, s2, 0.95, 0.4, (250, 240, 205, 255))
    return img.resize((FW, FH), Image.NEAREST)

strip = Image.new('RGBA', (FW * N, FH), (0, 0, 0, 0))
sheet = Image.new('RGBA', (FW * N * 2, FH * 2), (32, 34, 48, 255))
for f in range(N):
    fr = frame(f)
    strip.paste(fr, (f * FW, 0))
    big = fr.resize((FW * 2, FH * 2), Image.NEAREST)
    sheet.paste(big, (f * FW * 2, 0), big)
    if f == 1:
        fr.resize((FW * 4, FH * 4), Image.NEAREST).save('/tmp/dragon_frame4.png')
sheet.save('/tmp/dragon_sheet4.png')
for f in range(N):
    fr = frame(f)
    strip.paste(fr, (f * FW, 0))
    if f == 3:
        fr.resize((FW * 4, FH * 4), Image.NEAREST).save('/tmp/dragon_frame4b.png')
strip.save('game/assets/fx/px_dragon.png')
print('px_dragon.png', strip.size)
