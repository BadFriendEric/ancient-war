"""Painters. Blender says where light, parts and edges are, and each style turns that into a picture.

All of them paint larger than needed. Lengths such as line widths are in pixels of the finished picture.
"""
from functools import lru_cache

import numpy as np

F = np.float32
CLASSES = ["none", "skin", "face", "white", "iris", "pupil", "spark", "lash", "brow", "mouth", "hair", "mane", "cloth", "second", "light", "leather", "metal", "blade", "bone", "fur", "hollow", "paint", "hot", "warm", "deep", "stone", "wood", "leaf", "crystal", "cloud", "ground", "third", "burn", "breeze", "bloom", "wave"]
# The last four are the elements, for things that have all of them.
GLOWS = ("hot", "warm", "deep", "burn", "breeze", "bloom", "wave")
DRAWN = ("white", "iris", "pupil", "spark", "lash", "brow", "mouth", "hollow", "paint", *GLOWS)
DEFAULT = {"skin": "#e8a878", "face": "#edb084", "white": "#fff6ee", "iris": "#ffa526", "pupil": "#2a0a16", "spark": "#ffffff", "lash": "#1c0a16", "brow": "#4a1a20", "mouth": "#7a2a26", "hollow": "#0d0713", "stone": "#8d8a86", "wood": "#7a4c34", "leaf": "#4c7a48", "crystal": "#9adf5a", "cloud": "#4a4f72", "ground": "#6b5a4c", "third": "#3c6ea8", "burn": "#ff8a2a", "breeze": "#a6fff0", "bloom": "#b6f03c", "wave": "#3f9dff"}


def rgb(code):
    return np.array([int(code[i : i + 2], 16) / 255 for i in (1, 3, 5)], F)


