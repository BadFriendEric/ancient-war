"""Paints the land: the ground with a brush, and trees, stones and the bridge as shapes in Blender.

node art/sprites/map.mjs <map.json>
blender -b --factory-startup --python art/sprites/land.py -- <map.json> <land.webp>
"""
import json
import math
import os
import random
import sys
import tempfile

import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path[:0] = [HERE, os.path.dirname(HERE)]
import bpy  # noqa: E402
from make import material, passes, setup, webp  # noqa: E402
from places import Place, V, ball, loft, pebbles, tube  # noqa: E402
from styles import CLASSES, F, GLOWS, Seen, blur, moonlit, noise, over, rgb, step  # noqa: E402

WIDE, HIGH = 1280, 720
# Painted three times as large as the game shows it, and saved at half of that.
K = 3
TILT = 0.29

COLOURS = {
    "leaf": "#3f7a62", "third": "#4d8a5c", "crystal": "#345f66", "stone": "#8b8aa6", "wood": "#7a4f42", "leather": "#4a3040", "bone": "#efe4d8", "light": "#d8c6a8", "metal": "#d8a85c",
    "hot": "#fff6d0", "warm": "#ffd98a", "deep": "#e88a5a",
}


def far_from(points, small=4):
    """How far every pixel is from a line, in game pixels."""
    h, w = HIGH * K // small, WIDE * K // small
    y, x = np.mgrid[0:h, 0:w].astype(F)
    y, x = (y + 0.5) * small / K, (x + 0.5) * small / K
    best = np.full((h, w), 1e9, F)
    for (ax, ay), (bx, by) in zip(points, points[1:]):
        dx, dy = bx - ax, by - ay
        t = np.clip(((x - ax) * dx + (y - ay) * dy) / max(1e-6, dx * dx + dy * dy), 0, 1)
        best = np.minimum(best, (x - ax - t * dx) ** 2 + (y - ay - t * dy) ** 2)
    return blur(np.repeat(np.repeat(np.sqrt(best), small, 0), small, 1), small)


