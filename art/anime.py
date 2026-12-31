"""The Ember Dancer in the style of current anime games: soft light, coloured lines, glossy hair and painted eyes.

blender -b --factory-startup --python art/anime.py -- <folder> [views]

Views: body, face, dark and darkface (the same in dark ink), game (small) and file (to open in Blender).
"""
import math
import os
import sys
import time

import bpy
import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import inked  # noqa: E402
from heroine import build  # noqa: E402
from inked import PARTS, UNLINED, blur, find_lines, linear, noise, over, painted, passes, rgb, save, setup, step  # noqa: E402
from mathutils import Matrix, Vector  # noqa: E402

folder = inked.folder
views = inked.args[1].split(",") if len(inked.args) > 1 else ["body", "face", "dark", "darkface", "game"]
F = np.float32

COLOUR = {
    "skin": "#f4c6a0", "face": "#f6caa5", "hair": "#b3202c", "mane": "#a81c2b", "red": "#cf2f3a", "deep red": "#8c1c30", "cream": "#fbf1e6", "leather": "#3b2a38", "gold": "#e9b45a", "bone": "#fbf3e6",
    "fur": "#4a3040", "hide": "#4a3340", "coat": "#33222f", "blade": "#e9e6f2", "dark": "#2a1018", "glow": "#ffb23c", "paint": "#d8322f", "stitch": "#f3c878", "ink": "#8c4a44", "soft ink": "#d08a70",
}
TIP = rgb("#ff9a3c")
# What a colour turns into in the shade: never grey, always a little towards red or violet.
SHADE = {"skin": (0.90, 0.66, 0.63), "face": (0.92, 0.70, 0.66), "cream": (0.74, 0.68, 0.82), "bone": (0.76, 0.68, 0.78), "blade": (0.60, 0.58, 0.78), "hair": (0.56, 0.40, 0.56), "mane": (0.56, 0.40, 0.56), "gold": (0.66, 0.44, 0.40)}


def material(part):
    m = bpy.data.materials.new(part)
    m.use_nodes = True
    tree = m.node_tree
    tree.nodes.clear()
    new, join = tree.nodes.new, tree.links.new
    out, diffuse = new("ShaderNodeOutputMaterial"), new("ShaderNodeBsdfDiffuse")
    join(diffuse.outputs[0], out.inputs[0])
    plain = (*linear(rgb(COLOUR.get(part, "#ff00ff"))), 1)
    diffuse.inputs[0].default_value = plain
    extra, mix = new("ShaderNodeOutputAOV"), new("ShaderNodeCombineColor")
    extra.aov_name = "extra"
    join(mix.outputs[0], extra.inputs["Color"])
    if part == "face":
        picture, blend = new("ShaderNodeTexImage"), new("ShaderNodeMix")
        picture.image = bpy.data.images.load(os.path.join(os.path.dirname(os.path.abspath(__file__)), "face.png"))
        picture.extension = "CLIP"
        blend.data_type = "RGBA"
        blend.inputs[6].default_value = plain
        join(picture.outputs["Alpha"], blend.inputs[0])
        join(picture.outputs["Color"], blend.inputs[7])
        join(blend.outputs[2], diffuse.inputs[0])
        join(picture.outputs["Alpha"], mix.inputs[2])
    if part in ("hair", "mane"):
        for n, name in enumerate(("tip", "across")):
            value = new("ShaderNodeAttribute")
            value.attribute_name = name
            join(value.outputs["Fac"], mix.inputs[n])
    return m


