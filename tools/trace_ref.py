"""Tô lại nhân vật đúng theo ảnh mẫu docs/mau-nhan-vat.png thành sprite 40x40.

    python3 tools/trace_ref.py [--png /tmp/x.png]

Mỗi khung mẫu được lấy mẫu theo ô (mode-vote, không làm mờ), phân loại màu thành
"vai trò" (tóc sáng/tóc/da/áo/đai/kiếm/lửa...) rồi xuất ra bản đồ vai trò để
mkchar.py tô lại bằng bảng màu của từng nhân vật.
"""
import os
import sys
import collections

sys.path.insert(0, os.path.dirname(__file__))
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SHEET = os.path.join(ROOT, 'docs', 'mau-nhan-vat.png')
OUT = os.path.join(os.path.dirname(__file__), 'traced.py')

BANDS = [(63, 208, 4), (262, 395, 6), (462, 604, 6), (660, 800, 5), (866, 1006, 5)]
NAMES = (['idle%d' % i for i in range(4)] + ['walk%d' % i for i in range(6)] +
         ['atk%d' % i for i in range(6)] + ['cast%d' % i for i in range(5)] +
         ['hurt0', 'hurt1', 'dead0', 'dead1', 'dead2'])


def fg(c):
    return max(c) > 40


def cells(im):
    """Cắt 26 khung theo 5 hàng; gộp mảnh rời, bỏ hoạ tiết trang trí."""
    px = im.load()
    W, H = im.size
    out = []
    for y0, y1, n in BANDS:
        runs, s = [], None
        for x in range(W):
            hit = any(fg(px[x, y]) for y in range(y0, y1))
            if hit and s is None:
                s = x
            elif not hit and s is not None:
                runs.append((s, x - 1)); s = None
        if s is not None:
            runs.append((s, W - 1))
        merged = []
        for r in runs:
            if merged and r[0] - merged[-1][1] < 14:
                merged[-1] = (merged[-1][0], r[1])
            else:
                merged.append(r)
        while len(merged) > n:
            k = min(range(len(merged)), key=lambda i: merged[i][1] - merged[i][0])
            merged.pop(k)
        out.extend((a, y0, b, y1) for a, b in merged[:n])
    return out


# Tâm cụm màu của ảnh mẫu (k-means k=14) → vai trò
CENTERS = [
    ((236, 237, 239), 'W'),   # tóc sáng nhất
    ((195, 196, 204), 'H'),   # tóc sáng
    ((157, 149, 158), 'h'),   # tóc
    ((124, 118, 131), 'g'),   # tóc tối
    ((102, 82, 95), 'g'),     # tóc/áo tối
    ((76, 62, 77), 'C'),      # áo sáng
    ((61, 49, 65), 'c'),      # áo
    ((48, 39, 54), 'd'),      # áo tối
    ((40, 29, 44), 'D'),      # áo rất tối
    ((72, 30, 47), 'r'),      # đỏ tối (đai/kiếm)
    ((103, 44, 62), 'R'),     # đỏ
    ((51, 15, 28), 'k'),      # đỏ gần đen / viền
    ((178, 81, 95), 'b'),     # đỏ sáng (lưỡi kiếm)
    ((232, 192, 171), 's'),   # da
]


def cls(c):
    bi, bd = 0, 1 << 30
    for i, (k, _) in enumerate(CENTERS):
        d = (c[0] - k[0]) ** 2 + (c[1] - k[1]) ** 2 + (c[2] - k[2]) ** 2
        if d < bd:
            bd, bi = d, i
    return CENTERS[bi][1]


REFH = 147.0        # chiều cao nhân vật lớn nhất trong ảnh mẫu (px gốc)


