"""A head in the style of current anime games: a simple shape with the face painted on it, and hair in big locks.

The face is painted in face.svg. Its numbers are millimetres on the head, seen from the front.
"""
import math

import bpy
from shapes import *

HEAD = [(-0.146, 0.007, 0.085, -0.05), (-0.141, 0.018, 0.092, -0.02), (-0.126, 0.036, 0.0965, 0.01), (-0.100, 0.060, 0.098, 0.045), (-0.066, 0.077, 0.097, 0.085), (-0.03, 0.088, 0.096, 0.110), (0.01, 0.097, 0.099, 0.122), (0.05, 0.102, 0.103, 0.124), (0.10, 0.091, 0.09, 0.108), (0.135, 0.062, 0.058, 0.07), (0.152, 0.008, 0.006, 0.01)]
PICTURE = (-0.12, -0.16, 0.24)  # left, bottom and size of the painted square


def spot(a, z, grow=0.0):
    """A place around the head. The angle is 0 in front and grows to her left."""
    w, front, back = table(HEAD, clamp(z, -0.146, 0.150))
    c = math.cos(a)
    return V(((w + grow) * math.sin(a), -((front if c > 0 else back) + grow) * c, z))


def build(H, turn, rng, mask):
    # ---------- Face ----------
    rings, painted = [], []
    for i in range(80):
        z = -0.146 + 0.298 * (1 - math.cos(i / 79 * math.pi)) / 2
        ring = []
        for j in range(96):
            v = spot(j / 96 * math.tau, z)
            if v.y < 0:
                g = lambda x, sx, zz, sz: math.exp(-((x / sx) ** 2) - ((v.z - zz) / sz) ** 2)
                v.y -= 0.0085 * g(v.x, 0.0065, -0.0745, 0.0085) + 0.0030 * g(v.x, 0.007, -0.058, 0.018)
                v.y += 0.0045 * g(abs(v.x) - 0.042, 0.022, -0.030, 0.020)
                v.y -= 0.0022 * g(v.x, 0.016, -0.100, 0.010)
            ring.append(v)
            painted.append(v)
        rings.append(ring)
    face = loft("face", [[H(v) for v in r] for r in rings], "face")
    # Where each point is on the painting, and soft light as on a ball.
    low, size = H((0, 0, 0)), (H((1, 0, 0)) - H((0, 0, 0))).length
    back_turn = turn.transposed()
    uv = face.data.uv_layers.new(name="face")
    normals, flat = [], []
    for v in face.data.vertices:
        q = back_turn @ (v.co - low) / size
        flat.append(((q.x - PICTURE[0]) / PICTURE[2], (q.z - PICTURE[1]) / PICTURE[2]) if q.y < 0.01 else (0.0, 0.0))
        round_ = V((q.x / 0.0105, q.y / 0.0105, (q.z - 0.005) / 0.030)).normalized()
        normals.append((turn @ (round_ * 0.88 + (back_turn @ v.normal) * 0.12)).normalized())
    for loop in face.data.loops:
        uv.data[loop.index].uv = flat[loop.vertex_index]
    face.data.normals_split_custom_set_from_vertices(normals)
    for side in (-1, 1):
        tube("ear", [H((side * (0.088 + 0.018 * k), 0.012 + 0.020 * k, -0.052 + 0.046 * k)) for k in (0, 0.35, 0.7, 1.0)], [(0.010, 0.008), (0.016, 0.009), (0.016, 0.008), (0.007, 0.005)], "skin", 14, 12, out=turn @ V((side, -0.3, 0)))
        tube("earring", [H((side * 0.094, 0.004, -0.060)), H((side * 0.096, 0.002, -0.076)), H((side * 0.096, 0.002, -0.104))], [0.002, 0.0065, 0.0005], "gold", 10, 8)

    # ---------- Hair ----------
    def lock(points, wide, out, look="hair", thick=0.42, count=34, full=0.45):
        """A lock that swells and ends in a point. It remembers how far along and across each point is."""
        path = curve(points, count)
        verts, faces, along_, across_ = [], [], [], []
        side, n = None, 14
        for i, p in enumerate(path):
            q = i / (count - 1)
            d = (path[min(i + 1, count - 1)] - path[max(i - 1, 0)]).normalized()
            side = d.cross(V(out)).normalized() if side is None else side
            side = (side - d * side.dot(d)).normalized()
            up = side.cross(d)
            w = wide * (lerp(0.40, 1, math.sin(q / full * math.pi / 2)) if q < full else max(0.012, math.cos((q - full) / (1 - full) * math.pi / 2) ** 0.85))
            for j in range(n):
                c, s = math.cos(j / n * math.tau), math.sin(j / n * math.tau)
                # A ridge along the middle, as a painter would shade it.
                verts.append(p + side * c * w + up * s * w * thick * (1 - 0.25 * abs(c)))
                along_.append(q)
                across_.append(c * 0.5 + 0.5)
                if i:
                    faces.append(((i - 1) * n + j, (i - 1) * n + (j + 1) % n, i * n + (j + 1) % n, i * n + j))
        mesh = bpy.data.meshes.new("lock")
        mesh.from_pydata([tuple(v) for v in verts], [], faces)
        for name, values in (("tip", along_), ("across", across_)):
            mesh.attributes.new(name, "FLOAT", "POINT").data.foreach_set("value", values)
        mesh.polygons.foreach_set("use_smooth", [True] * len(faces))
        mesh.materials.append(None)
        ob = bpy.data.objects.new("lock", mesh)
        ob["look"] = look
        bpy.context.scene.collection.objects.link(ob)

    cap = []
    for i in range(34):
        z = -0.085 + 0.250 * (1 - math.cos(i / 33 * math.pi)) / 2
        ring = []
        for j in range(72):
            v = spot(j / 72 * math.tau, min(z, 0.149), 0.008)
            v.z = z + (0.004 if z > 0.12 else 0)
            v.y += clamp(-v.y / 0.05) * 0.075 * clamp((0.085 - v.z) / 0.03) * clamp((0.084 - abs(v.x)) / 0.02)
            ring.append(H(v))
        cap.append(ring)
    loft("cap", cap, "hair")

    way = lambda a: turn @ V((math.sin(a), -math.cos(a), 0.15))
    crown = V((0.012, 0.0, 0.160))

    def bang(a, a_tip, z_tip, wide, lift=0.014, bow=0.0):
        mid = lerp(0.070, z_tip, 0.5)
        lock([H(crown + V((math.sin(a) * 0.016, -math.cos(a) * 0.012, 0))), H(spot(a * 0.86, 0.128, lift + 0.004)), H(spot(a, 0.078, lift + 0.007)), H(spot(lerp(a, a_tip, 0.5) + bow, mid, lift + 0.006)), H(spot(a_tip, z_tip, lift * 0.75))], wide, way(a), full=0.50)

    # Broad locks first, then thin ones that break the edge.
    for row in ((-1.30, -1.34, -0.090, 0.024, 0.010), (-1.02, -1.16, -0.060, 0.026, 0.013), (-0.72, -0.98, -0.022, 0.026, 0.016), (-0.42, -0.70, 0.004, 0.025, 0.019), (-0.10, -0.36, 0.002, 0.025, 0.021), (0.16, -0.04, -0.044, 0.021, 0.024), (0.40, 0.44, 0.012, 0.024, 0.018), (0.68, 0.82, 0.000, 0.026, 0.016), (0.98, 1.14, -0.040, 0.026, 0.013), (1.26, 1.34, -0.092, 0.024, 0.010)):
        bang(*row)
    for row in ((-0.86, -1.10, -0.046, 0.0085, 0.022), (-0.56, -0.84, -0.018, 0.0100, 0.024), (-0.24, -0.52, -0.010, 0.0080, 0.027), (0.04, -0.20, -0.026, 0.0090, 0.028), (0.26, 0.10, -0.022, 0.0065, 0.026), (0.52, 0.64, -0.012, 0.0090, 0.023), (0.84, 1.00, -0.026, 0.0080, 0.020)):
        bang(*row)
    # Long locks beside the face.
    for side in (-1, 1):
        for da, long, wide, out in ((0.0, 0.300, 0.0190, 0.013), (0.20, 0.235, 0.0170, 0.011), (-0.10, 0.185, 0.0095, 0.018), (0.12, 0.360, 0.0085, 0.017)):
            a = side * (1.36 + da)
            x = side * 0.012
            lock([H(spot(a * 0.9, 0.095, out)), H(spot(a, 0.030, out + 0.004)), H(spot(a, -0.050, out)), H(spot(a * 0.96, -0.050, out - 0.002) + V((-x, -0.004, -long * 0.30))), H(spot(a, -0.050, out) + V((x * 0.6, -0.010, -long * 0.62))), H(spot(a, -0.050, out) + V((-x * 0.4, -0.018, -long * 0.82)))], wide, way(a), count=40, full=0.42)
    # Hair swept up to the tie.
    root = V((0, 0.112, 0.112))
    for i in range(20):
        a = lerp(-0.55, math.pi + 0.55, i / 19)
        c, s = math.cos(a), math.sin(a)
        lock([H(v) for v in (V((c * 0.094, -0.030 + 0.02 * s, 0.050 + s * 0.094)), V((c * 0.110, 0.036, 0.046 + s * 0.112)), V((c * 0.074, 0.092, 0.080 + s * 0.076)), root + V((c * 0.014, 0.004, s * 0.014)))], 0.021, turn @ V((c, 0.1, s + 0.05)), full=0.55)
    tube("tie", [H(root + V((0, -0.006, 0))), H(root + V((0, 0.030, 0.012)))], [0.031, 0.027], "deep red", 8, 18)
    tube("tie", [H(root + V((0, 0.004, 0.001))), H(root + V((0, 0.016, 0.005)))], [0.037, 0.036], "gold", 5, 18)
    back = turn @ V((0, 1, 0))
    back = V((back.x, back.y, 0)).normalized()
    across = V((back.y, -back.x, 0))
    # Big waves that hold together, with thin ones around them.
    for i in range(46):
        q = (i + 0.5) / 46
        a = i * 2.39996
        ox, oz = math.cos(a) * math.sqrt(q), math.sin(a) * math.sqrt(q)
        long = lerp(0.92, 0.50, q) * rng.uniform(0.84, 1.12)
        start = H(root + V((ox * 0.018, 0.022, oz * 0.018 + 0.006)))
        phase = 0.9 * ox + rng.uniform(-0.35, 0.35)
        sway = rng.uniform(0.045, 0.075)
        pts = [start, start + back * (0.070 + oz * 0.018) + across * ox * 0.050 + V((0, 0, 0.060 + oz * 0.034))]
        for n in range(1, 9):
            k = n / 8
            wave = math.sin(k * 7.6 + phase) * sway * (0.25 + k)
            pts.append(start + back * (0.135 + 0.10 * k * k + oz * 0.055 * (1 - k * 0.5) + wave * 0.6) + across * (ox * (0.090 - 0.02 * k) - 0.20 * k * k + wave) + V((0, 0, 0.03 - long * k + 0.05 * k**4)))
        lock(pts, rng.choice((0.036, 0.031, 0.026, 0.011)), across * ox + back * (oz + 0.2), "mane", count=64, full=0.40)
    # One stray lock on top.
    lock([H(crown), H(crown + V((0.012, -0.030, 0.030))), H(crown + V((0.045, -0.055, 0.028))), H(crown + V((0.070, -0.062, 0.002)))], 0.0070, turn @ V((0, -1, 1)), full=0.4)

    # The wolf mask sits on the side of her head.
    d = V((-0.72, -0.40, 0.56)).normalized()
    up = V((0.10, 0.10, 1))
    up = (up - d * up.dot(d)).normalized()
    mask(V((0, 0.012, 0.040)) + d * 0.128, Matrix((up.cross(d), up, d)).transposed(), 0.50)
