import sys
sys.path.insert(0, '/home/user/game-apk/tools')
import mini
from styles import HEROES
from PIL import Image

S = int(sys.argv[2]) if len(sys.argv) > 2 else 12
out_p = sys.argv[1]
dirs = [int(c) for c in (sys.argv[3] if len(sys.argv) > 3 else '0,1,2,3').split(',')]
ref = Image.open('/home/user/game-apk/docs/mau-nhan-vat-idle.png').convert('RGB')
h = 24 * S
ref = ref.resize((int(ref.width * h / ref.height), h), Image.LANCZOS)
W = ref.width + 14 + len(dirs) * (20 * S + 10) + 10
out = Image.new('RGBA', (W, h + 20), (20, 30, 26, 255))
out.paste(ref, (6, 10))
for i, d in enumerate(dirs):
    f = mini.render_mini(HEROES['SamuraiBlue'], d, sys.argv[4] if len(sys.argv) > 4 else 'idle', 0)
    out.alpha_composite(f.resize((20 * S, h), Image.NEAREST), (ref.width + 20 + i * (20 * S + 10), 10))
out.save(out_p)
print('ok', out.size)
