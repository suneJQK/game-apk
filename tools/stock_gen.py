#!/usr/bin/env python3
"""Procedural pixel-art for livestock + farm products.

Outputs:
- game/assets/animal/cow.png, sheep.png   32x16 side-view 2-frame strips (like chicken)
- game/assets/item/egg.png, milk.png, wool.png, beast_orb.png   32x32 icons

Usage: python3 tools/stock_gen.py [assets_dir]  (default game/assets)
"""
import os
import sys

from PIL import Image, ImageDraw

ASSETS = sys.argv[1] if len(sys.argv) > 1 else 'game/assets'


def E(dr, SS, a, b, c, d, fill=None):
    dr.ellipse([a * SS, b * SS, c * SS, d * SS], fill=fill)


def R(dr, SS, a, b, c, d, fill=None):
    dr.rectangle([a * SS, b * SS, c * SS, d * SS], fill=fill)


def cow_frame(phase):
    SS = 5
    im = Image.new('RGBA', (16 * SS, 16 * SS), (0, 0, 0, 0))
    dr = ImageDraw.Draw(im)
    white = (242, 240, 232)
    patch = (148, 98, 62)
    dark = (70, 52, 40)
    pink = (232, 168, 160)
    # tail
    dr.line([(2.2 * SS, 8 * SS), (1.2 * SS, 12 * SS)], fill=patch, width=max(1, int(SS * .5)))
    E(dr, SS, .6, 11.4, 1.9, 13.4, fill=dark)
    # legs (alternate offsets per phase)
    off = [0, 1, 0, 1] if phase == 0 else [1, 0, 1, 0]
    for lx, o in zip((3.2, 5.2, 9.6, 11.6), off):
        R(dr, SS, lx, 11 + o * .9, lx + 1.1, 15.6, fill=white)
        R(dr, SS, lx, 14.8, lx + 1.1, 15.6, fill=dark)
    # body
    E(dr, SS, 1.8, 5.6, 13.2, 12.4, fill=white)
    E(dr, SS, 3.4, 6.8, 7.2, 10.4, fill=patch)
    E(dr, SS, 8.6, 8.6, 12, 11.4, fill=patch)
    # neck + head (right side)
    R(dr, SS, 11.6, 5, 13.4, 10.5, fill=white)
    E(dr, SS, 12.2, 3.8, 16.4, 9.4, fill=white)
    R(dr, SS, 14.2, 7.6, 16.4, 10.6, fill=pink)       # muzzle
    E(dr, SS, 13.6, 5.4, 14.4, 6.2, fill=dark)        # nostril hint / eye base
    E(dr, SS, 14.6, 5.2, 15.4, 6.2, fill=dark)        # eye
    E(dr, SS, 11.8, 4.6, 13.4, 6, fill=pink)          # ear
    dr.polygon([(12.6 * SS, 4.2 * SS), (13.4 * SS, 2.4 * SS), (14.2 * SS, 4.4 * SS)], fill=(214, 196, 150))  # horn
    return im.resize((16, 16), Image.NEAREST)


def sheep_frame(phase):
    SS = 5
    im = Image.new('RGBA', (16 * SS, 16 * SS), (0, 0, 0, 0))
    dr = ImageDraw.Draw(im)
    wool = (238, 232, 216)
    wool_d = (206, 196, 172)
    dark = (66, 58, 52)
    # legs
    off = [0, 1, 0, 1] if phase == 0 else [1, 0, 1, 0]
    for lx, o in zip((3.4, 5.4, 10.2, 12), off):
        R(dr, SS, lx, 12 + o * .8, lx + 1, 15.6, fill=dark)
    # fluffy body: cluster of circles
    for (cx, cy, r) in [(4, 8, 3.2), (7, 6.6, 3.6), (10.4, 7.2, 3.4), (5.6, 10.4, 3.4), (9.4, 10.6, 3.2), (7.4, 9, 3.8)]:
        E(dr, SS, cx - r, cy - r, cx + r, cy + r, fill=wool)
    E(dr, SS, 5, 8.4, 8, 11, fill=wool_d)
    E(dr, SS, 8.6, 9.6, 11.2, 12, fill=wool_d)
    # head (right)
    E(dr, SS, 12.2, 6.8, 15.8, 11.2, fill=dark)
    E(dr, SS, 13.4, 7.6, 15, 8.6, fill=(20, 18, 16))   # eye patch
    E(dr, SS, 13.9, 7.9, 14.5, 8.5, fill=(240, 244, 248))
    E(dr, SS, 11.8, 6.4, 13.2, 8, fill=dark)            # ear
    E(dr, SS, 12.6, 5.2, 15.2, 7.6, fill=wool)          # woolly top
    return im.resize((16, 16), Image.NEAREST)


