#!/usr/bin/env python3
"""Sinh preview.html từ manifest.json (chạy từ repo root)."""
import json, html, collections, os
BASE = os.path.join(os.path.dirname(__file__), '..')
m = json.load(open(os.path.join(BASE, 'manifest.json')))
groups = collections.OrderedDict()
for a in m['assets']:
    groups.setdefault(a['category'], []).append(a)

cards_tpl = """      <figure class="card{trans}">
        <div class="thumb"><img src="{path}" alt="{path}" loading="lazy"></div>
        <figcaption>
          <code>{path}</code>
          <span class="meta">{w}×{h} · lưới {grid} · ô ~{cell}</span>
          <span class="desc">{desc}</span>
        </figcaption>
      </figure>"""
sections, nav = [], []
for cat, items in groups.items():
    anchor = 'cat-' + ''.join(ch for ch in cat if ch.isalnum()).lower()
    nav.append(f'<a href="#{anchor}">{html.escape(cat)} ({len(items)})</a>')
    cards = []
    for a in items:
        grid = f"{a['cols']}×{a['rows']}" if a['cols'] > 1 else "1 hình"
        desc = ' · '.join(a['content'][:6])
        cards.append(cards_tpl.format(path=a['path'], w=a['w'], h=a['h'], grid=grid,
            cell=a['cell'], desc=html.escape(desc),
            trans=' transparent' if a['transparent'] else ''))
    sections.append(f"""    <section id="{anchor}">
      <h2>{html.escape(cat)}<small>{len(items)} file</small></h2>
      <div class="grid">
{chr(10).join(cards)}
      </div>
    </section>""")
total = len(m['assets'])
doc = f"""<!DOCTYPE html>
<html lang="vi">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Preview — {html.escape(m['title'])}</title>
<style>
  :root {{ color-scheme: dark; }}
  * {{ box-sizing: border-box; }}
  body {{ margin:0; background:#14161c; color:#e8e6df;
         font:15px/1.55 "Segoe UI",system-ui,sans-serif; }}
  header {{ padding:28px 24px 10px; border-bottom:1px solid #2a2e38; }}
  h1 {{ margin:0 0 6px; font-size:24px; color:#ffd75e; }}
  .sub {{ color:#9aa3b2; font-size:13px; }}
  nav {{ display:flex; flex-wrap:wrap; gap:8px; margin-top:14px; }}
  nav a {{ color:#7ec8ff; background:#1d222c; border:1px solid #2a2e38;
          border-radius:999px; padding:4px 12px; font-size:13px; text-decoration:none; }}
  nav a:hover {{ border-color:#7ec8ff; }}
  section {{ padding:18px 24px 4px; }}
  h2 {{ font-size:17px; color:#8fe3a0; margin:8px 0 12px; }}
  h2 small {{ color:#6b7280; font-weight:400; margin-left:8px; font-size:12px; }}
  .grid {{ display:grid; grid-template-columns:repeat(auto-fill,minmax(300px,1fr)); gap:16px; }}
  .card {{ margin:0; background:#1b1f28; border:1px solid #2a2e38; border-radius:10px;
          overflow:hidden; display:flex; flex-direction:column; }}
  .thumb {{ height:240px; display:flex; align-items:center; justify-content:center;
           padding:10px; overflow:hidden; }}
  .card.transparent .thumb {{
    background-color:#20242e;
    background-image:linear-gradient(45deg,#2a2f3a 25%,transparent 25%),
                     linear-gradient(-45deg,#2a2f3a 25%,transparent 25%),
                     linear-gradient(45deg,transparent 75%,#2a2f3a 75%),
                     linear-gradient(-45deg,transparent 75%,#2a2f3a 75%);
    background-size:20px 20px;
    background-position:0 0,0 10px,10px -10px,-10px 0; }}
  .card:not(.transparent) .thumb {{ background:#0d0f14; }}
  .thumb img {{ max-width:100%; max-height:100%; image-rendering:pixelated;
               object-fit:contain; }}
  figcaption {{ padding:10px 12px 12px; display:flex; flex-direction:column; gap:3px; }}
  code {{ color:#ffd75e; font-size:12.5px; word-break:break-all; }}
  .meta {{ color:#7ec8ff; font-size:12px; }}
  .desc {{ color:#9aa3b2; font-size:12.5px; }}
  footer {{ padding:20px 24px 30px; color:#6b7280; font-size:12.5px;
           border-top:1px solid #2a2e38; margin-top:22px; }}
  footer code {{ color:#8fe3a0; }}
</style>
</head>
<body>
<header>
  <h1>{html.escape(m['title'])}</h1>
  <div class="sub">{total} file PNG · {html.escape(m['style'])} · phiên bản {m['version']} ({m['generated']}) —
    sheet nền caro = PNG trong suốt</div>
  <nav>{chr(10).join('    ' + n for n in nav)}</nav>
</header>
<main>
{chr(10).join(sections)}
</main>
<footer>
  Danh mục máy: <code>manifest.json</code> · Xóa nền magenta: <code>tools/key.sh</code> ·
  Sinh lại preview: <code>python3 tools/build-preview.py</code> ·
  Cắt sprite: ô = w/cols × h/rows (xem README)
</footer>
</body>
</html>
"""
open(os.path.join(BASE, 'preview.html'), 'w').write(doc)
print(f"preview.html: {len(doc)} bytes, {total} assets, {len(groups)} nhóm")
