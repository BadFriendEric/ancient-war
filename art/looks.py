"""Five anime looks for the same model. Only materials, outlines and light change."""
import bmesh
import bpy
from mathutils import Vector


def rgb(code, alpha=1.0):
    """A colour as people write it, turned into the light that Blender works with."""
    c = [int(code[i : i + 2], 16) / 255 for i in (1, 3, 5)]
    return (*[v / 12.92 if v <= 0.04045 else ((v + 0.055) / 1.055) ** 2.4 for v in c], alpha)


def mix(a, b, k):
    p, q = ([int(c[i : i + 2], 16) for i in (1, 3, 5)] for c in (a, b))
    return "#" + "".join(f"{round(x + (y - x) * k):02x}" for x, y in zip(p, q))


BASE = {
    "skin": "#d9915f", "face": "#d9915f", "iris edge": "#23101c", "pupil": "#23101c", "hair": "#e23320", "mane": "#e23320", "red": "#c81e2b", "red2": "#8c1730", "cloth": "#c81e2b", "sash": "#ff9a26", "gold": "#ffbf3f", "bone": "#f5e8cb",
    "fur": "#4c2434", "dark cloth": "#45203c", "boot": "#5d2a34", "blade": "#fff2de", "dark": "#1d0a16",
    "white": "#fdf6f0", "iris": "#f08a10", "iris light": "#ffe070", "lash": "#23101c", "spark": "#ffffff", "brow": "#7a1a18", "mouth": "#5c1c22", "lip": "#b85a48", "glow": "#ffb52e",
}
TIPS = {"mane": "#ff8f1f", "cloth": "#ff6a1e", "sash": "#ffe27a", "hair": "#ff5a22"}
FLAT = {"iris edge", "pupil", "white", "iris", "iris light", "lash", "spark", "brow", "mouth", "lip", "glow", "dark"}

LOOKS = {
    # name: outline width, its colour, where shadows start, how soft they are, what tints them, and so on
    "battle": {"line": 0.0062, "ink": "#1b0a16", "steps": [0.36], "soft": 0.006, "shade": ("#4a1050", 0.46), "rim": ("#ffd9a0", 0.62), "shine": True},
    "ink": {"line": 0.0048, "ink": "#07060b", "steps": [0.58], "soft": 0.004, "shade": ("#08070d", 0.965), "grey": 0.80, "keep": {"mane": 0.35, "sash": 0.2, "glow": 0}, "rim": ("#ff7a1e", 1.0), "glow_eyes": True},
    "game": {"line": 0.0024, "own": 0.62, "ink": "#2a0a30", "steps": [0.36], "soft": 0.10, "shade": ("#7a2a86", 0.34), "rim": ("#ffe8d0", 0.8), "shine": True, "tone": True},
    "retro": {"line": 0.0036, "ink": "#2a1a24", "steps": [0.42], "soft": 0.003, "shade": ("#3c3560", 0.50), "grey": 0.20, "warm": ("#e8c090", 0.16), "shine": True, "band": True},
    "paint": {"line": 0.0, "ink": "#2a0a20", "steps": [0.22, 0.40, 0.62], "soft": 0.02, "shade": ("#2c1466", 0.62), "rim": ("#ff9a4a", 0.9), "brush": True},
}


def grey(c, k):
    r, g, b = (int(c[i : i + 2], 16) for i in (1, 3, 5))
    v = round(r * 0.35 + g * 0.5 + b * 0.15)
    return mix(c, f"#{v:02x}{v:02x}{v:02x}", k)


