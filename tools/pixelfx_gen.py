#!/usr/bin/env python3
"""PixelFX-style procedural pixel-art VFX generator (inspired by PixelFX Forge).

Generates transparent horizontal sprite strips (64x64 frames) into game/assets/fx/px_*.png,
registered in the engine FX map (entities.js) and MANIFEST (manifest.js).

Archetypes: burst (particles + shockwave ring + core flash), sword crescent slash,
ground spike eruption, flickering lightning. Deterministic seeds, limited palettes,
drawn at 2x supersample and downscaled NEAREST for chunky pixels.

Usage: python3 tools/pixelfx_gen.py [output_dir]   (default game/assets/fx)
"""
import math
import os
import random
import sys

import numpy as np
from PIL import Image, ImageDraw

OUT = sys.argv[1] if len(sys.argv) > 1 else 'game/assets/fx'
SS = 2                 # supersample factor (draw at 128, shrink to 64)
CELL = 64              # final frame size
S = CELL * SS          # 128 working canvas

PAL = {
    'punch':   [(255, 243, 192), (255, 211, 106), (255, 154, 58), (255, 106, 42), (138, 74, 26)],
    'fox':     [(255, 224, 244), (255, 154, 216), (192, 92, 255), (122, 47, 208), (58, 16, 96)],
    'sword':   [(232, 251, 255), (174, 242, 255), (92, 224, 255), (42, 159, 216), (20, 106, 154)],
    'ground':  [(232, 208, 168), (201, 160, 106), (138, 106, 74), (90, 70, 50), (58, 44, 30)],
    'thunder': [(255, 255, 255), (232, 244, 255), (143, 180, 255), (90, 125, 255), (42, 58, 154)],
    'star':    [(255, 250, 222), (255, 214, 110), (255, 170, 60), (255, 120, 40), (168, 84, 32)],
    'frost':   [(240, 252, 255), (190, 235, 255), (120, 200, 255), (60, 150, 230), (30, 92, 164)],
    'blood':   [(255, 214, 202), (255, 132, 128), (232, 52, 64), (172, 20, 36), (110, 10, 26)],
    'wave':    [(240, 252, 255), (170, 235, 255), (90, 200, 255), (40, 140, 220), (20, 82, 152)],
    'ember':   [(255, 240, 200), (255, 190, 90), (255, 120, 40), (230, 60, 20), (140, 30, 10)],
    'mist':    [(245, 230, 255), (210, 160, 255), (170, 100, 240), (120, 60, 190), (70, 30, 110)],
    'heal':    [(255, 255, 240), (215, 255, 190), (150, 240, 150), (75, 205, 115), (32, 135, 72)],
    'gold':    [(255, 248, 214), (255, 230, 150), (255, 200, 92), (238, 158, 52), (164, 102, 30)],
}


def tier(palette, u):
    """u: 0 = fresh (brightest) .. 1 = old (darkest)."""
    return palette[min(len(palette) - 1, max(0, int(u * len(palette))))]


def quantize(img, palette):
    a = np.array(img).astype(int)
    rgb, alpha = a[:, :, :3], a[:, :, 3]
    pal = np.array(palette)
    flat = rgb.reshape(-1, 3)
    idx = ((flat[:, None, :] - pal[None, :, :]) ** 2).sum(axis=2).argmin(axis=1)
    out = pal[idx].reshape(rgb.shape)
    return Image.fromarray(np.dstack([out, alpha]).astype(np.uint8), 'RGBA')


def finish(frames, palette):
    """Downscale SS -> CELL (NEAREST = chunky pixels), quantize, join into a strip."""
    small = [quantize(f.resize((CELL, CELL), Image.NEAREST), palette) for f in frames]
    strip = Image.new('RGBA', (CELL * len(small), CELL), (0, 0, 0, 0))
    for i, f in enumerate(small):
        strip.paste(f, (i * CELL, 0), f)
    return strip