def draw(p, kinds, line, scale, dark=False):
    """Paints the picture at twice its final size."""
    h, w = p["Depth"].shape[:2]
    index = np.rint(p["Object Index"][..., 0]).astype(int)
    there = index > 0
    depth = np.where(there, p["Depth"][..., 0], 60.0)
    normal = p["Normal"]
    colour = np.clip(p["Diffuse Color"][..., :3], 0, 1)
    colour = np.where(colour <= 0.0031308, colour * 12.92, 1.055 * np.power(np.maximum(colour, 1e-6), 1 / 2.4) - 0.055).astype(F)
    lamp = p["Diffuse Direct"].mean(axis=2)
    lamp = lamp / max(1e-6, np.percentile(lamp[there], 99.5))
    dim = p["Ambient Occlusion"].mean(axis=2)
    dim = dim / max(1e-6, np.percentile(dim[there], 95))
    tip, across, cover = (p["extra"][..., k] for k in range(3))
    what = kinds[index]
    is_ = lambda *names: np.isin(what, [PARTS.index(n) + 1 for n in names])
    hair, face, skin, metal = is_("hair", "mane"), is_("face"), is_("skin", "face"), is_("gold", "blade")
    drawn = is_("ink", "soft ink", "glow", "dark")
    flat = np.where(face, step(cover, 0.5, 0.95), 0)
    luck = np.random.default_rng(4).random(len(kinds) + 1).astype(F)[index]

    def inside(v, mask, r):
        """Blurs within a part, so that light does not leak over its edge."""
        m = mask.astype(F)
        return blur(v * m, r) / np.maximum(blur(m, r), 1e-3)

    # Hair: dark at the root, burning at the ends, with fine strands of many reds.
    if hair.any():
        strands = np.sin(across * 21 + luck * 40 + tip * 2.2) * 0.5 + np.sin(across * 47 + luck * 90) * 0.35
        fire = step(tip + strands * 0.05, 0.48, 1.02) * np.where(is_("mane"), 1.0, 0.55)
        colour = np.where(hair[..., None], over(colour, np.array(TIP, F), fire), colour)
        colour = np.where(hair[..., None], colour * (1 + strands * 0.10 + (luck - 0.5) * 0.22)[..., None], colour)

    # Light: a soft step, then a broad gradient over each form.
    tint = np.ones((h, w, 3), F) * np.array([0.60, 0.48, 0.62], F)
    for name, v in SHADE.items():
        tint[is_(name)] = v
    smooth = np.where(skin, inside(lamp, skin, 5 * scale), blur(lamp, 1.4 * scale))
    light = np.where(face, step(smooth, 0.06, 0.26), np.where(skin, step(smooth, 0.10, 0.42), step(smooth, 0.12, 0.34)))
    upward = np.clip(normal[..., 2] * 0.5 + 0.5, 0, 1)
    lit = colour * (0.94 + 0.10 * upward + 0.08 * step(lamp, 0.5, 1.0))[..., None]
    deep = colour * tint
    out = over(deep, lit, light)
    # A red edge where light turns into shade on skin.
    turn = light * (1 - light) * 4
    out = over(out, out * np.array([1.03, 0.80, 0.74], F), turn * skin * 0.55)
    # Corners: a soft second shadow, and light that bounces back from below.
    corner = (1 - step(dim, 0.25, 0.85)) * ~drawn * np.where(face, 0.35, 1)
    out = out * (1 - corner[..., None] * (1 - tint) * 0.80)
    out = out + ((1 - light) * step(-normal[..., 2], 0.0, 0.8) * there)[..., None] * np.array([0.10, 0.045, 0.05], F)

    view = np.clip(-normal[..., 1], 0, 1)
    half = np.array([-0.30, -0.78, 0.55], F)
    gloss = np.clip(normal @ (half / np.linalg.norm(half)), 0, 1)
    # Hair shines in a band that breaks up between strands.
    ragged = np.sin(across * 33 + luck * 60) * 0.035 + np.sin(across * 13 + luck * 20) * 0.03
    band = step(gloss + ragged * 1.3, 0.915, 0.955) * hair * light
    out = over(out, 1 - (1 - out) * (1 - np.array([0.95, 0.52, 0.40], F)), band * 0.50)
    out = over(out, np.array([1.0, 0.93, 0.86], F), step(gloss + ragged * 2.0, 0.985, 0.999) * hair * light * 0.65)
    # Metal has hard bands of dark, gold and white.
    ring = normal[..., 2] * 0.55 + gloss * 0.6
    gold = np.where((ring < 0.18)[..., None], colour * np.array([0.52, 0.33, 0.34], F), np.where((ring < 0.52)[..., None], colour * np.array([0.90, 0.78, 0.66], F), colour * 1.06))
    out = np.where(metal[..., None], gold * (0.72 + 0.28 * light[..., None]), out)
    out = over(out, np.array([1.0, 0.99, 0.92], F), step(ring, 0.86, 0.92) * metal * 0.95)
    # Leather and silk shine softly, skin only a little.
    out = over(out, 1 - (1 - out) * 0.60, step(gloss, 0.86, 0.99) * light * is_("leather", "hide", "coat") * 0.65)
    out = over(out, 1 - (1 - out) * 0.72, step(gloss, 0.90, 1.0) * light * is_("red", "deep red", "skin", "paint") * 0.60)
    # A thin cool light around the shape.
    rim = step(1 - view, 0.66, 0.82) * step(normal[..., 0], 0.25, 0.6) * there * ~drawn
    out = over(out, 1 - (1 - out) * (1 - np.array([0.42, 0.40, 0.62], F)), rim * 0.75 * np.where(face, 0.3, 1))
    # What is painted on the face keeps its own colours.
    out = over(out, colour * (0.90 + 0.10 * light[..., None]), np.where(drawn, 1.0, flat))

    if dark:
        # The colours of dark ink on the same drawing: black, bone, and fire.
        grey = (out @ np.array([0.35, 0.5, 0.15], F))[..., None]
        keep = np.full((h, w), 0.22, F)
        keep[is_("red", "deep red", "paint")] = 0.75
        keep[is_("gold", "stitch", "glow")] = 0.95
        keep[skin] = 0.42
        keep[hair] = 0.60
        out = grey + (out - grey) * keep[..., None]
        power = np.full((h, w), 1.55, F)
        power[skin] = 1.10
        out = np.power(np.clip(out, 0, 1), power[..., None]) * np.array([0.93, 0.90, 1.0], F)
        cut = np.where(skin, step(smooth, 0.17, 0.22), step(blur(lamp, 0.8 * scale), 0.34, 0.39))
        black = np.array([0.050, 0.036, 0.062], F)
        shade = np.where(skin, 0.90, np.where(is_("blade"), 0.35, 0.92))
        out = over(out, black + out * 0.10, (1 - cut) * shade * there * (1 - flat))
        if hair.any():
            # Black hair with embers in it.
            ember = step(tip + strands * 0.08, 0.50, 0.98) * np.where(is_("mane"), 1.0, 0.75)
            base = np.array([0.075, 0.040, 0.065], F) * (1 + strands[..., None] * 0.5)
            burnt = over(base, np.array([0.93, 0.27, 0.07], F) * (0.75 + 0.45 * strands[..., None] ** 2), ember)
            burnt = over(burnt, np.array([1.0, 0.74, 0.28], F), step(tip + strands * 0.06, 0.86, 1.02))
            burnt = over(burnt, np.array([0.62, 0.20, 0.20], F), band * 0.75)
            burnt = over(burnt, np.array([1.0, 0.74, 0.58], F), step(gloss + ragged * 1.5, 0.975, 0.992) * light * 0.8)
            out = np.where(hair[..., None], burnt, out)
        side = np.array([-0.90, -0.12, 0.20], F)
        out = over(out, np.array([1.0, 0.44, 0.10], F), step(normal @ side, 0.78, 0.84) * there * ~drawn * (1 - flat) * ~face * ~is_("blade", "bone"))
        # Her eyes burn.
        hot = flat * step(colour[..., 0] - colour[..., 2], 0.16, 0.30) * step(colour[..., 1], 0.24, 0.42)
        painted_ = over(colour * 0.92, np.minimum(colour * np.array([1.25, 1.20, 1.0], F) + 0.10, 1), hot)
        # In the black half of the face only the burning part of the eye stays bright.
        painted_ = painted_ * np.where(hot > 0.3, 1.0, 0.42 + 0.58 * cut)[..., None]
        out = over(out, painted_, flat)

    # Lines take the colour of what they surround, only darker.
    strokes = find_lines(index, depth, normal, kinds, line, scale)
    near = blur(out * there[..., None], 2.0 * scale) / np.maximum(blur(there.astype(F), 2.0 * scale), 1e-3)[..., None]
    ink = near * np.array([0.42, 0.26, 0.32], F) + np.array([0.05, 0.01, 0.03], F)
    if dark:
        ink = np.broadcast_to(np.array([0.035, 0.022, 0.042], F), out.shape)
    out = over(out, ink, strokes * np.where(hair, 0.80, 0.92))
    # A breath of light around everything bright.
    bloom = blur(np.maximum(out - 0.80, 0) * there[..., None], 7 * scale)
    out = 1 - (1 - np.clip(out, 0, 1)) * (1 - bloom * 0.8)
    return np.dstack([out, np.maximum(there.astype(F), strokes)]).astype(F)


