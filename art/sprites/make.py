"""Turns the fighters and buildings into pictures for the game.

blender -b --factory-startup --python art/sprites/make.py -- <out> <styles> <what> [quick]

<out>     a folder. The pictures go to <out>/<style>/<folder>/<level>/<movement>/0001.webp, with an info.json,
          and all pictures of a folder also go into one sheet, <out>/<style>/sheets/<folder>-<level>.webp.
<styles>  such as moonlit,neon
<what>    such as ember-dancer/1,ember-dancer/2
quick     only a few pictures of each movement, to look at while working
"""
import importlib
import json
import math
import os
import shutil
import sys
import tempfile
import time

import bpy
import numpy as np
import OpenImageIO as oiio

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path[:0] = [HERE, os.path.dirname(HERE)]
from mathutils import Matrix, Vector  # noqa: E402
from styles import CLASSES, GLOWS, STYLES, Seen  # noqa: E402

FIGURES = {"ember-dancer": "dancer", "wind-slinger": "slinger", "stone-bearer": "bearer", "tide-spear": "spear", "stormcaller": "caller", "champion": "champion", "champion-enemy": "champion", "gatherer": "gatherer"}
# Pixels of the files per game pixel, and how much larger they are painted.
SHARP, BIG = 2, 2


def module_for(folder):
    if folder in FIGURES:
        return FIGURES[folder]
    return "gatherer" if folder.endswith("-gatherer") else "places"


def setup():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s = bpy.context.scene
    s.render.engine = "CYCLES"
    prefs = bpy.context.preferences.addons["cycles"].preferences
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
    s.cycles.samples = 12
    s.render.use_persistent_data = True
    s.render.film_transparent = True
    s.view_settings.view_transform = "Standard"
    s.render.image_settings.media_type = "MULTI_LAYER_IMAGE"
    s.render.image_settings.file_format = "OPEN_EXR_MULTILAYER"
    s.render.image_settings.color_depth = "16"
    layer = s.view_layers[0]
    for name in ("z", "normal", "diffuse_direct", "object_index", "ambient_occlusion"):
        setattr(layer, f"use_pass_{name}", True)
    layer.aovs.add().name = "extra"
    s.world = bpy.data.worlds.new("none")
    s.world.light_settings.distance = 0.10
    sun = bpy.data.lights.new("sun", "SUN")
    sun.energy, sun.angle = math.pi, 0.02
    lamp = bpy.data.objects.new("sun", sun)
    lamp.rotation_euler = (-Vector((0.62, -0.95, 0.80))).to_track_quat("-Z", "Y").to_euler()
    s.collection.objects.link(lamp)
    cam = bpy.data.objects.new("camera", bpy.data.cameras.new("camera"))
    cam.data.type = "ORTHO"
    s.collection.objects.link(cam)
    s.camera = cam
    return s, cam


def material():
    m = bpy.data.materials.new("all")
    m.use_nodes = True
    tree = m.node_tree
    tree.nodes.clear()
    new, join = tree.nodes.new, tree.links.new
    out, diffuse = new("ShaderNodeOutputMaterial"), new("ShaderNodeBsdfDiffuse")
    diffuse.inputs[0].default_value = (1, 1, 1, 1)
    join(diffuse.outputs[0], out.inputs[0])
    extra, mix = new("ShaderNodeOutputAOV"), new("ShaderNodeCombineColor")
    extra.aov_name = "extra"
    join(mix.outputs[0], extra.inputs["Color"])
    for n, name in enumerate(("tip", "across")):
        value = new("ShaderNodeAttribute")
        value.attribute_name = name
        join(value.outputs["Fac"], mix.inputs[n])
    return m


def passes(s, spare):
    s.render.filepath = os.path.join(spare, "all.exr")
    bpy.ops.render.render(write_still=True)
    file = oiio.ImageInput.open(s.render.filepath)
    found, i = {}, 0
    while file.seek_subimage(i, 0):
        spec = file.spec()
        found[spec.channelnames[0].split(".")[1]] = np.asarray(file.read_image(i, 0, 0, spec.nchannels, "float")).reshape(spec.height, spec.width, -1)
        i += 1
    file.close()
    return found


