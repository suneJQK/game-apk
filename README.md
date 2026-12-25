# Xianxia Cultivator Sprites

A layered pixel-art character set for a cultivation (仙侠 / xianxia) game:
one male and one female cultivator, built as **independently swappable
layers** so appearance and equipment can be customised at runtime.

32 × 48 px frames · dark 1 px outline · tight limited palettes · 11 animation
frames · every colour driven by palette slots.

![Lineup](assets/previews/lineup.png)

---

## What's in the set

| | |
|---|---|
| Characters | male, female (different builds, jaws, sleeves) |
| Animations | `idle` (2f), `walk` (4f), `meditate` (2f), `cast` (3f) = 11 frames |
| Hairstyles | top-knot, long flow, twin loops, wild mane, ponytail |
| Robes | outer disciple, inner sect, elder (mantle + embroidered hem) |
| Expressions | calm, serene (closed eyes), fierce |
| Equipment | back greatsword, jian at hip, folding fan, wine gourd, jade pendant, jade hairpin, flying sword, spirit aura |
| Dyes | 4 skins · 5 hair · 6 robe · 4 trim · 4 eyes · 4 boots · 3 metals · 3 props |

**124 million** distinct looks — every one of them a pure layer stack, no
pre-baked combinations.

![Animations](assets/previews/animations_female.png)

---

## Quick start

```bash
python3 tools/build.py       # render sheets + data/manifest.json
python3 tools/validate.py    # integrity check (files, frames, palettes)
python3 tools/serve.py 8080  # character studio -> http://localhost:8080/
node tools/check_demo.js     # headless smoke test of the studio
```

Requires Python 3.9+ with Pillow (`pip install pillow`).

The studio (`web/index.html`) lets you flip through characters, hairstyles,
robes, expressions, dyes and equipment live, and exports the current look as
JSON for saving to a character sheet.

---

## How compositing works

Every layer is a horizontal strip: frame *i* sits at `x = i * 32`, so a strip is
`32 × frame_count` wide and 48 px tall. Draw the layers of a character in `z`
order and you have the sprite.

```js
const layers = manifest.characters.male.layers
  .filter(l => choices[l.id] !== "none")            // skip "none" slots
  .sort((a, b) => a.z - b.z);

for (const layer of layers) {
  const strip = await load(layer.variants.find(v => v.id === choices[layer.id]).file);
  ctx.drawImage(strip, frame * 32, 0, 32, 48,   // source frame
                      0, 0, 32, 48);            // destination
}
```

### Layer stack

| z | layer | variants | notes |
|---|-------|----------|-------|
| 0 | `shadow` | default | ground contact; drop it when flying |
| 1 | `aura` | spirit | spirit haze, semi-transparent |
| 2 | `flying` | flying_sword | sword hovering under the feet |
| 3 | `equip_back` | sword_back | behind the body |
| 4 | `hair_back` | 5 styles | long hair that falls behind the shoulders |
| 5 | `body` | — | skin, neck, legs, boots |
| 6 | `face` | calm / serene / fierce | brows, eyes, mouth |
| 7 | `outfit` | outer / inner / elder | robe, sleeves, collar, sash |
| 8 | `hair` | 5 styles | cap, fringe, side locks |
| 9 | `hand_front` | — | hands drawn over the robe (down pose, mudra, casting) |
| 10 | `equip_front` | 5 items | at the hip / in hand / on the chest |

`hand_front` is nearly empty in the idle and walk poses on purpose: the hands
only need to be in front when the robe would otherwise cover them.

### Anchors

`manifest.anchors` gives frame-local attachment points (`head`, `chest`,
`waist`, `hand_left`, `hand_right`, `feet`) if you want to attach VFX or UI
indicators without hard-coding pixel offsets.

---

## Recolouring

No layer is pre-dyed. Each painter draws *material keys* (`h` hair base,
`R` robe shade, `a` accent…) which resolve through palette slots, and the
manifest publishes every colour each slot can take:

```json
"slots":   { "robe": ["azure", "white", "jade", …] },
"palettes":{ "robe": { "azure": ["#4d6fa8", "#334d78", "#829dcb"], … } },
"keymap":  { "r": ["robe", 0], "R": ["robe", 1], "q": ["robe", 2], … }
```

So a dye is a pixel-value remap: build a map from *every* possible colour of a
slot to the chosen variant's colours, then rewrite the strip once and cache it.
That is exactly what `web/index.html` does (`colorMap` / `getLayerStrip`), and
`tools/validate.py` fails the build if two slots ever share a colour, because
that would make the remap ambiguous.

Because materials are keys, a single layer serves all dyes — the whole set is
~300 KB of PNG.

---

## Adding content

Everything is procedural, in `tools/art.py`:

* **New hairstyle** – add an id to `art.HAIR_STYLES` and a left-half span
  table to `_HAIR_FRONT` (below row 11 it is just the face-framing lock; give
  its length in `_LOCK_END`), then style-specific extras in `draw_hair` and a
  back mass in `draw_hair_back`.
* **New robe** – add an id to `art.OUTFITS` and branch in `draw_outfit`
  (collar trim, hem treatment, mantle). The silhouette lives in
  `BUILDS[char]["robe"]`, one span per row; the sleeve/torso split comes from
  `BUILDS[char]["torso"]` and is drawn as an internal outline.
* **New equipment** – add to `EQUIP_FRONT` / `EQUIP_BACK` / `EQUIP_EXTRA` and
  paint it in `draw_equip`. Use `b["hand"]` for hand-held props.
* **New colour** – add a variant to `SLOTS` in `tools/spritelib.py`; it shows
  up in the manifest and in the studio's swatches automatically.

The builds (`MALE` / `FEMALE` dicts) hold the anatomy — head rows, neck, torso
columns, sash row, hands, boots — so proportion tweaks stay in one place. Run
`tools/build.py` then `tools/validate.py` after any change.

### Row budget

Vertical layout of a frame, so new details land on the right row:

| rows | what |
|---|---|
| 1–4 | knot / buns / ponytail tie |
| 4–8 | hair cap |
| 6–18 | head (13 rows, 12 wide at the cheeks) |
| 9 | underside of the fringe |
| 10 | brows (kept clear of the fringe: brow columns 13–14 / 17–18) |
| 11–14 | eyes (4 × 3: lash, sclera + iris + highlight, lower lid) |
| 15 / 16 | nose / mouth |
| 19–20 | neck (4 wide, in the chin's shadow) |
| 21–30 | torso and sleeves, sash at 26–27 |
| 31–36 | skirt |
| 37–43 | ankles and boots |
| 44–45 | ground shadow (40–41 when seated) |

### Animating

`art.ANIMS` declares frame counts, fps and pose flags (`bob`, `leg`, `sit`,
`arms`, `orb`). Frames are global and shared by every layer, so adding an
animation means adding a pose entry — all layers re-render together and stay in
sync.

---

## Repository layout

```
assets/sprites/<char>/<layer>_<variant>.png   frame strips (the shipping art)
assets/previews/*.png                         4-6x contact sheets for humans
data/manifest.json                            layers, z-order, palettes, anchors
web/index.html                                character studio (no build step)
tools/art.py                                  character painters
tools/spritelib.py                            pixel engine + palettes
tools/build.py                                renders sheets + manifest + previews
tools/validate.py                             asset integrity check
tools/check_demo.js                           headless studio smoke test
tools/serve.py                                static server for the studio
```

The five `tải xuống*.png` files are the original creature reference sheets that
set this project's palette and outline weight.
