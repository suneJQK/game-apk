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
    ]
    for fname, strip in jobs:
        strip.save(os.path.join(OUT, fname))
        print(fname, strip.size)


if __name__ == '__main__':
    main()