def burst(name, palette, frames=8, seed=7, gravity=20.0, ring=True, nparts=95):
    rng = random.Random(seed)
    parts = [dict(a=rng.uniform(0, 6.283), v=rng.uniform(12, 56), t0=rng.uniform(0, .18),
                  dur=rng.uniform(.55, 1.05), sz=rng.uniform(2.4, 5.4)) for _ in range(nparts)]
    ringseed = [rng.random() for _ in range(120)]
    out = []
    for f in range(frames):
        t = f / (frames - 1)
        im = Image.new('RGBA', (S, S), (0, 0, 0, 0))
        dr = ImageDraw.Draw(im)
        cx = cy = S / 2
        if ring:
            R = (4 + 58 * (1 - (1 - t) ** 1.7)) * SS / 2
            al = int(150 + 100 * (1 - t))
            c = tier(palette, min(.75, t * 1.1 + .05))
            for i in range(120):
                if ringseed[i] < t * .55:
                    continue
                a = i / 120 * 6.283
                x, y = cx + math.cos(a) * R, cy + math.sin(a) * R * .94
                dr.rectangle([x - 2, y - 2, x + 2, y + 2], fill=(*c, al))
        if t < .55:
            r = (3 + 13 * (1 - t * 1.8)) * SS / 2
            dr.ellipse([cx - r, cy - r * .9, cx + r, cy + r * .9],
                       fill=(*palette[0], int(235 * (1 - t * 1.8))))
            dr.ellipse([cx - r * .55, cy - r * .5, cx + r * .55, cy + r * .5],
                       fill=(*palette[0], 255))
        for p in parts:
            u = (t - p['t0']) / p['dur']
            if u < 0 or u > 1:
                continue
            dist = p['v'] * (1 - (1 - u) ** 2) * SS / 2
            x = cx + math.cos(p['a']) * dist
            y = cy + math.sin(p['a']) * dist * .92 + gravity * u * u * SS / 2
            r = p['sz'] * (1 - u * .7) * SS / 2
            al = int(255 * (1 - u * .5) * min(1, u * 12 + .35))
            dr.ellipse([x - r, y - r, x + r, y + r], fill=(*tier(palette, u * .85), al))
        out.append(im)
    return finish(out, palette)


def slash(name, palette, frames=8, seed=11):
    rng = random.Random(seed)
    sparks = [dict(a=rng.uniform(-1.2, 1.2), v=rng.uniform(20, 52), t0=rng.uniform(0, .3),
                   dur=rng.uniform(.4, .8)) for _ in range(16)]
    out = []
    for f in range(frames):
        t = f / (frames - 1)
        im = Image.new('RGBA', (S, S), (0, 0, 0, 0))
        dr = ImageDraw.Draw(im)
        cx, cy = S * .44, S * .5
        sweep = -1.30 + 2.60 * (1 - (1 - min(1, t * 1.35)) ** 2)
        fade = 1 - max(0, t - .7) / .3 * .5
        for R0, off, wdt in ((44, 0.0, 10), (58, -.38, 6)):
            for k in range(30):
                th = -1.30 + 2.60 * k / 29 + off
                if th > sweep:
                    continue
                u = min(1, (sweep - th) * .95)
                r = (R0 + 3 * math.sin(k * 1.7)) * SS / 2
                x1 = cx + math.cos(th) * r; y1 = cy + math.sin(th) * r
                x2 = cx + math.cos(th + .10) * (r + 2); y2 = cy + math.sin(th + .10) * (r + 2)
                al = int(255 * (1 - u * .32) * fade)
                dr.line([x1, y1, x2, y2], fill=(*palette[2], int(al * .35)), width=int(wdt * SS / 2 * 2.2))
                dr.line([x1, y1, x2, y2], fill=(*tier(palette, u * .6), al), width=int(wdt * SS / 2))
        for p in sparks:
            u = (t - p['t0']) / p['dur']
            if u < 0 or u > 1:
                continue
            dist = p['v'] * (1 - (1 - u) ** 2) * SS / 2
            x = cx + math.cos(p['a']) * 18 * SS / 2 + math.cos(p['a']) * dist
            y = cy + math.sin(p['a']) * 18 * SS / 2 + math.sin(p['a']) * dist
            al = int(230 * (1 - u) * fade)
            dr.rectangle([x - 3, y - 2, x + 3, y + 2], fill=(*tier(palette, u * .8), al))
        out.append(im)
    return finish(out, palette)


def smooth(a, b, x):
    t = max(0.0, min(1.0, (x - a) / (b - a)))
    return t * t * (3 - 2 * t)


