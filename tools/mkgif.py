"""Xuất GIF xem trước hiệu ứng hành động (theo thông số khuyến nghị của
trang sprite-animator: idle 2 khung 5 fps ping-pong, walk 4 khung 9 fps loop,
chém 4 khung 14 fps once + giữ khung lấy đà, lướt/vận công 1-2 khung).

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
    ('idle', [0, 1, 0, 1], 200, 0),          # ping-pong 5 fps
    ('walk', [2, 3, 4, 5], 110, 0),          # 9 fps
    ('attack', [6, 6, 7, 8, 9], 70, 1),      # 14 fps, giữ khung lấy đà
    ('dash', [10, 11, 0], 90, 1),
]
HEROES = ['SamuraiBlue', 'SorcererBlack', 'Monk2']


def frames(path, rows, d=0):
    im = Image.open(path).convert('RGBA')
    fw, fh = im.width // 4, im.height // 12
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
