"""Xuất GIF xem trước 26 hàng động tác: idle 4, đi 6, chém 6, phép 5, đau–chết 5
(theo bố cục ảnh mẫu).

    python3 tools/mkgif.py

Ghi ra docs/anim-<nhân vật>-<động tác>.gif, phóng 4x nearest cho sắc nét.
"""
import os

from PIL import Image

ROOT = os.path.join(os.path.dirname(__file__), '..')
CHAR = os.path.join(ROOT, 'game', 'assets', 'char')
DOCS = os.path.join(ROOT, 'docs')
SCALE = 4

# (tên, danh sách hàng trong sheet, ms mỗi khung, lặp 0 = vô hạn / 1 = một lần)
ACTS = [
    ('idle', [0, 1, 2, 3, 2, 1], 200, 0),        # 4 khung ping-pong
    ('walk', [4, 5, 6, 7, 8, 9], 100, 0),        # 6 khung loop
    ('attack', [10, 11, 12, 13, 14, 15, 0], 65, 1),
    ('cast', [16, 17, 18, 19, 20, 0], 110, 1),   # vận công / phép
    ('hurt', [21, 22, 23, 24, 25], 130, 1),      # đau → chết
]
HEROES = ['SamuraiBlue', 'SorcererBlack', 'Monk2']


def frames(path, rows, d=0):
    im = Image.open(path).convert('RGBA')
    fw, fh = im.width // 4, im.height // 26
    out = []
    for r in rows:
        f = im.crop((d * fw, r * fh, (d + 1) * fw, (r + 1) * fh))
        f = f.resize((fw * SCALE, fh * SCALE), Image.NEAREST)
        out.append(f)
    return out


def write_gif(path, ims, ms):
    flat = []
    for im in ims:
        bg = Image.new('RGBA', im.size, (0, 0, 0, 0))
        bg.alpha_composite(im)
        flat.append(bg.convert('P', palette=Image.ADAPTIVE, colors=200))
    flat[0].save(path, save_all=True, append_images=flat[1:], duration=ms,
                 loop=0, disposal=2, transparency=0, optimize=False)


def main():
    os.makedirs(DOCS, exist_ok=True)
    n = 0
    for hero in HEROES:
        for name, rows, ms, _ in ACTS:
            write_gif(os.path.join(DOCS, f'anim-{hero}-{name}.gif'),
                      frames(os.path.join(CHAR, hero + '.png'), rows), ms)
            n += 1
    print(f'Đã xuất {n} GIF vào {DOCS}')


if __name__ == '__main__':
    main()
