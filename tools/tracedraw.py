"""Tô bản đồ vai trò đã tô từ ảnh mẫu (traced.py) bằng bảng màu của từng nhân vật."""
import os
import sys

sys.path.insert(0, os.path.dirname(__file__))
from PIL import Image

import spritelib as S
from mini import W, H, pal, gear, Mini
from traced import FRAMES

ORDER = ['idle0', 'idle1', 'idle2', 'idle3', 'walk0', 'walk1', 'walk2', 'walk3',
         'walk4', 'walk5', 'atk0', 'atk1', 'atk2', 'atk3', 'atk4', 'atk5',
         'cast0', 'cast1', 'cast2', 'cast3', 'cast4', 'hurt0', 'hurt1',
         'dead0', 'dead1', 'dead2']

FACE = (12, 6, 28, 17)          # hộp mặt (để vẽ mặt sau / nhìn sau)


def colors(st):
    p = pal(st)
    hair = S.shade(p['hair'], .94)        # tách tóc khỏi màu da
    hair, hd, hl, skin = hair, S.shade(hair, .78), S.light(hair, .3), p['skin']
    cloth, cl = p['cloth'], p['cl']
    trim, trl, trd = p['trim'], p['trl'], p['trd']
    blade, blade_l = p['blade'], p['blade_l']
    return {
        'W': mixc(hair, (255, 255, 255, 255), .22),
        'H': hair,
        'h': mixc(hair, hd, .5),
        'g': hd,
        's': skin,
        'C': cl,
        'c': cloth,
        'd': S.shade(cloth, .84),
        'D': S.shade(cloth, .7),
        'r': trd,
        'R': trim,
        'b': blade_l,
        'k': S.shade(S.shade(cloth, .5), .55),
    }


def mixc(a, b, k):
    return tuple(int(a[i] + (b[i] - a[i]) * k) for i in range(4))


def grid_for(name, d):
    g = [list(r) for r in FRAMES[name]]
    if d == 1:                                   # nhìn sau: phủ tóc lên mặt
        x0, y0, x1, y1 = FACE
        for y in range(y0, min(y1, H)):
            for x in range(x0, min(x1, W)):
                if g[y][x] in 'skRb':
                    g[y][x] = 'h' if (x + y) % 5 == 0 else 'H'
        # đường ngôi + đuôi tóc
        for y in range(y0, min(y1, H)):
            g[y][19] = 'h'
            g[y][20] = 'g' if y % 3 == 0 else 'h'
    elif d == 2:
        g = [row[::-1] for row in g]
    return g


def render_traced(st, d, name):
    cv = Mini()
    cm = colors(st)
    g = grid_for(name, d)
    for y in range(H):
        for x in range(W):
            c = g[y][x]
            if c != '.':
                cv.px(x, y, cm.get(c, cm['c']))
    g2 = Mini()
    gear(g2, st, d, 0)
    cv.im.alpha_composite(g2.im)
    return S.outline_pass(cv.im, col=(38, 33, 47, 255))


def build_rows(st, d):
    return [render_traced(st, d, n) for n in ORDER]


MODE_ROW = {'idle': 0, 'walk': 4, 'atk': 10, 'cast': 16, 'hurt': 21, 'dead': 23}
MODE_LEN = {'idle': 4, 'walk': 6, 'atk': 6, 'cast': 5, 'hurt': 2, 'dead': 3}


def render_any(st, d, mode='idle', phase=0):
    """Dùng sprite tô từ ảnh mẫu nếu style có cờ _traced, ngược lại vẽ tay."""
    if st.get('_traced'):
        row = MODE_ROW.get(mode, 0) + min(phase, MODE_LEN.get(mode, 1) - 1)
        return render_traced(st, d, ORDER[min(row, len(ORDER) - 1)])
    from mini import render_mini
    return render_mini(st, d, mode, phase)
