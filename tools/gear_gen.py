#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Vẽ lại toàn bộ icon vũ khí & giáp 16x16 theo phong cách thống nhất (viền đậm, chéo 45 độ).
Chạy: /tmp/v/bin/python tools/gear_gen.py"""
import math
from PIL import Image, ImageDraw

OUT = (26, 20, 30, 255)
def C(hexv): return tuple(int(hexv[i:i+2], 16) for i in (1, 3, 5)) + (255,)

def canvas():
    im = Image.new('RGBA', (16, 16), (0, 0, 0, 0))
    return im, ImageDraw.Draw(im, 'RGBA')

def disc(d, cx, cy, r, col, outline=True):
    if outline: d.ellipse([cx - r - .7, cy - r - .7, cx + r + .7, cy + r + .7], fill=OUT)
    d.ellipse([cx - r, cy - r, cx + r, cy + r], fill=col)

def seg(d, p1, p2, w, col, under=0):
    if under: _seg(d, p1, p2, w + under * 2, OUT)
    _seg(d, p1, p2, w, col)
def _seg(d, p1, p2, w, col):
    n = max(2, int(math.hypot(p2[0] - p1[0], p2[1] - p1[1]) * 2))
    for i in range(n + 1):
        k = i / n; x = p1[0] + (p2[0] - p1[0]) * k; y = p1[1] + (p2[1] - p1[1]) * k
        r = w / 2
        d.ellipse([x - r, y - r, x + r, y + r], fill=col)

def poly(d, pts, col, outline=True):
    d.polygon(pts, fill=col, outline=OUT if outline else None)

U = (0.7071, -0.7071); V = (0.7071, 0.7071); O = (3.2, 12.8)
def P(a, b=0.0): return (O[0] + U[0] * a + V[0] * b, O[1] + U[1] * a + V[1] * b)

def sword(d, blade, edge, guard, grip, gem=None, wide=1.0, blen=10.6, curve=0.0, flecks=(), crescent=False, dunk=False):
    def co(a):
        t = max(0.0, min(1.0, (a - 2.9) / blen))
        return curve * math.sin(math.pi * t * 0.92)
    seg(d, P(-0.3), P(2.4), 1.7, C(grip), under=0.9)
    disc(d, *P(-0.6), 1.1, C(guard))
    if crescent:
        pts = []
        for k in range(9):
            ang = math.radians(-118 + k * 22); pts.append(P(2.5 + math.cos(ang) * 2.5, math.sin(ang) * 2.5))
        for k in range(8, -1, -1):
            ang = math.radians(-118 + k * 22); pts.append(P(3.1 + math.cos(ang) * 1.7, math.sin(ang) * 1.7))
        poly(d, pts, C(guard))
    else:
        g = 2.0 * (1.25 if wide > 1.2 else 1.0)
        poly(d, [P(2.1, -g), P(2.9, -g), P(2.9, g), P(2.1, g)], C(guard))
    if gem:
        gx, gy = P(2.5, co(2.5) * 0.35)
        disc(d, gx, gy, 1.0, C(gem))
        d.ellipse([gx - .85, gy - 1.05, gx - .15, gy - .35], fill=C('#ffffff'))
    w = 1.5 * wide; a0 = 2.9; a1 = a0 + blen
    left = [P(a0 + (a1 - a0) * 0.8 * k / 6, -w + co(a0 + (a1 - a0) * 0.8 * k / 6)) for k in range(7)]
    right = [P(a1 - (a1 - a0) * 0.8 * k / 6, w + co(a1 - (a1 - a0) * 0.8 * k / 6)) for k in range(7)]
    poly(d, left + [P(a1, co(a1))] + right, C(blade))
    seg(d, P(6.2, w * 0.45 + co(6.2)), P(a1 - 1.7, w * 0.28 + co(a1 - 1.7)), 0.6, C(edge))
    if dunk:
        gx, gy = P(6.4, co(6.4))
        disc(d, gx, gy, 1.25, C('#f0e6cc'), outline=False)
        d.pieslice([gx - 1.25, gy - 1.25, gx + 1.25, gy + 1.25], -90, 90, fill=C('#33295e'))
        d.ellipse([gx - 1.25, gy - 1.25, gx + 1.25, gy + 1.25], outline=OUT, width=1)
    for a, b, col, r in flecks:
        fx, fy = P(a, b + co(a))
        d.ellipse([fx - r, fy - r, fx + r, fy + r], fill=C(col))

def lance(d, shaft, head, edge, tassel, big=1.0):
    seg(d, P(0.4), P(11.2), 1.7, C(shaft), under=0.9)
    seg(d, P(0.6, 0.45), P(2.4, 0.45), 1.2, C('#3a2a1c'))
    poly(d, [P(10.4, -1.05 * big), P(12.7, -0.6 * big), P(14.2, 0), P(12.7, 0.6 * big), P(10.4, 1.05 * big)], C(head))
    seg(d, P(10.9, 0), P(13.6, 0), 0.7, C(edge))
    for da in (-0.5, 0, 0.5):
        seg(d, P(10.3, da * 1.6), P(9.5, 1.5 + da * 2.2), 0.75, C(tassel))

def sai(d, steel, edge, guard, grip):
    seg(d, P(0.2), P(2.7), 1.9, C(grip), under=0.9)
    seg(d, P(2.8, -2.3), P(2.8, 2.3), 1.4, C(guard), under=0.6)
    seg(d, P(2.8), P(12.9), 1.5, C(steel), under=0.7)
    seg(d, P(3.3, -1.9), P(11.2, -1.9), 1.25, C(steel), under=0.6)
    seg(d, P(3.3, 1.9), P(11.2, 1.9), 1.25, C(steel), under=0.6)
    seg(d, P(9.5, -0.38), P(12.4, -0.38), 0.55, C(edge))

def axe(d, wood, head, edge, spike='#d8e2e8'):
    seg(d, P(0.8), P(12.4), 1.9, C(wood), under=0.9)
    pts = [P(9.8, -3.5), P(11.6, -3.4), P(13.3, -2.2), P(13.8, 0), P(13.3, 2.2), P(11.6, 3.4), P(9.8, 3.5), P(11.2, 1.2), P(11.5, 0), P(11.2, -1.2)]
    poly(d, pts, C(head))
    seg(d, P(13.2, -2.1), P(13.7, 0), 1.1, C(edge)); seg(d, P(13.7, 0), P(13.2, 2.1), 1.1, C(edge))
    poly(d, [P(10.9, -3.3), P(12.1, -3.3), P(11.5, -5.0)], C(spike))

def hammer(d, wood, head, band, crack, face='#d8e2e8', big=1.0):
    seg(d, P(0.7), P(11.9), 2.0, C(wood), under=0.9)
    hb = 2.35 * big
    poly(d, [P(10.3, -hb), P(13.4, -hb), P(13.4, hb), P(10.3, hb)], C(head))
    seg(d, P(13.25, -hb + .35), P(13.25, hb - .35), 1.2, C(face))
    seg(d, P(12.5, -hb + .3), P(12.5, hb - .3), 1.3, C(band))
    seg(d, P(11.3, -hb + .3), P(11.3, hb - .3), 1.3, C(band))
    seg(d, P(10.7, -1.1), P(11.2, -0.2), 0.9, C(crack))
    seg(d, P(12.0, 0.9), P(12.7, 1.6), 0.9, C(crack))
    poly(d, [P(10.9, -hb), P(12.2, -hb), P(11.55, -hb - 1.6)], C(band))

def wand(d, shaft, orb, ring, ears=None):
    seg(d, P(0.6), P(11.7), 1.7, C(shaft), under=0.9)
    ox, oy = P(12.6)
    d.arc([ox - 3.3, oy - 3.3, ox + 3.3, oy + 3.3], 198, 342, fill=C(ring), width=1)
    if ears:
        poly(d, [(ox - 2.2, oy - 1.9), (ox - 1.0, oy - 1.7), (ox - 2.3, oy - 3.9)], C(ears))
        poly(d, [(ox + 2.2, oy - 1.9), (ox + 1.0, oy - 1.7), (ox + 2.3, oy - 3.9)], C(ears))
    disc(d, ox, oy, 2.3, C(orb))
    d.ellipse([ox - 1.5, oy - 1.8, ox - .4, oy - .7], fill=C('#ffffff'))
    for sx, sy in ((ox - 3.2, oy - 3.0), (ox + 3.0, oy + 2.5)):
        d.rectangle([sx - 1.2, sy - .4, sx + 1.2, sy + .4], fill=C('#ffffff'))
        d.rectangle([sx - .4, sy - 1.2, sx + .4, sy + 1.2], fill=C('#ffffff'))

def stick(d, wood, knot):
    seg(d, P(1.1, -0.4), P(13.3, 0.5), 2.6, C(wood), under=1.1)
    seg(d, P(1.1, -0.4), P(13.3, 0.5), 0.85, C(knot))
    for a in (5.5, 9.3):
        disc(d, *P(a, 0.2), 0.8, C(knot), outline=False)

def fan(d, main, rib, edge, pin):
    piv = (2.4, 13.4)
    outer, inner = [], []
    for k in range(11):
        ang = math.radians(-97 + k * 8.8)
        outer.append((piv[0] + math.cos(ang) * 12.2, piv[1] + math.sin(ang) * 12.2))
        inner.append((piv[0] + math.cos(ang) * 3.2, piv[1] + math.sin(ang) * 3.2))
    poly(d, inner[::-1] + outer, C(main))
    for k in range(0, 11, 2):
        seg(d, piv, outer[k], 1.05, C(rib))
    for k in range(10):
        seg(d, outer[k], outer[k + 1], 1.2, C(edge))
    disc(d, *piv, 1.45, C(pin))
    mx, my = piv[0] + 6.6, piv[1] - 7.0
    poly(d, [(mx, my - 1.7), (mx + 1.5, my + .4), (mx, my + 1.8), (mx - 1.5, my + .4)], C(edge))

def gauntlet(d, gold, light, cuff, gem):
    poly(d, [(4.8, 4.6), (11.2, 4.6), (11.4, 8.2), (10.8, 10.8), (5.2, 10.8), (4.6, 8.2)], C(gold))
    poly(d, [(4.9, 4.7), (11.1, 4.7), (11.25, 6.5), (4.75, 6.5)], C(light))
    for x in (5.9, 7.5, 9.1, 10.6):
        disc(d, x, 5.6, 0.55, C('#eef4f8'), outline=False)
    seg(d, (6.9, 6.7), (6.9, 9.6), 0.95, C('#7a5e22'))
    seg(d, (9.1, 6.7), (9.1, 9.6), 0.95, C('#7a5e22'))
    disc(d, 11.2, 8.7, 1.5, C(gold))
    seg(d, (10.6, 7.9), (10.9, 9.3), 0.9, C('#7a5e22'))
    poly(d, [(5.0, 10.8), (11.0, 10.8), (11.8, 14.0), (4.2, 14.0)], C(cuff))
    seg(d, (5.1, 12.3), (10.9, 12.3), 1.1, C(light))
    disc(d, 8.0, 12.2, 1.1, C(gem))
    d.ellipse([7.45, 11.5, 7.95, 12.0], fill=C('#ffffff'))

def gem_shape(d, cx, cy, col, kind):
    if kind == 'disc':
        disc(d, cx, cy, 1.25, C(col))
        d.ellipse([cx - .9, cy - 1.1, cx - .2, cy - .4], fill=C('#ffffff'))
    elif kind == 'drop':
        poly(d, [(cx, cy - 2.1), (cx + 1.4, cy + .4), (cx + .8, cy + 1.7), (cx - .8, cy + 1.7), (cx - 1.4, cy + .4)], C(col))
    elif kind == 'diamond':
        poly(d, [(cx, cy - 2.0), (cx + 1.45, cy), (cx, cy + 2.0), (cx - 1.45, cy)], C(col))
        d.ellipse([cx - .7, cy - 1.3, cx - .1, cy - .6], fill=C('#ffffff'))
    elif kind == 'star':
        poly(d, [(cx, cy - 2.3), (cx + .8, cy - .8), (cx + 2.3, cy), (cx + .8, cy + .8), (cx, cy + 2.3), (cx - .8, cy + .8), (cx - 2.3, cy), (cx - .8, cy - .8)], C(col))
    elif kind == 'bolt':
        disc(d, cx, cy, 1.3, C(col))
        seg(d, (cx + .35, cy - 1.6), (cx - .6, cy + .15), 1.0, C('#33295e'))
        seg(d, (cx - .6, cy + .15), (cx + .45, cy + .15), 1.0, C('#33295e'))
        seg(d, (cx + .45, cy + .15), (cx - .35, cy + 1.7), 1.0, C('#33295e'))

def robe(d, main, dark, trim, gem, gkind='disc', tails=False, scales=False):
    if tails:
        for sx, tipx in ((4.4, 1.5), (11.6, 14.5)):
            poly(d, [(sx, 11.4), (sx + 1.3, 12.4), (tipx, 15.4)], C(trim))
            poly(d, [(tipx + (sx - tipx) * .55, 14.0), (tipx + (sx - tipx) * .78, 14.6), (tipx, 15.4)], C('#ffffff'))
    pts = [(5.2, 3.0), (10.8, 3.0), (13.0, 6.9), (10.9, 9.4), (11.7, 14.6), (8.0, 13.4), (4.3, 14.6), (5.1, 9.4), (3.0, 6.9)]
    poly(d, pts, C(main))
    poly(d, [(10.0, 3.6), (10.7, 3.6), (12.6, 6.9), (10.9, 9.3), (11.3, 14.1), (10.3, 14.1), (10.3, 9.7), (10.3, 3.6)], C(dark), outline=False)
    seg(d, (6.3, 3.6), (9.7, 3.6), 1.3, C(trim))
    seg(d, (8.0, 4.4), (8.0, 9.5), 1.05, C(dark))
    seg(d, (3.4, 6.6), (5.0, 8.8), 1.2, C(trim)); seg(d, (12.6, 6.6), (11.0, 8.8), 1.2, C(trim))
    seg(d, (5.2, 9.9), (10.8, 9.9), 1.45, C(trim), under=0.6)
    seg(d, (4.7, 13.9), (7.3, 13.0), 1.15, C(trim)); seg(d, (11.3, 13.9), (8.7, 13.0), 1.15, C(trim))
    if scales:
        for sx, sy in ((5.8, 11.7), (8.0, 12.3), (10.2, 11.7), (6.9, 13.4), (9.1, 13.4)):
            d.arc([sx - 1.5, sy - 1.3, sx + 1.5, sy + 1.3], 15, 165, fill=C(trim), width=1)
    if gkind == 'disc':
        disc(d, 8.0, 9.9, 1.0, C(gem))
        d.ellipse([7.4, 9.2, 7.85, 9.65], fill=C('#ffffff'))
    else: gem_shape(d, 8.0, 9.9, gem, gkind)

def plate(d, main, dark, trim, gem, gkind='diamond', bigpads=False):
    if bigpads:
        poly(d, [(2.2, 3.1), (5.9, 3.1), (5.7, 5.3), (2.4, 5.3)], C(dark))
        poly(d, [(10.1, 3.1), (13.8, 3.1), (13.6, 5.3), (10.3, 5.3)], C(dark))
    poly(d, [(3.6, 3.0), (12.4, 3.0), (11.6, 7.8), (10.6, 9.2), (11.0, 14.3), (5.0, 14.3), (5.4, 9.2), (4.4, 7.8)], C(main))
    seg(d, (4.3, 3.9), (11.7, 3.9), 1.5, C(dark))
    seg(d, (8.0, 4.6), (8.0, 13.9), 1.15, C(trim), under=0.55)
    seg(d, (5.2, 9.3), (10.8, 9.3), 1.5, C(dark))
    seg(d, (5.4, 11.5), (10.6, 11.5), 1.25, C(dark))
    seg(d, (5.6, 13.4), (7.5, 13.4), 1.15, C(trim)); seg(d, (8.5, 13.4), (10.4, 13.4), 1.15, C(trim))
    for x in (5.2, 6.6, 9.4, 10.8):
        disc(d, x, 3.9, .55, C(dark), outline=False)
    gem_shape(d, 8.0, 9.3, gem, gkind if gkind != 'disc' else 'disc')

def talisman(d):
    poly(d, [(5.0, 1.6), (11.0, 1.6), (11.0, 14.4), (5.0, 14.4)], C('#e8d8a8'))
    disc(d, 8.0, 3.2, 0.8, C('#8a6a3e'), outline=False)
    seg(d, (6.4, 5.2), (9.6, 5.2), 1.4, C('#a02a2a'))
    seg(d, (8.0, 5.2), (8.0, 7.4), 1.4, C('#a02a2a'))
    seg(d, (6.4, 7.4), (9.6, 7.4), 1.4, C('#a02a2a'))
    seg(d, (8.0, 7.4), (6.8, 9.6), 1.2, C('#33295e'))
    seg(d, (8.0, 7.4), (9.2, 9.6), 1.2, C('#33295e'))
    seg(d, (6.8, 9.6), (9.2, 9.6), 1.2, C('#33295e'))
    seg(d, (8.0, 9.6), (8.0, 11.8), 1.2, C('#a02a2a'))
    seg(d, (6.6, 11.8), (9.4, 11.8), 1.2, C('#a02a2a'))
    seg(d, (8.0, 11.8), (8.0, 13.4), 1.2, C('#a02a2a'))

W = {}
def reg(name, fn): W[name] = fn
reg('w_stick', lambda d: stick(d, '#a8763e', '#6a4a2c'))
reg('w_iron', lambda d: sword(d, '#8fa2b0', '#dfe9f0', '#8a6a3e', '#5e4630', gem='#cfd8de'))
reg('w_lance', lambda d: lance(d, '#7a5a34', '#9fb0bc', '#dfe9f0', '#d83a4a', big=1.15))
reg('w_ice', lambda d: sword(d, '#6fc3e8', '#ffffff', '#5cb8d8', '#2e5a74', gem='#bdf0ff', flecks=[(9, -.6, '#ffffff', 1.0), (6.5, .7, '#bdf0ff', .9)]))
reg('w_big', lambda d: sword(d, '#8a97a3', '#dfe9f0', '#4a4238', '#3a2e24', gem='#8a97a3', wide=1.55, blen=9.4))
reg('w_katana', lambda d: sword(d, '#e86a34', '#ffd9a0', '#5e4630', '#7a2e1e', gem='#ff5a3a', curve=1.7, flecks=[(10.5, .6, '#7a2e1e', .95)]))
reg('w_tengu', lambda d: sword(d, '#6d84ee', '#dfe8ff', '#c9a44a', '#3a3462', gem='#b48aff', flecks=[(8.2, 0, '#ffe95a', .9), (11.2, -.2, '#ffe95a', .9)]))
reg('w_sai', lambda d: sai(d, '#8496a8', '#dfe9f0', '#55636e', '#4a3a2c'))
reg('w_axe', lambda d: axe(d, '#7a5a34', '#c8543e', '#ffc49a'))
reg('w_lance2', lambda d: lance(d, '#2e4a66', '#8fd8f5', '#ffffff', '#7fd8ff', big=1.3))
reg('w_hammer', lambda d: hammer(d, '#5e4630', '#68737f', '#c9862e', '#ff8a3a'))
reg('w_wand', lambda d: wand(d, '#4a3049', '#9a5cf0', '#c9a44a'))
reg('w_dragon', lambda d: sword(d, '#e86a5a', '#ffe0b0', '#c9a44a', '#7a2e1e', gem='#ffb52e', flecks=[(12.2, 0, '#ffd76a', 1.15), (10.4, .6, '#ff8a3a', 1.0), (8.8, -.5, '#ffd76a', .9)]))
reg('w_moon', lambda d: sword(d, '#aebdd0', '#ffffff', '#c9a44a', '#2e3a5e', gem='#dfe9ff', curve=2.1, crescent=True))
reg('w_frost2', lambda d: sword(d, '#63bde4', '#ffffff', '#3f9ec9', '#24506e', gem='#e8fbff', flecks=[(8.4, 0, '#ffffff', 1.15), (11.2, .3, '#bdf0ff', .9)]))
reg('w_blood', lambda d: sword(d, '#9e2838', '#ff9a86', '#3a2a2e', '#5e1a24', gem='#ff4a5a', curve=1.8, flecks=[(9.8, .4, '#5e1622', 1.0), (7.6, -.5, '#ff6a5a', .9)]))
reg('w_thunder2', lambda d: sword(d, '#8a7af0', '#e8e4ff', '#c9a44a', '#33295e', gem='#ffe95a', flecks=[(7.2, -.2, '#ffffff', 1.05), (9.4, .35, '#ffe95a', 1.1), (11.6, -.2, '#ffffff', 1.05)]))
reg('w_mystic', lambda d: sword(d, '#e8e0c8', '#ffffff', '#a8763e', '#6a5a3a', dunk=True))
reg('w_flame2', lambda d: sword(d, '#f2763a', '#ffe2a8', '#7a4630', '#5e2a1a', gem='#ff8a2a', flecks=[(12.4, 0, '#ffd76a', 1.2), (11.0, .5, '#ff8a3a', 1.0)]))
reg('w_sam1', lambda d: sword(d, '#35a8dd', '#c8f2ff', '#c9a44a', '#1e4a6e', gem='#63e2ff', flecks=[(6.8, -.5, '#1e7fae', .95), (9.2, .5, '#1e7fae', .95), (11.4, -.3, '#63e2ff', .9)]))
reg('w_sam2', lambda d: sword(d, '#d8b45a', '#fff2c8', '#8a6a2e', '#4a3a1e', gem='#b48aff', blen=11.2, flecks=[(7.6, 0, '#63e2ff', 1.05), (10.0, .4, '#ffe95a', 1.05), (12.2, -.2, '#63e2ff', 1.0)]))
reg('w_sor1', lambda d: wand(d, '#5e2a3a', '#ff8a5a', '#ffd76a', ears='#ff6a8a'))
reg('w_sor2', lambda d: fan(d, '#3c2154', '#9a6ad4', '#ff8ac2', '#c9a44a'))
reg('w_mon1', lambda d: gauntlet(d, '#c9962e', '#e8bc52', '#9aa8b4', '#ff4a4a'))
reg('w_mon2', lambda d: hammer(d, '#6a4a2c', '#6e5a4a', '#e8b45a', '#ff6a3a', face='#e8d8b0', big=1.18))

reg('a_cloth', lambda d: talisman(d))
reg('a_wood', lambda d: robe(d, '#5e9e4a', '#3a6e2e', '#8a6a3e', '#b8ffb0'))
reg('a_ice', lambda d: robe(d, '#7fc4de', '#4a90b8', '#e8fbff', '#ffffff', gkind='diamond'))
reg('a_rock', lambda d: plate(d, '#7a7f8c', '#4e545e', '#aeb6c2', '#c8d4de'))
reg('a_fire', lambda d: robe(d, '#d85a34', '#9e3a22', '#ffb36a', '#ffd76a'))
reg('a_thunder', lambda d: robe(d, '#5e4a9e', '#3a2e6e', '#c9a44a', '#ffe95a', gkind='bolt'))
reg('a_star', lambda d: robe(d, '#2e3a6e', '#1e2650', '#c9a44a', '#e8f4ff', gkind='star'))
reg('a_bingh', lambda d: robe(d, '#a8ddef', '#6ab2d4', '#ffffff', '#bdf0ff', gkind='diamond'))
reg('a_blood', lambda d: robe(d, '#8e2434', '#5e1622', '#2e2a30', '#ff5a6a', gkind='drop'))
reg('a_robe', lambda d: robe(d, '#6e4a9e', '#4a2e6e', '#c9a44a', '#b48aff'))
reg('a_earth', lambda d: plate(d, '#8a6a45', '#5e4630', '#c9a44a', '#ffb36a'))
reg('a_sam', lambda d: robe(d, '#2f7fc4', '#1e5a8e', '#c9a44a', '#63e2ff', gkind='diamond', scales=True))
reg('a_sor', lambda d: robe(d, '#4a2a5e', '#2e1a3e', '#ff8ac2', '#ff9ac8', tails=True))
reg('a_mon', lambda d: plate(d, '#b87a24', '#7a4e14', '#f0d08a', '#ff5a4a', gkind='disc', bigpads=True))

names = list(W)
for n, fn in W.items():
    im, d = canvas(); fn(d); im.save(f'game/assets/item/{n}.png')

cols = 8
sheet = Image.new('RGBA', (cols * 72, ((len(names) + cols - 1) // cols) * 72), (36, 38, 52, 255))
for i, n in enumerate(names):
    im = Image.open(f'game/assets/item/{n}.png')
    big = im.resize((64, 64), Image.NEAREST)
    sheet.paste(big, ((i % cols) * 72 + 4, (i // cols) * 72 + 4), big)
sheet.save('/tmp/gear_new4.png')
print('icons:', len(names))
