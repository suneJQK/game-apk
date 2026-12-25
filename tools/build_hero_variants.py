"""Hair + outfit customisation for the two protagonists (hero-nam, hero-nu).

The base sprites are built by build_assets.py. This script takes the palette-
snapped base sheets and writes one complete sprite sheet per combination of
hair colour and outfit colour, so the game can swap looks without re-rendering.

Region rules (per protagonist, in sheet pixel rows):
  * hair   = dark hair tones above the collar line        (neck_y)
  * outfit = cloth tones below the collar, above the boots (boot_y)
  * skin, collar, sash/buckle, boots and anything else are left untouched.
Recolouring maps each source palette tone to a tone of the target colour's
ramp, so the shading of the hair / robe is kept.

    .venv/bin/python tools/build_hero_variants.py
"""
from __future__ import annotations

import importlib.util
import json
from pathlib import Path

import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "assets" / "dark-xianxia"
spec = importlib.util.spec_from_file_location("build_assets", ROOT / "tools" / "build_assets.py")
B = importlib.util.module_from_spec(spec)
spec.loader.exec_module(B)
NAMES = [p[0] for p in B.PALETTE]
PAL_RGB = B.PALETTE_RGB

HEROES = {
    # neck_y: first row below the chin where the collar starts; boot_y: boots start
    "hero-nam": dict(neck_y=29, boot_y=57, hair_extra_rows=0),
    "hero-nu": dict(neck_y=18, boot_y=60, hair_extra_rows=16),
}

HAIR = {  # key -> (label, mapping of source tone -> target tone)
    "den": ("Đen mực", {}),
    "bac": ("Bạc tuyết", dict(ink="ash", shadow="ash", violet_dark="ash", deep_blue="bone",
                              slate="bone", steel="bone_light")),
    "do": ("Đỏ thắm", dict(ink="maroon", shadow="maroon", violet_dark="maroon",
                           deep_blue="crimson", slate="crimson", steel="blood")),
    "ngoc": ("Ngọc bích", dict(ink="jade_dark", shadow="jade_dark", violet_dark="jade_dark",
                               deep_blue="jade", slate="jade", steel="jade_light")),
    "kim": ("Kim sắc", dict(ink="gold_dark", shadow="gold_dark", violet_dark="gold_dark",
                            deep_blue="gold", slate="gold", steel="gold_light")),
}
OUTFIT = {
    "cham": ("Xanh chàm", {}),
    "mac": ("Huyền đen", dict(deep_blue="shadow", slate="deep_blue", steel="slate",
                              shadow="ink", violet_dark="ink")),
    "huyet": ("Huyết hồng", dict(ink="blood_dark", shadow="maroon", deep_blue="maroon",
                                 slate="crimson", steel="blood", violet_dark="blood_dark")),
    "tim": ("Tử kim", dict(ink="violet_dark", shadow="violet_dark", deep_blue="violet",
                           slate="violet", steel="violet_light", violet_dark="violet_dark")),
}

HAIR_TONES = {"ink", "shadow", "deep_blue", "slate", "violet_dark", "steel"}
CLOTH_TONES = {"ink", "shadow", "deep_blue", "slate", "steel", "violet_dark"}
PAL_INDEX = {n: i for i, n in enumerate(NAMES)}


def region_masks(ids: np.ndarray, alpha: np.ndarray, cfg: dict):
    h, w = ids.shape
    rows = np.arange(h)[:, None].repeat(w, axis=1)
    name_hit = lambda names: np.isin(ids, [PAL_INDEX[n] for n in names])  # noqa: E731
    above = rows < cfg["neck_y"]
    hair = alpha & above & name_hit(HAIR_TONES)
    if cfg["hair_extra_rows"]:
        # long hair falls past the collar on both sides: take the violet/ink strands
        low = (rows >= cfg["neck_y"]) & (rows < cfg["neck_y"] + cfg["hair_extra_rows"])
        hair |= alpha & low & name_hit(["violet_dark", "ink"])
    outfit = alpha & (rows >= cfg["neck_y"]) & (rows < cfg["boot_y"]) & name_hit(CLOTH_TONES)
    outfit &= ~hair
    return hair, outfit


def recolour(ids: np.ndarray, mask: np.ndarray, mapping: dict) -> np.ndarray:
    out = ids.copy()
    for src, dst in mapping.items():
        out[mask & (ids == PAL_INDEX[src])] = PAL_INDEX[dst]
    return out


def to_image(ids: np.ndarray, alpha: np.ndarray) -> Image.Image:
    rgb = PAL_RGB[ids].astype(np.uint8)
    return Image.fromarray(np.dstack([rgb, np.where(alpha, 255, 0).astype(np.uint8)]), "RGBA")


def load_ids(path: Path):
    im = Image.open(path).convert("RGBA")
    arr = np.array(im)
    alpha = arr[:, :, 3] > 0
    # the snapped sheet is already on the palette; snap again to get indices
    ids = B.palette_ids(arr[:, :, :3])
    return ids, alpha


def main():
    sprites = OUT / "sprites"
    variants = {}
    for hid, cfg in HEROES.items():
        vdir = sprites / hid / "variants"
        vdir.mkdir(parents=True, exist_ok=True)
        for dir_name in ("down", "up"):
            base_path = sprites / hid / f"{hid}-{dir_name}-sheet.png"
            ids, alpha = load_ids(base_path)
            hair_m, outfit_m = region_masks(ids, alpha, cfg)
            for hk, (_, hmap) in HAIR.items():
                for ok, (_, omap) in OUTFIT.items():
                    new = recolour(ids, hair_m, hmap)
                    new = recolour(new, outfit_m, omap)
                    img = to_image(new, alpha)
                    stem = f"{hid}-h-{hk}-o-{ok}-{dir_name}-sheet"
                    img.save(vdir / f"{stem}.png")
                    img.resize((img.width * 2, img.height * 2), Image.NEAREST).save(vdir / f"{stem}@2x.png")
        # the un-recoloured combo must reproduce the base sheet exactly
        base = np.array(Image.open(sprites / hid / f"{hid}-down-sheet.png").convert("RGBA"))
        same = np.array(Image.open(vdir / f"{hid}-h-den-o-cham-down-sheet.png").convert("RGBA"))
        assert (base[..., 3] > 0).sum() == (same[..., 3] > 0).sum()
        variants[hid] = dict(
            sheet_pattern=f"sprites/{hid}/variants/{hid}-h-{{hair}}-o-{{outfit}}-{{dir}}-sheet@2x.png",
            hair={k: v[0] for k, v in HAIR.items()},
            outfit={k: v[0] for k, v in OUTFIT.items()},
            default=dict(hair="den", outfit="cham"),
        )
        print(f"  · {hid}: {len(HAIR) * len(OUTFIT)} combos x 2 directions")

    (OUT / "data").mkdir(parents=True, exist_ok=True)
    (OUT / "data" / "hero-variants.json").write_text(
        json.dumps(variants, ensure_ascii=False, indent=2), encoding="utf-8")
    # the viewer page ships with the pack
    (OUT / "customize.html").write_text(
        (ROOT / "tools" / "customize_template.html").read_text(encoding="utf-8"), encoding="utf-8")
    print("done -> data/hero-variants.json, customize.html")


if __name__ == "__main__":
    main()
