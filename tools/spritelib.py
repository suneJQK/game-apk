"""spritelib - a tiny, deterministic pixel-art engine for the xianxia sprite set.

Everything is drawn on an integer grid of "material keys" (single letters) which
are resolved to real colours through a Palette.  Because layers are authored in
keys, the whole sprite set is re-colourable at runtime: the browser only has to
swap the RGB triples listed in the manifest.

No anti-aliasing anywhere - pure pixels, limited palettes, 1px dark outline,
matching the look of the creature sheets already in the repository
(outline #141b1b, chibi proportions, warm limited palette).
"""

from __future__ import annotations

from PIL import Image

# --------------------------------------------------------------------------
# canvas geometry
# --------------------------------------------------------------------------

FRAME_W, FRAME_H = 32, 48
CX = 15.5  # mirrored centre line of the frame

OUTLINE = "#141b1b"  # the exact outline colour used by the existing repo art

WHITE_HOT = "#fffaf2"  # eye highlight / specular, never recoloured
EYE_DARK = "#241c1c"   # pupil, never recoloured

# --------------------------------------------------------------------------
# palettes - every slot is (base, shade, light[, extra])
# --------------------------------------------------------------------------

SLOTS = {
    "skin": {
        "fair":   ("#f7d2ae", "#dba57f", "#ffe8d1", "#e8948a"),
        "wheat":  ("#eec096", "#c98f66", "#ffd9b4", "#dd8378"),
        "tan":    ("#d8a077", "#ac7350", "#f0c096", "#c96f66"),
        "deep":   ("#a9714e", "#7d4d33", "#c69067", "#a3564f"),
    },
    "hair": {
        "raven":    ("#31303f", "#1c1b26", "#5b5872"),
        "silver":   ("#e9ecf4", "#b2b8cb", "#f7f9ff"),
        "chestnut": ("#7a4b2f", "#52301c", "#a86c42"),
        "inkblue":  ("#33456e", "#1f2a49", "#4f6a9c"),
        "crimson":  ("#8f2f38", "#5f1b22", "#bd4f53"),
    },
    "robe": {
        "azure":   ("#4d6fa8", "#334d78", "#829dcb"),
        "white":   ("#efe7dc", "#c9bdaa", "#fffaf1"),
        "jade":    ("#4f9069", "#356a48", "#7fba92"),
        "crimson": ("#a83c46", "#77232c", "#cf6c71"),
        "purple":  ("#6b4a8c", "#4a3163", "#9172b3"),
        "ash":     ("#6d6a74", "#4d4a55", "#96919d"),
    },
    "accent": {
        "gold":    ("#e2ab4a", "#b07d2b", "#f8d78c"),
        "jade":    ("#79c9a0", "#4e9573", "#b3ecc9"),
        "crimson": ("#b8454e", "#82252e", "#dc7678"),
        "ink":     ("#3a3d4a", "#24262f", "#5b5f70"),
    },
    "metal": {
        "steel":     ("#cfd7e2", "#96a1b2", "#ffffff"),
        "bronze":    ("#c39a5c", "#94703c", "#e8c68d"),
        "blackiron": ("#4a4f5c", "#31343d", "#71788a"),
    },
    "boot": {
        "leather": ("#8a5a3b", "#5f3b25", "#b07c53"),
        "black":   ("#3d3f4a", "#282a31", "#5f6272"),
        "white":   ("#e6dfd3", "#bfb5a5", "#fff9ef"),
        "slate":   ("#59616f", "#3b414c", "#7d8797"),
    },
    "props": {
        "amber":    ("#c98b45", "#8f5c24", "#e6b97a"),
        "celadon":  ("#7fb8a6", "#527f72", "#b6e0d1"),
        "obsidian": ("#4a4652", "#2d2a33", "#6f6a7a"),
    },
    "eye": {
        "amber":    ("#e8a33c",),
        "jade":     ("#5fbb8a",),
        "violet":   ("#9a6ec9",),
        "obsidian": ("#2f3340",),
    },
}