def step(v, a, b):
    t = np.clip((v - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def over(below, above, alpha):
    a = alpha[..., None] if np.ndim(alpha) == 2 else alpha
    return below * (1 - a) + above * a


def box(img, r, axis):
    """The average over a window, however wide, in the same time."""
    n = img.shape[axis]
    pad = [(0, 0)] * img.ndim
    pad[axis] = (r + 1, r)
    total = np.cumsum(np.pad(img, pad, mode="edge"), axis=axis, dtype=np.float64)
    return ((np.take(total, np.arange(2 * r + 1, 2 * r + 1 + n), axis=axis) - np.take(total, np.arange(0, n), axis=axis)) / (2 * r + 1)).astype(F)


def blur(img, r):
    if r < 0.6:
        return img
    n = max(1, round(r * 0.98))
    for _ in range(3):
        img = box(box(img, n, 0), n, 1)
    return img


@lru_cache(maxsize=40)
def noise(h, w, size, seed, layers=2):
    rng = np.random.default_rng(seed)
    out, total, weight = np.zeros((h, w), F), 0, 1.0
    for _ in range(layers):
        grid = rng.random((int(h / size) + 3, int(w / size) + 3)).astype(F)
        y, x = np.arange(h) / size, np.arange(w) / size
        yi, xi = y.astype(int), x.astype(int)
        fy, fx = (y - yi)[:, None], (x - xi)[None, :]
        fy, fx = fy * fy * (3 - 2 * fy), fx * fx * (3 - 2 * fx)
        a, b, c, d = grid[yi][:, xi], grid[yi][:, xi + 1], grid[yi + 1][:, xi], grid[yi + 1][:, xi + 1]
        out += weight * ((a * (1 - fx) + b * fx) * (1 - fy) + (c * (1 - fx) + d * fx) * fy)
        total, weight, size = total + weight, weight * 0.5, max(1.0, size / 2)
    return (out / total).astype(F)


class Seen:
    """Everything about one picture that no style changes. `big` is how much larger it is than the finished one."""

    def __init__(self, passes, kinds, colours, big):
        self.big = big
        index = np.rint(passes["Object Index"][..., 0]).astype(int)
        # Only works where there is something, with room for light around it.
        self.full = index.shape
        rows, cols = np.flatnonzero(index.any(axis=1)), np.flatnonzero(index.any(axis=0))
        room = 18 * big
        self.window = tuple(slice(max(0, v[0] - room), min(n, v[-1] + room)) if len(v) else slice(0, 8) for v, n in zip((rows, cols), index.shape))
        passes = {name: p[self.window] for name, p in passes.items()}
        index = self.index = index[self.window]
        self.h, self.w = index.shape
        self.there = index > 0
        self.kind = kinds[index]
        self.normal = passes["Normal"]
        self.depth = np.where(self.there, passes["Depth"][..., 0], 90.0)
        lamp = passes["Diffuse Direct"].mean(axis=2)
        # Cast shadows and shape together, always on the same scale so that nothing flickers.
        self.lamp = np.clip(lamp, 0, 1)
        self.dim = np.clip(passes["Ambient Occlusion"].mean(axis=2), 0, 1)
        self.tip, self.across = passes["extra"][..., 0], passes["extra"][..., 1]
        self.luck = np.random.default_rng(4).random(len(kinds) + 1).astype(F)[index]
        self.colours = {**DEFAULT, **colours}
        self.drawn = self.is_(*DRAWN)
        self.glows = self.is_(*GLOWS)
        self.eyes = self.is_("white", "iris", "pupil", "spark")

    def is_(self, *names):
        table = np.zeros(len(CLASSES), bool)
        table[[CLASSES.index(n) for n in names]] = True
        return table[self.kind]

    def noise(self, size, seed, layers=2):
        """Stays in its place on the canvas, or it would swim from picture to picture."""
        return noise(*self.full, size, seed, layers)[self.window]

    def grid(self):
        return tuple(a.astype(F) for a in np.mgrid[self.window])

    def whole(self, colour, alpha):
        out = np.zeros((*self.full, 4), F)
        out[self.window] = np.dstack([colour * alpha[..., None], alpha])
        return out

    def paint(self, change=None):
        """The plain colour of everything. `change` turns a class and its colour into another colour."""
        table = np.zeros((len(CLASSES), 3), F)
        for i, name in enumerate(CLASSES):
            code = {"mane": "hair", "warm": "warm"}.get(name, name)
            c = rgb(self.colours.get(code, "#808080"))
            table[i] = change(name, c) if change else c
        return table[self.kind]

    def lines(self, outer, inner, crease=0.25):
        """Where ink goes: around the figure, and between its parts. Widths are in finished pixels."""
        h, w = self.h, self.w
        edge_out, edge_in = np.zeros((h, w), F), np.zeros((h, w), F)
        quiet = self.drawn
        for ax in (0, 1):
            roll = lambda a: np.roll(a, -1, axis=ax)
            other = self.index != roll(self.index)
            outside = other & (~self.there | ~roll(self.there))
            # A flame has no outline, but what stands in front of it does.
            glow = self.glows & (roll(self.glows) | ~roll(self.there)) | roll(self.glows) & ~self.there
            jump = np.abs(self.depth - roll(self.depth)) > 0.03
            plain = ~quiet & ~roll(quiet) | (self.glows ^ roll(self.glows))
            inside = other & ~outside & plain & ~glow
            soft = self.is_("hair", "mane", "fur") & roll(self.is_("hair", "mane", "fur"))
            edge_out = np.maximum(edge_out, outside & ~glow)
            strong = np.where(inside, np.where(jump, 1.0, 0.75) * np.where(soft, 0.55, 1), 0)
            turn = (self.normal * roll(self.normal)).sum(axis=2) < 0.55
            strong = np.maximum(strong, crease * (turn & ~other & self.there & ~quiet & ~soft))
            edge_in = np.maximum(edge_in, strong)
        for e in (edge_out, edge_in):
            e[:3], e[-3:], e[:, :3], e[:, -3:] = 0, 0, 0, 0
        wide = lambda e, px: step(blur(e, px * self.big * 0.42) * px * self.big * 0.9, 0.22, 0.42)
        return wide(edge_out, outer), wide(edge_in, inner)

    def smooth(self, v, mask, px):
        m = mask.astype(F)
        return blur(v * m, px * self.big) / np.maximum(blur(m, px * self.big), 1e-3)

    def light(self, low, high, face_low=0.10, face_high=0.20):
        """1 in the light. Faces and skin have simple shadows."""
        skin = self.is_("skin", "face")
        calm = np.where(skin, self.smooth(self.lamp, skin, 0.9), blur(self.lamp, 0.35 * self.big))
        self.calm = calm
        return np.where(skin, step(calm, face_low, face_high), step(calm, low, high))

    def side(self, way, a, b):
        """A light from one side that only touches the edges."""
        way = np.array(way, F)
        return step(self.normal @ (way / np.linalg.norm(way)), a, b) * self.there * ~self.drawn

    def fire(self, colour):
        """Flames burn hotter towards their root."""
        hot, warm = rgb(self.colours.get("hot", "#ffffff")), rgb(self.colours.get("warm", "#ffa02e"))
        out = np.where(self.is_("deep")[..., None], over(colour, warm, (1 - step(self.tip, 0.0, 0.55)) * 0.55), colour)
        # Eyes glow, and most of all at the bottom of the iris.
        out = np.where(self.is_("iris")[..., None], over(out, hot, step(-self.normal[..., 2], -0.05, 0.25) * 0.75), out)
        return np.where(self.is_("warm")[..., None], over(out, hot, (1 - step(self.tip, 0.0, 0.6)) * 0.55), out)

    def strands(self):
        return np.sin(self.across * 15 + self.luck * 40 + self.tip * 2.2) * 0.6 + np.sin(self.across * 34 + self.luck * 90) * 0.3

    def halo(self, out, alpha, colour, px, strength):
        """Light around everything that burns, also beyond the edge of the figure."""
        near = blur(self.glows.astype(F), px * self.big)
        near = np.clip(near * strength, 0, 0.75)
        lit = near * (1 - self.glows)
        out = np.where(self.there[..., None], 1 - (1 - out) * (1 - colour * (lit * 0.55)[..., None]), out)
        empty = (1 - alpha) * near
        total = alpha + empty
        return (out * alpha[..., None] + colour * empty[..., None]) / np.maximum(total, 1e-4)[..., None], total


def grade(c, power=1.0, keep=1.0):
    grey = (c @ np.array([0.35, 0.5, 0.15], F))[..., None]
    return np.clip(grey + (np.power(np.clip(c, 0, 1), power) - np.power(grey, 1.0) * 1.0) * keep, 0, 1) if power == 1 else np.power(np.clip(grey + (c - grey) * keep, 0, 1), power)


# ---------- 1: moonlit ink ----------
def moonlit(s):
    """Dark ink and polished anime: black shadows with a burning edge, clean colour in the light."""
    warm, deep = rgb(s.colours["warm"]), rgb(s.colours["deep"])
    c = s.paint()
    hair = s.is_("hair", "mane")
    strands = s.strands()
    tip = rgb(s.colours.get("hair tip", s.colours["warm"]))
    c = np.where(hair[..., None], over(c * (1 + 0.14 * strands + (s.luck - 0.5) * 0.25)[..., None], tip, step(s.tip + strands * 0.05, 0.42, 1.0) * np.where(s.is_("mane"), 0.95, 0.45)), c)
    c = np.where(s.is_("cloth", "second")[..., None], over(c, warm, step(s.tip, 0.72, 1.02) * 0.45), c)
    light = s.light(0.14, 0.24, 0.10, 0.20)
    lit = c * (0.92 + 0.14 * step(s.lamp, 0.45, 0.95))[..., None]
    # Shadows are ink, with a little of the colour left in them.
    black = np.array([0.075, 0.045, 0.105], F)
    rich = s.is_("hair", "mane", "cloth", "second")[..., None]
    shade = black + c * np.where(rich, np.array([0.50, 0.26, 0.42], F), np.where(s.is_("bone", "light", "stone")[..., None], np.array([0.46, 0.38, 0.56], F), np.array([0.36, 0.26, 0.42], F)))
    # Faces stay warm in the shade, or they look dirty when small.
    shade = np.where(s.is_("face", "skin")[..., None], c * np.array([0.70, 0.47, 0.52], F) + np.array([0.05, 0.02, 0.06], F), shade)
    out = over(shade, lit, light)
    # Where light turns into shadow, the colour burns.
    turn = np.clip(light * (1 - light) * 4, 0, 1)
    out = over(out, over(c, deep, np.float32(0.55)), turn * 0.75 * ~s.drawn)
    out *= (1 - 0.35 * (1 - step(s.dim, 0.25, 0.80)) * ~s.drawn)[..., None]
    half = np.array([0.40, -0.72, 0.56], F)
    gloss = np.clip(s.normal @ (half / np.linalg.norm(half)), 0, 1)
    ragged = np.sin(s.across * 22 + s.luck * 60) * 0.05
    out = over(out, 1 - (1 - out) * 0.35, step(gloss + ragged, 0.93, 0.965) * hair * light * 0.75)
    metal = s.is_("metal", "blade")
    dull = np.where(s.is_("blade"), 0.74, 0.46)
    out = np.where(metal[..., None], c * np.where(gloss > 0.72, 1.08, np.where(gloss > 0.42, np.maximum(0.80, dull), dull))[..., None], out)
    out = over(out, np.ones(3, F), step(gloss, 0.94, 0.97) * metal * 0.9)
    out = over(out, over(warm, np.ones(3, F), np.float32(0.15)), s.side((-0.94, 0.10, 0.30), 0.62, 0.70) * np.where(s.is_("face"), 0.0, 0.95))
    out = np.where(s.drawn[..., None], c * np.where(s.eyes | s.glows, 1.0, 0.55 + 0.45 * light)[..., None], out)
    out = s.fire(out)
    outer, inner = s.lines(1.35, 0.75)
    ink = np.array([0.055, 0.030, 0.075], F)
    out = over(over(out, ink, inner * 0.92), ink, outer)
    alpha = np.maximum(s.there.astype(F), outer)
    return s.halo(out, alpha, warm, 5.0, 0.85)


# ---------- 2: brush and gold ----------
def brush(s):
    """An ink painting: pale paper colours, one strong colour, dry brushwork, uneven lines and leaf gold."""
    big = s.big
    warm, deep = rgb(s.colours["warm"]), rgb(s.colours["deep"])
    paper, sumi = rgb("#f1e6d0"), rgb("#1d1a26")
    strong = ("cloth", "deep", "paint", "hair", "mane", "crystal")

    def change(name, c):
        if name in GLOWS:
            return c
        if name == "metal":
            return rgb("#dcae4e")
        if name in strong:
            return over(grade(c, 1.0, 1.25), rgb("#ffffff"), np.float32(0.05))
        value = float(c @ np.array([0.35, 0.5, 0.15], F))
        return over(sumi, paper, np.float32(min(1.0, value * 1.55 + 0.02))) * 0.86 + c * 0.14
    c = s.paint(change)
    light = s.light(0.26, 0.34, 0.12, 0.20)
    # Strokes of a brush that runs dry.
    yy, xx = s.grid()
    grain = s.noise(5 * big, 3, 3)
    bristle = np.sin((xx * 0.55 + yy * 0.83 + grain * 26 * big) * np.pi * 2 / (2.3 * big))
    dry = step(bristle * 0.5 + 0.5 + (grain - 0.5) * 0.9, 0.38, 0.62)
    wash = over(c * np.array([0.60, 0.56, 0.66], F), c, light)
    ink_part = (1 - step(s.calm, 0.00, 0.05)) * 0.9 * ~s.is_("face") * ~s.drawn
    out = wash * (0.95 + 0.10 * grain)[..., None]
    out = over(out, sumi, ink_part * 0.92)
    half = (1 - light) * (1 - ink_part) * ~s.is_("face", "skin") * ~s.drawn
    out = over(out, sumi, half * dry * 0.80)
    hair = s.is_("hair", "mane")
    out = np.where(hair[..., None], over(out, sumi, step(s.strands(), 0.30, 0.55) * 0.75), out)
    out = np.where(s.is_("mane")[..., None], over(out, warm, step(s.tip, 0.62, 0.98) * 0.85), out)
    leaf = s.is_("metal")
    out = np.where(leaf[..., None], over(rgb("#9c6a22"), rgb("#ffe08a"), step(s.normal[..., 2] * 0.5 + 0.5 + (grain - 0.5) * 0.7, 0.35, 0.75)), out)
    out = np.where(s.drawn[..., None], c, out)
    out = s.fire(out)
    outer, inner = s.lines(1.0, 0.75, 0.0)
    # The brush presses harder below and on the shaded side.
    press = 0.70 + 0.8 * s.noise(14 * big, 9, 2)
    heavy, _ = s.lines(2.3, 0.7, 0.0)
    down = np.clip(blur((s.normal[..., 2] < 0.05).astype(F) * s.there, big) * 1.2 + blur((s.normal[..., 0] < -0.2).astype(F) * s.there, big), 0, 1)
    line = np.maximum(outer, heavy * step(down * press, 0.35, 0.65))
    out = over(over(out, sumi, inner * 0.85), sumi, line)
    alpha = np.maximum(s.there.astype(F), line)
    return s.halo(out, alpha, warm, 3.0, 0.40)


# ---------- 3: neon underworld ----------
def neon(s):
    """Bold comic blacks, very strong colour, and two lights: one hot and one cold."""
    warm, deep = rgb(s.colours["warm"]), rgb(s.colours["deep"])
    cold = rgb(s.colours.get("cold", "#39e0ff"))
    c = grade(s.paint(), 1.0, 1.45)
    hair = s.is_("hair", "mane")
    tip = rgb(s.colours.get("hair tip", s.colours["warm"]))
    c = np.where(hair[..., None], over(c, tip, step(s.tip, 0.55, 0.62) * np.where(s.is_("mane"), 1.0, 0.0)), c)
    light = s.light(0.34, 0.38, 0.18, 0.24)
    middle = np.maximum(s.light(0.03, 0.06, 0.01, 0.04), hair * 0.75)
    violet = np.array([0.42, 0.13, 0.62], F)
    # Three flat steps: colour, a violet version of it, black.
    second = c * 0.50 + violet * 0.50 * (0.35 + 0.65 * c.max(axis=2, keepdims=True))
    black = np.array([0.050, 0.015, 0.095], F)
    out = over(over(np.broadcast_to(black, c.shape), second, middle), c * 1.05, light)
    edge = np.clip(light * (1 - light) * 4, 0, 1) * ~s.drawn
    out = over(out, over(deep, np.array([1.0, 0.1, 0.45], F), np.float32(0.35)), edge * 0.95)
    metal = s.is_("metal", "blade")
    half = np.array([0.40, -0.72, 0.56], F)
    gloss = np.clip(s.normal @ (half / np.linalg.norm(half)), 0, 1)
    out = over(out, np.ones(3, F), step(gloss, 0.93, 0.95) * (metal * 0.95 + hair * 0.55) * light)
    out = over(out, cold, s.side((-0.95, 0.12, 0.10), 0.60, 0.64) * np.where(s.is_("face"), 0.0, 1.0))
    out = over(out, warm, s.side((0.30, 0.10, 0.95), 0.86, 0.90) * np.where(s.is_("face", "skin"), 0.0, 0.75))
    out = np.where(s.drawn[..., None], grade(s.paint(), 1.0, 1.25), out)
    out = s.fire(out)
    outer, inner = s.lines(1.75, 0.95, 0.0)
    ink = np.array([0.035, 0.008, 0.070], F)
    out = over(over(out, ink, inner), ink, outer)
    alpha = np.maximum(s.there.astype(F), outer)
    return s.halo(out, alpha, over(warm, deep, np.float32(0.4)), 6.0, 1.05)


# ---------- 4: the wild card, a printed comic ----------
def printed(s):
    """A cheap, joyful print: four inks, dots for shadows, colours a little beside their lines, a white border."""
    big = s.big
    warm, deep = rgb(s.colours["warm"]), rgb(s.colours["deep"])
    paper, navy = rgb("#fff4dc"), rgb("#232152")
    inks = [paper, navy, rgb(s.colours["deep"]), rgb(s.colours["warm"]), rgb("#ffcf9e"), over(rgb(s.colours["deep"]), navy, np.float32(0.45)), over(paper, navy, np.float32(0.38))]

    def change(name, c):
        if name in ("skin", "face"):
            return inks[4]
        if name in ("white", "spark", "hot"):
            return rgb("#ffffff")
        if name in ("hair", "mane", "cloth", "third"):
            return inks[2]
        if name in ("leather", "fur", "second"):
            return inks[1] if name != "second" else inks[3]
        return min(inks, key=lambda i: float(((i - c) ** 2).sum()))
    c = s.paint(change)
    c = np.where(s.is_("mane")[..., None], over(c, warm, step(s.tip, 0.60, 0.64)), c)
    # The colour plate slipped.
    dx, dy = round(0.55 * big), round(0.35 * big)
    slipped = np.roll(np.roll(c, dx, axis=1), dy, axis=0)
    was = np.roll(np.roll(s.there & ~s.drawn, dx, axis=1), dy, axis=0)
    c = np.where((was & s.there & ~s.drawn)[..., None], slipped, np.where((s.there & ~s.drawn & ~was)[..., None], paper, c))
    light = s.light(0.24, 0.27, 0.08, 0.12)
    yy, xx = s.grid()
    size = 2.7 * big
    u, v = (xx + yy) / 1.4142 / size, (xx - yy) / 1.4142 / size
    dot = np.hypot(u - np.floor(u) - 0.5, v - np.floor(v) - 0.5)
    tone = np.clip(0.62 - 0.55 * blur(s.lamp, big), 0.16, 0.60)
    dots = 1 - step(dot, tone - 0.05, tone + 0.05)
    shade = np.where(s.is_("skin", "face")[..., None], over(c, deep, np.float32(0.55)), over(c * 0.55, navy, np.float32(0.55)))
    out = np.where(s.drawn[..., None], c, over(c, shade, (1 - light) * dots * np.where(s.is_("face"), 0.0, 1.0)))
    out = over(out, shade, (1 - light) * s.is_("face") * 0.55)
    outer, inner = s.lines(1.1, 0.85, 0.0)
    out = over(over(out, navy, inner), navy, outer)
    alpha = np.maximum(s.there.astype(F), outer)
    border = step(blur(alpha, 1.5 * big), 0.03, 0.10)
    out = np.where((alpha > 0)[..., None], over(np.ones(3, F), out, alpha), np.ones(3, F))
    return out.astype(F), np.maximum(alpha, border)


STYLES = {"moonlit": moonlit, "brush": brush, "neon": neon, "printed": printed}
