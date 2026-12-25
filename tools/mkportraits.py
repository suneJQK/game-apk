"""Sinh chân dung (face, 38x38) và thẻ nhân vật (art, 320x420) từ bộ vẽ mini 40x40.

Dùng đúng sprite trong game (phóng nearest) nên tranh thẻ, chân dung và nhân vật
trong cảnh luôn cùng một tạo hình.

    python3 tools/mkportraits.py
"""
import os
import sys

sys.path.insert(0, os.path.dirname(__file__))
from PIL import Image, ImageDraw, ImageFilter

import spritelib as S
import mini
from mini import render_mini
from styles import HEROES, LOOKS, NPC
from mkchar import merge_look, merge, TRACED
from tracedraw import render_any

ROOT = os.path.join(os.path.dirname(__file__), '..', 'game', 'assets')
FACE, ART = os.path.join(ROOT, 'face'), os.path.join(ROOT, 'art')
W, H = 40, 60
TINT = {'SamuraiBlue': (63, 158, 120), 'SorcererBlack': (140, 90, 190), 'Monk2': (214, 150, 60)}


def big(st):
    return render_any(st, 0, 'walk', 1)


def face(st, path):
    im = big(st)
    box = (9, 0, 31, 22) if st.get('_traced') else (11, 0, 29, 18)
    src = im.crop(box).convert('RGBA')                              # đầu + vai
    card = Image.new('RGBA', (38, 38), (12, 22, 34, 255))
    card.alpha_composite(src.resize((38, 38), Image.NEAREST), (0, 0))
    d = ImageDraw.Draw(card)
    d.rectangle((0, 0, 37, 37), outline=(43, 64, 86, 255))
    card.save(path)


def art(st, path, tint=(90, 120, 160)):
    im = big(st)
    src = im.crop(im.getbbox() or (0, 0, im.width, im.height)).convert('RGBA')
    sc = min(300 / src.width, 356 / src.height)
    bigim = src.resize((int(src.width * sc), int(src.height * sc)), Image.NEAREST)
    card = Image.new('RGBA', (320, 420), (9, 17, 26, 255))
    glow = Image.new('RGBA', (320, 420), (0, 0, 0, 0))
    gd = ImageDraw.Draw(glow)
    gd.ellipse((30, 60, 290, 430), fill=tint + (70,))
    card.alpha_composite(glow.filter(ImageFilter.GaussianBlur(48)))
    for i in range(0, 320, 16):
        ImageDraw.Draw(card).line([(0, i), (320, i)], fill=(255, 255, 255, 6))
    d = ImageDraw.Draw(card)
    d.ellipse((66, 372, 254, 406), fill=(16, 31, 52, 255), outline=(43, 64, 86, 255))
    card.alpha_composite(bigim, ((320 - bigim.width) // 2, 396 - bigim.height))
    d.rectangle((0, 0, 319, 419), outline=(43, 64, 86, 255))
    card.save(path)


def main():
    os.makedirs(FACE, exist_ok=True)
    os.makedirs(ART, exist_ok=True)
    n = 0
    for hero, base in HEROES.items():
        tb = dict(base)
        if hero in TRACED:
            tb['_traced'] = True
        face(tb, os.path.join(FACE, hero + '.png'))
        art(tb, os.path.join(ART, hero + '.png'), TINT.get(hero, (90, 120, 160)))
        n += 2
        for look, over in LOOKS.items():
            st = merge_look(base, over)
            if hero in TRACED:
                st['_traced'] = True
            face(st, os.path.join(FACE, f'{hero}_{look}.png'))
            n += 1
    for name, base in NPC.items():
        st = merge(base, {'dy': 0})
        face(st, os.path.join(FACE, name + '.png'))
        n += 1
    print(f'Đã sinh {n} chân dung/thẻ trong {FACE}, {ART}')


if __name__ == '__main__':
    main()
