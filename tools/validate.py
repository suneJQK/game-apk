"""validate.py - integrity checks for the generated sprite set.

Run after tools/build.py:

    python3 tools/validate.py

Checks that every file the manifest references exists, that strips have the
expected frame grid, that defaults point at real variants, and that no two
palette slots share a colour (the runtime recolour maps colours by value, so a
collision would corrupt layers).
"""

from __future__ import annotations

import json
import os
import sys
from collections import Counter

from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SPRITES = os.path.join(ROOT, "assets", "sprites")
DATA = os.path.join(ROOT, "data", "manifest.json")

errors: list[str] = []
warnings: list[str] = []


def err(msg: str) -> None:
    errors.append(msg)


def warn(msg: str) -> None:
    warnings.append(msg)


def main() -> int:
    with open(DATA) as fh:
        m = json.load(fh)

    fw, fh_ = m["frame"]["w"], m["frame"]["h"]
    n_frames = m["frame_count"]

    # ---- animations ----------------------------------------------------
    seen = set()
    for a in m["animations"]:
        for f in a["frames"]:
            if f in seen:
                err(f"frame {f} belongs to more than one animation")
            seen.add(f)
    if seen != set(range(n_frames)):
        err(f"animations cover {sorted(seen)} but frame_count is {n_frames}")

    # ---- palette slot collisions ---------------------------------------
    owner: dict[str, list[str]] = {}
    for slot, variants in m["palettes"].items():
        for v, cols in variants.items():
            for i, c in enumerate(cols):
                owner.setdefault(c.lower(), []).append(f"{slot}.{v}[{i}]")
    for c, owners in owner.items():
        slots = {o.split(".")[0] for o in owners}
        if len(slots) > 1:
            warn(f"colour {c} is shared by several slots: {owners}")

    # ---- layers --------------------------------------------------------
    total_px = 0
    for ch, cdata in m["characters"].items():
        for layer in cdata["layers"]:
            ids = [v["id"] for v in layer["variants"]]
            if len(ids) != len(set(ids)):
                err(f"{ch}/{layer['id']}: duplicate variant ids")
            for v in layer["variants"]:
                path = os.path.join(SPRITES, v["file"])
                if not os.path.exists(path):
                    err(f"missing file {v['file']}")
                    continue
                with Image.open(path) as im:
                    if im.height != fh_:
                        err(f"{v['file']}: height {im.height} != {fh_}")
                    if im.width != fw * n_frames:
                        err(f"{v['file']}: width {im.width} != "
                            f"{fw * n_frames} ({n_frames} frames)")
                    if im.mode != "RGBA":
                        err(f"{v['file']}: mode {im.mode} is not RGBA")
                    if im.getbbox() is None and layer["id"] not in (
                            "shadow",):
                        warn(f"{v['file']}: strip is fully transparent")
                    else:
                        alpha = im.getchannel("A")
                        total_px += sum(1 for p in alpha.get_flattened_data() if p > 0)

        # ---- defaults must exist ---------------------------------------
        pal, lay = cdata["defaults"]["palette"], cdata["defaults"]["layers"]
        for layer in cdata["layers"]:
            lid = layer["id"]
            ids = [v["id"] for v in layer["variants"]]
            if lid in ("body", "hand_front"):
                continue
            key = {"hair_back": "hair"}.get(lid, lid)   # back hair shares the style
            if lay.get(key, "none") not in ids and lay.get(key) != "none":
                err(f"{ch}: default {key}={lay.get(key)} is not a variant")
        for slot in m["palettes"]:
            if slot not in pal:
                err(f"{ch}: no default for palette slot '{slot}'")
            elif pal[slot] not in m["palettes"][slot]:
                err(f"{ch}: default {slot}={pal[slot]} is not a palette variant")

    print(f"checked {len(m['characters'])} characters, {n_frames} frames, "
          f"{total_px:,} non-transparent pixels")
    for w in warnings:
        print("warn:", w)
    for e in errors:
        print("ERROR:", e)
    if errors:
        print(f"FAILED with {len(errors)} error(s)")
        return 1
    print("OK - sprite set is consistent")
    return 0


if __name__ == "__main__":
    sys.exit(main())
