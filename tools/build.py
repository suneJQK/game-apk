"""build.py - turn the painters into shipping sprite sheets + manifest.

Outputs
-------
assets/sprites/<char>/<layer>_<variant>.png   one 11-frame strip per variant
data/manifest.json                            layers, z-order, palettes, anchors
assets/previews/*.png                         4x contact sheets for humans
"""

from __future__ import annotations

import json
import os
import sys

sys.path.insert(0, os.path.dirname(__file__))

from PIL import Image

import art
from spritelib import (Canvas, Palette, SLOTS, KEYS, OUTLINE, flatten,
                       FRAME_W, FRAME_H, contact, hex_rgba)

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SPRITES = os.path.join(ROOT, "assets", "sprites")
PREVIEWS = os.path.join(ROOT, "assets", "previews")
DATA = os.path.join(ROOT, "data")

MOUNT = {"skin": "wheat", "hair": "raven", "robe": "azure", "accent": "gold",
         "metal": "steel", "boot": "slate", "eye": "amber", "props": "amber"}

DEFAULTS = {
    "male": {
        "palette": {"skin": "wheat", "hair": "raven", "robe": "azure",
                    "accent": "gold", "metal": "steel", "boot": "slate",
                    "eye": "amber", "props": "amber"},
        "layers": {"hair": "topknot", "outfit": "outer", "face": "calm",
                   "equip_back": "none", "equip_front": "none",
                   "aura": "none", "flying": "none", "shadow": "default"},
    },
    "female": {
        "palette": {"skin": "fair", "hair": "raven", "robe": "white",
                    "accent": "jade", "metal": "steel", "boot": "leather",
                    "eye": "jade", "props": "amber"},
        "layers": {"hair": "flow", "outfit": "inner", "face": "calm",
                   "equip_back": "none", "equip_front": "none",
                   "aura": "none", "flying": "none", "shadow": "default"},
    },
}

# layer id, z, painter, variants
HAIR_VARIANTS = ["none"] + art.HAIR_STYLES
EQUIP_ALL = ["none"] + art.EQUIP


def layers_spec():
    def hair_back(c, ch, v, pose):
        art.draw_hair_back(c, ch, v, pose)

    def hair_front(c, ch, v, pose):
        art.draw_hair(c, ch, v, pose)

    def face(c, ch, v, pose):
        art.draw_face(c, ch, pose, v)

    def outfit(c, ch, v, pose):
        art.draw_outfit(c, ch, v, pose)

    def shadow(c, ch, v, pose):
        art.draw_shadow(c, pose)

    def aura(c, ch, v, pose):
        art.draw_equip(c, ch, "aura", pose)

    def flying(c, ch, v, pose):
        art.draw_equip(c, ch, "flying_sword", pose)

    def equip_back(c, ch, v, pose):
        art.draw_equip(c, ch, v, pose)

    def equip_front(c, ch, v, pose):
        art.draw_equip(c, ch, v, pose)


    return [
        {"id": "shadow", "z": 0, "fn": shadow, "variants": ["default"],
         "label": "Ground shadow"},
        {"id": "aura", "z": 1, "fn": aura, "variants": ["spirit"],
         "label": "Spirit aura"},
        {"id": "flying", "z": 2, "fn": flying, "variants": ["flying_sword"],
         "label": "Flying sword"},
        {"id": "equip_back", "z": 3, "fn": equip_back,
         "variants": art.EQUIP_BACK, "label": "Weapon (back)"},
        {"id": "hair_back", "z": 4, "fn": hair_back, "variants": art.HAIR_STYLES,
         "label": "Hair (back)"},
        {"id": "body", "z": 5, "fn": None, "variants": ["default"],
         "label": "Body"},
        {"id": "face", "z": 6, "fn": face, "variants": art.EXPRESSIONS,
         "label": "Expression"},
        {"id": "outfit", "z": 7, "fn": outfit, "variants": art.OUTFITS,
         "label": "Robe"},
        {"id": "hair", "z": 8, "fn": hair_front, "variants": art.HAIR_STYLES,
         "label": "Hair (front)"},
        {"id": "hand_front", "z": 9, "fn": None, "variants": ["default"],
         "label": "Hands"},
        {"id": "equip_front", "z": 10, "fn": equip_front,
         "variants": art.EQUIP_FRONT, "label": "Accessory"},
    ]