def main():
    started = time.time()
    s, eye = setup()
    s.view_layers[0].aovs.add().name = "extra"
    lamp = bpy.data.objects["sun"]
    lamp.rotation_euler = (-Vector((-0.42, -1.0, 0.95))).to_track_quat("-Z", "Y").to_euler()
    lamp.data.angle = 0.06
    spots = build(anime=True)
    turn = Matrix.Rotation(0.42, 4, "Z")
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
    whole, close = (900, 1300, 85, (-0.02, 0, 0.95), 5.45), (1000, 1000, 110, (face.x - 0.03, 0, face.z - 0.035), 2.15)
    got = {}
    for view in views:
        if view == "file":
            bpy.ops.wm.save_as_mainfile(filepath=os.path.join(folder, "ember-dancer-anime.blend"))
            continue
        w, h, lens, at, far = close if "face" in view else (240, 346, *whole[2:]) if view == "game" else whole
        # Dark ink is lit from the side, so that half of her is black.
        key = (w, h, "dark" in view)
        lamp.rotation_euler = (-Vector((0.95, -0.72, 0.62) if key[2] else (-0.42, -1.0, 0.95))).to_track_quat("-Z", "Y").to_euler()
        if key not in got:
            eye.data.lens = lens
            eye.location = Vector(at) + Vector((0, -far, 0.06))
            eye.rotation_euler = (Vector(at) - eye.location).to_track_quat("-Z", "Y").to_euler()
            bpy.context.view_layer.update()
            got[key] = passes(s, w * 2, h * 2, 24)
        style = dict(line=2.5, scale=1.5) if "face" in view else dict(line=1.4, scale=0.5) if view == "game" else dict(line=1.7, scale=1.0)
        save(painted(draw(got[key], kinds, dark="dark" in view, **style)), os.path.join(folder, f"anime-{view}"))
    print("DONE", round(time.time() - started, 1), "s")


main()
