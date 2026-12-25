"""Dựng ảnh tài liệu nhân vật từ sprite đã xuất.

    python3 tools/mkdocs.py

Xuất:
  docs/nhan-vat-moi.png      lưới 26 khung (idle/walk/chém/vận công/đau/gục)
  docs/nhan-vat-4-huong.png  4 hướng phóng to + ảnh mẫu để đối chiếu
"""
import os
import sys

sys.path.insert(0, os.path.dirname(__file__))
from PIL import Image, ImageDraw

import mini
from styles import HEROES

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
DOCS = os.path.join(ROOT, 'docs')
BG = (12, 22, 34, 255)
TXT = (150, 200, 230, 255)
GOLD = (214, 180, 120, 255)
ROWS = [
    (('đứng', 'idle'), ['idle'] * 4),
    (('đi', 'walk'), ['walk'] * 6),
    (('chém', 'atk'), ['atk'] * 6),
    (('vận công', 'cast'), ['cast'] * 5),
    (('đau', 'hurt'), ['hurt'] * 2),
    (('gục', 'dead'), ['dead'] * 3),
]


def sheet(name='SamuraiBlue', s=7):
    st = HEROES[name]
    im = Image.open(os.path.join(ROOT, 'game', 'assets', 'char', name + '.png')).convert('RGBA')
    n = im.height // mini.H
    cols = max(len(m) for _, m in ROWS)
    cw, ch = mini.W * s, mini.H * s
    out = Image.new('RGBA', (cols * (cw + 6) + 76, len(ROWS) * (ch + 10) + 10), BG)
    d = ImageDraw.Draw(out)
    for r, ((vn, en), modes) in enumerate(ROWS):
        y = 10 + r * (ch + 10)
        d.text((6, y + ch // 2 - 6), '%s/%s' % (vn, en), fill=TXT)
        for i, m in enumerate(modes):
            idx = sum(len(x) for _, x in ROWS[:r]) + i
            out.alpha_composite(im.crop((0, idx * mini.H, mini.W, idx * mini.H + mini.H))
                                .resize((cw, ch), Image.NEAREST), (70 + i * (cw + 6), y))
    p = os.path.join(DOCS, 'nhan-vat-moi.png')
    out.save(p)
    return p


def four_dir(name='SamuraiBlue', s=14, ref=None):
    st = HEROES[name]
    ims = [mini.render_mini(st, d, 'idle', 0).resize((mini.W * s, mini.H * s), Image.NEAREST)
           for d in range(4)]
    fw = mini.W * s
    labels = ['trước', 'sau', 'trái', 'phải']
    ref_w = 0
    ref_img = None
    if ref and os.path.exists(ref):
        ref_img = Image.open(ref).convert('RGB')
        ref_img = ref_img.resize((int(ref_img.width * fw * 1.15 / ref_img.height), int(fw * 1.15)),
                                 Image.LANCZOS)
        ref_w = ref_img.width + 14
    out = Image.new('RGBA', (14 + len(ims) * (fw + 10) + ref_w + 10, fw + 40), BG)
    d = ImageDraw.Draw(out)
    for i, f in enumerate(ims):
        x = 14 + i * (fw + 10)
        out.alpha_composite(f, (x, 10))
        d.text((x, fw + 16), labels[i], fill=TXT)
    if ref_img:
        x = 14 + len(ims) * (fw + 10) + 4
        out.paste(ref_img, (x, 10 - ref_img.height + fw + 14))
        d.text((x, fw + 16), 'ảnh mẫu', fill=GOLD)
    p = os.path.join(DOCS, 'nhan-vat-4-huong.png')
    out.save(p)
    return p


if __name__ == '__main__':
    ref = sys.argv[1] if len(sys.argv) > 1 else None
    print('ghi', sheet())
    print('ghi', four_dir(ref=ref))
