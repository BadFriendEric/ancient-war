"""Turns a 3D model into something that looks drawn.

Blender renders colour, light, depth, direction and the number of each part. The rest happens here, the way
an illustrator works: ink where two parts meet, two tones with a crisp shadow, some hatching, and paper.

blender -b --factory-startup --python art/inked.py -- <folder> [views]

Views: scene (in a field), body (no background), night (under a cold moon, with fire behind her),
dark and darkface (black shadows, hardly any colour, and burning edges), face, game (small) and file (to open in Blender).
"""
import math
import os
import sys
import tempfile
import time

import bpy
import numpy as np
import OpenImageIO as oiio

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from heroine import build  # noqa: E402
from mathutils import Matrix, Vector  # noqa: E402

args = sys.argv[sys.argv.index("--") + 1 :]
folder = os.path.abspath(args[0])
os.makedirs(folder, exist_ok=True)
views = args[1].split(",") if len(args) > 1 and args[1] else ["scene", "body", "face", "night", "dark", "darkface", "game"]
kind = os.environ.get("ART_FORMAT", "WEBP")

COLOUR = {
    "skin": "#e3a678", "face": "#e6aa7e", "hair": "#c2402a", "mane": "#b93826", "red": "#c23a30", "deep red": "#8f2a2c", "cream": "#f1e2c4", "leather": "#5a3230", "gold": "#dfa148", "bone": "#f3e8d0",
    "fur": "#6a4038", "hide": "#a5673f", "blade": "#f0e6d6", "dark": "#2a1418", "glow": "#ffb23c", "paint": "#c8352a", "stitch": "#f6dfb4", "white": "#f8efe6", "iris": "#b8641e", "iris light": "#f0b04a", "iris edge": "#40161a", "pupil": "#2a0e14",
    "spark": "#ffffff", "lash": "#2c1418", "brow": "#7c2a20", "lip": "#b05a4c", "lower lip": "#d07e68", "blush": "#d0705a", "coat": "#3a2630", "ink": "#2c1519", "soft ink": "#a5654e",
}
TIPS = {"mane": "#e0692c", "hair": "#d65a30"}
DRAWN = {"ink", "soft ink", "lash", "iris", "iris light", "iris edge", "pupil", "spark", "white", "brow", "blush", "glow", "dark"}
UNLINED = DRAWN | {"stitch", "paint", "lip", "lower lip"}
PARTS = list(COLOUR)


def rgb(code):
    return [int(code[i : i + 2], 16) / 255 for i in (1, 3, 5)]


def linear(c):
    return [v / 12.92 if v <= 0.04045 else ((v + 0.055) / 1.055) ** 2.4 for v in c]


