#!/usr/bin/env python3
"""Procedural pixel-art generator for the farming system.

Outputs:
- game/assets/farm/crop_<crop>_<0|1|2>.png   16x16 crop sprites (sprout / growing / mature)
- game/assets/item/seed_<crop>.png           32x32 seed packet icons
- game/assets/item/c_<crop>.png              32x32 harvested crop icons

Usage: python3 tools/farm_gen.py [assets_dir]  (default game/assets)
"""
import os
import sys

from PIL import Image, ImageDraw

ASSETS = sys.argv[1] if len(sys.argv) > 1 else 'game/assets'

CROPS = {
    'wheat':   dict(leaf=(96, 168, 64), stem=(122, 160, 70), fruit=(232, 196, 96), fruit2=(250, 224, 140)),
    'carrot':  dict(leaf=(74, 180, 84), stem=(74, 164, 74), fruit=(238, 128, 44), fruit2=(255, 170, 84)),
    'cabbage': dict(leaf=(96, 190, 96), stem=(120, 200, 110), fruit=(150, 214, 120), fruit2=(190, 234, 150)),
    'chili':   dict(leaf=(70, 168, 70), stem=(86, 150, 80), fruit=(224, 52, 44), fruit2=(250, 110, 80)),
    'pumpkin': dict(leaf=(84, 176, 80), stem=(100, 160, 90), fruit=(238, 138, 30), fruit2=(255, 176, 80)),
    'melon':   dict(leaf=(66, 166, 76), stem=(84, 150, 84), fruit=(52, 140, 66), fruit2=(120, 200, 110)),
}
SOIL = (110, 78, 46)
SOIL_D = (84, 58, 34)


def E(dr, SS, a, b, c, d, fill=None):
    dr.ellipse([a * SS, b * SS, c * SS, d * SS], fill=fill)


def R(dr, SS, a, b, c, d, fill=None):
    dr.rectangle([a * SS, b * SS, c * SS, d * SS], fill=fill)


def L(dr, SS, x1, y1, x2, y2, fill, w=1):
    dr.line([x1 * SS, y1 * SS, x2 * SS, y2 * SS], fill=fill, width=max(1, int(SS * 0.75)) * w)


def _wheat(dr, pal, SS):
    gold = (196, 162, 82)
    for x, lean in ((3, -1), (5.5, -.4), (8, 0), (10.5, .4), (13, 1)):
        L(dr, SS, x, 14, x + lean, 3.4, gold)
        for i, gy in enumerate((3.8, 5.2, 6.6, 8)):
            c = pal['fruit'] if i % 2 else pal['fruit2']
            E(dr, SS, x + lean - 1.1, gy, x + lean + .3, gy + 1.1, fill=c)
            E(dr, SS, x + lean - .2, gy, x + lean + 1.2, gy + 1.1, fill=c)
        L(dr, SS, x + lean, 4, x + lean - .9, 1.8, pal['fruit2'])
        L(dr, SS, x + lean, 4, x + lean + .9, 1.8, pal['fruit2'])
    E(dr, SS, 2.5, 11.5, 7, 13.5, fill=pal['leaf'])
    E(dr, SS, 9, 12, 13.5, 13.8, fill=pal['leaf'])


def _carrot(dr, pal, SS):
    for dx, dy in ((-3.2, 3), (-1.6, 1), (0, 0), (1.6, 1), (3.2, 3)):
        L(dr, SS, 8, 11, 8 + dx * 1.3, 11 - dy - 4.5, pal['leaf'])
    E(dr, SS, 5, 2.6, 11, 6.2, fill=pal['leaf'])
    dr.polygon([(4.6 * SS, 11.2 * SS), (11.4 * SS, 11.2 * SS), (8 * SS, 15.6 * SS)], fill=pal['fruit'])
    L(dr, SS, 5.2, 12.4, 10.8, 12.4, pal['fruit2'])
    L(dr, SS, 6.2, 13.8, 9.8, 13.8, pal['fruit2'])


def _cabbage(dr, pal, SS):
    E(dr, SS, 2, 6, 14, 15.5, fill=(76, 160, 80))
    E(dr, SS, 3.6, 7, 12.4, 14.6, fill=pal['leaf'])
    E(dr, SS, 5.2, 8.2, 10.8, 13.6, fill=pal['fruit'])
    E(dr, SS, 6.6, 9.4, 9.4, 12.4, fill=pal['fruit2'])


def _chili(dr, pal, SS):
    E(dr, SS, 1.8, 6.4, 9, 13.2, fill=pal['leaf'])
    E(dr, SS, 7, 5.2, 14.2, 12, fill=pal['leaf'])
    E(dr, SS, 4, 9.2, 12, 15.4, fill=pal['stem'])
    E(dr, SS, 5.4, 7.2, 12.6, 12.6, fill=pal['leaf'])
    for (x, y) in ((4.6, 9.5), (8.4, 8.2), (11, 10.4), (6.8, 12.2)):
        E(dr, SS, x, y, x + 1.7, y + 3.4, fill=pal['fruit'])
        E(dr, SS, x + .4, y + 3, x + 1.3, y + 3.9, fill=pal['fruit2'])
    R(dr, SS, 7.4, 4.6, 8.6, 6.4, fill=pal['stem'])


