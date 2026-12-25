"""Kiểm tra mảnh rác (đốm lạc) trên sprite 20x24 của mọi nhân vật/hướng/động tác.

    python3 tools/check_noise.py [tên]

Một mảnh < 6 px không dính khối chính = viền bị nhiễu. Kết quả mong đợi: 0.
"""
import os
import sys

sys.path.insert(0, os.path.dirname(__file__))
from mini import render_mini                      # noqa: E402
from styles import HEROES, LOOKS, NPC            # noqa: E402
from mkchar import EXTRA, merge, merge_look      # noqa: E402

MODES = [('idle', 4), ('walk', 6), ('atk', 6), ('cast', 5), ('hurt', 2), ('dead', 3)]


def isolated(im):
    """Mảnh rời nhỏ (diện tích < 6 px) = rác viền."""
    w, h = im.size
    seen = set()
    out = []
    for y in range(h):
        for x in range(w):
            if (x, y) in seen or im.getpixel((x, y))[3] == 0:
                continue
            stack = [(x, y)]
            seen.add((x, y))
            blob = []
            while stack:
                cx, cy = stack.pop()
                blob.append((cx, cy))
                for dx in (-1, 0, 1):
                    for dy in (-1, 0, 1):
                        nx, ny = cx + dx, cy + dy
                        if (nx, ny) in seen or not (0 <= nx < w and 0 <= ny < h):
                            continue
                        if im.getpixel((nx, ny))[3] == 0:
                            continue
                        seen.add((nx, ny))
                        stack.append((nx, ny))
            if len(blob) < 6:
                out.extend(blob)
    return out


def main():
    targets = [(k, v) for k, v in HEROES.items()]
    targets += [(f'{h}_{l}', merge_look(b, o)) for h, b in HEROES.items() for l, o in LOOKS.items()]
    targets += [(n, merge(b, EXTRA.get(n, {}))) for n, b in NPC.items()]
    only = sys.argv[1] if len(sys.argv) > 1 else None
    total = 0
    for name, st in targets:
        if only and only not in name:
            continue
        for d in range(4):
            for m, n in MODES:
                for ph in range(n):
                    im = render_mini(st, d, m, ph, outline=False)
                    bad = isolated(im)
                    if bad:
                        total += len(bad)
                        print(f'{name:22s} d={d} {m}{ph} → {bad}')
    print('tổng pixel lạc:', total)


if __name__ == '__main__':
    main()