def ground(name, palette, frames=10, seed=23):
    rng = random.Random(seed)
    spikes = []
    for i in range(10):
        ang = i / 10 * 6.283 + rng.uniform(-.16, .16)
        spikes.append(dict(ang=ang, bx=S / 2 + math.cos(ang) * 52 * SS / 2,
                           by=S * .58 + math.sin(ang) * 27 * SS / 2,
                           h=rng.uniform(14, 44) * SS / 2, wf=rng.uniform(.85, 1.5),
                           jit=[rng.uniform(-1.6, 1.6) for _ in range(9)],
                           dly=.04 + (ang % 6.283) / 6.283 * .30))
    crack = []
    for i in range(28):
        a = i / 28 * 6.283
        crack.append((S / 2 + math.cos(a) * (34 + rng.uniform(-5, 7)) * SS / 2,
                      S * .58 + math.sin(a) * (19 + rng.uniform(-3, 4)) * SS / 2))
    dust = [dict(a=rng.uniform(0, 6.283), v=rng.uniform(8, 30), t0=rng.uniform(0, .25),
                 dur=rng.uniform(.5, .9), sz=rng.uniform(3, 7)) for _ in range(30)]
    out = []
    for f in range(frames):
        t = f / (frames - 1)
        im = Image.new('RGBA', (S, S), (0, 0, 0, 0))
        dr = ImageDraw.Draw(im)
        # cracks spread outward
        n = max(2, int(len(crack) * min(1, t * 2.2)))
        pts = crack[:n] + [crack[0]]
        dr.line(pts, fill=(*palette[3], int(210 * (1 - t * .3))), width=int(2.5 * SS / 2), joint='curve')
        # dust puff (early)
        if t < .5:
            dr.ellipse([S / 2 - 20 * SS / 2, S * .58 - 10 * SS / 2, S / 2 + 20 * SS / 2, S * .58 + 8 * SS / 2],
                       fill=(*palette[1], int(90 * (1 - t * 2))))
        # spikes grow, hold, crumble
        for sp in spikes:
            u = t - sp['dly']
            if u <= 0:
                continue
            grow = smooth(0, .22, u)
            crumble = 1 - smooth(.62, 1, u) * .78
            h = sp['h'] * grow * crumble
            if h < 3:
                continue
            levels = max(1, int(h // (5 * SS / 2)) + 1)
            for lv in range(levels):
                frac = lv / max(1, levels - 1) if levels > 1 else 0
                wdt = (1 - frac * .82) * 8 * sp['wf'] * SS / 2
                jx = sp['jit'][lv % len(sp['jit'])] * SS / 2
                y1 = sp['by'] - lv * 5 * SS / 2
                c = palette[3] if lv == levels - 1 else tier(palette, .85 - frac * .4)
                dr.rectangle([sp['bx'] + jx - wdt, y1 - 5 * SS / 2, sp['bx'] + jx + wdt, y1], fill=(*c, 255))
            dr.rectangle([sp['bx'] - 9 * SS / 2, sp['by'] - 3 * SS / 2, sp['bx'] - 3 * SS / 2, sp['by']], fill=(*palette[3], 255))
            dr.rectangle([sp['bx'] + 4 * SS / 2, sp['by'] - 2 * SS / 2, sp['bx'] + 9 * SS / 2, sp['by']], fill=(*palette[2], 255))
        # dust particles drift up/out
        for p in dust:
            u = (t - p['t0']) / p['dur']
            if u < 0 or u > 1:
                continue
            dist = p['v'] * (1 - (1 - u) ** 2) * SS / 2
            x = S / 2 + math.cos(p['a']) * dist
            y = S * .58 + math.sin(p['a']) * dist * .6 - u * 16 * SS / 2
            r = p['sz'] * (1 + u) * SS / 2
            dr.ellipse([x - r, y - r * .7, x + r, y + r * .7],
                       fill=(*palette[2], int(155 * (1 - u * .8))))
        out.append(im)
    return finish(out, palette)


def thunder(name, palette, frames=8, seed=31):
    out = []
    for f in range(frames):
        t = f / (frames - 1)
        rng = random.Random(seed * 100 + f)
        im = Image.new('RGBA', (S, S), (0, 0, 0, 0))
        dr = ImageDraw.Draw(im)
        fade = 1 - max(0, t - .7) / .3 * .7
        impacts = []
        for b in range(2):
            x = rng.uniform(22, S - 22)
            pts = [(x, 2)]
            while pts[-1][1] < S * .82:
                x += rng.uniform(-10, 8)
                pts.append((x, pts[-1][1] + rng.uniform(9, 16)))
            impacts.append(pts[-1])
            dr.line(pts, fill=(*palette[2], int(80 * fade)), width=int(6 * SS / 2), joint='curve')
            dr.line(pts, fill=(*palette[0 if f % 2 else 1], int(255 * fade)), width=int(3 * SS / 2), joint='curve')
            # branch
            mid = pts[len(pts) // 2]
            bx, by = mid
            bpts = [mid]
            for _ in range(3):
                bx += rng.uniform(-11, 11); by += rng.uniform(5, 11)
                bpts.append((bx, by))
            dr.line(bpts, fill=(*palette[1], int(200 * fade)), width=int(2 * SS / 2), joint='curve')
        # impact flash + sparks
        for (ix, iy) in impacts:
            r = (3 + 7 * (1 - t)) * SS / 2
            dr.ellipse([ix - r, iy - r * .7, ix + r, iy + r * .7], fill=(*palette[0], int(255 * (1 - t * .8) * fade)))
            for _ in range(8):
                a = rng.uniform(0, 6.283); v = rng.uniform(8, 26) * SS / 2
                x = ix + math.cos(a) * v; y = iy + math.sin(a) * v * .8 + v * .35
                dr.rectangle([x - 2, y - 2, x + 2, y + 2],
                             fill=(*tier(palette, rng.uniform(0, .4)), int(230 * fade)))
        out.append(im)
    return finish(out, palette)


def nova(name, palette, frames=9, seed=107):
    """Đa vòng chấn động lan ra + gai lửa + lõi sáng chớp nhanh."""
    rng = random.Random(seed)
    shards = [dict(a=i / 14 * 6.283 + rng.uniform(-.1, .1), ln=rng.uniform(16, 28), t0=rng.uniform(0, .12)) for i in range(14)]
    parts = [dict(a=rng.uniform(0, 6.283), v=rng.uniform(22, 58), t0=rng.uniform(0, .2),
                  dur=rng.uniform(.5, 1.0), sz=rng.uniform(2.0, 4.2)) for _ in range(70)]
    out = []
    for f in range(frames):
        t = f / (frames - 1)
        im = Image.new('RGBA', (S, S), (0, 0, 0, 0))
        dr = ImageDraw.Draw(im)
        cx = cy = S / 2
        if t < .45:
            r = (17 - 15 * (t / .45)) * SS / 2
            dr.ellipse([cx - r, cy - r * .9, cx + r, cy + r * .9], fill=(*palette[0], int(255 * (1 - t / .45))))
            r2 = r * .55
            dr.ellipse([cx - r2, cy - r2 * .9, cx + r2, cy + r2 * .9], fill=(*palette[0], 255))
        for ri, (dl, rmax) in enumerate([(0.0, 30), (.13, 46), (.26, 60)]):
            u = (t - dl) / max(.01, 1 - dl)
            if u < 0 or u > 1:
                continue
            R = (4 + (rmax - 4) * (1 - (1 - u) ** 2)) * SS / 2
            al = int(235 * (1 - u) + 15)
            col = tier(palette, min(.8, ri * .22 + u * .45))
            for i in range(90):
                if (i * 7 + ri * 3) % 11 < u * 6:
                    continue
                a = i / 90 * 6.283
                x, y = cx + math.cos(a) * R, cy + math.sin(a) * R * .92
                dr.rectangle([x - 2, y - 2, x + 2, y + 2], fill=(*col, al))
        for sh in shards:
            u = (t - sh['t0']) / .42
            if u < 0 or u > 1:
                continue
            d0, d1 = 10 * SS / 2, (12 + sh['ln'] * (1 - u * .55)) * SS / 2
            x1, y1 = cx + math.cos(sh['a']) * d0, cy + math.sin(sh['a']) * d0 * .92
            x2, y2 = cx + math.cos(sh['a']) * d1, cy + math.sin(sh['a']) * d1 * .92
            dr.line([x1, y1, x2, y2], fill=(*tier(palette, u * .7), int(255 * (1 - u))), width=int(3 * SS / 2))
        for pt in parts:
            u = (t - pt['t0']) / pt['dur']
            if u < 0 or u > 1:
                continue
            dist = pt['v'] * (1 - (1 - u) ** 2) * SS / 2
            x = cx + math.cos(pt['a']) * dist
            y = cy + math.sin(pt['a']) * dist * .92 + 14 * u * u * SS / 2
            r = pt['sz'] * (1 - u * .7) * SS / 2
            al = int(255 * (1 - u * .5) * min(1, u * 12 + .3))
            dr.ellipse([x - r, y - r, x + r, y + r], fill=(*tier(palette, u * .85), al))
        out.append(im)
    return finish(out, palette)


def vortex(name, palette, frames=10, seed=113):
    """Lốc xoáy kiếm khí: vòng cung xoay cuốn lên cao."""
    rng = random.Random(seed)
    motes = [dict(a=rng.uniform(0, 6.283), h=rng.uniform(-1, 1), r=rng.uniform(6, 20)) for _ in range(30)]
    out = []
    for f in range(frames):
        t = f / (frames - 1)
        im = Image.new('RGBA', (S, S), (0, 0, 0, 0))
        dr = ImageDraw.Draw(im)
        cx, cy = S / 2, S * .56
        fade = 1 - max(0, t - .72) / .28 * .8
        rot = t * 6.283 * 1.6
        for ring in range(3):
            R0 = (12 + ring * 10) * SS / 2
            phase = rot * (1 + ring * .35) + ring * 1.1
            pts = []
            for i in range(30):
                u = i / 29
                a = phase + u * 4.6
                rr = R0 * (0.82 + 0.34 * u)
                pts.append((cx + math.cos(a) * rr, cy + math.sin(a) * rr * .78 - u * ring * 3.5 * SS / 2))
            for wdt, tieru, alf in [(7, .55, .3), (4.5, .3, .65), (2.4, .05, .95)]:
                dr.line(pts, fill=(*tier(palette, min(.85, ring * .22 + tieru)), int(255 * alf * fade)), width=int(wdt * SS / 2), joint='curve')
        for j, mo in enumerate(motes):
            yy = cy + mo['h'] * 20 * SS / 2 + ((j * 13 + f * 7) % 17 - 8) * SS / 2
            a = rot * 2 + mo['a'] + yy * .045
            x = cx + math.cos(a) * mo['r'] * SS / 2
            dr.ellipse([x - 3, yy - 3, x + 3, yy + 3], fill=(*tier(palette, .25), int(230 * fade)))
        out.append(im)
    return finish(out, palette)


def _rotp(pt, c, a):
    x, y = pt[0] - c[0], pt[1] - c[1]
    return (c[0] + x * math.cos(a) - y * math.sin(a), c[1] + x * math.sin(a) + y * math.cos(a))


def lotus(name, palette, frames=10, seed=151):
    """Hồ liên nở: cánh sen tỏa vòng (góc nhìn hơi từ trên), mở dần, tâm rực lửa."""
    rng = random.Random(seed)
    outer = [(i / 8 * 6.283 + rng.uniform(-.06, .06), rng.uniform(.88, 1.12)) for i in range(8)]
    inner = [(i / 5 * 6.283 + .45 + rng.uniform(-.08, .08), rng.uniform(.85, 1.1)) for i in range(5)]
    sparks = [(rng.uniform(16, 30), rng.uniform(0, 6.283), rng.uniform(.15, .85)) for _ in range(14)]
    out = []
    for f in range(frames):
        t = f / (frames - 1)
        grow = 1 - (1 - t) ** 2.2
        fade = 1 - max(0, t - .78) / .22 * .75
        im = Image.new('RGBA', (S, S), (0, 0, 0, 0))
        dr = ImageDraw.Draw(im)
        cx, cy = S / 2, S * .58
        rot = t * .9
        for ring, (dl, rmax) in enumerate([(0., 40), (.12, 56)]):
            u = (t - dl) / max(.01, 1 - dl)
            if 0 <= u <= 1:
                R = (6 + (rmax - 6) * (1 - (1 - u) ** 2)) * SS / 2
                for i in range(70):
                    if (i * 5 + ring * 2) % 9 < u * 5:
                        continue
                    a = i / 70 * 6.283
                    x, y = cx + math.cos(a) * R, cy + math.sin(a) * R * .42
                    dr.rectangle([x - 2, y - 2, x + 2, y + 2], fill=(*tier(palette, min(.75, ring * .25 + u * .4)), int(200 * (1 - u) * fade)))
        def petal(a0, L, Wd, tieru):
            def pt(rad, off):
                return (cx + math.cos(a0) * rad - math.sin(a0) * off,
                        cy + (math.sin(a0) * rad + math.cos(a0) * off) * .62)
            pts = [pt(0, -Wd * .25), pt(L * .4, -Wd), pt(L, 0), pt(L * .4, Wd), pt(0, Wd * .25)]
            dr.polygon(pts, fill=(*tier(palette, min(.92, tieru + .32)), int(225 * fade)))
            ip = [pt(L * .1, -Wd * .16), pt(L * .42, -Wd * .64), pt(L * .88, 0), pt(L * .42, Wd * .64), pt(L * .1, Wd * .16)]
            dr.polygon(ip, fill=(*tier(palette, tieru), int(245 * fade)))
            dr.line([pt(3 * SS / 2, 0), pt(L * .8, 0)], fill=(*palette[0], int(190 * fade)), width=int(2 * SS / 2))
        for a0, sc0 in outer:
            petal(rot + a0, (9 + 30 * grow) * sc0 * SS / 2, (4.5 + 6 * grow) * SS / 2, .45)
        for a0, sc0 in inner:
            petal(rot * 1.4 + a0, (7 + 19 * grow) * sc0 * SS / 2, (3.5 + 4.5 * grow) * SS / 2, .18)
        # tâm hoa + lưỡi lửa
        cr = (5 + 4 * math.sin(min(1, t * 1.4) * math.pi / 2)) * SS / 2
        dr.ellipse([cx - cr, cy - cr * .7, cx + cr, cy + cr * .7], fill=(*palette[0], int(255 * fade)))
        if t > .3:
            fl = (6 + 16 * t) * SS / 2
            for da in (-.4, 0, .4):
                tip = (cx + math.sin(da) * fl * .8, cy - math.cos(da) * fl)
                dr.polygon([(cx - 4 * SS / 2, cy), (cx + 4 * SS / 2, cy), tip], fill=(*tier(palette, .08), int(220 * fade)))
        for r0, a0, dl in sparks:
            if t < dl or t > dl + .5:
                continue
            u = (t - dl) / .5
            rr = (r0 + u * 20) * SS / 2; a = a0 + rot + u * .6
            x, y = cx + math.cos(a) * rr, cy + math.sin(a) * rr * .62 - u * 8 * SS / 2
            sz = (3.2 - 1.8 * u) * SS / 2
            col = (*tier(palette, .12), int(235 * (1 - u) * fade))
            dr.rectangle([x - sz, y - 1.2, x + sz, y + 1.2], fill=col)
            dr.rectangle([x - 1.2, y - sz, x + 1.2, y + sz], fill=col)
        out.append(im)
    return finish(out, palette)


def palm(name, palette, frames=9, seed=163):
    """Bàn tay kim cang giáng xuống: lao nhanh, chạm đất chấn động rồi ổn định."""
    rng = random.Random(seed)
    fingers = [(-.72, 24), (-.36, 32), (0., 36), (.36, 31), (.72, 23)]
    out = []
    for f in range(frames):
        t = f / (frames - 1)
        if t < .5:
            sc = .3 + .85 * ((t / .5) ** 1.4)
        elif t < .65:
            sc = 1.15 + .05 * math.sin((t - .5) / .15 * math.pi)
        else:
            sc = 1.13 - .04 * ((t - .65) / .35)
        fade = 1 - max(0, t - .82) / .18 * .55
        rot = (1 - t) * -.1
        im = Image.new('RGBA', (S, S), (0, 0, 0, 0))
        dr = ImageDraw.Draw(im)
        cx, cy = S / 2, S * .44
        def L2(px, py):
            q = (cx + px * sc, cy + py * sc)
            return _rotp(q, (cx, cy), rot)
        gy = cy + 44 * sc
        if t < .5:
            for dx in (-26, 0, 26):
                dr.line([(cx + dx * sc, cy - 58 * sc), (cx + dx * sc, cy - 26 * sc)], fill=(*tier(palette, .25), int(120 * max(0, 1 - t * 1.7))), width=int(3 * SS / 2))
        if t >= .5:
            u = (t - .5) / .5
            R = (10 + 46 * u) * sc
            dr.ellipse([cx - R, gy - R * .3, cx + R, gy + R * .3], outline=(*tier(palette, .35 + u * .3), int(230 * (1 - u * .6) * fade)), width=int(3.5 * SS / 2))
            R2 = (6 + 30 * u) * sc
            dr.ellipse([cx - R2, gy - R2 * .3, cx + R2, gy + R2 * .3], outline=(*tier(palette, .18), int(200 * (1 - u * .5) * fade)), width=int(2.5 * SS / 2))
            for k in range(5):
                a = -2.4 + k * 1.2 + rng.uniform(-.05, .05)
                ln = (12 + 30 * u) * sc * (1 - (k % 2) * .25)
                dr.line([(cx, gy), (cx + math.cos(a) * ln, gy + math.sin(a) * ln * .32)], fill=(*tier(palette, .78), int(215 * (1 - u * .45) * fade)), width=int(2.5 * SS / 2))
        # cổ tay nối lên trên khung hình
        dr.polygon([L2(-17, -72), L2(17, -72), L2(21, -20), L2(-21, -20)], fill=(*tier(palette, .52), int(255 * fade)))
        dr.line([L2(-6, -66), L2(-9, -24)], fill=(*tier(palette, .3), int(200 * fade)), width=int(3 * sc))
        # ngón tay chìa xuống, đầu ngón tròn to
        for ang, ln in fingers:
            bx, by = math.sin(ang) * 20, 8 + math.cos(ang) * 6
            tipx, tipy = bx + math.sin(ang) * 1.35 * ln * .5, by + math.cos(ang) * ln
            dr.line([L2(bx, by), L2(tipx, tipy)], fill=(*tier(palette, .9), int(255 * fade)), width=int(15 * sc))
            dr.line([L2(bx, by), L2(tipx, tipy)], fill=(*tier(palette, .28), int(255 * fade)), width=int(11 * sc))
            kx, ky = bx + (tipx - bx) * .68, by + (tipy - by) * .68
            dr.line([L2(kx - 4, ky - 3), L2(kx + 4, ky - 3)], fill=(*tier(palette, .55), int(220 * fade)), width=int(3 * sc))
            ex, ey = L2(tipx, tipy)
            dr.ellipse([ex - 5.5 * sc, ey - 5.5 * sc, ex + 5.5 * sc, ey + 5.5 * sc], fill=(*tier(palette, .15), int(255 * fade)))
        # ngón cái
        dr.line([L2(20, -4), L2(37, 15)], fill=(*tier(palette, .9), int(255 * fade)), width=int(14 * sc))
        dr.line([L2(20, -4), L2(37, 15)], fill=(*tier(palette, .3), int(255 * fade)), width=int(10 * sc))
        ex, ey = L2(37, 15)
        dr.ellipse([ex - 5 * sc, ey - 5 * sc, ex + 5 * sc, ey + 5 * sc], fill=(*tier(palette, .15), int(255 * fade)))
        # lòng bàn tay khối chữ nhật bo góc
        dr.polygon([L2(-27, -24), L2(27, -24), L2(31, 2), L2(25, 16), L2(-25, 16), L2(-31, 2)], fill=(*tier(palette, .32), int(255 * fade)))
        dr.polygon([L2(-19, -17), L2(19, -17), L2(21, 1), L2(-21, 1)], fill=(*tier(palette, .12), int(255 * fade)))
        for dx, dy in ((-14, -13), (-8, -15), (-16, -8)):
            dr.line([L2(dx, dy), L2(dx + 5, dy - 1)], fill=(*palette[0], int(200 * fade)), width=int(2.5 * sc))
        dr.line([L2(-16, 6), L2(0, 10), L2(15, 5)], fill=(*tier(palette, .58), int(220 * fade)), width=int(2.5 * sc))
        dr.line([L2(-11, -3), L2(3, 0), L2(13, -3)], fill=(*tier(palette, .58), int(200 * fade)), width=int(2.5 * sc))
        out.append(im)
    return finish(out, palette)


def streak(name, palette, frames=8, seed=167):
    """Vệt kiếm/sao rơi thẳng từ trên xuống, chạm đất tóe lửa ở cuối."""
    rng = random.Random(seed)
    sparks = [(rng.uniform(-16, 16), rng.uniform(0, .45)) for _ in range(10)]
    out = []
    for f in range(frames):
        t = f / (frames - 1)
        im = Image.new('RGBA', (S, S), (0, 0, 0, 0))
        dr = ImageDraw.Draw(im)
        cx = S / 2
        if t < .72:
            u = t / .72
            hy = (-24 + 132 * (u ** 1.55)) * SS / 2
            tail = hy - (66 - 14 * u) * SS / 2
            fade = 1 - t * .25
        else:
            u = (t - .72) / .28
            hy = 108 * SS / 2
            tail = hy - 40 * SS / 2 * (1 - u)
            fade = 1 - u * .75
        wy = hy - 10 * SS / 2
        for wdt, tieru, alf in [(19, .62, .5), (12, .32, .72), (6, .06, 1.)]:
            w = wdt * SS / 2
            dr.polygon([(cx - w / 2, wy), (cx, tail), (cx + w / 2, wy), (cx, hy + 3 * SS / 2)], fill=(*tier(palette, tieru), int(255 * alf * fade)))
        r = (6.5 - 2 * t) * SS / 2
        dr.ellipse([cx - r, hy - r, cx + r, hy + r], fill=(*palette[0], int(255 * fade)))
        for ox, dl in sparks:
            if t < dl or t > dl + .5:
                continue
            u = (t - dl) / .5
            yy = hy - u * 34 * SS / 2; xx = cx + ox * SS / 2 * (1 + u)
            rr = (2.6 - 1.7 * u) * SS / 2
            dr.ellipse([xx - rr, yy - rr, xx + rr, yy + rr], fill=(*tier(palette, .3 + u * .4), int(230 * (1 - u) * fade)))
        if t >= .6:
            u = (t - .6) / .4
            gy = 104 * SS / 2
            for sgn in (-1, 1):
                dr.line([(cx, gy), (cx + sgn * (10 + 26 * u) * SS / 2, (104 - 15 * u) * SS / 2)], fill=(*tier(palette, .5), int(220 * (1 - u * .4) * fade)), width=int(3 * SS / 2))
            rw = (8 + 22 * u) * SS / 2
            dr.ellipse([cx - rw, gy - 3 * SS / 2, cx + rw, gy + 5 * SS / 2], fill=(*tier(palette, .68), int(170 * (1 - u * .5) * fade)))
        out.append(im)
    return finish(out, palette)


def main():
    os.makedirs(OUT, exist_ok=True)
    jobs = [
        ('px_punch.png', burst('punch', PAL['punch'], seed=7, gravity=22)),
        ('px_fox.png', burst('fox', PAL['fox'], seed=13, gravity=-30, nparts=110)),
        ('px_sword.png', slash('sword', PAL['sword'], seed=11)),
        ('px_ground.png', ground('ground', PAL['ground'], seed=23)),
        ('px_thunder.png', thunder('thunder', PAL['thunder'], seed=31)),
        ('px_star.png', burst('star', PAL['star'], seed=41, gravity=34)),
        ('px_frost.png', burst('frost', PAL['frost'], seed=53, gravity=26)),
        ('px_blood.png', burst('blood', PAL['blood'], seed=67, gravity=30)),
        ('px_wave.png', slash('wave', PAL['wave'], seed=71)),
        ('px_ember.png', burst('ember', PAL['ember'], seed=83, gravity=-18)),
        ('px_mist.png', burst('mist', PAL['mist'], seed=97, gravity=-35, nparts=105)),
        ('px_heal.png', burst('heal', PAL['heal'], seed=103, gravity=-42, nparts=80)),
        ('px_nova.png', nova('nova', PAL['ember'], seed=107)),
        ('px_novaice.png', nova('nova', PAL['frost'], seed=109)),
        ('px_vortex.png', vortex('vortex', PAL['sword'], seed=113)),
        ('px_lotus.png', lotus('lotus', PAL['fox'], frames=10, seed=151)),
        ('px_huolian.png', lotus('lotus', PAL['ember'], frames=10, seed=157)),
        ('px_palm.png', palm('palm', PAL['gold'], frames=9, seed=163)),
        ('px_streak.png', streak('streak', PAL['sword'], frames=8, seed=167)),
        ('px_starstreak.png', streak('streak', PAL['star'], frames=8, seed=173)),
        ('px_foxfire.png', burst('foxfire', PAL['fox'], seed=179, gravity=-14, nparts=90)),
        ('px_goldburst.png', burst('goldburst', PAL['gold'], seed=181, gravity=26, nparts=85)),
    ]
    for fname, strip in jobs:
        strip.save(os.path.join(OUT, fname))
        print(fname, strip.size)


if __name__ == '__main__':
    main()