def _pumpkin(dr, pal, SS):
    dr.line([(1 * SS, 14.4 * SS), (4 * SS, 13.6 * SS), (7 * SS, 14.6 * SS), (10 * SS, 13.8 * SS), (14 * SS, 14.4 * SS)],
            fill=pal['leaf'], width=max(1, int(SS * 0.75)), joint='curve')
    E(dr, SS, 4.2, 6.4, 10.4, 8.4, fill=pal['leaf'])
    E(dr, SS, 2.6, 8.2, 13.4, 15.4, fill=pal['fruit'])
    for cx in (5.4, 8, 10.6):
        dr.line([(cx * SS, 9 * SS), ((cx - .7) * SS, 11.8 * SS), (cx * SS, 14.8 * SS)],
                fill=(196, 98, 22), width=max(1, int(SS * 0.75)), joint='curve')
    E(dr, SS, 6.8, 9.6, 9.2, 11.6, fill=pal['fruit2'])
    R(dr, SS, 7.4, 5.6, 8.8, 8.4, fill=(110, 96, 60))
    dr.arc([8.4 * SS, 3.4 * SS, 11.4 * SS, 6.6 * SS], start=270, end=90, fill=pal['leaf'], width=max(1, int(SS * 0.75)))


def _melon(dr, pal, SS):
    dr.line([(1 * SS, 13.8 * SS), (5 * SS, 14.6 * SS), (9 * SS, 13.8 * SS), (13 * SS, 14.6 * SS), (15 * SS, 13.8 * SS)],
            fill=pal['leaf'], width=max(1, int(SS * 0.75)), joint='curve')
    E(dr, SS, 1.6, 7.6, 14.4, 15.8, fill=pal['fruit'])
    for cx in (5, 8, 11):
        dr.line([(cx * SS, 8.4 * SS), ((cx - .4) * SS, 11.8 * SS), (cx * SS, 15.4 * SS)],
                fill=pal['fruit2'], width=max(1, int(SS * 0.9)), joint='curve')
    E(dr, SS, 6.4, 6.2, 10.2, 8.8, fill=pal['leaf'])
    R(dr, SS, 7.2, 6.2, 8.8, 8, fill=(110, 96, 60))


MATURE = {'wheat': _wheat, 'carrot': _carrot, 'cabbage': _cabbage,
          'chili': _chili, 'pumpkin': _pumpkin, 'melon': _melon}


def crop_image(crop, stage, SS=6):
    im = Image.new('RGBA', (16 * SS, 16 * SS), (0, 0, 0, 0))
    dr = ImageDraw.Draw(im)
    pal = CROPS[crop]
    lf, st, fr2 = pal['leaf'], pal['stem'], pal['fruit2']
    # soil mound
    E(dr, SS, 2.5, 13, 13.5, 16.2, fill=SOIL)
    E(dr, SS, 4.5, 13.8, 11.5, 16.2, fill=SOIL_D)
    if stage == 0:
        R(dr, SS, 7.4, 9.5, 8.6, 14, fill=st)
        E(dr, SS, 2.8, 6.8, 7.8, 10.2, fill=lf)
        E(dr, SS, 8.2, 6.8, 13.2, 10.2, fill=lf)
        E(dr, SS, 6.8, 5.4, 9.2, 8.4, fill=fr2)
    elif stage == 1:
        R(dr, SS, 7.4, 7, 8.6, 14, fill=st)
        E(dr, SS, 2.2, 5.6, 7.6, 9.2, fill=lf)
        E(dr, SS, 8.4, 6.6, 13.8, 10.2, fill=lf)
        E(dr, SS, 3.0, 9.6, 8.0, 12.6, fill=lf)
        E(dr, SS, 8.2, 10.4, 13.4, 13.4, fill=lf)
        E(dr, SS, 6.6, 3.2, 9.4, 6.4, fill=fr2)
    else:
        MATURE[crop](dr, pal, SS)
    return im.resize((16, 16), Image.NEAREST)


def seed_icon(crop):
    SS = 3
    im = Image.new('RGBA', (32 * SS, 32 * SS), (0, 0, 0, 0))
    dr = ImageDraw.Draw(im)
    pal = CROPS[crop]
    R(dr, SS, 7, 6, 25, 28, fill=(244, 238, 222))
    R(dr, SS, 7, 6, 25, 11, fill=pal['leaf'])
    R(dr, SS, 7, 24, 25, 28, fill=pal['fruit'])
    L(dr, SS, 16, 20, 16, 14, (70, 140, 60), 2)
    E(dr, SS, 10, 11, 16, 15, fill=(96, 190, 96))
    E(dr, SS, 16, 11, 22, 15, fill=(96, 190, 96))
    E(dr, SS, 13.5, 19, 18.5, 23, fill=pal['fruit'])
    return im.resize((32, 32), Image.NEAREST)


def crop_icon(crop):
    SS = 6  # 16 units -> 32px (draw in 16-space at effective 2px/unit)
    im = Image.new('RGBA', (16 * SS, 16 * SS), (0, 0, 0, 0))
    dr = ImageDraw.Draw(im)
    MATURE[crop](dr, CROPS[crop], SS)
    return im.resize((32, 32), Image.NEAREST)


def main():
    farm_dir = os.path.join(ASSETS, 'farm')
    item_dir = os.path.join(ASSETS, 'item')
    os.makedirs(farm_dir, exist_ok=True)
    os.makedirs(item_dir, exist_ok=True)
    for crop in CROPS:
        for stage in (0, 1, 2):
            crop_image(crop, stage).save(os.path.join(farm_dir, f'crop_{crop}_{stage}.png'))
        seed_icon(crop).save(os.path.join(item_dir, f'seed_{crop}.png'))
        crop_icon(crop).save(os.path.join(item_dir, f'c_{crop}.png'))
        print('done', crop)
    print('farm assets generated')


if __name__ == '__main__':
    main()