def trace(im, box, th=40):
    a, b, c, d = box
    src = im.crop((a, b, c + 1, d + 1))
    SW, SH = src.size
    sp = src.load()
    xs = [x for x in range(SW) if any(fg(sp[x, y]) for y in range(SH))]
    ys = [y for y in range(SH) if any(fg(sp[x, y]) for x in range(SW))]
    src = src.crop((min(xs), min(ys), max(xs) + 1, max(ys) + 1))
    SW, SH = src.size
    sp = src.load()
    S = REFH / th                                  # tỉ lệ cố định cho mọi khung
    head = [(x, y) for y in range(0, max(1, int(SH * .28))) for x in range(SW) if fg(sp[x, y])]
    face = [(x, y) for y in range(0, max(1, int(SH * .42))) for x in range(SW)
            if fg(sp[x, y]) and cls(sp[x, y]) == 's']
    use = face if len(face) > 24 else head          # canh giữa theo khuôn mặt
    hx = sum(p[0] for p in use) / max(1, len(use))
    cells = collections.defaultdict(collections.Counter)
    area = collections.Counter()
    for sy in range(SH):
        oy = (th - 1) - int((SH - 1 - sy) / S)      # chân chạm hàng cuối
        if not (0 <= oy < th):
            continue
        for sx in range(SW):
            c0 = sp[sx, sy]
            if not fg(c0):
                continue
            ox = 20 + int(round((sx - hx) / S))
            if 0 <= ox < th:
                cells[oy][ox] += 0
    # đếm theo ô để lấy màu trội
    votes = collections.defaultdict(collections.Counter)
    for sy in range(SH):
        oy = (th - 1) - int((SH - 1 - sy) / S)
        if not (0 <= oy < th):
            continue
        for sx in range(SW):
            c0 = sp[sx, sy]
            if not fg(c0):
                continue
            ox = 20 + int(round((sx - hx) / S))
            if 0 <= ox < th:
                votes[(oy, ox)][cls(c0)] += 1
    need = max(1, int(S * S * 0.40))
    grid = [['.'] * th for _ in range(th)]
    for (oy, ox), cnt in votes.items():
        tot = sum(cnt.values())
        if tot < need:
            continue
        c = cnt.most_common(1)[0][0]
        # giữ chi tiết mắt: ô da nào có nhiều đỏ/đen thì lấy mắt
        if c == 's':
            dark = cnt['k'] + cnt['R'] + cnt['r'] + cnt['b']
            if dark >= tot * 0.28:
                c = 'R' if (cnt['R'] + cnt['b']) >= cnt['k'] else 'k'
        grid[oy][ox] = c
    return grid, hx / S, th


def clean(grid):
    """Lọc rác: bỏ đốm li ti, lấp lỗ, làm phẳng điểm lạc màu."""
    h = len(grid); w = len(grid[0])

    def nb(x, y):
        return [(x + dx, y + dy) for dx in (-1, 0, 1) for dy in (-1, 0, 1)
                if (dx or dy) and 0 <= x + dx < w and 0 <= y + dy < h]

    # 1. bỏ cụm liên thông < 3 px
    seen = set()
    for y in range(h):
        for x in range(w):
            if grid[y][x] == '.' or (x, y) in seen:
                continue
            st = [(x, y)]; seen.add((x, y)); blob = []
            while st:
                cx, cy = st.pop(); blob.append((cx, cy))
                for nx, ny in nb(cx, cy):
                    if (nx, ny) not in seen and grid[ny][nx] != '.':
                        seen.add((nx, ny)); st.append((nx, ny))
            if len(blob) < 3:
                for cx, cy in blob:
                    grid[cy][cx] = '.'
    # 2. lấp lỗ kín
    for _ in range(2):
        for y in range(h):
            for x in range(w):
                if grid[y][x] != '.':
                    continue
                solid = [grid[yy][xx] for xx, yy in nb(x, y) if grid[yy][xx] != '.']
                if len(solid) >= 6:
                    grid[y][x] = collections.Counter(solid).most_common(1)[0][0]
    # 3. khử đốm lạc màu (điểm khác hẳn 8 hàng xóm)
    src = [row[:] for row in grid]
    for y in range(h):
        for x in range(w):
            c = src[y][x]
            if c == '.':
                continue
            near = [src[yy][xx] for xx, yy in nb(x, y) if src[yy][xx] != '.']
            if len(near) >= 5 and near.count(c) == 0:
                grid[y][x] = collections.Counter(near).most_common(1)[0][0]
    return grid


