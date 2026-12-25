"""Dựng bảng so sánh phương án tạo hình (không ghi vào game/assets)."""
import os, sys
sys.path.insert(0, os.path.dirname(__file__))
from PIL import Image
import spritelib as S
from styles import HEROES

VAR = {
 'A': dict(  # cổ trang lam / tím / đất
   SamuraiBlue=dict(cloth='#2f7f96', inner='#e9f1f5', trim='#b8402c', pants='#2c4152', boots='#121a22'),
   SorcererBlack=dict(cloth='#4a3368', inner='#a04d88', trim='#e0bc70', pants='#3b2a54', boots='#1a1024'),
   Monk2=dict(cloth='#4a3828', inner='#8a6a4a', trim='#b03528', pants='#4a3828', boots='#221a12')),
 'B': dict(  # bạch y thanh thoát
   SamuraiBlue=dict(cloth='#e6e2d6', inner='#9fc0cc', trim='#2f6f8c', pants='#7d8a94', boots='#39424e', metal='#c9a24a'),
   SorcererBlack=dict(cloth='#f2e3e6', inner='#c8708a', trim='#a8863e', pants='#e0cdd2', boots='#6a4652', hair='#33202c', ribbon='#d894a6'),
   Monk2=dict(cloth='#d9c8a4', inner='#efe2c8', trim='#a8442c', pants='#8a6a44', boots='#4a3524')),
 'C': dict(  # hắc y sắc lạnh
   SamuraiBlue=dict(cloth='#2b3040', inner='#b03a3a', trim='#c8a24a', pants='#1e222e', boots='#10131a', metal='#a8b0bc'),
   SorcererBlack=dict(cloth='#221c30', inner='#7a2a4a', trim='#b8b0c8', pants='#191424', boots='#0e0a14', hair='#161022', ribbon='#7a2a4a'),
   Monk2=dict(cloth='#3a2a20', inner='#6a4a34', trim='#c8462c', pants='#2a1e16', boots='#1a120c', skin='#d09a68')),
}

def merge(base, over):
    st = dict(base)
    for k, v in over.items():
        st[k] = S.hexc(v) if isinstance(v, str) and v.startswith('#') else v
    return st

out = Image.new('RGBA', (3 * 32 * 6 + 40, 3 * 48 * 6 + 30), (24, 24, 30, 255))
for ci, (name, over) in enumerate(VAR.items()):
    for hi, hero in enumerate(['SamuraiBlue', 'SorcererBlack', 'Monk2']):
        st = merge(HEROES[hero], over.get(hero, {}))
        f = S.render_frame(st, 0, 'pose').resize((32 * 6, 48 * 6), Image.NEAREST)
        out.alpha_composite(f, (20 + ci * (32 * 6 + 12), 16 + hi * 48 * 6))
out.save(os.path.join(os.path.dirname(__file__), '..', 'docs', 'phuong-an.png'))
print(out.size)