def ground(m):
    h, w = HIGH * K, WIDE * K
    y, x = np.mgrid[0:h, 0:w].astype(F) / K
    n = lambda size, seed, layers=3: noise(h, w, size * K, seed, layers)
    fine, rough = n(5, 1, 2) - 0.5, n(26, 2) - 0.5
    ink = rgb("#1c1430")

    def line(d, at, wide):
        """An uneven stroke of ink where a distance has this value."""
        return 1 - step(np.abs(d - at), wide * (0.45 + 0.9 * n(34, 7, 2)) * 0.6, wide * (0.45 + 0.9 * n(34, 7, 2)) * 0.6 + 0.8)
    # Grass in a few flat steps, as if painted with a broad brush.
    tone = n(120, 3) * 0.75 + n(24, 4) * 0.25 + 0.10 * (1 - np.hypot((x - 600) / 700, (y - 330) / 420))
    grass = over(rgb("#3f6a5c"), rgb("#4b7a5e"), step(tone, 0.47, 0.485)[..., None])
    grass = over(grass, rgb("#5a8a60"), step(tone, 0.60, 0.612)[..., None])
    grass = over(grass, rgb("#345a56"), (1 - step(tone, 0.375, 0.387))[..., None])
    # The meadow, where the gathering sites are.
    b = m["meadow"]
    cx, cy = b["x"] + b["width"] / 2, b["y"] + b["height"] / 2
    inside = 1 - ((np.abs(x - cx) / (b["width"] / 2)) ** 3.4 + (np.abs(y - cy) / (b["height"] / 2)) ** 3.4) ** (1 / 3.4) + rough * 0.05
    light = over(rgb("#6b9a5e"), rgb("#7dab62"), step(tone, 0.50, 0.51)[..., None])
    light = over(light, rgb("#5c8b5c"), (1 - step(tone, 0.40, 0.41))[..., None])
    out = over(grass, light, step(inside, 0.0, 0.012))
    out = over(out, ink, (1 - step(np.abs(inside), 0.002, 0.007)) * 0.35)
    # Tufts of grass, and small flowers in the meadow.
    rng = random.Random(8)

    def dab(ax, ay, bx, by, wide, colour, alpha=1.0):
        """A short stroke that ends in a point."""
        y0, y1, x0, x1 = (int(max(0, v) * K) for v in (min(ay, by) - 3, max(ay, by) + 3, min(ax, bx) - 3, max(ax, bx) + 3))
        yy, xx = y[y0:y1, x0:x1], x[y0:y1, x0:x1]
        if yy.size:
            dx, dy = bx - ax, by - ay
            t = np.clip(((xx - ax) * dx + (yy - ay) * dy) / max(1e-6, dx * dx + dy * dy), 0, 1)
            gap = np.hypot(xx - ax - t * dx, yy - ay - t * dy)
            out[y0:y1, x0:x1] = over(out[y0:y1, x0:x1], rgb(colour), (1 - step(gap, wide * (1 - t * 0.9), wide * (1 - t * 0.9) + 0.5)) * alpha)
    for i in range(420):
        px, py = rng.uniform(4, WIDE - 4), rng.uniform(20, HIGH - 4)
        meadow = b["x"] + 20 < px < b["x"] + b["width"] - 20 and py > b["y"] + 14
        if meadow and i % 3 == 0:
            for a in range(5):
                dab(px, py, px + 2.6 * math.cos(a * 1.257), py + 2.0 * math.sin(a * 1.257), 1.1, ("#f6ecd0", "#ffc98a", "#cfe6ff")[i % 9 // 3])
            dab(px, py, px + 0.1, py, 0.9, "#c0704a")
            continue
        dark = i % 2
        for lean in (-5, -1.5, 2, 5.5):
            dab(px + lean * 0.5, py, px + lean * 1.3, py - 9 + abs(lean) * 0.7, 1.3, ("#5f9a5a" if dark else "#9ccc78") if meadow else ("#2c5250" if dark else "#76a874"), 0.85)
    # Paths from the buildings to the road.
    road = m["road"]
    near = lambda p: min(road, key=lambda q: math.dist(p, q))
    worn = np.full((h, w), 1e9, F)
    for p in m["plots"]:
        q = near(p)
        worn = np.minimum(worn, far_from([(p[0], p[1] + 8), ((p[0] + q[0]) / 2 + 7, (p[1] + q[1]) / 2), tuple(q)]))
    a, c = m["castles"][0], m["places"][0]
    worn = np.minimum(worn, far_from([tuple(a), (60, 360), tuple(c), (112, 520), tuple(m["places"][1])]))
    worn = worn + rough * 9
    out = over(out, over(rgb("#8f7a76"), rgb("#a38c80"), step(fine + rough, 0.02, 0.05)[..., None]), 1 - step(worn, 10.5, 11.5))
    out = over(out, ink, line(worn, 11.5, 1.1) * 0.55)
    # The river: deep in the middle, light at its banks.
    d = far_from(m["river"]) + rough * 7
    out = over(out, rgb("#2b4650"), (1 - step(d, 38, 41)) * 0.85)
    water = over(rgb("#2a5fae"), rgb("#3f86cc"), step(d + fine * 6, 13, 15)[..., None])
    water = over(water, rgb("#62b0e0"), step(d + fine * 5, 22, 23.5)[..., None])
    out = over(out, water, 1 - step(d, 28.0, 29.0))
    out = over(out, rgb("#d8f6ff"), (1 - step(np.abs(d - 25.6 + fine * 3), 0.6, 1.5)) * step(n(16, 9, 2), 0.42, 0.5))
    out = over(out, ink, line(d, 29.5, 2.2) * 0.95)
    # Long strokes of light that follow the stream.
    rng = random.Random(5)
    for i in range(6, len(m["river"]) - 6, 6):
        (ax, ay), (bx, by) = m["river"][i], m["river"][min(i + rng.randint(3, 7), len(m["river"]) - 1)]
        off = rng.uniform(-13, 13)
        y0, y1, x0, x1 = (int(max(0, v) * K) for v in (min(ay, by) - 4, max(ay, by) + 4, min(ax, bx) + off - 6, max(ax, bx) + off + 6))
        if y1 <= y0 or x1 <= x0:
            continue
        yy, xx = y[y0:y1, x0:x1], x[y0:y1, x0:x1]
        if not yy.size:
            continue
        t = np.clip((yy - ay) / ((by - ay) or 1), 0, 1)
        gap = np.abs(xx - (ax + off + (bx - ax) * t))
        out[y0:y1, x0:x1] = over(out[y0:y1, x0:x1], rgb("#a8e4fa"), (1 - step(gap, 1.1 * np.sin(np.pi * t), 1.1 * np.sin(np.pi * t) + 0.7)) * 0.8 * (yy > min(ay, by)) * (yy < max(ay, by)))
    # The road: pale and worn, so that everyone on it is easy to see.
    half = m["roadWidth"] / 2
    d = far_from([tuple(m["castles"][0]), *map(tuple, road), tuple(m["castles"][1])]) + rough * 6
    out = over(out, rgb("#6d5a68"), 1 - step(d, half + 4.5, half + 5.5))
    sand = over(rgb("#a08a8a"), rgb("#b7a097"), step(tone * 0.6 + fine * 0.5 + rough * 0.8, 0.28, 0.31)[..., None])
    sand = over(sand, rgb("#c8b2a2"), (step(tone * 0.6 + rough * 1.3 + fine * 0.3, 0.44, 0.47) * (1 - step(d, 20, 24)))[..., None])
    out = over(out, sand, 1 - step(d, half, half + 1))
    out = over(out, rgb("#8a7480"), (1 - step(np.abs(d - 15 + fine * 5), 0.6, 1.8)) * step(n(30, 12, 2), 0.52, 0.60) * 0.6)
    out = over(out, ink, line(d, half + 5.5, 2.4) * 0.95)
    return out.astype(F), (x, y)


def spot(p):
    """From the screen to the ground."""
    return V(((p[0] - WIDE / 2) / 100, (HIGH / 2 - p[1]) / 100 / math.sin(TILT), 0))


def tree(at, size, look, rng):
    lean = rng.uniform(-0.05, 0.05)
    tube("trunk", [at, at + V((lean * 0.4, 0, 0.30 * size))], [0.050 * size, 0.036 * size], "wood", 4, 7)
    layers = 3
    for i in range(layers):
        low, wide, tall = 0.16 + 0.22 * i, 0.30 - 0.075 * i, 0.46 - 0.06 * i
        turn = rng.uniform(0, 1)
        rings = []
        for q, r in ((0.0, 0.90), (0.10, 1.0), (0.45, 0.52), (0.80, 0.18), (1.0, 0.01)):
            ring = []
            for j in range(20):
                a = j / 20 * math.tau
                # Boughs that hang down, with points.
                point = (math.cos(a * 7 + turn * 6) * 0.5 + 0.5) * (1 - q)
                ring.append(at + V((lean * (low + tall * q) * 2 + math.cos(a) * wide * r * (1 + 0.16 * point), math.sin(a) * wide * r * (1 + 0.16 * point), low + tall * q - 0.07 * point)) * size)
            rings.append(ring)
        loft("bough", rings, look)


def scenery(m):
    p = Place(**COLOURS)
    rng = random.Random(11)
    houses = [*m["places"], *m["plots"], *m["castles"]]
    ways = [*m["road"][::4], *m["river"][::4]]
    b = m["meadow"]
    trees = []
    for _ in range(2600):
        if len(trees) >= 84:
            break
        x, y = rng.uniform(-10, WIDE + 10), rng.uniform(70, HIGH + 12)
        if (x > b["x"] + b["width"] + 18 or y < b["y"] - 6) and all(math.dist(q, (x, y - 14)) > 72 for q in ways) and all(abs(q[0] - x) > 80 or abs(q[1] - y) > 94 for q in houses) and all(math.dist(q, (x, y)) > 33 for q in trees):
            trees.append((x, y))
    trees.sort(key=lambda q: q[1])
    for q in trees:
        tree(spot(q), rng.uniform(0.78, 1.10), rng.choice(("leaf", "third", "crystal")), rng)
    # Stones on the banks and beside the road.
    stones = []
    for i in range(4, len(m["river"]) - 4, 17):
        (x, y), k = m["river"][i], 1 if i % 2 else -1
        if min(math.dist((x, y), q) for q in m["road"]) > 62:
            stones.append((x + k * rng.uniform(31, 37), y, rng.uniform(6, 11)))
    for i in range(14, len(m["road"]) - 10, 13):
        (x, y), k = m["road"][i], 1 if i % 2 else -1
        if abs(x - m["bridge"]["at"][0]) > 80:
            stones.append((x, y + k * (m["roadWidth"] / 2 + 8), rng.uniform(4, 8)))
    pebbles(p, [(*spot((x, y)).xy, r / 100) for x, y, r in stones])
    # The bridge: planks, and ribs of a beast as rails.
    at, angle = m["bridge"]["at"], m["bridge"]["angle"]
    half = m["roadWidth"] / 2 + 4
    turned = lambda x, y: spot((at[0] + x * math.cos(angle) - y * math.sin(angle), at[1] + x * math.sin(angle) + y * math.cos(angle)))
    for i in range(10):
        x, off = -56 + i * 12.4, (i % 3) * 2.2
        corners = [turned(x + 0.6, -half - off), turned(x + 11.6, -half - 1), turned(x + 11.6, half + off), turned(x + 0.6, half + 1)]
        loft("plank", [[c + V((0, 0, z)) for c in corners] for z in (0.0, 0.05)], "wood" if i % 2 else "light", smooth=False)
    for y in (-half - 2, half + 3):
        up = V((0, 0, 1))
        tube("rail", [turned(-70, y) + up * 0.10, turned(0, y) + up * 0.19, turned(70, y) + up * 0.10], [0.040, 0.034, 0.040], "bone", 24, 10)
        for x in (-62, 0, 62):
            tube("rib", [turned(x, y) - up * 0.05, turned(x * 1.05, y) + up * 0.18, turned(x * 0.94, y) + up * 0.40], [0.052, 0.042, 0.003], "bone", 14, 10)
    return p, trees, stones


def main():
    args = sys.argv[sys.argv.index("--") + 1 :]
    with open(args[0]) as file:
        m = json.load(file)
    out, (x, y) = ground(m)
    s, cam = setup()
    p, trees, stones = scenery(m)
    # Soft pools of shadow under everything that stands.
    dark = np.zeros((HIGH * K, WIDE * K), F)
    for tx, ty, r in [(tx, ty, 26) for tx, ty in trees] + [(sx, sy, r * 1.3) for sx, sy, r in stones]:
        y0, y1, x0, x1 = (int(max(0, v) * K) for v in (ty - r, ty + r, tx - 7 - r * 1.3, tx - 7 + r * 1.3))
        if y1 > y0 and x1 > x0:
            gap = np.hypot((x[y0:y1, x0:x1] - tx + 6) / r, (y[y0:y1, x0:x1] - ty) / (r * 0.38))
            dark[y0:y1, x0:x1] = np.maximum(dark[y0:y1, x0:x1], 1 - step(gap, 0.88, 1.0))
    out = over(out, rgb("#1b1c3e"), dark * 0.50)

    cover = material()
    kinds = [0]
    for o in [o for o in s.collection.objects if "look" in o]:
        o.data.materials.clear()
        o.data.materials.append(cover)
        kinds.append(CLASSES.index(o["look"]))
        o.pass_index = len(kinds) - 1
        o.visible_shadow = o["look"] not in GLOWS
    s.cycles.samples = 8
    s.render.resolution_x, s.render.resolution_y = WIDE * K, HIGH * K
    cam.data.ortho_scale = WIDE / 100
    cam.data.clip_end = 400
    cam.location = (0, -100 * math.cos(TILT), 100 * math.sin(TILT))
    cam.rotation_euler = (math.pi / 2 - TILT, 0, 0)
    with tempfile.TemporaryDirectory() as spare:
        seen = Seen(passes(s, spare), np.array(kinds), p.colours, K)
    whole = seen.whole(*moonlit(seen))
    out = out * (1 - whole[..., 3:]) + whole[..., :3]
    # Night comes from the enemy's side, and the corners are darker.
    gloom = np.clip((x - 760) / 520, 0, 1)
    out = over(out, rgb("#241446"), gloom * 0.36)
    out = over(out, rgb("#140c30"), np.clip((np.hypot((x - 640) / 640, (y - 360) / 360) - 0.80) / 0.62, 0, 1) * 0.42)
    small = out.reshape(HIGH * K // 2, 2, WIDE * K // 2, 2, 3).mean(axis=(1, 3))
    img = np.dstack([(np.clip(small, 0, 1) * 255 + 0.5).astype(np.uint8), np.full(small.shape[:2], 255, np.uint8)])
    webp(np.ascontiguousarray(img), os.path.abspath(args[1]))
    print("MADE land", img.shape, len(trees), "trees", flush=True)


main()