def strip(frames):
    w = 16 * len(frames)
    im = Image.new('RGBA', (w, 16), (0, 0, 0, 0))
    for i, f in enumerate(frames):
        im.paste(f, (i * 16, 0), f)
    return im


def icon(kind):
    SS = 4
    S = 32
    im = Image.new('RGBA', (S * SS, S * SS), (0, 0, 0, 0))
    dr = ImageDraw.Draw(im)
    if kind == 'egg':
        E(dr, SS, 8.5, 5, 23.5, 27, fill=(250, 248, 240))
        E(dr, SS, 12, 9, 16, 14, fill=(255, 255, 255))
        E(dr, SS, 18.5, 13, 22.5, 24, fill=(236, 230, 212))
    elif kind == 'milk':
        R(dr, SS, 13, 3, 19, 7, fill=(90, 160, 220))          # cap
        R(dr, SS, 14, 7, 18, 11, fill=(226, 240, 250))        # neck
        E(dr, SS, 10, 10, 22, 28, fill=(250, 252, 255))       # bottle body
        R(dr, SS, 10, 19, 22, 24, fill=(120, 190, 235))       # label band
        E(dr, SS, 12.4, 12.4, 15.4, 17, fill=(255, 255, 255))  # shine
    elif kind == 'wool':
        for (cx, cy, r) in [(11, 15, 6), (20, 13, 6.5), (16, 10, 6), (10, 21, 6), (21, 20, 6), (15.5, 18, 7)]:
            E(dr, SS, cx - r, cy - r, cx + r, cy + r, fill=(238, 232, 216))
        E(dr, SS, 10, 17, 15, 22, fill=(214, 204, 182))
        E(dr, SS, 17, 20, 22, 25, fill=(214, 204, 172))
    elif kind == 'beast_orb':
        E(dr, SS, 6, 4, 26, 26, fill=(140, 220, 230))
        E(dr, SS, 9, 7, 23, 23, fill=(92, 200, 220))
        E(dr, SS, 13, 10, 19, 20, fill=(210, 248, 255))
        E(dr, SS, 11, 8, 15.5, 12.5, fill=(255, 255, 255))
        R(dr, SS, 12, 25, 20, 28, fill=(120, 92, 52))          # wooden base
        R(dr, SS, 10, 27.4, 22, 29.4, fill=(94, 70, 40))
    return im.resize((S, S), Image.NEAREST)


def main():
    animal_dir = os.path.join(ASSETS, 'animal')
    item_dir = os.path.join(ASSETS, 'item')
    os.makedirs(animal_dir, exist_ok=True)
    os.makedirs(item_dir, exist_ok=True)
    strip([cow_frame(0), cow_frame(1)]).save(os.path.join(animal_dir, 'cow.png'))
    strip([sheep_frame(0), sheep_frame(1)]).save(os.path.join(animal_dir, 'sheep.png'))
    for kind in ('egg', 'milk', 'wool', 'beast_orb'):
        icon(kind).save(os.path.join(item_dir, f'{kind}.png'))
    print('stock assets generated')


if __name__ == '__main__':
    main()
