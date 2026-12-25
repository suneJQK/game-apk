"""Dựng cảnh thử để canh tỉ lệ sprite với tile trong game."""
import sys, os
sys.path.insert(0, os.path.dirname(__file__))
from PIL import Image, ImageDraw
import spritelib as S
from styles import HEROES, LOOKS, S as St

ROOT = os.path.join(os.path.dirname(__file__), '..', 'game', 'assets')


def ground(w, h, fx=0, fy=7):
    fl = Image.open(os.path.join(ROOT, 'tile/floor.png')).convert('RGBA')
    out = Image.new('RGBA', (w * 16, h * 16))
    for y in range(h):
        for x in range(w):
            t = fl.crop((fx * 16, (fy + 5) * 16, fx * 16 + 16, (fy + 5) * 16 + 16))
            out.paste(t, (x * 16, y * 16), t)
    return out


def scene(actors, w=22, h=13, zoom=3):
    im = ground(w, h)
    d = ImageDraw.Draw(im)
    for a in actors:
        img, x, y = a
        d.ellipse([x - 6, y - 4, x + 6, y + 1], fill=(0, 0, 0, 80))
    for img, x, y in sorted(actors, key=lambda a: a[2]):
        im.paste(img, (int(x - img.width / 2), int(y - img.height + 2)), img)
    im = im.resize((im.width * zoom, im.height * zoom), Image.NEAREST)
    return im