def fix_face(grid):
    """Ảnh mẫu thu nhỏ làm mắt chỉ còn 1 px → vẽ lại 2 mắt rõ trên vùng mặt."""
    h = len(grid); w = len(grid[0])
    seen = set(); best = None
    for y in range(4, min(22, h)):
        for x in range(w):
            if grid[y][x] != 's' or (x, y) in seen:
                continue
            st = [(x, y)]; seen.add((x, y)); blob = []
            while st:
                cx, cy = st.pop(); blob.append((cx, cy))
                for dx in (-1, 0, 1):
                    for dy in (-1, 0, 1):
                        nx, ny = cx + dx, cy + dy
                        if 0 <= nx < w and 0 <= ny < h and (nx, ny) not in seen and grid[ny][nx] == 's':
                            seen.add((nx, ny)); st.append((nx, ny))
            if best is None or len(blob) > len(best):
                best = blob
    if not best or len(best) < 8:
        return grid
    xs = [p[0] for p in best]; ys = [p[1] for p in best]
    x0, x1, y0, y1 = min(xs), max(xs), min(ys), max(ys)
    if x1 - x0 < 3 or y1 - y0 < 3:
        return grid
    ey = y0 + max(2, (y1 - y0) // 2)              # hàng mắt
    for ex in (x0 + 1, x1 - 1):
        grid[ey - 1][ex] = 'k'
        grid[ey][ex] = 'R'
    mx = (x0 + x1) // 2
    grid[min(h - 1, ey + 2)][mx] = 'r'            # miệng
    return grid


def main():
    im = Image.open(SHEET).convert('RGB')
    boxes = cells(im)
    print('khung cắt được:', len(boxes))
    frames = []
    for i, bx in enumerate(boxes):
        g, hx, tw = trace(im, bx)
        g = fix_face(clean(g))
        frames.append((NAMES[i] if i < len(NAMES) else 'x%d' % i, g))
    if '--png' in sys.argv:
        from PIL import ImageDraw
        S2 = 8
        cols = 7
        rows = (len(frames) + cols - 1) // cols
        out = Image.new('RGB', (cols * 40 * S2, rows * 40 * S2), (14, 20, 28))
        pal = {'W': (240, 242, 246), 'H': (210, 214, 224), 'h': (168, 172, 184),
               'g': (120, 122, 136), 's': (243, 217, 198), 'C': (86, 72, 90),
               'c': (64, 52, 70), 'd': (48, 39, 54), 'D': (34, 27, 40),
               'r': (120, 34, 52), 'R': (168, 62, 84), 'b': (226, 96, 112),
               'k': (22, 14, 22)}
        for i, (n, g) in enumerate(frames):
            ox = (i % cols) * 40 * S2
            oy = (i // cols) * 40 * S2
            for y in range(40):
                for x in range(40):
                    ch = g[y][x] if x < len(g[y]) else '.'
                    if ch != '.':
                        ImageDraw.Draw(out).rectangle(
                            (ox + x * S2, oy + y * S2, ox + x * S2 + S2 - 1, oy + y * S2 + S2 - 1),
                            fill=pal.get(ch, (255, 0, 255)))
        out.save(sys.argv[sys.argv.index('--png') + 1])
        print('ghi', sys.argv[sys.argv.index('--png') + 1])
    with open(OUT, 'w') as f:
        f.write('"""Bản đồ vai trò tô từ docs/mau-nhan-vat.png (do tools/trace_ref.py sinh).\n\n')
        f.write('Mỗi khung: 40 hàng x 40 ký tự. . = trong suốt; H/h/g = tóc; s = da;\n')
        f.write('p = hồng; R/r = đỏ; c/d/D/k = áo tối; l = lửa tím; g/b.. = phụ.\n"""\n\n')
        f.write('FRAMES = {\n')
        for n, g in frames:
            f.write('    %r: (\n' % n)
            for row in g:
                r = ''.join(row).ljust(40, '.').replace('\\', '')
                f.write("        '%s',\n" % r)
            f.write('    ),\n')
        f.write('}\n')
    print('ghi', OUT)


if __name__ == '__main__':
    main()