def material(look_name, part):
    L = LOOKS[look_name]
    m = bpy.data.materials.new(f"{look_name} {part}")
    m.use_nodes = True
    tree = m.node_tree
    tree.nodes.clear()
    new, wire = tree.nodes.new, tree.links.new
    out = new("ShaderNodeOutputMaterial")
    shine = new("ShaderNodeEmission")
    wire(shine.outputs[0], out.inputs[0])

    def tone(c, key=part):
        if "grey" in L and part not in ("glow", "spark"):
            c = grey(c, L["keep"].get(key, L["grey"]) if "keep" in L else L["grey"])
        return mix(c, *L["warm"]) if "warm" in L and part not in FLAT else c

    def value(c):
        n = new("ShaderNodeRGB")
        n.outputs[0].default_value = rgb(c)
        return n.outputs[0]

    def blend(k, a, b, kind="MIX"):
        n = new("ShaderNodeMix")
        n.data_type, n.blend_type = "RGBA", kind
        if isinstance(k, float):
            n.inputs[0].default_value = k
        else:
            wire(k, n.inputs[0])
        wire(a, n.inputs[6])
        wire(b, n.inputs[7])
        return n.outputs[2]

    def math(kind, a, b):
        n = new("ShaderNodeMath")
        n.operation = kind
        for i, v in enumerate((a, b)):
            if isinstance(v, (int, float)):
                n.inputs[i].default_value = v
            else:
                wire(v, n.inputs[i])
        return n.outputs[0]

    def step(v, at, soft):
        n = new("ShaderNodeMapRange")
        n.interpolation_type = "SMOOTHSTEP"
        wire(v, n.inputs[0])
        n.inputs[1].default_value, n.inputs[2].default_value = at - soft, at + soft
        return n.outputs[0]

    colour = value(tone(BASE[part]))
    if part in FLAT:
        if L.get("glow_eyes") and part in ("white", "iris", "iris edge", "pupil", "iris light", "spark"):
            colour = value("#fff3cf" if part in ("iris", "pupil", "iris light", "spark") else "#ffb52e")
        if L.get("glow_eyes") and part in ("lash", "brow", "mouth", "lip"):
            colour = value("#07060b")
        wire(colour, shine.inputs[0])
        shine.inputs[1].default_value = 1.0
        return m
    if part in TIPS:
        a = new("ShaderNodeAttribute")
        a.attribute_name = "tip"
        colour = blend(step(a.outputs[2], 0.62, 0.06 if look_name in ("battle", "retro", "ink") else 0.38), colour, value(tone(TIPS[part])))
    wide = 0.0
    normal = None
    if L.get("brush"):
        # Strokes of a brush: the light breaks up into patches.
        co = new("ShaderNodeTexCoord")
        noise = new("ShaderNodeTexNoise")
        noise.inputs["Scale"].default_value, noise.inputs["Detail"].default_value = 8, 1.5
        noise.inputs["Distortion"].default_value = 1.6
        wire(co.outputs["Object"], noise.inputs["Vector"])
        bump = new("ShaderNodeBump")
        bump.inputs["Strength"].default_value = 0.10 if part in ("skin", "face") else 0.42
        bump.inputs["Distance"].default_value = 0.05
        wire(noise.outputs[0], bump.inputs["Height"])
        normal = bump.outputs[0]
        colour = blend(math("MULTIPLY", step(noise.outputs[0], 0.55, 0.05), 0.12 if part in ("skin", "face") else 0.3), colour, value(mix(BASE[part], "#ff9a5a", 0.6)))
    lit = new("ShaderNodeBsdfDiffuse")
    lit.inputs[0].default_value = (1, 1, 1, 1)
    if normal:
        wire(normal, lit.inputs["Normal"])
    see = new("ShaderNodeShaderToRGB")
    wire(lit.outputs[0], see.inputs[0])
    bw = new("ShaderNodeRGBToBW")
    wire(see.outputs[0], bw.inputs[0])
    light = bw.outputs[0]
    tint, amount = L["shade"]
    if part in ("skin", "face") and look_name in ("battle", "game", "retro"):
        tint, amount = "#8a1f3c", amount * 0.72
    if part in ("mane", "hair", "sash", "gold") and look_name in ("battle", "game", "retro"):
        tint = "#b01a4a"
    bright = blend(1.0, colour, value("#ffffff"), "MULTIPLY")
    dark = blend(amount, colour, value(tint)) if look_name in ("ink", "paint") else blend(0.82, colour, value(mix("#ffffff", tint, amount * 1.25)), "MULTIPLY")
    result = dark
    steps = L["steps"]
    for i, at in enumerate(steps):
        k = (i + 1) / len(steps)
        result = blend(step(light, at - (0.26 if part == "face" and look_name == "ink" else 0), L["soft"]), result, blend(float(1 - k), bright, dark) if k < 1 else bright)
    if L.get("tone"):
        result = blend(math("MULTIPLY", step(light, 0.62, 0.3), 0.34), result, value("#fff2dc"), "SOFT_LIGHT")
    geo = new("ShaderNodeNewGeometry")
    if L.get("shine") and part in ("hair", "mane", "blade", "gold", "bone"):
        # Hard highlights, as on painted film.
        gloss = new("ShaderNodeBsdfGlossy")
        gloss.inputs["Roughness"].default_value = 0.34 if part in ("hair", "mane") else 0.22
        g2 = new("ShaderNodeShaderToRGB")
        wire(gloss.outputs[0], g2.inputs[0])
        b2 = new("ShaderNodeRGBToBW")
        wire(g2.outputs[0], b2.inputs[0])
        result = blend(math("MULTIPLY", step(b2.outputs[0], 0.75, 0.02 if look_name != "game" else 0.3), 0.62 if not L.get("band") else 0.9), result, value("#ffe2b8" if part in ("hair", "mane") else "#ffffff"))
    if "rim" in L:
        # Light from behind, on the left edge.
        dot = new("ShaderNodeVectorMath")
        dot.operation = "DOT_PRODUCT"
        wire(normal or geo.outputs["Normal"], dot.inputs[0])
        dot.inputs[1].default_value = Vector((-0.86, 0.30, 0.38)).normalized()
        facing = new("ShaderNodeLayerWeight")
        facing.inputs[0].default_value = 0.5
        edge = math("MULTIPLY", step(dot.outputs["Value"], 0.30, 0.03), step(facing.outputs["Facing"], 0.62 if look_name != "ink" else 0.55, 0.02))
        result = blend(math("MULTIPLY", edge, L["rim"][1]), result, value(L["rim"][0]))
    wire(result, shine.inputs[0])
    return m