# key letter -> (slot, index in the slot tuple)  |  special static colours
KEYS = {
    "o": ("static", OUTLINE),
    "s": ("skin", 0), "S": ("skin", 1), "l": ("skin", 2), "k": ("skin", 3),
    "h": ("hair", 0), "H": ("hair", 1), "j": ("hair", 2),
    "r": ("robe", 0), "R": ("robe", 1), "q": ("robe", 2),
    "a": ("accent", 0), "A": ("accent", 1), "y": ("accent", 2),
    "m": ("metal", 0), "M": ("metal", 1), "n": ("metal", 2),
    "b": ("boot", 0), "B": ("boot", 1), "v": ("boot", 2),
    "e": ("eye", 0),
    "w": ("static", "#f7f2ea"),   # sclera
    "p": ("static", EYE_DARK),    # pupil
    "W": ("static", WHITE_HOT),   # specular highlight
    "g": ("static", "#9fe8ff"),   # spirit light core
    "z": ("rgba", (10, 14, 18, 105)),      # ground shadow
    "G": ("rgba", (159, 232, 255, 130)),   # faint spirit glow
    "u": ("props", 0), "U": ("props", 1), "V": ("props", 2),
}


def hex_rgba(h: str, alpha: int = 255) -> tuple[int, int, int, int]:
    h = h.lstrip("#")
    return (int(h[0:2], 16), int(h[2:4], 16), int(h[4:6], 16), alpha)


class Palette:
    """Resolves material keys to RGBA for one character configuration."""

    def __init__(self, choices: dict[str, str]):
        self.choices = dict(choices)
        self._cache: dict[str, tuple[int, int, int, int]] = {}

    def rgba(self, key: str, alpha: int = 255) -> tuple[int, int, int, int]:
        ck = f"{key}:{alpha}"
        if ck in self._cache:
            return self._cache[ck]
        kind, ref = KEYS[key]
        if kind == "rgba":
            col = ref
        elif kind == "static":
            col = hex_rgba(ref, alpha)
        else:
            slot = kind
            variant = self.choices[slot]
            col = hex_rgba(SLOTS[slot][variant][ref], alpha)
        self._cache[ck] = col
        return col

    def hex(self, key: str) -> str:
        r, g, b, _ = self.rgba(key)
        return f"#{r:02x}{g:02x}{b:02x}"


# --------------------------------------------------------------------------
# canvas
# --------------------------------------------------------------------------