def build_character(ch: str, spec, pal_default: dict) -> dict:
    out_dir = os.path.join(SPRITES, ch)
    os.makedirs(out_dir, exist_ok=True)
    pal = Palette(pal_default)
    layer_meta = []

    # the body painter yields two canvases (body + hands-in-front): render the
    # whole frame set once and write both sheets from it
    body_sheets: dict[str, list[Image.Image]] = {"body": [], "hand_front": []}
    for (_anim, _f, pose) in art.POSE_INDEX:
        bc = Canvas()
        front = Canvas()
        art.draw_body(bc, front, ch, pose)
        bc.outline()
        if front.p and not getattr(front, "_outlined", False):
            front.outline()
        body_sheets["body"].append(flatten([bc], pal))
        body_sheets["hand_front"].append(
            flatten([front] if front.p else [], pal))

    for layer in spec:
        lid, z, fn = layer["id"], layer["z"], layer["fn"]
        vmeta = []
        for v in layer["variants"]:
            if lid in body_sheets:
                frames = body_sheets[lid] if v == "default" else []
                if not frames:
                    continue
            else:
                frames = []
                for (_anim, _f, pose) in art.POSE_INDEX:
                    c = Canvas()
                    fn(c, ch, v, pose)
                    frames.append(flatten([c], pal))
            sheet = Image.new("RGBA", (FRAME_W * len(frames), FRAME_H),
                              (0, 0, 0, 0))
            for i, f in enumerate(frames):
                sheet.paste(f, (i * FRAME_W, 0))
            fname = f"{lid}_{v}.png"
            sheet.save(os.path.join(out_dir, fname))
            vmeta.append({"id": v, "file": f"{ch}/{fname}"})
        layer_meta.append({"id": lid, "z": z, "label": layer["label"],
                           "variants": vmeta, "recolor": list(SLOTS)})
    return layer_meta


def main() -> None:
    for d in (SPRITES, PREVIEWS, DATA):
        os.makedirs(d, exist_ok=True)

    spec = layers_spec()
    characters = {}
    for ch in ("male", "female"):
        characters[ch] = build_character(ch, spec, DEFAULTS[ch]["palette"])

    # ---- manifest ------------------------------------------------------
    palette_hex = {slot: {v: [f"#{c.lstrip('#')}" for c in cols]
                          for v, cols in variants.items()}
                   for slot, variants in SLOTS.items()}
    keymap = {}
    for k, (kind, ref) in KEYS.items():
        if kind in ("static", "rgba"):
            continue
        keymap[k] = [kind, ref]

    manifest = {
        "name": "xianxia-cultivator-sprites",
        "version": 1,
        "generator": "tools/build.py",
        "frame": {"w": FRAME_W, "h": FRAME_H},
        "outline": OUTLINE,
        "frame_count": art.FRAME_COUNT,
        "animations": [
            {"id": a["id"], "fps": a["fps"], "loop": a["loop"],
             "frames": art.anim_frames(a["id"])}
            for a in art.ANIMS
        ],
        "frames": [
            {"index": i, "anim": a, "frame": f, "pose": p}
            for i, (a, f, p) in enumerate(art.POSE_INDEX)
        ],
        "slots": {s: list(v.keys()) for s, v in SLOTS.items()},
        "palettes": palette_hex,
        "keymap": keymap,
        "static_colors": {k: v[1] for k, v in KEYS.items()
                          if v[0] in ("static", "rgba")},
        "builds": {
            "male": {"shoulder_w": 16, "head_w": 14, "height": 37},
            "female": {"shoulder_w": 16, "head_w": 14, "height": 37},
        },
        "anchors": {
            "head": [15.5, 12],
            "chest": [15.5, 24],
            "waist": [15.5, 28],
            "hand_left": [8, 31],
            "hand_right": [23, 31],
            "feet": [15.5, 42],
        },
        "characters": {
            "male": {"label": "Male cultivator", "layers": characters["male"],
                     "defaults": DEFAULTS["male"]},
            "female": {"label": "Female cultivator",
                       "layers": characters["female"],
                       "defaults": DEFAULTS["female"]},
        },
        "z_order": [l["id"] for l in sorted(
            [{"id": l["id"], "z": l["z"]} for l in spec],
            key=lambda x: x["z"])],
    }
    with open(os.path.join(DATA, "manifest.json"), "w") as fh:
        json.dump(manifest, fh, indent=2)

    # ---- previews ------------------------------------------------------
    build_previews()
    print(f"built {len(characters)} characters, "
          f"{sum(len(c) for c in characters.values())} layer groups, "
          f"{art.FRAME_COUNT} frames each")


