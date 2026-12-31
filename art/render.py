"""Renders the trial. Run it with Blender:

blender -b --factory-startup --python art/render.py -- <folder> [poses] [looks] [views]

Views: body, face, game (small, with bolder lines), turn (all around, in one sheet) and file (to open in Blender).
"""
import math
import os
import sys
import tempfile
import time

import bpy
import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from dancer import build  # noqa: E402
from looks import LOOKS, dress  # noqa: E402
from mathutils import Matrix, Vector  # noqa: E402

args = sys.argv[sys.argv.index("--") + 1 :]
folder = os.path.abspath(args[0])
pick = lambda i, default: args[i].split(",") if len(args) > i and args[i] else default
poses, looks, views = pick(1, ["stance", "strike"]), pick(2, list(LOOKS)), pick(3, ["body", "face"])
os.makedirs(folder, exist_ok=True)
kind = os.environ.get("ART_FORMAT", "WEBP")
FACING = {"stance": 0.72, "strike": 0.98}


def scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s = bpy.context.scene
    s.render.engine = "BLENDER_EEVEE"
    s.render.film_transparent = True
    s.view_settings.view_transform = "Standard"
    s.render.image_settings.file_format = kind
    s.render.image_settings.color_mode = "RGBA"
    s.render.image_settings.quality = 88
    s.eevee.taa_render_samples = 48
    s.world = bpy.data.worlds.new("night")
    sun = bpy.data.lights.new("sun", "SUN")
    sun.energy, sun.angle = 3.2, 0.0
    ob = bpy.data.objects.new("sun", sun)
    ob.rotation_euler = (-Vector((0.42, -0.72, 0.62))).to_track_quat("-Z", "Y").to_euler()
    s.collection.objects.link(ob)
    cam = bpy.data.cameras.new("camera")
    cam.type = "ORTHO"
    eye = bpy.data.objects.new("camera", cam)
    s.collection.objects.link(eye)
    s.camera = eye
    return s, eye


def turntable(s, objects, path, frames=24, across=6, size=440):
    """Turns her around and packs all frames into one picture, the way a game wants an animation."""
    s.render.resolution_x = s.render.resolution_y = size
    s.render.image_settings.file_format = "PNG"
    down = frames // across
    sheet = np.zeros((down * size, across * size, 4), dtype=np.float32)
    with tempfile.TemporaryDirectory() as spare:
        for i in range(frames):
            turned = Matrix.Rotation(-i / frames * math.tau, 4, "Z")
            for o in objects:
                o.matrix_world = turned
            s.render.filepath = os.path.join(spare, f"{i}.png")
            bpy.ops.render.render(write_still=True)
            shot = bpy.data.images.load(s.render.filepath)
            data = np.empty(size * size * 4, dtype=np.float32)
            shot.pixels.foreach_get(data)
            row, col = down - 1 - i // across, i % across
            sheet[row * size : (row + 1) * size, col * size : (col + 1) * size] = data.reshape(size, size, 4)
            bpy.data.images.remove(shot)
    for o in objects:
        o.matrix_world = Matrix.Identity(4)
    image = bpy.data.images.new("sheet", across * size, down * size, alpha=True)
    image.pixels.foreach_set(sheet.ravel())
    image.filepath_raw, image.file_format = path, "WEBP"
    image.save()
    s.render.image_settings.file_format = kind
    print("PACKED", path)


for pose in poses:
    s, eye = scene()
    start = time.time()
    spots = build(pose)
    people = [o for o in s.collection.objects if "look" in o]
    # Turn her towards the right, where the enemy is.
    turn = Matrix.Rotation(FACING[pose], 4, "Z")
    for o in people:
        o.data.transform(turn)
    bpy.context.view_layer.update()
    face = turn @ spots["face"]
    print("BUILT", pose, len(people), "parts", round(time.time() - start, 1), "s")
    for look in looks:
        for view in views:
            # Lines are thinner up close, and bolder on the small picture for the game.
            lines = dress(look, people, {"face": 0.55, "game": 2.0}.get(view, 1.0))
            if view == "file":
                bpy.ops.wm.save_as_mainfile(filepath=os.path.join(folder, f"ember-dancer-{pose}-{look}.blend"))
                continue
            tight = view == "face"
            size, (w, h) = (0.62, (900, 900)) if tight else ((2.15, (1000, 1000)) if pose == "stance" else (2.3, (1200, 1000)))
            eye.data.ortho_scale = size * max(1, w / h)
            at = Vector((face.x - 0.02, 0, face.z + 0.03)) if tight else (Vector((-0.12, 0, 0.99)) if pose == "stance" else Vector((0.02, 0, 0.95)))
            tilt = math.radians(3)
            eye.location = at + Vector((0, -6 * math.cos(tilt), 6 * math.sin(tilt)))
            eye.rotation_euler = (math.pi / 2 - tilt, 0, 0)
            if view == "game":
                w, h = w * 32 // 100, h * 32 // 100
            s.render.resolution_x, s.render.resolution_y = w, h
            s.render.filepath = os.path.join(folder, f"{pose}-{look}-{view}.{kind.lower()}")
            start = time.time()
            if view == "turn":
                turntable(s, people + lines, os.path.join(folder, f"{pose}-{look}-turn.webp"))
                for o in lines:
                    bpy.data.objects.remove(o)
                continue
            bpy.ops.render.render(write_still=True)
            print("RENDERED", pose, look, view, round(time.time() - start, 1), "s")
            for o in lines:
                bpy.data.objects.remove(o)