class Canvas:
    """Sparse integer pixel grid of material keys."""

    def __init__(self, w: int = FRAME_W, h: int = FRAME_H):
        self.w, self.h = w, h
        self.p: dict[tuple[int, int], str] = {}

    # -- primitives ------------------------------------------------------
    def px(self, x: int, y: int, key: str | None) -> None:
        x, y = int(x), int(y)
        if 0 <= x < self.w and 0 <= y < self.h:
            if key is None:
                self.p.pop((x, y), None)
            else:
                self.p[(x, y)] = key

    def span(self, y: int, x0: int, x1: int, key: str) -> None:
        for x in range(int(x0), int(x1) + 1):
            self.px(x, y, key)

    def sym(self, y: int, r: int, key: str) -> None:
        """Horizontal span mirrored around the frame centre: half-width r."""
        self.span(y, 16 - r, 15 + r, key)

    def rect(self, x0: int, y0: int, x1: int, y1: int, key: str) -> None:
        for y in range(int(y0), int(y1) + 1):
            self.span(y, x0, x1, key)

    def rows(self, spec: dict[int, tuple[int, int]], key: str) -> None:
        for y, (x0, x1) in spec.items():
            self.span(y, x0, x1, key)

    def sym_rows(self, spec: dict[int, int], key: str) -> None:
        """y -> half width table, mirrored."""
        for y, r in spec.items():
            self.sym(y, r, key)

    def ellipse(self, cx: float, cy: float, rx: float, ry: float, key: str,
                squash_bottom: float = 1.0) -> None:
        for y in range(int(cy - ry) - 1, int(cy + ry) + 2):
            for x in range(int(cx - rx) - 1, int(cx + rx) + 2):
                dy = (y + 0.5 - cy) / ry
                if dy > 0:
                    dy *= 1.0 / max(squash_bottom, 0.01)
                dx = (x + 0.5 - cx) / rx
                if dx * dx + dy * dy <= 1.0:
                    self.px(x, y, key)

    def line(self, x0: int, y0: int, x1: int, y1: int, key: str) -> None:
        """Bresenham."""
        x0, y0, x1, y1 = int(x0), int(y0), int(x1), int(y1)
        dx, dy = abs(x1 - x0), abs(y1 - y0)
        sx = 1 if x0 < x1 else -1
        sy = 1 if y0 < y1 else -1
        err = dx - dy
        while True:
            self.px(x0, y0, key)
            if x0 == x1 and y0 == y1:
                break
            e2 = 2 * err
            if e2 > -dy:
                err -= dy
                x0 += sx
            if e2 < dx:
                err += dx
                y0 += sy

    # -- shape helpers ---------------------------------------------------
    def shade_right(self, key: str | None = None) -> None:
        """Darken the right-hand silhouette edge by one pixel (light from left)."""
        return

    def outline(self, key: str = "o") -> None:
        """Add a 1px outline just outside the current silhouette."""
        add = []
        for (x, y) in list(self.p.keys()):
            for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                n = (x + dx, y + dy)
                if n not in self.p:
                    add.append(n)
        for n in add:
            self.px(n[0], n[1], key)

    def stamp(self, other: "Canvas", dx: int = 0, dy: int = 0,
              skip: tuple[str, ...] = ()) -> None:
        for (x, y), k in other.p.items():
            if k in skip:
                continue
            self.px(x + dx, y + dy, k)

    def bbox(self) -> tuple[int, int, int, int] | None:
        if not self.p:
            return None
        xs = [x for x, _ in self.p]
        ys = [y for _, y in self.p]
        return min(xs), min(ys), max(xs), max(ys)

    # -- output ----------------------------------------------------------
    def to_image(self, pal: Palette) -> Image.Image:
        im = Image.new("RGBA", (self.w, self.h), (0, 0, 0, 0))
        px = im.load()
        for (x, y), k in self.p.items():
            px[x, y] = pal.rgba(k)
        return im

    def over(self, other: "Canvas") -> None:
        """Alpha-composite another key-canvas on top of this one."""
        for pos, k in other.p.items():
            self.p[pos] = k


def flatten(layers: list[Canvas], pal: Palette) -> Image.Image:
    im = Image.new("RGBA", (FRAME_W, FRAME_H), (0, 0, 0, 0))
    for c in layers:
        im.alpha_composite(c.to_image(pal))
    return im


def sheet(frames: list[Image.Image]) -> Image.Image:
    w = FRAME_W * len(frames)
    out = Image.new("RGBA", (w, FRAME_H), (0, 0, 0, 0))
    for i, f in enumerate(frames):
        out.paste(f, (i * FRAME_W, 0))
    return out


def contact(frames: list[Image.Image], cols: int, scale: int = 4,
            bg: str = "#3a4150", pad: int = 4) -> Image.Image:
    """Grid of upscaled frames on a flat background - for eyeballing the art."""
    if not frames:
        return Image.new("RGBA", (1, 1))
    rows = (len(frames) + cols - 1) // cols
    fw, fh = frames[0].size
    cell_w, cell_h = fw * scale + pad * 2, fh * scale + pad * 2
    out = Image.new("RGBA", (cols * cell_w, rows * cell_h), hex_rgba(bg))
    for i, f in enumerate(frames):
        big = f.resize((fw * scale, fh * scale), Image.NEAREST)
        cx, cy = (i % cols) * cell_w + pad, (i // cols) * cell_h + pad
        out.alpha_composite(big, (cx, cy))
    return out