def ink_material(look_name, part):
    L = LOOKS[look_name]
    m = bpy.data.materials.new(f"{look_name} line {part}")
    m.use_nodes = True
    tree = m.node_tree
    tree.nodes.clear()
    out, glow = tree.nodes.new("ShaderNodeOutputMaterial"), tree.nodes.new("ShaderNodeEmission")
    tree.links.new(glow.outputs[0], out.inputs[0])
    glow.inputs[0].default_value = rgb(mix(BASE.get(part, "#401020"), L["ink"], L["own"]) if "own" in L else L["ink"])
    m.use_backface_culling = True
    return m


def dress(look_name, objects, bold=1.0):
    """Gives every part its material, and an ink line made of a second, slightly larger skin seen from inside."""
    lines = []
    made, inks = {}, {}
    wide = LOOKS[look_name]["line"] * bold
    graph = bpy.context.evaluated_depsgraph_get()
    for ob in objects:
        part = ob["look"]
        if part not in made:
            made[part] = material(look_name, part)
        ob.data.materials[0] = made[part]
        flat = ob.get("flat") or part in FLAT
        ob.visible_shadow = not flat
        if flat or not wide:
            continue
        shape = bpy.data.meshes.new_from_object(ob.evaluated_get(graph))
        bm = bmesh.new()
        bm.from_mesh(shape)
        bm.normal_update()
        k = {"skin": 0.8, "face": 0.8, "hair": 0.7, "mane": 0.9}.get(part, 1.0) * (0.6 if ob.name.startswith(("finger", "tooth", "lace", "fur")) else 1)
        for v in bm.verts:
            v.co += v.normal * wide * k
        bmesh.ops.reverse_faces(bm, faces=bm.faces)
        bm.to_mesh(shape)
        bm.free()
        shape.materials.clear()
        if part not in inks:
            inks[part] = ink_material(look_name, part)
        shape.materials.append(inks[part])
        line = bpy.data.objects.new("line", shape)
        bpy.context.scene.collection.objects.link(line)
        line.visible_shadow = False
        lines.append(line)
    return lines