# ---------- Numbers as pictures ----------
def step(v, a, b):
    t = np.clip((v - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def blur(img, r):
    if r < 0.3:
        return img
    n = int(math.ceil(r * 2.6))
    k = np.exp(-0.5 * (np.arange(-n, n + 1) / r) ** 2).astype(np.float32)
    k /= k.sum()
    for axis in (0, 1):
        pad = [(0, 0)] * img.ndim
        pad[axis] = (n, n)
        wide = np.pad(img, pad, mode="edge")
        out = np.zeros_like(img)
        for i, w in enumerate(k):
            out += w * np.take(wide, np.arange(i, i + img.shape[axis]), axis=axis)
        img = out
    return img


def noise(h, w, size, seed, layers=1):
    rng = np.random.default_rng(seed)
    total, weight, out = 0, 1.0, np.zeros((h, w), np.float32)
    for _ in range(layers):
        gh, gw = int(h / size) + 3, int(w / size) + 3
        grid = rng.random((gh, gw), np.float32)
        y, x = np.arange(h) / size, np.arange(w) / size
        yi, xi = y.astype(int), x.astype(int)
        fy, fx = (y - yi)[:, None], (x - xi)[None, :]
        fy, fx = fy * fy * (3 - 2 * fy), fx * fx * (3 - 2 * fx)
        a, b = grid[yi][:, xi], grid[yi][:, xi + 1]
        c, d = grid[yi + 1][:, xi], grid[yi + 1][:, xi + 1]
        out += weight * ((a * (1 - fx) + b * fx) * (1 - fy) + (c * (1 - fx) + d * fx) * fy)
        total += weight
        weight, size = weight * 0.5, max(1.0, size / 2)
    return (out / total).astype(np.float32)


def over(below, above, alpha):
    return below * (1 - alpha[..., None]) + above * alpha[..., None]


def shrink(img, by):
    h, w = img.shape[0] // by, img.shape[1] // by
    return img[: h * by, : w * by].reshape(h, by, w, by, -1).mean(axis=(1, 3))


# ---------- Blender ----------
def setup():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    prefs = bpy.context.preferences.addons["cycles"].preferences
    s = bpy.context.scene
    s.render.engine = "CYCLES"
    try:
        prefs.compute_device_type = "OPTIX"
        prefs.get_devices()
        for d in prefs.devices:
            d.use = d.type == "OPTIX"
        s.cycles.device = "GPU"
    except TypeError:
        pass
    s.cycles.use_denoising = False
    s.cycles.max_bounces = 0
    s.render.film_transparent = True
    s.view_settings.view_transform = "Standard"
    layer = s.view_layers[0]
    for name in ("z", "normal", "diffuse_color", "diffuse_direct", "object_index", "ambient_occlusion"):
        setattr(layer, f"use_pass_{name}", True)
    s.world = bpy.data.worlds.new("none")
    s.world.light_settings.distance = 0.10
    sun = bpy.data.lights.new("sun", "SUN")
    sun.energy, sun.angle = math.pi, 0.004
    lamp = bpy.data.objects.new("sun", sun)
    lamp.rotation_euler = (-Vector((0.80, -0.62, 0.78))).to_track_quat("-Z", "Y").to_euler()
    s.collection.objects.link(lamp)
    cam = bpy.data.cameras.new("camera")
    eye = bpy.data.objects.new("camera", cam)
    s.collection.objects.link(eye)
    s.camera = eye
    return s, eye


def material(part):
    m = bpy.data.materials.new(part)
    m.use_nodes = True
    tree = m.node_tree
    tree.nodes.clear()
    out, diffuse = tree.nodes.new("ShaderNodeOutputMaterial"), tree.nodes.new("ShaderNodeBsdfDiffuse")
    tree.links.new(diffuse.outputs[0], out.inputs[0])
    diffuse.inputs[0].default_value = (*linear(rgb(COLOUR[part])), 1)
    if part in ("hair", "mane", "fur", "cream", "bone"):
        # No two strands are quite the same.
        info, shift = tree.nodes.new("ShaderNodeObjectInfo"), tree.nodes.new("ShaderNodeHueSaturation")
        spread = tree.nodes.new("ShaderNodeMapRange")
        spread.inputs[3].default_value, spread.inputs[4].default_value = (0.80, 1.16) if part in ("hair", "mane", "fur") else (0.94, 1.03)
        tree.links.new(info.outputs["Random"], spread.inputs[0])
        tree.links.new(spread.outputs[0], shift.inputs["Value"])
        shift.inputs["Color"].default_value = diffuse.inputs[0].default_value
        tree.links.new(shift.outputs[0], diffuse.inputs[0])
    if part in TIPS:
        tip, ramp = tree.nodes.new("ShaderNodeAttribute"), tree.nodes.new("ShaderNodeValToRGB")
        tip.attribute_name = "tip"
        ramp.color_ramp.elements[0].position, ramp.color_ramp.elements[1].position = 0.35, 1.0
        ramp.color_ramp.elements[0].color = (*linear(rgb(COLOUR[part])), 1)
        ramp.color_ramp.elements[1].color = (*linear(rgb(TIPS[part])), 1)
        tree.links.new(tip.outputs[2], ramp.inputs[0])
        tree.links.new(ramp.outputs[0], shift.inputs["Color"])
    return m


def passes(s, w, h, samples=24):
    s.cycles.samples = samples
    s.render.resolution_x, s.render.resolution_y, s.render.resolution_percentage = w, h, 100
    s.render.image_settings.media_type = "MULTI_LAYER_IMAGE"
    s.render.image_settings.file_format = "OPEN_EXR_MULTILAYER"
    s.render.image_settings.color_depth = "32"
    found = {}
    with tempfile.TemporaryDirectory() as spare:
        s.render.filepath = os.path.join(spare, "all.exr")
        bpy.ops.render.render(write_still=True)
        file = oiio.ImageInput.open(s.render.filepath)
        i = 0
        while file.seek_subimage(i, 0):
            name = file.spec().channelnames[0].split(".")[1]
            found[name] = np.asarray(file.read_image(i, 0, 0, file.spec().nchannels, "float")).reshape(h, w, -1)
            i += 1
        file.close()
    return found


def save(img, path):
    h, w = img.shape[:2]
    if img.shape[2] == 3:
        img = np.dstack([img, np.ones((h, w), np.float32)])
    out = bpy.data.images.new("out", w, h, alpha=True)
    out.pixels.foreach_set(np.clip(img[::-1], 0, 1).astype(np.float32).ravel())
    out.filepath_raw, out.file_format = f"{path}.{kind.lower()}", kind
    out.save()
    bpy.data.images.remove(out)
    print("SAVED", path)


# ---------- The drawing ----------
def find_lines(index, depth, normal, kinds, line, scale):
    """Lines where parts meet, where one thing passes in front of another, and along folds."""
    h, w = index.shape
    weight = np.ones(len(PARTS) + 1, np.float32)
    for name, v in (("hair", 0.75), ("mane", 0.75), ("fur", 0.7), ("cream", 0.8), ("face", 0.85), ("gold", 0.7)):
        weight[PARTS.index(name) + 1] = v
    for name in UNLINED:
        weight[PARTS.index(name) + 1] = 0
    power = weight[kinds[index]]
    line_map = np.zeros((h, w), np.float32)
    for ax in (0, 1):
        i2, d2, n2, p2 = (np.roll(a, -1, axis=ax) for a in (index, depth, normal, power))
        other = index != i2
        outer = other & ((index == 0) | (i2 == 0))
        # Things painted on a surface have no outline.
        plain = (power > 0) & (p2 > 0)
        jump = np.abs(depth - d2) > 0.012
        crease = ((normal * n2).sum(axis=2) < 0.72) & ~np.isin(kinds[index], [PARTS.index(n) + 1 for n in ("hair", "mane", "fur")]) & (index > 0)
        amount = np.where(outer, 1.25, np.where(other & plain, np.minimum(power, p2) * np.where(jump, 1.0, 0.8), np.where(~other & jump & plain & (index > 0), 0.85 * power, np.where(~other & crease & plain, 0.45, 0))))
        line_map = np.maximum(line_map, amount)
        line_map = np.maximum(line_map, np.roll(amount, 1, axis=ax))
    # The edges of the picture are not lines.
    line_map[:2], line_map[-2:], line_map[:, :2], line_map[:, -2:] = 0, 0, 0, 0
    press = 0.55 + 0.9 * noise(h, w, 46 * scale, 41, 2)
    soft = blur(line_map * press, line * 0.62 * scale)
    return step(soft, 0.10, 0.23)


def ink(p, kinds, line=2.6, wobble=1.3, hatch=True, scale=1.0, night=False, dark_ink=False):
    """Draws the picture from what Blender knows. Works at twice the final size."""
    h, w = p["Depth"].shape[:2]
    # A hand is never perfectly steady.
    dx = (noise(h, w, 34 * scale, 1, 2) - 0.5) * 2 * wobble
    dy = (noise(h, w, 34 * scale, 2, 2) - 0.5) * 2 * wobble
    yy, xx = np.mgrid[0:h, 0:w]
    sx, sy = np.clip(np.rint(xx + dx), 0, w - 1).astype(int), np.clip(np.rint(yy + dy), 0, h - 1).astype(int)
    take = lambda a: a[sy, sx]
    index = np.rint(take(p["Object Index"])[..., 0]).astype(int)
    depth, normal = take(p["Depth"])[..., 0], take(p["Normal"])
    depth = np.where(index > 0, depth, 60.0)
    colour = np.clip(take(p["Diffuse Color"]), 0, 1)
    colour = np.where(colour <= 0.0031308, colour * 12.92, 1.055 * np.power(np.maximum(colour, 1e-6), 1 / 2.4) - 0.055)
    lamp = take(p["Diffuse Direct"]).mean(axis=2)
    lamp = lamp / max(1e-6, np.percentile(lamp[index > 0], 99.5))
    dim = take(p["Ambient Occlusion"]).mean(axis=2)
    dim = dim / max(1e-6, np.percentile(dim[index > 0], 95))
    what = kinds[index]
    is_ = lambda *names: np.isin(what, [PARTS.index(n) + 1 for n in names])
    drawn = is_(*DRAWN)

    # Two tones. The shadow is a warm colour of its own, not just darker.
    edge = 0.10 + 0.10 * (noise(h, w, 22 * scale, 5, 2) - 0.5)
    # Faces get one clean shadow.
    clean = is_("face", "lip", "lower lip")
    weight = blur(clean.astype(np.float32), 5 * scale)
    calm = blur(lamp * clean, 5 * scale) / np.maximum(weight, 1e-3)
    light = np.where(clean, step(calm, 0.17, 0.23), step(blur(lamp, 0.8 * scale), edge, edge + 0.05))
    tint = np.array([0.66, 0.53, 0.58], np.float32) * np.ones((h, w, 1), np.float32)
    tint[is_("skin", "face", "lip", "lower lip")] = (0.74, 0.55, 0.52)
    tint[is_("cream", "bone", "blade", "stitch")] = (0.70, 0.60, 0.62)
    tint[is_("hair", "mane")] = (0.60, 0.46, 0.52)
    wash = 1 + (noise(h, w, 90 * scale, 8, 4)[..., None] - 0.5) * 0.16
    lit = colour * wash * np.array([1.04, 1.0, 0.94], np.float32)
    deep = colour * wash * tint
    out = over(deep, lit, light)
    # A second, softer shadow in the corners.
    corner = (1 - step(dim, 0.30, 0.78)) * ~drawn
    out = out * (1 - 0.30 * corner[..., None] * np.array([0.8, 1.0, 0.9], np.float32))
    # A little light where the sun hits straight on, and hard highlights on hair and metal.
    out = over(out, 1 - (1 - out) * (1 - np.array([0.30, 0.22, 0.12], np.float32)), step(lamp, 0.80, 0.98) * light * 0.45 * ~drawn)
    half = np.array([0.42, -0.72, 0.62], np.float32)
    half /= np.linalg.norm(half)
    gloss = normal @ half
    jag = (noise(h, w, 9 * scale, 21, 2) - 0.5) * 0.16
    out = over(out, out * 0.35 + np.array([1.0, 0.80, 0.62], np.float32) * 0.65, step(gloss + jag, 0.955, 0.965) * light * is_("hair", "mane") * 0.75)
    out = over(out, np.ones(3, np.float32), step(gloss + jag * 0.3, 0.965, 0.975) * light * is_("gold", "blade") * 0.8)
    if hatch:
        # Pencil strokes where light turns into shadow, on cloth and skin.
        lines = np.sin((xx * 0.80 + yy * 0.60 + noise(h, w, 60 * scale, 31, 2) * 26 * scale) * math.tau / (8.5 * scale))
        band = step(lamp, edge + 0.04, edge + 0.08) * (1 - step(lamp, edge + 0.10, edge + 0.30))
        patchy = step(noise(h, w, 70 * scale, 33, 2), 0.44, 0.62)
        out = over(out, out * np.array([0.72, 0.60, 0.60], np.float32), step(lines, 0.35, 0.75) * band * patchy * is_("red", "deep red", "cream", "leather", "skin", "bone") * 0.75)
    if night:
        # Cold moonlight, deep blue shadows, and the glow of a fire on her back.
        out = np.where(light[..., None] > 0.5, out * np.array([0.80, 0.78, 0.98], np.float32), out * np.array([0.52, 0.50, 0.86], np.float32) + np.array([0.02, 0.01, 0.06], np.float32))
        side = np.array([-0.93, -0.10, 0.12], np.float32)
        out = over(out, np.array([1.0, 0.50, 0.14], np.float32) * (0.45 + 0.75 * colour), step(normal @ side, 0.70, 0.74) * (index > 0) * ~drawn * 0.92)
    out = np.where(drawn[..., None], colour * (0.80 + 0.20 * light[..., None]), out)

    if dark_ink:
        # Black takes over: big shadows, stone-grey light, and colour only where there is fire.
        grey = (colour @ np.array([0.35, 0.5, 0.15], np.float32))[..., None]
        faded = np.full((h, w, 1), 0.80, np.float32)
        faded[is_("hair", "mane")] = 0.22
        faded[is_("red", "deep red", "paint")] = 0.42
        faded[is_("glow", "gold", "stitch")] = 0.25
        bright = (colour * (1 - faded) + grey * faded) * wash * np.array([1.0, 0.96, 0.95], np.float32)
        cut = np.where(clean, 0.24, 0.50) + 0.10 * (noise(h, w, 26 * scale, 51, 2) - 0.5) * ~clean
        glow = np.where(clean, step(calm, cut - 0.02, cut + 0.02), step(blur(lamp, 0.8 * scale), cut, cut + 0.03))
        black = np.array([0.045, 0.036, 0.055], np.float32)
        out = over(black + bright * 0.07, bright, glow)
        # Strokes of a brush that eat into the light.
        strokes_ = np.sin((xx * 0.72 + yy * 0.69 + noise(h, w, 50 * scale, 61, 2) * 34 * scale) * math.tau / (9.5 * scale))
        near = (1 - step(lamp, cut + 0.04, cut + 0.30)) * glow * ~clean * ~drawn
        out = over(out, np.broadcast_to(black, out.shape), step(strokes_, 0.30, 0.55) * near * is_("skin", "red", "deep red", "cream", "hide", "bone", "leather", "blade", "fur"))
        side = np.array([-0.92, -0.14, 0.18], np.float32)
        out = over(out, np.array([1.0, 0.45, 0.10], np.float32), step(normal @ side, 0.80, 0.83) * (index > 0) * ~drawn * ~is_("blade"))
        out[is_("white", "iris edge")] = rgb("#ffb040")
        out[is_("iris", "iris light", "pupil", "spark")] = rgb("#fff2cc")
        out[is_("glow")] = rgb("#ffb23c")
        out[is_("ink", "lash", "brow", "dark")] = black

    strokes = find_lines(index, depth, normal, kinds, line, scale)
    dark = colour * np.array([0.30, 0.20, 0.22], np.float32) + np.array([0.07, 0.025, 0.035], np.float32)
    dark = np.where((index == 0)[..., None], np.array(rgb("#2c1519"), np.float32), np.minimum(dark, 0.32))
    if dark_ink:
        dark = np.broadcast_to(np.array([0.03, 0.024, 0.04], np.float32), out.shape)
    out = over(out, dark, strokes)
    alpha = np.maximum((index > 0).astype(np.float32), strokes)
    return np.dstack([out, alpha]).astype(np.float32)


def painted(img):
    """Straight colours with a separate alpha, from a big picture to one half the size."""
    a = img[..., 3:]
    small = shrink(np.dstack([img[..., :3] * a, a]), 2)
    return np.dstack([small[..., :3] / np.maximum(small[..., 3:], 1e-4), small[..., 3:]])


def film(img, seed=3):
    """The finish of printed film: glow, warm light, split colours at the edges, and grain."""
    h, w = img.shape[:2]
    glow = blur(np.maximum(img - 0.72, 0), w / 90)
    img = 1 - (1 - img) * (1 - glow * 0.9)
    shift = max(1, round(w / 1100))
    img = np.dstack([np.roll(img[..., 0], shift, axis=1), img[..., 1], np.roll(img[..., 2], -shift, axis=1)])
    grey = img.mean(axis=2, keepdims=True)
    img = grey + (img - grey) * 0.95
    img = img * np.array([1.03, 1.0, 0.93], np.float32) + np.array([0.012, 0.008, 0.022], np.float32)
    rng = np.random.default_rng(seed)
    grain = blur(rng.standard_normal((h, w)).astype(np.float32), 0.7)
    paper = noise(h, w, 5, 77, 3) - 0.5
    img = img + grain[..., None] * 0.034 + paper[..., None] * 0.045
    y, x = np.mgrid[0:h, 0:w]
    edge = ((x / w - 0.5) ** 2 + (y / h - 0.5) ** 2)[..., None]
    return np.clip(img * (1.04 - edge * 0.42), 0, 1)


def sky(h, w):
    y = np.linspace(0, 1, h, dtype=np.float32)[:, None, None]
    base = np.array(rgb("#4f97ab"), np.float32) * (1 - y) + np.array(rgb("#c9dccb"), np.float32) * y
    big = noise(h, w, w / 3.2, 104, 7)
    warp = np.clip(np.arange(w)[None, :] + ((noise(h, w, w / 9, 111, 3) - 0.5) * w / 9), 0, w - 1).astype(int)
    big = np.take_along_axis(big, warp, axis=1)
    cloud = step(big + 0.16 * (y[..., 0] - 0.35), 0.44, 0.62)
    down, along = round(h / 34), round(w / 60)
    lift = np.pad(big, ((down, 0), (0, along)), mode="edge")[:h, along:]
    shade = step(big - lift, -0.05, 0.09)
    tone = np.array(rgb("#c7b79f"), np.float32) * (1 - shade[..., None]) + np.array(rgb("#fff3d8"), np.float32) * shade[..., None]
    out = over(base * np.ones((h, w, 3), np.float32), tone, cloud * 0.95)
    # Far hills, out of focus.
    x = np.arange(w)
    for k, (level, high, c) in enumerate(((0.72, 0.055, "#93a893"), (0.78, 0.045, "#76875f"))):
        line = level - high * noise(4, w, w / (5 + 3 * k), 131 + k, 3)[1]
        out = over(out, np.array(rgb(c), np.float32), step(y[..., 0] - line[None, :], -0.006, 0.010))
    return out


def meadow(rng, near, far, count, high, wide=2.6):
    verts, faces, kinds_ = [], [], []
    for _ in range(count):
        x, y = rng.uniform(-wide, wide), rng.uniform(near, far)
        tall = high * rng.uniform(0.45, 1.1)
        lean = Vector((rng.uniform(-0.35, 0.35), rng.uniform(-0.2, 0.2), 0)) * tall
        side = Vector((math.cos(a := rng.uniform(0, math.pi)), math.sin(a), 0)) * rng.uniform(0.004, 0.010)
        n = len(verts)
        for q in (0, 0.4, 0.75):
            c = Vector((x, y, 0)) + lean * q * q + Vector((0, 0, tall * q))
            verts += [c - side * (1 - q * 0.6), c + side * (1 - q * 0.6)]
        verts.append(Vector((x, y, tall * 0.98)) + lean)
        faces += [(n, n + 1, n + 3, n + 2), (n + 2, n + 3, n + 5, n + 4), (n + 4, n + 5, n + 6)]
        kinds_ += [rng.integers(0, 4)] * 3
    mesh = bpy.data.meshes.new("grass")
    mesh.from_pydata([tuple(v) for v in verts], [], faces)
    for c in ("#8f8a48", "#6d7a3c", "#b5a05a", "#54643a"):
        m = bpy.data.materials.new("grass")
        m.use_nodes = True
        m.node_tree.nodes["Principled BSDF"].inputs[0].default_value = (*linear(rgb(c)), 1)
        m.node_tree.nodes["Principled BSDF"].inputs["Roughness"].default_value = 1
        mesh.materials.append(m)
    mesh.polygons.foreach_set("material_index", [int(k) for k in kinds_])
    ob = bpy.data.objects.new("grass", mesh)
    bpy.context.scene.collection.objects.link(ob)
    # Flowers like small flames.
    for _ in range(int(count / 260)):
        x, y, z = rng.uniform(-wide, wide), rng.uniform(near, far), high * rng.uniform(0.75, 1.1)
        petals, pf = [], []
        for k in range(5):
            a = k / 5 * math.tau
            c, t = Vector((x, y, z)), Vector((math.cos(a), math.sin(a), 0))
            u = Vector((-t.y, t.x, 0))
            n = len(petals)
            petals += [c, c + t * 0.022 + u * 0.012 + Vector((0, 0, 0.014)), c + t * 0.040 + Vector((0, 0, 0.034)), c + t * 0.022 - u * 0.012 + Vector((0, 0, 0.014))]
            pf.append((n, n + 1, n + 2, n + 3))
        f = bpy.data.meshes.new("flower")
        f.from_pydata([tuple(v) for v in petals], [], pf)
        m = bpy.data.materials.new("flower")
        m.use_nodes = True
        m.node_tree.nodes["Principled BSDF"].inputs[0].default_value = (*linear(rgb(("#d8452e", "#e88a34", "#7a62a8")[rng.integers(0, 3)])), 1)
        f.materials.append(m)
        o = bpy.data.objects.new("flower", f)
        bpy.context.scene.collection.objects.link(o)


def field(eye, matrix, lens, w, h, near, far, count, high, seed):
    """Real grass, with the camera focused on her."""
    s, cam = setup()
    cam.matrix_world, cam.data.lens = matrix, lens
    s.world.use_nodes = True
    s.world.node_tree.nodes.clear()
    out, bg = s.world.node_tree.nodes.new("ShaderNodeOutputWorld"), s.world.node_tree.nodes.new("ShaderNodeBackground")
    bg.inputs[0].default_value, bg.inputs[1].default_value = (0.55, 0.68, 0.75, 1), 0.75
    s.world.node_tree.links.new(bg.outputs[0], out.inputs[0])
    s.cycles.max_bounces = 2
    cam.data.dof.use_dof = True
    cam.data.dof.focus_distance, cam.data.dof.aperture_fstop = eye, 0.9
    meadow(np.random.default_rng(seed), near, far, count, high)
    got = passes(s, w, h, 96)["Combined"]
    a = got[..., 3:]
    c = np.clip(got[..., :3] / np.maximum(a, 1e-4), 0, 1)
    c = np.where(c <= 0.0031308, c * 12.92, 1.055 * np.power(np.maximum(c, 1e-6), 1 / 2.4) - 0.055)
    return c.astype(np.float32), a[..., 0]


def main():
    started = time.time()
    s, eye = setup()
    spots = build()
    turn = Matrix.Rotation(0.50, 4, "Z")
    made, kinds = {}, [0]
    for o in [o for o in s.collection.objects if "look" in o]:
        o.data.transform(turn)
        part = o["look"]
        if part not in made:
            made[part] = material(part)
        o.data.materials[0] = made[part]
        if part in UNLINED:
            o.visible_shadow = False
        kinds.append(PARTS.index(part) + 1)
        o.pass_index = len(kinds) - 1
    kinds = np.array(kinds)
    face = turn @ spots["face"]
    print("BUILT", len(kinds), "parts", round(time.time() - started, 1), "s")
    kept = None
    for view in views:
        if view == "file":
            bpy.ops.wm.save_as_mainfile(filepath=os.path.join(folder, "ember-dancer-inked.blend"))
            continue
        look = {"scene": (1600, 900, 85, (0.46, 0, 1.235), 6.0), "body": (900, 1300, 85, (0, 0, 0.93), 5.45), "face": (1000, 1000, 110, (face.x, 0, face.z - 0.03), 2.15), "night": (900, 1300, 85, (0, 0, 0.93), 5.45), "dark": (900, 1300, 85, (0, 0, 0.93), 5.45), "darkface": (1000, 1000, 110, (face.x, 0, face.z - 0.03), 2.15), "game": (240, 346, 85, (0, 0, 0.93), 5.45)}[view]
        w, h, lens, at, far = look
        eye.data.lens = lens
        eye.data.sensor_fit = "AUTO"
        eye.location = Vector(at) + Vector((0, -far, 0.10))
        eye.rotation_euler = (Vector(at) - eye.location).to_track_quat("-Z", "Y").to_euler()
        bpy.context.view_layer.update()
        big = 2
        got = passes(s, w * big, h * big)
        drawing = {"scene": dict(line=2.5), "body": dict(line=2.3), "night": dict(line=2.3, night=True), "face": dict(line=3.4, wobble=1.6, scale=1.5), "dark": dict(line=2.9, dark_ink=True), "darkface": dict(line=3.8, wobble=1.6, scale=1.5, dark_ink=True), "game": dict(line=1.7, wobble=0.3, hatch=False, scale=0.5)}[view]
        img = painted(ink(got, kinds, **drawing))
        print("INKED", view, round(time.time() - started, 1), "s")
        if view == "scene":
            kept = (img, eye.matrix_world.copy(), lens, far, w, h)
        else:
            save(img, os.path.join(folder, f"inked-{view}"))
    if kept:
        img, matrix, lens, far, w, h = kept
        back, back_a = field(far, matrix, lens, w, h, 0.9, 9.0, 30000, 0.70, 5)
        front, front_a = field(far, matrix, lens, w, h, -1.7, -0.5, 1300, 0.95, 9)
        out = over(sky(h, w), back, back_a)
        out = over(out, img[..., :3], img[..., 3])
        out = over(out, front, front_a)
        save(film(out), os.path.join(folder, "inked-scene"))
    print("DONE", round(time.time() - started, 1), "s")


if __name__ == "__main__":
    main()
