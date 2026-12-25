"""Sinh toàn bộ sprite nhân vật mới (32x48/khung) cho Bát Hoang Lục.

    python3 tools/mkchar.py

Ghi đè game/assets/char/*.png bằng bộ sprite tỉ lệ thật (không chibi).
"""
import os
import sys

sys.path.insert(0, os.path.dirname(__file__))
from PIL import Image

import spritelib as S
from mini import render_mini
from styles import HEROES, LOOKS, NPC

OUT = os.path.join(os.path.dirname(__file__), '..', 'game', 'assets', 'char')

# Người lớn thấp hơn chút (thầy đồ, bà lão) hoặc trẻ em thì hạ thân xuống
EXTRA = {
    'Child': dict(dy=9),
    'EggGirl': dict(dy=8),
    'OldWoman': dict(dy=2),
    'OldMan3': dict(dy=2),
    'Master': dict(dy=1),
}


def merge(base, over):
    st = dict(base)
    for k, v in over.items():
        st[k] = S.hexc(v) if isinstance(v, str) and v.startswith('#') else v
    return st


def merge_look(base, over):
    """Trang phục che chân trần: bỏ cờ bare_legs/barefoot nếu look không khai báo."""
    st = merge(base, over)
    if 'bare_legs' not in over:
        st['bare_legs'] = False
    if 'barefoot' not in over:
        st['barefoot'] = False
    return st


ROWS = (('idle', 4), ('walk', 6), ('atk', 6), ('cast', 5), ('hurt', 2), ('dead', 3))


# Nhân vật chính dùng sprite tô lại từ ảnh mẫu (traced.py) cho khớp ảnh gốc
TRACED = {'SamuraiBlue'}


def build(style):
    plan = [m for m, n in ROWS for _ in range(n)]
    traced = bool(style.get('_traced'))

    def mk(row, col):
        ph = row - sum(n for m, n in ROWS[: [m for m, _ in ROWS].index(plan[row])])
        if traced:
            from tracedraw import ORDER, render_traced
            name = ORDER[min(len(ORDER) - 1, row)]
            return render_traced(style, col, name)
        return render_mini(style, col, plan[row], ph)
    return S.sheet(mk, rows=len(plan))


def save(name, img):
    path = os.path.join(OUT, name + '.png')
    img.save(path)
    return path


def main():
    only = sys.argv[1:] or None
    made = 0
    for hero, base in HEROES.items():
        if only and hero not in only:
            continue
        tb = dict(base)
        if hero in TRACED:
            tb['_traced'] = True
        save(hero, build(tb))
        made += 1
        for look, over in LOOKS.items():
            st = merge_look(base, over)
            if hero in TRACED:
                st['_traced'] = True
            save(f'{hero}_{look}', build(st))
            made += 1
    for npc, base in NPC.items():
        if only and npc not in only:
            continue
        st = merge(base, EXTRA.get(npc, {}))
        save(npc, build(st))
        made += 1
    print(f'Đã tạo {made} sprite trong {os.path.normpath(OUT)}')


if __name__ == '__main__':
    main()