class Now:
    """One moment of a movement, for flames and trails."""

    def __init__(self, made, movement, phase, out, history):
        self.made, self.movement, self.phase, self.out, self.history = made, movement, phase, out, history
        count, seconds, loops, pose = made.moves[movement]
        self.pose = pose(phase)
        self.loop, self.time = phase, phase * seconds
        self.wind = Vector((-1, 0, 0.1)) * (1.0 if movement == "walk" else 0.15)

    def at(self, bone, point):
        from rig import TURN
        return Matrix.Rotation(TURN, 4, "Z") @ (self.out[bone] @ Vector(point))

    def before(self, ago):
        """The same figure a little earlier, by a share of the movement."""
        phase = max(0.0, self.phase - ago)
        return Now(self.made, self.movement, phase, self.made.solve(self.made.moves[self.movement][3](phase)), None)


def frames_of(made, movement, quick):
    """Goes through a movement and swings everything that hangs. Gives (number, phase, bones) for each picture."""
    count, seconds, loops, pose = made.moves[movement]
    chosen = set(range(count)) if not quick else {0, count // 4, count // 2} if movement != "attack" else {made.blow // 2, made.blow - 1, made.blow, made.blow + 2}
    if not getattr(made, "chains", None):
        for i in sorted(chosen):
            yield i, i / count, {}
        return
    fine = 5
    dt = min(1 / 50, seconds / count / fine)
    wind = Vector((0, 1.2, 0.4)) if movement != "walk" else Vector((0, 7.0, 0.6))
    for c in made.chains:
        c.now = None
    # Loops go around until the swinging repeats too. An attack starts from standing still.
    first = -2 * count if loops else -count
    idle = made.moves["idle"]
    for i in range(first, count):
        for k in range(fine):
            phase = (i + (k + 1 - fine) / fine) / count
            if i < 0 and not loops:
                out = made.solve(idle[3](((phase * seconds) / idle[1]) % 1))
            else:
                out = made.solve(pose(phase % 1.0 if loops else max(0.0, phase)))
            for c in made.chains:
                c.swing(out[c.bone], dt, wind, ((phase % 1.0) * max(1, round(seconds))) / 1.5)
        if i >= 0 and i in chosen:
            for c in made.chains:
                made.follow(out, c)
            yield i, i / count, out


def webp(img, path):
    h, w = img.shape[:2]
    out = bpy.data.images.new("out", w, h, alpha=True)
    out.pixels.foreach_set((img[::-1].astype(np.float32) / 255).ravel())
    out.filepath_raw, out.file_format = path, "WEBP"
    # Much faster than OpenImageIO, which needs a second for each picture.
    out.save(quality=90)
    bpy.data.images.remove(out)


def main():
    args = sys.argv[sys.argv.index("--") + 1 :]
    target, styles, what = os.path.abspath(args[0]), args[1].split(","), args[2].split(",")
    quick = "quick" in args[3:]
    for one in what:
        started = time.time()
        folder, level = (one.split("/") + ["1"])[:2]
        s, cam = setup()
        made = importlib.import_module(module_for(folder)).build(int(level)) if folder in FIGURES and not folder.startswith(("champion", "gatherer")) else importlib.import_module(module_for(folder)).build(folder, int(level))
        if getattr(made, "bones", None):
            made.make()
        cover = material()
        kinds = [0]
        for o in [o for o in s.collection.objects if "look" in o]:
            o.data.materials.clear()
            o.data.materials.append(cover)
            name = o["look"]
            kinds.append(CLASSES.index(name))
            o.pass_index = len(kinds) - 1
            if "clear" in o or name in GLOWS or name in ("bone", "blade", "white", "iris", "pupil", "spark", "lash", "brow", "mouth", "paint", "hollow"):
                o.visible_shadow = False
        kinds = np.array(kinds)
        px = made.scale
        wide, tall, low, middle = getattr(made, "view", (4.4, 3.2, -0.45, 0.10))
        s.render.resolution_x, s.render.resolution_y = round(wide * px * SHARP * BIG / 8) * 8, round(tall * px * SHARP * BIG / 8) * 8
        cam.data.ortho_scale = max(s.render.resolution_x, s.render.resolution_y) / (px * SHARP * BIG)
        cam.location = (middle, -12, low + s.render.resolution_y / (px * SHARP * BIG) / 2)
        cam.rotation_euler = (math.pi / 2, 0, 0)
        if getattr(made, "tilt", 0):
            # Buildings are seen a little from above.
            cam.location = Vector((middle, 0, low + tall / 2)) + Vector((0, -12 * math.cos(made.tilt), 12 * math.sin(made.tilt)))
            cam.rotation_euler = (math.pi / 2 - made.tilt, 0, 0)
        done = {style: {} for style in styles}
        with tempfile.TemporaryDirectory() as spare:
            for movement, (count, *_rest) in made.moves.items():
                for i, phase, out in frames_of(made, movement, quick):
                    if out:
                        made.apply(out)
                    now = Now(made, movement, phase, out, None)
                    for flow in made.flows:
                        flow.update(now)
                    got = passes(s, spare)
                    colours = made.colours if not callable(made.colours) else made.colours(movement, phase)
                    seen = Seen(got, kinds, colours, SHARP * BIG)
                    for style in styles:
                        colour, alpha = STYLES[style](seen)
                        whole = seen.whole(colour, alpha)
                        h, w = whole.shape[0] // BIG, whole.shape[1] // BIG
                        both = whole[: h * BIG, : w * BIG].reshape(h, BIG, w, BIG, 4).mean(axis=(1, 3))
                        both[..., :3] /= np.maximum(both[..., 3:], 1e-4)
                        done[style].setdefault(movement, []).append((i, (np.clip(both, 0, 1) * 255 + 0.5).astype(np.uint8)))
        # Where the feet are in the whole picture.
        k = px * SHARP
        feet = ((-middle) * k + s.render.resolution_x / BIG / 2, s.render.resolution_y / BIG + low * k)
        if getattr(made, "tilt", 0):
            feet = (feet[0], s.render.resolution_y / BIG / 2 + (low + tall / 2) * math.cos(made.tilt) * k)
        for style in styles:
            write(os.path.join(target, style), folder, level, done[style], feet, made, quick)
        total = sum(len(v) for v in done[styles[0]].values())
        print("MADE", one, total, "pictures", len(kinds) - 1, "parts", round(time.time() - started, 1), "s", flush=True)


def write(root, folder, level, movements, feet, made, quick):
    """Cuts all pictures to the same size, and saves them one by one and as one sheet."""
    every = [img for frames in movements.values() for _, img in frames]
    seen = np.max([img[..., 3] for img in every], axis=0) > 6
    rows, cols = np.flatnonzero(seen.any(axis=1)), np.flatnonzero(seen.any(axis=0))
    if min(rows[0], cols[0]) == 0 or rows[-1] == seen.shape[0] - 1 or cols[-1] == seen.shape[1] - 1:
        print("WARNING", folder, level, "reaches the edge of the picture")
    top, left = max(0, rows[0] - 2), max(0, cols[0] - 2)
    high, wide = (rows[-1] + 3 - top + 1) // 2 * 2, (cols[-1] + 3 - left + 1) // 2 * 2
    cut = lambda img: np.ascontiguousarray(img[top : top + high, left : left + wide])
    high, wide = cut(every[0]).shape[:2]
    info = {"height": round(high / SHARP, 2), "feet": [round(float(feet[0] - left), 1), round(float(feet[1] - top), 1)]}
    if "walk" in movements:
        info["stride"] = round(getattr(made, "stride", None) or 2 * made.step / 0.56 * math.sin(math.radians(56)) * made.scale, 1)
    if "attack" in movements:
        info["blow"] = made.blow if not quick else 2
    home = os.path.join(root, folder, level)
    shutil.rmtree(home, ignore_errors=True)
    for movement, frames in movements.items():
        os.makedirs(os.path.join(home, movement), exist_ok=True)
        for i, img in frames:
            webp(cut(img), os.path.join(home, movement, f"{i + 1:04d}.webp"))
    with open(os.path.join(home, "info.json"), "w", newline="\n") as file:
        file.write(json.dumps(info) + "\n")
    # The sheet: every picture in reading order, and where each movement starts.
    columns = max(1, min(len(every), 4096 // wide))
    lines = math.ceil(len(every) / columns)
    sheet = np.zeros((lines * high, columns * wide, 4), np.uint8)
    for n, img in enumerate(every):
        y, x = n // columns * high, n % columns * wide
        sheet[y : y + high, x : x + wide] = cut(img)
    os.makedirs(os.path.join(root, "sheets"), exist_ok=True)
    webp(np.ascontiguousarray(sheet), os.path.join(root, "sheets", f"{folder}-{level}.webp"))
    starts, n = {}, 0
    for movement, frames in movements.items():
        starts[movement] = {"from": n, "count": len(frames), "seconds": made.moves[movement][1]}
        n += len(frames)
    with open(os.path.join(root, "sheets", f"{folder}-{level}.json"), "w", newline="\n") as file:
        file.write(json.dumps({**info, "size": [wide, high], "columns": columns, "movements": starts}) + "\n")


if __name__ == "__main__":
    main()