# --------------------------------------------------------------------------
# previews
# --------------------------------------------------------------------------

def compose(ch: str, pal_choices: dict, opts: dict, frame: int) -> Image.Image:
    """Compose one frame - used by the preview writer and checkable by eye."""
    import art as A
    pal = Palette(pal_choices)
    pose = art.POSE_INDEX[frame][2]
    layers: list[Canvas] = []

    def mk(fn, *a):
        c = Canvas()
        fn(c, *a)
        return c

    if opts.get("shadow", True):
        layers.append(mk(A.draw_shadow, pose))
    if opts.get("aura"):
        layers.append(mk(A.draw_equip, ch, "aura", pose))
    if opts.get("flying"):
        layers.append(mk(A.draw_equip, ch, "flying_sword", pose))
    if opts.get("equip_back"):
        layers.append(mk(A.draw_equip, ch, opts["equip_back"], pose))
    layers.append(mk(A.draw_hair_back, ch, opts.get("hair", "topknot"), pose))
    front = Canvas()
    body_c = Canvas()
    A.draw_body(body_c, front, ch, pose)
    body_c.outline()
    layers.append(body_c)
    layers.append(mk(A.draw_face, ch, pose, opts.get("face", "calm")))
    oc = Canvas()
    A.draw_outfit(oc, ch, opts.get("outfit", "outer"), pose)
    oc.outline()
    layers.append(oc)
    hc = Canvas()
    A.draw_hair(hc, ch, opts.get("hair", "topknot"), pose)
    hc.outline()
    layers.append(hc)
    if front.p:
        if not getattr(front, "_outlined", False):
            front.outline()
        layers.append(front)
    if opts.get("equip_front"):
        ec = Canvas()
        A.draw_equip(ec, ch, opts["equip_front"], pose)
        ec.outline()
        layers.append(ec)
    return flatten(layers, pal)


def build_previews() -> None:
    # 1. animation sheet per character (all frames, 4x)
    for ch in ("male", "female"):
        d = DEFAULTS[ch]["palette"]
        lay = DEFAULTS[ch]["layers"]
        frames = [compose(ch, d, {"hair": lay["hair"],
                                  "outfit": lay["outfit"]}, i)
                  for i in range(art.FRAME_COUNT)]
        contact(frames, cols=art.FRAME_COUNT, scale=4).save(
            os.path.join(PREVIEWS, f"animations_{ch}.png"))

    # 2. hair styles
    for ch in ("male", "female"):
        d = DEFAULTS[ch]["palette"]
        lay = DEFAULTS[ch]["layers"]
        frames = [compose(ch, d, {"hair": h, "outfit": lay["outfit"]}, 0)
                  for h in art.HAIR_STYLES]
        contact(frames, cols=len(art.HAIR_STYLES), scale=5).save(
            os.path.join(PREVIEWS, f"hair_{ch}.png"))

    # 3. outfits
    for ch in ("male", "female"):
        d = DEFAULTS[ch]["palette"]
        frames = [compose(ch, d, {"hair": DEFAULTS[ch]["layers"]["hair"],
                                  "outfit": o}, 0)
                  for o in art.OUTFITS]
        contact(frames, cols=len(art.OUTFITS), scale=5).save(
            os.path.join(PREVIEWS, f"outfits_{ch}.png"))

    # 4. equipment
    d = DEFAULTS["male"]["palette"]
    frames = []
    for e in art.EQUIP:
        opts = {"hair": "topknot", "outfit": "outer"}
        if e in art.EQUIP_FRONT:
            opts["equip_front"] = e
        elif e in art.EQUIP_BACK:
            opts["equip_back"] = e
        elif e == "aura":
            opts["aura"] = True
        elif e == "flying_sword":
            opts["flying"] = True
        frames.append(compose("male", d, opts, 0))
    contact(frames, cols=len(art.EQUIP), scale=5).save(
        os.path.join(PREVIEWS, "equipment.png"))

    # 5. hero lineup
    lineup = [
        ("male", {"skin": "wheat", "hair": "raven", "robe": "azure",
                  "accent": "gold", "metal": "steel", "boot": "slate",
                  "eye": "amber", "props": "amber"},
         {"hair": "topknot", "outfit": "outer", "equip_front": "sword_waist"}),
        ("female", {"skin": "fair", "hair": "raven", "robe": "white",
                    "accent": "jade", "metal": "steel", "boot": "leather",
                    "eye": "jade", "props": "celadon"},
         {"hair": "flow", "outfit": "inner", "equip_front": "pendant"}),
        ("male", {"skin": "tan", "hair": "crimson", "robe": "crimson",
                  "accent": "gold", "metal": "bronze", "boot": "leather",
                  "eye": "amber", "props": "amber"},
         {"hair": "mane", "outfit": "elder", "equip_back": "sword_back"}),
        ("female", {"skin": "fair", "hair": "inkblue", "robe": "jade",
                    "accent": "gold", "metal": "steel", "boot": "white",
                    "eye": "violet", "props": "celadon"},
         {"hair": "bun", "outfit": "outer", "equip_front": "fan"}),
        ("male", {"skin": "deep", "hair": "silver", "robe": "ash",
                  "accent": "ink", "metal": "blackiron", "boot": "black",
                  "eye": "obsidian", "props": "obsidian"},
         {"hair": "ponytail", "outfit": "inner", "equip_front": "gourd",
          "aura": True}),
        ("female", {"skin": "wheat", "hair": "raven", "robe": "purple",
                    "accent": "jade", "metal": "steel", "boot": "slate",
                    "eye": "jade", "props": "celadon"},
         {"hair": "flow", "outfit": "elder", "equip_front": "hairpin",
          "flying": True, "face": "fierce"}),
    ]
    frames = [compose(ch, pal, opts, 0) for ch, pal, opts in lineup]
    contact(frames, cols=len(lineup), scale=6, bg="#232a33").save(
        os.path.join(PREVIEWS, "lineup.png"))

    # 6. palette showcase: same character, different dyes
    combos = [
        ({"robe": "azure", "accent": "gold", "hair": "raven"}, "azure / gold"),
        ({"robe": "white", "accent": "jade", "hair": "silver"}, "white / jade"),
        ({"robe": "crimson", "accent": "gold", "hair": "chestnut"}, "crimson"),
        ({"robe": "jade", "accent": "ink", "hair": "inkblue"}, "jade / ink"),
        ({"robe": "purple", "accent": "jade", "hair": "raven"}, "violet"),
    ]
    frames = []
    for d2, _label in combos:
        pal = dict(DEFAULTS["female"]["palette"])
        pal.update(d2)
        frames.append(compose("female", pal, {"hair": "flow", "outfit": "inner"}, 0))
    contact(frames, cols=len(combos), scale=5).save(
        os.path.join(PREVIEWS, "palettes.png"))


if __name__ == "__main__":
    main()
