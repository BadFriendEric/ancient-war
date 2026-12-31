"""The Ember Dancer as an illustration: realistic proportions, layered clothes, and ink strokes drawn onto every surface."""
import math
import random

import anime_head
import bpy
from shapes import *

TORSO = [(0.82, 0.10, 0.075, 0.09), (0.88, 0.160, 0.096, 0.122), (0.94, 0.162, 0.098, 0.125), (1.02, 0.130, 0.090, 0.09), (1.09, 0.108, 0.082, 0.07), (1.17, 0.120, 0.094, 0.078), (1.255, 0.138, 0.126, 0.088), (1.33, 0.144, 0.104, 0.088), (1.40, 0.130, 0.066, 0.078), (1.45, 0.06, 0.045, 0.055)]
HEAD = [(-0.150, 0.010, 0.090, -0.055), (-0.143, 0.019, 0.097, -0.03), (-0.124, 0.035, 0.100, -0.002), (-0.09, 0.057, 0.100, 0.035), (-0.05, 0.081, 0.100, 0.082), (0.0, 0.096, 0.099, 0.114), (0.05, 0.103, 0.104, 0.124), (0.10, 0.091, 0.09, 0.108), (0.135, 0.062, 0.058, 0.07), (0.152, 0.008, 0.006, 0.01)]
SMALL = 0.90


def section(rows, at, grow=0.0, square=2.2, around=48):
    w, front, back = table(rows, at)
    ring = []
    for j in range(around):
        a = j / around * math.tau
        c, s = math.cos(a), math.sin(a)
        c, s = (math.copysign(abs(x) ** (2 / square), x) for x in (c, s))
        ring.append(V(((w + grow) * c, ((back if s > 0 else front) + grow) * s, at)))
    return ring


def span(a, b, n):
    return [a + (b - a) * i / (n - 1) for i in range(n)]


def build(anime=False):
    small = 1.02 if anime else SMALL
    rng = random.Random(11)
    lean, side_lean, twist, turn0 = 0.02, 0.045, -0.06, 0.05
    hips = V((0.012, 0.0, 0.0))
    pelvis = Matrix.Rotation(turn0, 3, "Z") @ Matrix.Rotation(-0.05, 3, "Y")

    def spine(k):
        return Quaternion((0, 0, 1), turn0 + twist * k) @ Quaternion((1, 0, 0), lean * k) @ Quaternion((0, 1, 0), side_lean * k)

    def body(v):
        v = V(v)
        k = clamp((v.z - 0.95) / 0.32)
        return hips + V((0, 0, 0.92)) + spine(k * 0.55) @ V((0, 0, v.z - 0.92)) + spine(k) @ V((v.x, v.y, 0))

    def core(z):
        """The middle of the body at a height, with its own left and back."""
        k = clamp((z - 0.95) / 0.32)
        q = spine(k).to_matrix()
        return body((0, 0, z)), q @ V((1, 0, 0)), q @ V((0, 1, 0))

    def ribbon(name, spots, wide, look, taper=True, lift=0.0012):
        """A flat stroke over a surface. Spots are (place, outward)."""
        n = len(spots)
        verts, faces = [], []
        for i, (p, out) in enumerate(spots):
            along = spots[min(i + 1, n - 1)][0] - spots[max(i - 1, 0)][0]
            across = along.cross(out)
            across = across.normalized() if across.length > 1e-9 else V((0, 0, 1))
            q = i / (n - 1)
            w = wide * (math.sin(math.pi * clamp(q * 0.94 + 0.03)) ** 0.7 if taper else 1) / 2
            verts += [p + across * w + out * lift, p - across * w + out * lift]
            if i:
                faces.append((2 * i - 2, 2 * i - 1, 2 * i + 1, 2 * i))
        return link(name, verts, faces, look)

    def draw(ob, axis, points, wide=0.0022, look="ink", taper=True, count=26, lift=0.0014, cache={}):
        """An ink stroke on a thing. Points are (angle, place along its axis)."""
        key = ob.name
        if key not in cache or cache[key][0] is not ob:
            cache[key] = (ob, surface(ob))
        tree = cache[key][1]
        spots = []
        for p in curve([(a, z, 0) for a, z in points], count):
            mid, u, v = axis(p.y)
            out = u * math.cos(p.x) + v * math.sin(p.x)
            hit, normal, _, _ = tree.ray_cast(mid + out * 0.6, -out)
            if hit is None:
                continue
            spots.append((hit, out))
        if len(spots) > 2:
            ribbon("stroke", spots, wide, look, taper, lift)

    def limb(a, b, hint=(0, 0, 1)):
        d = (b - a).normalized()
        u = V(hint).cross(d)
        u = u.normalized() if u.length > 0.1 else V((1, 0, 0))
        v = d.cross(u)
        return lambda q: (a.lerp(b, q), u, v)

    FRONT = -math.pi / 2

    # ---------- Skin ----------
    parts = [loft("torso", [[body(v) for v in section(TORSO, z)] for z in span(0.82, 1.45, 34)], "skin")]
    joints = {}
    plan = {"right": (-1, (-0.285, -0.055, 0.88), (-0.5, 1, 0)), "left": (1, (0.212, -0.020, 1.015), (1, 0.55, 0.1))}
    for name, (side, target, pole) in plan.items():
        shoulder = body((side * 0.150, 0.008, 1.372))
        elbow, wrist = bend(shoulder, V(target), 0.262, pole)
        joints[name] = (shoulder, elbow, wrist)
        parts.append(tube("arm", [shoulder.lerp(body((0, 0.01, 1.37)), 0.35), shoulder, shoulder.lerp(elbow, 0.5), elbow, elbow.lerp(wrist, 0.35), wrist], [0.044, 0.046, 0.036, 0.029, 0.033, 0.021], "skin", 30, 18))
    legs = []
    for side, fx, fy, toe in ((-1, -0.125, 0.045, -0.35), (1, 0.115, -0.075, 0.30)):
        hip = hips + pelvis @ V((side * 0.084, 0, 0)) + V((0, 0, 0.90))
        knee, ankle = bend(hip, V((fx, fy, 0.078)), 0.420, V((math.sin(toe) * 0.8, -1, 0)))
        legs.append((hip, knee, ankle, toe))
        parts.append(tube("leg", [hip + V((0, 0, 0.02)), hip.lerp(knee, 0.3), hip.lerp(knee, 0.7), knee, knee.lerp(ankle, 0.3), knee.lerp(ankle, 0.7), ankle], [0.090, 0.088, 0.064, 0.047, 0.040, 0.026, 0.022] if anime else [0.090, 0.088, 0.066, 0.050, 0.054, 0.038, 0.030], "skin", 36, 20))
    head_turn = Quaternion((0, 0, 1), turn0 + twist + (-0.20 if anime else 0.02)) @ Quaternion((1, 0, 0), -0.03) @ Quaternion((0, 1, 0), 0.05)
    turn = head_turn.to_matrix()
    centre = body((0, -0.012, 1.462)) + turn @ V((0, -0.012, 0.152 if anime else 0.142))
    H = lambda v: centre + turn @ (V(v) * small)
    parts.append(tube("neck", [body((0, 0.022, 1.38)), body((0, 0.012, 1.46)), H((0, 0.028, -0.07))], [0.047, 0.040, 0.041], "skin", 12, 18))
    skin = fuse("skin", parts, "skin", 0.006, 5)
    bpy.context.view_layer.update()
    # Collarbones, the line of the belly, the navel.
    for s in (-1, 1):
        draw(skin, core, [(FRONT + s * 0.16, 1.402), (FRONT + s * 0.55, 1.405), (FRONT + s * 0.95, 1.418)], 0.0028)
        draw(skin, core, [(FRONT + s * 0.42, 1.125), (FRONT + s * 0.36, 1.09), (FRONT + s * 0.40, 1.055)], 0.0016, "soft ink")
    draw(skin, core, [(FRONT, 1.150), (FRONT + 0.01, 1.115), (FRONT, 1.085)], 0.0018, "soft ink")
    draw(skin, core, [(FRONT + 0.02, 1.070), (FRONT, 1.062), (FRONT + 0.03, 1.054)], 0.0034)

    def mask(spot, tilt, scale):
        """A wolf skull. Its eyes look along z and its nose points to -y."""
        S = lambda v: H(spot + tilt @ (V(v) * scale))
        skull = [(-0.150, 0.050, 0.028, -0.022), (-0.11, 0.098, 0.050, -0.026), (-0.05, 0.116, 0.058, -0.026), (0.01, 0.108, 0.052, -0.024), (0.055, 0.080, 0.040, -0.024), (0.10, 0.056, 0.031, -0.022), (0.17, 0.045, 0.026, -0.020), (0.225, 0.037, 0.023, -0.018), (0.254, 0.016, 0.010, -0.012)]
        rings = []
        for y in span(-0.150, 0.254, 40):
            w, up, down = table(skull, y)
            ring = []
            for j in range(32):
                c, s = math.cos(j / 32 * math.tau), math.sin(j / 32 * math.tau)
                c, s = (math.copysign(abs(x) ** (2 / 2.6), x) for x in (c, s))
                z = up * s if s > 0 else -down * s
                ring.append(S((w * c, -y, z + 0.010 * math.exp(-((w * c / 0.016) ** 2)) * max(0, s) + 0.012 * math.exp(-((abs(w * c) - 0.07) / 0.02) ** 2 - ((y + 0.045) / 0.03) ** 2) * max(0, s))))
            rings.append(ring)
        bone = loft("skull", rings, "bone")
        bone_tree = surface(bone)
        up_way = turn @ tilt @ V((0, 0, 1))
        def on_bone(x, y, lift=0.0012, lean_out=0.0):
            ray = turn @ tilt @ V((math.copysign(lean_out, x), 0, 1)).normalized()
            hit = bone_tree.ray_cast(S((x, y, 0.04)) + ray * 0.2, -ray)[0]
            return (hit or S((x, y, 0.04))) + ray * lift
        def patch(shape, look, lift, side=1):
            cx, cy = (sum(p[n] for p in shape) / len(shape) for n in (0, 1))
            edge = [V((*a, 0)).lerp(V((*b, 0)), k / 5) for a, b in zip(shape, shape[1:] + shape[:1]) for k in range(5)]
            verts, faces, n = [], [], len(edge)
            for q in (0.0, 0.35, 0.7, 1.0):
                verts += [on_bone(side * lerp(cx, p.x, q), lerp(cy, p.y, q), lift, 0.6 if side * cx else 0) for p in edge]
            for r in range(3):
                faces += [(r * n + k, r * n + (k + 1) % n, (r + 1) * n + (k + 1) % n, (r + 1) * n + k) for k in range(n)]
            link("patch", verts, faces, look)
        def on_mask(points, wide, look="ink"):
            ribbon("stroke", [(on_bone(p.x, p.y, 0.0014, 0.35), up_way) for p in curve([(x, y, 0) for x, y in points], 16)], wide, look, True, 0)
        patch(((-0.010, 0.09), (0.010, 0.09), (0.021, -0.02), (0.0, -0.085), (-0.021, -0.02)), "paint", 0.0008)
        for side in (-1, 1):
            patch(((0.030, -0.070), (0.066, -0.052), (0.106, -0.006), (0.098, 0.024), (0.066, 0.006), (0.044, -0.022)), "dark", 0.0012, side)
            patch(((0.052, -0.044), (0.074, -0.034), (0.092, -0.006), (0.076, -0.012)), "glow", 0.0022, side)
            patch(((0.008, -0.232), (0.018, -0.236), (0.020, -0.222), (0.011, -0.218)), "dark", 0.0012, side)
            patch(((0.040, 0.055), (0.085, 0.045), (0.094, 0.062), (0.044, 0.074)), "paint", 0.0008, side)
            on_mask([(side * 0.026, -0.09), (side * 0.034, -0.13), (side * 0.030, -0.18)], 0.0016)
            on_mask([(side * 0.05, -0.085), (side * 0.043, -0.12), (side * 0.040, -0.15)], 0.0012, "soft ink")
            on_mask([(side * 0.018, 0.02), (side * 0.032, 0.055), (side * 0.028, 0.09), (side * 0.040, 0.12)], 0.0012)
            for y, x, long in ((-0.216, 0.030, 0.062), (-0.170, 0.040, 0.026), (-0.140, 0.043, 0.024), (-0.110, 0.049, 0.022), (-0.08, 0.060, 0.020)):
                tube("tooth", [S((side * x, y, -0.008)), S((side * x, y - 0.002, -0.008 - long * 0.55)), S((side * x * 0.94, y + long * 0.12, -0.008 - long))], [r * scale / 0.86 for r in (0.0085, 0.0068, 0.0006)], "bone", 9, 8)
            tube("ear", [S((side * 0.070, 0.085, 0.030)), S((side * 0.092, 0.105, 0.105)), S((side * 0.108, 0.150, 0.185))], [(w * scale / 0.86, d * scale / 0.86) for w, d in ((0.042, 0.018), (0.035, 0.015), (0.001, 0.001))], "fur", 14, 10, out=turn @ tilt @ V((0, -1, 0.2)))
            tube("ear", [S((side * 0.071, 0.070, 0.044)), S((side * 0.092, 0.089, 0.105)), S((side * 0.105, 0.134, 0.163))], [(w * scale / 0.86, d * scale / 0.86) for w, d in ((0.023, 0.008), (0.020, 0.007), (0.001, 0.001))], "red", 14, 10, out=turn @ tilt @ V((0, -1, 0.2)))

    # ---------- Head ----------
    def first_head():
        rings = []
        for i in range(64):
            z = -0.150 + 0.302 * (1 - math.cos(i / 63 * math.pi)) / 2
            ring = section(HEAD, z, 0, 2.12, 72)
            for v in ring:
                if v.y < 0:
                    g = lambda x, sx, zz, sz: math.exp(-((x / sx) ** 2) - ((z - zz) / sz) ** 2)
                    v.y -= 0.0175 * g(v.x, 0.0095, -0.060, 0.013) + 0.0085 * g(v.x, 0.0085, -0.040, 0.026)
                    v.y += 0.0085 * g(abs(v.x) - 0.040, 0.024, -0.020, 0.022)
                    v.y -= 0.0058 * g(v.x, 0.017, -0.0905, 0.0052) + 0.0062 * g(v.x, 0.014, -0.1015, 0.0060) + 0.004 * g(v.x, 0.02, -0.135, 0.014)
                    v.y += 0.0030 * g(v.x, 0.024, -0.0958, 0.0022) + 0.002 * g(v.x, 0.02, -0.114, 0.006)
            rings.append(ring)
        head = loft("face", [[H(v) for v in r] for r in rings], "face")
        normals = []
        back_turn = turn.transposed()
        for v in head.data.vertices:
            q = back_turn @ (v.co - centre) / SMALL
            egg = V((q.x / 0.0105, q.y / 0.0125, (q.z - 0.01) / 0.026)).normalized()
            # The nose and lips keep their own shape, the rest is smoothed.
            near = math.exp(-((q.x / 0.022) ** 2)) * (1 if -0.115 < q.z < -0.03 and q.y < 0 else 0)
            k = 0.78 - 0.55 * near
            normals.append((turn @ (egg * k + (back_turn @ v.normal) * (1 - k))).normalized())
        head.data.normals_split_custom_set_from_vertices(normals)
        tree = surface(head)
        for side in (-1, 1):
            tube("ear", [H((side * (0.092 + 0.020 * k), 0.012 + 0.022 * k, -0.048 + 0.050 * k)) for k in (0, 0.35, 0.7, 1.0)], [(0.010, 0.008), (0.017, 0.009), (0.017, 0.008), (0.008, 0.005)], "face", 14, 12, out=turn @ V((side, -0.3, 0)))

        def on_face(x, z, lift):
            hit = tree.ray_cast(H((x, -0.3, z)), turn @ V((0, 1, 0)))[0]
            return (hit or H((x, -0.09, z))) - turn @ V((0, lift * SMALL, 0))

        def decal(top, low, us, lift, look):
            rows = 6
            verts, faces = [], []
            for u in us:
                (x1, z1), (x2, z2) = top(u), low(u)
                verts += [on_face(lerp(x1, x2, k / (rows - 1)), lerp(z1, z2, k / (rows - 1)), lift) for k in range(rows)]
            for i in range(len(us) - 1):
                for k in range(rows - 1):
                    a = i * rows + k
                    faces.append((a, a + 1, a + rows + 1, a + rows))
            return link("decal", verts, faces, look)

        def sketch(points, wide, look="ink", lift=0.0014):
            spots = [(on_face(p.x, p.y, lift), turn @ V((0, -1, 0))) for p in curve([(x, z, 0) for x, z in points], 18)]
            ribbon("stroke", spots, wide, look, True, 0)

        U = span(-1, 1, 27)
        for side in (-1, 1):
            ex, ez = side * 0.0415, -0.0215
            X = lambda u: ex + side * u * 0.0245
            slope = lambda u: 0.0032 * u
            top = lambda u: slope(u) + 0.0168 * max(0, 1 - abs(u + 0.10) ** 2.3) ** 0.72
            low = lambda u: slope(u) - 0.0110 * max(0, 1 - abs(u - 0.05) ** 2.4) ** 0.85
            decal(lambda u: (X(u), ez + top(u)), lambda u: (X(u), ez + low(u)), U, 0.0008, "white")
            def disc(r, rz, dz, lift, look, dx=0.0):
                # Both eyes look to her left, into the distance.
                shift = side * 0.13
                def edge(sign):
                    def at(t):
                        x = shift + dx * side + t * r
                        return X(x), ez + max(low(x) + 0.0002, min(top(x) - 0.0002, dz + sign * rz * math.sqrt(max(0, 1 - t * t))))
                    return at
                decal(edge(1), edge(-1), U, lift, look)
            disc(0.52, 0.0166, 0.0020, 0.0011, "iris edge")
            disc(0.45, 0.0148, 0.0016, 0.0014, "iris")
            disc(0.33, 0.0056, -0.0048, 0.0017, "iris light")
            disc(0.17, 0.0056, 0.0024, 0.0020, "pupil")
            disc(0.47, 0.0054, 0.0136, 0.0022, "iris edge")
            disc(0.17, 0.0044, 0.0070, 0.0026, "spark", 0.17)
            lid = span(-1.02, 1.24, 27)
            edge_low = lambda u: top(clamp(u, -1, 1)) + max(0, u - 1) * 0.013 - 0.0008
            decal(lambda u: (X(u), ez + edge_low(u) + 0.0008 + 0.0036 * clamp((u + 1.02) / 1.1) * clamp((1.24 - u) / 0.30)), lambda u: (X(u), ez + edge_low(u)), lid, 0.0026, "lash")
            # Three lashes, the fold of the lid, a line below, and the brow.
            for u0, dx, dz in ((0.72, 0.0050, 0.0060), (0.92, 0.0068, 0.0048), (0.45, 0.0025, 0.0060)):
                sketch([(X(u0), ez + top(u0) + 0.001), (X(u0) + side * dx * 0.6, ez + top(u0) + dz * 0.45), (X(u0) + side * dx, ez + top(u0) + dz)], 0.0016, "lash", 0.0028)
            sketch([(X(u), ez + top(u) + 0.0056 + 0.001 * u) for u in (-0.72, -0.2, 0.35, 0.95)], 0.0011)
            sketch([(X(u), ez + low(u) - 0.0002) for u in (-0.1, 0.4, 0.78, 1.0)], 0.0013, "lash")
            sketch([(X(u), ez + low(u) - 0.0060) for u in (-0.7, -0.35, 0.05)], 0.0008, "soft ink")
            brow = lambda u: 0.0290 + 0.0030 * u - 0.0058 * u * u
            decal(lambda u: (X(u * 1.12), ez + brow(u) + 0.0024 * (1 - 0.8 * clamp(u))), lambda u: (X(u * 1.12), ez + brow(u) - 0.0018 * (1 - clamp(u))), span(-0.98, 1.12, 20), 0.0016, "brow")
            # A blush of three pencil strokes, and her mark below it.
            for n in range(3):
                x = side * (0.045 + n * 0.0065)
                sketch([(x, -0.050), (x - side * 0.0035, -0.0555), (x - side * 0.006, -0.061)], 0.0009, "blush")
            for n, (x, z, long) in enumerate(((0.052, -0.068, 0.022), (0.056, -0.077, 0.017))):
                sketch([(side * (x - long * 0.5), z - 0.003), (side * x, z), (side * (x + long * 0.4), z + 0.006)], 0.0040, "paint", 0.0010)
            sketch([(side * 0.0098, -0.0655), (side * 0.0070, -0.0685), (side * 0.0035, -0.0672)], 0.0019)
        sketch([(0.0095, -0.047), (0.0125, -0.058), (0.0085, -0.066)], 0.0011)
        lip = lambda t: -0.0957 + 0.0009 * math.cos(t * math.pi * 2) - 0.0012 * t * t
        decal(lambda t: (t * 0.0195, lip(t) + (0.0064 - 0.0016 * math.exp(-((t / 0.16) ** 2))) * (1 - abs(t) ** 1.7)), lambda t: (t * 0.0195, lip(t)), U, 0.0008, "lip")
        decal(lambda t: (t * 0.0185, lip(t)), lambda t: (t * 0.0185, lip(t) - 0.0078 * (1 - t * t) ** 0.8), U, 0.0008, "lower lip")
        sketch([(t * 0.0205, lip(t)) for t in (-1, -0.5, 0, 0.5, 1)], 0.0017, "ink", 0.0016)
        sketch([(-0.006, -0.1105), (0.0, -0.1118), (0.007, -0.1105)], 0.0012, "soft ink")

        # ---------- Hair ----------
        cap = []
        for i in range(30):
            z = -0.080 + 0.250 * (1 - math.cos(i / 29 * math.pi)) / 2
            ring = section([(a + (0.010 if a > 0.1 else 0), w + 0.009, f + 0.009, b + 0.012) for a, w, f, b in HEAD], z, 0, 2.1, 60)
            for v in ring:
                v.y += clamp((-v.y - 0.0) / 0.05) * 0.085 * clamp((0.092 - v.z) / 0.03) * clamp((0.080 - abs(v.x)) / 0.022)
            cap.append([H(v) for v in ring])
        loft("cap", cap, "hair")

        def lock(points, wide, out, look="hair", thick=0.40, count=26):
            ob = tube("lock", points, [(wide * 0.45, wide * thick * 0.6), (wide, wide * thick), (wide * 0.86, wide * thick * 0.9), (wide * 0.5, wide * thick * 0.6), (0.0005, 0.0005)], look, count, 10, out=out, square=1.7, tip=True)
            return ob

        shell = lambda x, z, g: -math.sqrt(max(0.0, 1 - (x / 0.120) ** 2)) * (table(HEAD, clamp(z, -0.15, 0.15))[1] + g)
        # The parting is on her left; every big lock carries smaller ones.
        part_x = 0.030
        fringe = ((-0.050, -0.112, -0.055, 0.020), (-0.036, -0.092, -0.018, 0.021), (-0.020, -0.070, 0.004, 0.021), (-0.004, -0.044, 0.006, 0.020), (0.010, -0.018, 0.006, 0.018), (0.030, 0.046, 0.014, 0.019), (0.044, 0.070, 0.008, 0.020), (0.058, 0.092, -0.016, 0.020), (0.070, 0.108, -0.062, 0.019))
        for x, tx, tz, wide in fringe:
            for n in range(3):
                j = rng.uniform(-0.009, 0.009)
                s = (1.0, 0.62, 0.42)[n]
                lift = 0.012 + n * 0.0045
                ax, bx = lerp(part_x, x, 0.55) + j * 0.4, tx + j * 1.5
                mx = lerp(x, tx, 0.55) + j
                down = tz - rng.uniform(-0.008, 0.020) * n
                lock([H((ax, shell(ax, 0.12, 0) * 0.55, 0.156)), H((lerp(ax, x, 0.8) + j, shell(x, 0.10, lift * 0.9), 0.112)), H((mx, shell(mx, 0.05, lift), lerp(0.10, down, 0.55))), H((bx, shell(bx, down, lift * 0.55), down))], wide * s, turn @ V((x * 4, -1, 0.3)))
        for side in (-1, 1):
            for n, (dy, long, wide) in enumerate(((0.0, 0.27, 0.0105), (0.012, 0.22, 0.009), (-0.012, 0.17, 0.0065), (0.024, 0.31, 0.006), (0.034, 0.20, 0.008))):
                w = rng.uniform(-0.01, 0.01)
                lock([H((side * 0.080, -0.030 + dy, 0.085)), H((side * 0.108, -0.040 + dy, 0.005)), H((side * 0.104, -0.050 + dy + w, -long * 0.45)), H((side * (0.092 + w), -0.045 + dy, -long * 0.75)), H((side * (0.105 + w), -0.052 + dy, -long))], wide, turn @ V((side, -0.4, 0)))
        # Hair pulled back over the skull to the tie.
        root = V((0, 0.118, 0.085))
        for i in range(26):
            a = lerp(-0.25, math.pi + 0.25, i / 25)
            c, s = math.cos(a), math.sin(a)
            p = [V((c * 0.092, -0.030 + 0.02 * s, 0.055 + s * 0.090)), V((c * 0.108, 0.035, 0.050 + s * 0.108)), V((c * 0.070, 0.096, 0.066 + s * 0.076)), root + V((c * 0.014, 0.004, s * 0.014))]
            lock([H(v) for v in p], 0.0165, turn @ V((c, 0.1, s + 0.05)), thick=0.45)
        tube("tie", [H(root + V((0, -0.004, 0))), H(root + V((0, 0.030, 0.006)))], [0.030, 0.027], "leather", 8, 16)
        tube("tie", [H(root + V((0, 0.008, 0.001))), H(root + V((0, 0.018, 0.003)))], [0.035, 0.034], "gold", 5, 16)
        back = turn @ V((0, 1, 0))
        back = V((back.x, back.y, 0)).normalized()
        across = V((back.y, -back.x, 0))
        for i in range(74):
            q = (i + 0.5) / 74
            a = i * 2.39996
            ox, oz = math.cos(a) * math.sqrt(q), math.sin(a) * math.sqrt(q)
            long = lerp(0.80, 0.50, q) * rng.uniform(0.86, 1.14)
            w1, w2 = rng.uniform(-0.022, 0.022), rng.uniform(-0.035, 0.035)
            start = H(root + V((ox * 0.018, 0.022, oz * 0.018)))
            swing = 0.10
            pts = [start, start + back * (0.075 + oz * 0.018) + across * ox * 0.040 + V((0, 0, 0.036 + oz * 0.030)), start + back * (0.130 + oz * 0.035) + across * (ox * 0.075 + w1) + V((0, 0, -long * 0.22 + oz * 0.02)), start + back * (0.135 + swing * 0.45 + oz * 0.03 + w2 * 0.5) + across * (ox * 0.080 - w1) + V((0, 0, -long * 0.60)), start + back * (0.125 + swing + w2) + across * (ox * 0.045 + w2) + V((0, 0, -long))]
            lock(pts, rng.choice((0.021, 0.017, 0.011, 0.007)), across * ox + back * (oz + 0.2), "mane", count=32)

    if anime:
        anime_head.build(H, turn, rng, mask)
    else:
        first_head()
        mask(V((0.0, -0.030, 0.169)), Matrix.Rotation(-0.06, 3, "Z") @ Matrix.Rotation(0.40, 3, "X"), 0.86)

    # ---------- The bodice ----------
    def wrap(name, a, b, grow, look, n=10, dip=None, puff=0.0, level=1):
        rows = []
        for i in range(n):
            q = i / (n - 1)
            edge = grow * (0.5 + 0.5 * math.sin(clamp(q * 1.06 + 0.02) * math.pi) ** 0.4)
            ring = []
            for v in section(TORSO, lerp(a, b, q), edge):
                d = dip(v, q) if dip else 0
                w1, f1, k1 = table(TORSO, v.z)
                w2, f2, k2 = table(TORSO, v.z + d)
                angle = math.atan2(v.y, v.x)
                fold = 1 + puff * math.sin(angle * 17 + q * 3) * math.sin(q * math.pi)
                ring.append(body((v.x * (w2 + edge) / (w1 + edge) * fold, v.y * ((f2 + edge) / (f1 + edge) if v.y < 0 else (k2 + edge) / (k1 + edge)) * fold, v.z + d)))
            rows.append(ring)
        return soften(loft(name, rows, look), level)

    front = lambda v, s: math.exp(-((v.x / s) ** 2)) if v.y < 0 else 0
    neckline = lambda v, q: q * (-0.030 * front(v, 0.030) + 0.006 * front(v, 0.12) if v.y < 0 else -0.03) + (1 - q) * -0.024 * front(v, 0.05)
    top = wrap("bodice", 1.165, 1.340, 0.011, "red", 16, neckline)
    wrap("trim", 1.318, 1.345, 0.0165, "cream", 5, lambda v, q: neckline(v, 1.0))
    wrap("trim", 1.150, 1.172, 0.0155, "leather", 5, lambda v, q: neckline(v, 0.0))
    # A row of small feathers under the neckline.
    for i in range(0 if anime else 38):
        a = i / 38 * math.tau
        v = V((math.cos(a), math.sin(a), 0))
        z = 1.321
        w, f, k = table(TORSO, z)
        p = V((v.x * (w + 0.016), v.y * ((f if v.y < 0 else k) + 0.016), z))
        z += neckline(p, 1.0)
        w, f, k = table(TORSO, z)
        p = V((v.x * (w + 0.016), v.y * ((f if v.y < 0 else k) + 0.016), z))
        w, f, k = table(TORSO, z - 0.034)
        low_p = V((v.x * (w + 0.021), v.y * ((f if v.y < 0 else k) + 0.021), z - 0.036))
        tube("petal", [body(p + V((0, 0, 0.004))), body(p.lerp(low_p, 0.6)), body(low_p)], [(0.0120, 0.003), (0.0125, 0.003), (0.0006, 0.001)], "cream", 7, 8, out=body(p + v) - body(p))
    bpy.context.view_layer.update()
    # Seams, folds, a flame stitched on each side, and toggles of bone down the front.
    draw(top, core, [(FRONT, 1.285), (FRONT, 1.22), (FRONT, 1.15)], 0.0030, taper=False)
    for s in (-1, 1):
        draw(top, core, [(FRONT + s * 0.62, 1.318), (FRONT + s * 0.80, 1.26), (FRONT + s * 0.62, 1.20), (FRONT + s * 0.52, 1.150)], 0.0022)
        draw(top, core, [(FRONT + s * 0.06, 1.245), (FRONT + s * 0.22, 1.238), (FRONT + s * 0.38, 1.244)], 0.0020)
        draw(top, core, [(FRONT + s * 0.05, 1.226), (FRONT + s * 0.18, 1.216), (FRONT + s * 0.42, 1.214)], 0.0016)
        draw(top, core, [(FRONT + s * 1.02, 1.29), (FRONT + s * 1.10, 1.25), (FRONT + s * 0.98, 1.20)], 0.0018)
        draw(top, core, [(FRONT + s * 1.22, 1.30), (FRONT + s * 1.34, 1.25), (FRONT + s * 1.22, 1.19)], 0.0014)
        flame = lambda pts, w=0.0040: draw(top, core, [(FRONT + s * a, z) for a, z in pts], w, "stitch")
        flame([(0.30, 1.262), (0.40, 1.278), (0.34, 1.292), (0.45, 1.310)])
        flame([(0.30, 1.262), (0.46, 1.262), (0.56, 1.276), (0.50, 1.290), (0.60, 1.302)])
        flame([(0.30, 1.262), (0.22, 1.272), (0.27, 1.286)], 0.0032)
        for z in (1.262, 1.232, 1.202, 1.174):
            draw(top, core, [(FRONT - 0.13, z - 0.004), (FRONT, z), (FRONT + 0.13, z - 0.004)], 0.0036, "stitch", False, 12, 0.002)
    for z in (1.262, 1.232, 1.202, 1.174):
        mid, u, v = core(z)
        p = body((0, -table(TORSO, z)[1] - 0.016, z))
        tube("toggle", [p - u * 0.015, p, p + u * 0.015], [0.003, 0.0055, 0.003], "bone", 9, 10)
    # Two straps, and a choker with a fang.
    for s in (-1, 1):
        pts = [body(v) for v in ((s * 0.078, -0.098, 1.335), (s * 0.090, -0.075, 1.385), (s * 0.088, -0.005, 1.428), (s * 0.080, 0.06, 1.40), (s * 0.06, 0.096, 1.32))]
        tube("strap", pts, [(0.013, 0.005)] * 3, "red", 24, 10, out=V((0, 0, 1)))
    neck_axis = lambda k: body((0, 0.016, 1.435)).lerp(H((0, 0.028, -0.07)), k)
    tube("choker", [neck_axis(0.42), neck_axis(0.72)], [0.0455, 0.0445], "leather", 6, 20)
    for k in (0.42, 0.72):
        tube("choker", [neck_axis(k - 0.03), neck_axis(k + 0.03)], [0.0470, 0.0465], "gold", 4, 20)
    throat = neck_axis(0.42) + turn @ V((0, -0.047, 0))
    tube("fang", [throat, throat + V((0, -0.006, -0.022)), throat + V((0.002, -0.001, -0.050))], [0.0070, 0.0062, 0.0005], "bone", 10, 10)
    ball("bead", throat + V((0, -0.004, 0.002)), (0.008, 0.007, 0.007), "gold")
    # A mantle of fur over her right shoulder, held by a cord.
    sh = joints["right"][0]
    sc = body((0, 0.0, 1.37))
    outward = (sh - sc).normalized()
    for row, (r, n) in enumerate(((0.030, 9), (0.050, 13), (0.066, 15))):
        for i in range(n):
            a = lerp(-1.75, 1.75, i / (n - 1)) + rng.uniform(-0.06, 0.06)
            fwd = V((0, -1, 0))
            around = (outward * math.cos(a) + fwd * math.sin(a)).normalized()
            p = sh + V((0, 0, 0.060 - row * 0.020)) - outward * 0.012 + around * (r * 0.45)
            q = p + around * 0.036 + V((0, 0, -0.012))
            tube("fur", [p, q, q + around * 0.012 + V((rng.uniform(-0.008, 0.008), 0, -0.052 - rng.uniform(0, 0.022)))], [(0.013, 0.009), (0.018, 0.010), (0.0008, 0.0008)], "fur", 11, 8, out=around + V((0, 0, 0.5)))
    # ---------- The waist: bands of cloth, wound by hand ----------
    for i, (z, slant, wide, grow) in enumerate(((1.004, 0.05, 0.040, 0.001), (1.030, -0.07, 0.040, 0.003), (1.052, 0.08, 0.038, 0.0015), (1.076, -0.05, 0.036, 0.0035), (1.094, 0.09, 0.030, 0.002))):
        band = wrap("band", z - wide / 2, z + wide / 2, grow + 0.004, "cream", 6, lambda v, q, s=slant: v.x * s)
        bpy.context.view_layer.update()
        for k in range(7):
            a = FRONT + rng.uniform(-1.5, 1.5)
            c = lambda a: table(TORSO, z)[0] * math.cos(a) * slant
            zz = z + rng.uniform(-0.006, 0.006)
            draw(band, core, [(a, zz + c(a)), (a + 0.14, zz + c(a + 0.14) + 0.002), (a + 0.30, zz + c(a + 0.3) + 0.004)], 0.0013, "ink" if k % 2 else "soft ink", count=12)
    # ---------- Skirt ----------
    def panel(a0, a1, long, look, grow, torn, top_z=0.972, slope=0.0, flare=0.06, sew=None):
        rows, cols = 18, 34
        verts, faces, grid = [], [], []
        for i in range(rows):
            q = i / (rows - 1)
            for j in range(cols):
                t = j / (cols - 1)
                a = lerp(a0, a1, t)
                jag = 1 - 0.13 * abs(math.sin(t * torn * math.pi)) - 0.05 * abs(math.sin(t * torn * 2.7 + 1)) if torn else 1 - 0.55 * abs(t - 0.5) ** 1.3 * 2
                z = top_z - q * (long + slope * t) * jag
                w, f, k = table(TORSO, max(0.90, min(top_z, z + 0.02)))
                out = grow + q * flare + 0.0085 * q * math.sin(t * (a1 - a0) * 9 + a0 * 5) + 0.003 * math.sin(t * 31 + q * 4) * q
                verts.append(hips + pelvis @ V(((w + out) * math.cos(a), ((k if math.sin(a) > 0 else f) + out) * math.sin(a), 0)) + V((0, 0, z)))
        for i in range(rows - 1):
            for j in range(cols - 1):
                c = i * cols + j
                faces.append((c, c + 1, c + cols + 1, c + cols))
        ob = solid(link("panel", verts, faces, look), 0.005)
        def spot(t, q):
            x, y = clamp(t) * (cols - 1), clamp(q) * (rows - 1)
            i, j = min(int(y), rows - 2), min(int(x), cols - 2)
            fx, fy = x - j, y - i
            A, B, C, D = (verts[i * cols + j], verts[i * cols + j + 1], verts[(i + 1) * cols + j], verts[(i + 1) * cols + j + 1])
            p = A.lerp(B, fx).lerp(C.lerp(D, fx), fy)
            n = (B - A).cross(C - A).normalized()
            mid = hips + V((0, 0, p.z))
            return p, n if n.dot(p - mid) > 0 else -n
        def on(points, wide, look="ink", taper=True, count=30, inner=False):
            if inner:
                return ribbon("stroke", [(p, -n) for p, n in (spot(p.x, p.y) for p in curve([(t, q, 0) for t, q in points], count))], wide, look, taper, 0.0042)
            ribbon("stroke", [spot(p.x, p.y) for p in curve([(t, q, 0) for t, q in points], count)], wide, look, taper, 0.0042)
        return on

    pi = math.pi
    if anime:
        # Long tails behind her, like a coat cut open.
        for a0, a1, long in ((0.00, 0.36, 0.60), (0.30, 0.70, 0.52), (0.64, 1.00, 0.64)):
            tail = panel(a0 * pi, a1 * pi, long, "coat", 0.046, 0, flare=0.24)
            for x in (0.3, 0.5, 0.7):
                tail([(x, 0.90 - abs(x - 0.5) * 0.5), (x - 0.06, 0.78 - abs(x - 0.5) * 0.5), (x + 0.03, 0.66 - abs(x - 0.5) * 0.5), (x - 0.01, 0.50)], 0.012, "paint", True, 30, True)
            for grow in (0.0, 0.035):
                tail([(0.05 + grow, 0.05), (0.06 + grow, 0.5), (0.17 + grow, 0.82), (0.5, 0.975 - grow), (0.83 - grow, 0.82), (0.94 - grow, 0.5), (0.95 - grow, 0.05)], 0.0075 if not grow else 0.0025, "stitch", False, 60, True)
    under = panel(-1.0 * pi, 0.02 * pi, 0.205, "cream", 0.018, 7, flare=0.050)
    for k in range(16):
        t = (k + 0.5) / 16 + rng.uniform(-0.02, 0.02)
        under([(t, 0.98), (t + 0.006, 0.8), (t - 0.004, 0.62)], 0.0016)
    panel(0.0, pi, 0.24, "red", 0.018, 5, flare=0.06)
    def dress(on, n, hem=True):
        for k in range(n):
            t = (k + 0.5) / n + rng.uniform(-0.03, 0.03)
            on([(t, 0.10), (t + rng.uniform(-0.02, 0.02), 0.36), (t + rng.uniform(-0.03, 0.03), 0.60)], rng.uniform(0.0014, 0.0026))
            on([(t + 0.05, 0.94), (t + 0.045, 0.80), (t + 0.055, 0.66)], rng.uniform(0.0014, 0.0022))
        if hem:
            on([(t / 20, 0.885) for t in range(21)], 0.0060, "stitch", False, 60)
            on([(t / 20, 0.845) for t in range(21)], 0.0018, "stitch", False, 60)
    left = panel(-0.42 * pi, 0.16 * pi, 0.165, "red", 0.026, 0, slope=0.02, flare=0.050)
    dress(left, 6)
    right = panel(-1.10 * pi, -0.55 * pi, 0.175, "red", 0.026, 0, slope=-0.01, flare=0.050)
    dress(right, 6)
    for on, t0 in ((left, 0.24), (left, 0.62), (right, 0.42), (right, 0.74)):
        on([(t0, 0.72), (t0 + 0.03, 0.55), (t0 - 0.01, 0.42), (t0 + 0.05, 0.24)], 0.0042, "stitch")
        on([(t0, 0.72), (t0 + 0.08, 0.60), (t0 + 0.07, 0.46), (t0 + 0.12, 0.36)], 0.0036, "stitch")
        on([(t0, 0.72), (t0 - 0.05, 0.62), (t0 - 0.03, 0.50)], 0.0032, "stitch")
    # A long cloth in front, with her sign on it.
    apron = panel(-0.60 * pi, -0.41 * pi, 0.37, "deep red", 0.040, 0, flare=0.085)
    apron([(0.08, 0.06), (0.09, 0.5), (0.18, 0.80), (0.5, 0.965), (0.82, 0.80), (0.91, 0.5), (0.92, 0.06)], 0.0050, "stitch", False, 60)
    apron([(0.36, 0.30), (0.42, 0.6), (0.38, 0.85)], 0.0020)
    apron([(0.68, 0.22), (0.63, 0.45), (0.66, 0.66)], 0.0020)
    for pts in ([(0.5, 0.72), (0.40, 0.60), (0.52, 0.48), (0.44, 0.34)], [(0.5, 0.72), (0.62, 0.60), (0.56, 0.50), (0.64, 0.42)], [(0.5, 0.72), (0.50, 0.63), (0.54, 0.56)]):
        apron(pts, 0.0050, "stitch")
    # Shorts underneath.
    fused = [loft("shorts", [[hips + pelvis @ V((v.x, v.y, 0)) + V((0, 0, v.z)) for v in section(TORSO, z, 0.007)] for z in span(0.83, 0.97, 10)], "leather")]
    for hip, knee, ankle, toe in legs:
        fused.append(tube("shorts", [hip + V((0, 0, 0.03)), hip.lerp(knee, 0.16), hip.lerp(knee, 0.30)], [0.096, 0.097, 0.092], "leather", 12, 22))
    fuse("shorts", fused, "leather", 0.007, 4)
    # Two belts that cross, a buckle of bone, a pouch, fangs and a tassel.
    def belt(z, slant, grow, wide, look, a0=0.0):
        pts = []
        for j in range(49):
            a = j / 48 * math.tau
            zz = z + slant * math.cos(a)
            w, f, k = table(TORSO, zz)
            pts.append(hips + pelvis @ V(((w + grow) * math.cos(a), ((k if math.sin(a) > 0 else f) + grow) * math.sin(a), 0)) + V((0, 0, zz)))
        rings = []
        for j, p in enumerate(pts[:-1]):
            d = (pts[j + 1] - pts[j - 1 if j else -2]).normalized()
            out = d.cross(V((0, 0, 1))).normalized()
            up = out.cross(d)
            rings.append([p + up * u * wide / 2 + out * o * 0.0032 for u, o in ((-1, -1), (-1, 1), (0, 1.4), (1, 1), (1, -1))])
        rings.append(rings[0])
        loft("belt", rings, look, caps=False)
        return pts
    first = belt(0.968, 0.010, 0.034, 0.034, "leather")
    second = belt(0.945, -0.040, 0.044, 0.026, "cream")
    third = belt(0.952, -0.052, 0.050, 0.009, "gold")
    for j in range(1, 48, 2):
        p, q = second[j], second[j + 1]
        mid = p.lerp(q, 0.5)
        o = (mid - hips - V((0, 0, mid.z)))
        o = V((o.x, o.y, 0)).normalized()
        ribbon("stroke", [(p + V((0, 0, 0.010)), o), (mid, o), (q - V((0, 0, 0.010)), o)], 0.0018, "ink", True, 0.0056)
    centre_belt = first[36]
    face_out = V((centre_belt.x - hips.x, centre_belt.y - hips.y, 0)).normalized()
    ball("buckle", centre_belt + face_out * 0.006, (0.030, 0.013, 0.027), "gold", aim(face_out.cross(V((0, 0, 1))), (0, 0, 1)))
    ball("gem", centre_belt + face_out * 0.016, (0.016, 0.009, 0.015), "paint", aim(face_out.cross(V((0, 0, 1))), (0, 0, 1)))
    for j in (27, 29, 31):
        p = second[j]
        o = V((p.x - hips.x, p.y - hips.y, 0)).normalized()
        tube("fang", [p + o * 0.006, p + o * 0.013 - V((0, 0, 0.020)), p + o * 0.008 - V((0, 0, 0.046))], [0.0068, 0.0064, 0.0005], "bone", 10, 10)
        ball("bead", p + o * 0.008, (0.0065,) * 3, "gold")
    p = second[22]
    o = V((p.x - hips.x, p.y - hips.y, 0)).normalized()
    pouch = ball("pouch", p + o * 0.026 - V((0, 0, 0.036)), (0.036, 0.024, 0.040), "leather", aim(o.cross(V((0, 0, 1)))))
    flap = ball("flap", p + o * 0.029 - V((0, 0, 0.020)), (0.039, 0.027, 0.024), "deep red", aim(o.cross(V((0, 0, 1)))))
    ball("bead", p + o * 0.056 - V((0, 0, 0.036)), (0.008,) * 3, "gold")
    p = second[45]
    o = V((p.x - hips.x, p.y - hips.y, 0)).normalized()
    ball("bead", p + o * 0.010, (0.010,) * 3, "gold")
    for k in range(9):
        a = k / 9 * math.tau
        w = V((math.cos(a), math.sin(a), 0)) * 0.009
        s0 = p + o * 0.012 - V((0, 0, 0.010))
        tube("tassel", [s0 + w * 0.3, s0 + w - V((0, 0, 0.05)), s0 + w * 1.5 - V((0, 0, 0.115 + rng.uniform(0, 0.015)))], [0.0035, 0.0045, 0.001], "gold", 10, 6)

    # ---------- Legs ----------
    for n, (hip, knee, ankle, toe) in enumerate(legs):
        fwd = V((math.sin(toe), -math.cos(toe), 0))
        thigh = limb(hip, knee, fwd)
        for q, look, r, wide in ((0.52, "leather", 0.0815, 0.012), (0.58, "leather", 0.0785, 0.007)) if n == 0 else ():
            c = hip.lerp(knee, q)
            d = (knee - hip).normalized()
            tube("thigh band", [c - d * wide, c + d * wide], [r, r - 0.002], look, 5, 22)
        if n == 0:
            c = hip.lerp(knee, 0.55) + fwd * 0.080 - V((0.030, 0, 0))
            ball("bead", c, (0.013, 0.010, 0.016), "bone")
        axis = limb(knee, ankle, fwd)
        boot = tube("boot", [knee.lerp(ankle, q) - fwd * b for q, b in ((-0.02, 0), (0.25, 0.006), (0.55, 0.004), (0.86, 0), (1.0, 0))], [0.0590, 0.0580, 0.0450, 0.0365, 0.0380] if anime else [0.0660, 0.0660, 0.0500, 0.0420, 0.0440], "hide", 26, 22)
        heel = ankle - fwd * 0.030 - V((0, 0, 0.036))
        tube("foot", [heel, ankle + fwd * 0.022 - V((0, 0, 0.024)), ankle + fwd * 0.085 - V((0, 0, 0.044)), ankle + fwd * 0.148 - V((0, 0, 0.054))], [(0.030, 0.038), (0.035, 0.046), (0.034, 0.029), (0.014, 0.013)] if anime else [(0.034, 0.038), (0.040, 0.048), (0.040, 0.030), (0.022, 0.017)], "hide", 18, 16, out=V((0, 0, 1)), square=2.4)
        tube("sole", [heel - V((0, 0, 0.034)), ankle + fwd * 0.03 - V((0, 0, 0.069)), ankle + fwd * 0.09 - V((0, 0, 0.070)), ankle + fwd * 0.160 - V((0, 0, 0.068))], [(0.031, 0.007), (0.036, 0.007), (0.035, 0.007), (0.013, 0.006)] if anime else [(0.036, 0.007), (0.043, 0.007), (0.043, 0.007), (0.022, 0.006)], "leather", 14, 12, out=V((0, 0, 1)), square=3)
        tube("cuff", [knee.lerp(ankle, q) - fwd * 0.002 for q in (-0.10, 0.0, 0.07)], [0.0665, 0.0715, 0.0700], "fur", 10, 22)
        tube("cuff", [knee.lerp(ankle, q) - fwd * 0.002 for q in (0.045, 0.075)], [0.0730, 0.0725], "gold", 4, 22)
        tube("kneecap", [knee + fwd * 0.044 + V((0, 0, 0.066)), knee + fwd * 0.064 + V((0, 0, 0.01)), knee + fwd * 0.052 - V((0, 0, 0.060))], [(0.006, 0.005), (0.038, 0.020), (0.006, 0.006)], "bone", 18, 14, out=fwd)
        tube("gem", [knee + fwd * 0.082 + V((0, 0, 0.026)), knee + fwd * 0.085, knee + fwd * 0.080 - V((0, 0, 0.022))], [(0.002, 0.002), (0.010, 0.005), (0.002, 0.002)], "paint", 10, 10, out=fwd)
        if anime:
            # A panel of red down the shin, edged with gold, and one strap with a buckle.
            shin = lambda q, out: knee.lerp(ankle, q) + fwd * out
            tube("shin", [shin(0.12, 0.052), shin(0.36, 0.048), shin(0.62, 0.036), shin(0.92, 0.032)], [(0.030, 0.012), (0.027, 0.012), (0.020, 0.011), (0.004, 0.006)], "gold", 22, 12, out=fwd)
            tube("shin", [shin(0.12, 0.057), shin(0.36, 0.053), shin(0.62, 0.041), shin(0.88, 0.037)], [(0.025, 0.012), (0.022, 0.012), (0.015, 0.011), (0.002, 0.006)], "red", 22, 12, out=fwd)
            for q, r in ((0.80, 0.0400), (0.98, 0.0405)):
                tube("strap", [shin(q - 0.025, -0.001), shin(q + 0.025, -0.001)], [r, r], "leather", 4, 22)
                tube("strap", [shin(q + 0.025, -0.001), shin(q + 0.040, -0.001)], [r + 0.001, r + 0.001], "gold", 4, 22)
        for q in () if anime else (0.30, 0.44, 0.58, 0.72):
            c = knee.lerp(ankle, q) - fwd * 0.005
            d = (ankle - knee).normalized()
            r = table([(0.25, 0.066), (0.55, 0.050), (0.86, 0.042)], q)[0] + 0.004
            s = 0.012 if int(q * 100) % 4 else -0.012
            tube("lace", [c - d * 0.009, c + d * 0.009], [r, r], "leather", 4, 22)
        bpy.context.view_layer.update()
        for k in range(12):
            a, q = rng.uniform(0, math.tau), rng.choice((0.24, 0.37, 0.51, 0.65, 0.80, 0.86))
            draw(boot, axis, [(a, q - 0.025), (a + 0.25, q), (a + 0.65, q + 0.012)], 0.0017, count=12)
        for a in (math.pi * 0.42, math.pi * 0.58):
            draw(skin, thigh, [(a, 0.86), (a * 1.02, 0.80), (a, 0.75)], 0.0014, "soft ink", count=10)

    # ---------- Arms ----------
    for name, (shoulder, elbow, wrist) in joints.items():
        d = (elbow - shoulder).normalized()
        c = shoulder.lerp(elbow, 0.56)
        for k in (-0.015, 0.0, 0.015):
            tube("ring", [c + d * (k - 0.004), c + d * (k + 0.004)], [0.0400, 0.0398], "gold", 4, 20)
        fore = (wrist - elbow).normalized()
        axis = limb(elbow, wrist, V((0, -1, 0)))
        sizes = [(0.10, 0.036), (0.35, 0.0365), (0.7, 0.031), (1.0, 0.027)]
        tube("sleeve", [elbow.lerp(wrist, q) for q, _ in sizes], [r for _, r in sizes], "hide", 18, 18)
        glove = tube("glove", [elbow.lerp(wrist, q) for q in (0.30, 0.5, 0.75, 0.90)], [0.0405, 0.0395, 0.0345, 0.0335], "red", 14, 18)
        for q, r, look in ((0.30, 0.0425, "gold"), (0.90, 0.0350, "gold")):
            c = elbow.lerp(wrist, q)
            tube("ring", [c - fore * 0.004, c + fore * 0.004], [r, r], look, 4, 20)
        bpy.context.view_layer.update()
        for k in range(10):
            a, q = rng.uniform(0, math.tau), rng.uniform(0.38, 0.84)
            draw(glove, axis, [(a, q), (a + 0.3, q + 0.02), (a + 0.8, q + 0.015)], 0.0016, count=12)
        for a0 in span(0, math.tau, 6)[:-1]:
            draw(glove, axis, [(a0, 0.80), (a0 + 0.25, 0.70), (a0 - 0.05, 0.60), (a0 + 0.2, 0.46)], 0.0036, "stitch", count=18)
            draw(glove, axis, [(a0, 0.80), (a0 - 0.3, 0.70), (a0 - 0.25, 0.62)], 0.0028, "stitch", count=14)

    # ---------- Hands and the blade ----------
    def finger(points, r=0.0088, look="face"):
        return tube("finger", points, [r * 1.08, r, r * 0.92, r * 0.66], look, 14, 10)
    shoulder, elbow, wrist = joints["right"]
    fore = (wrist - elbow).normalized()
    grip = V((0.10, -0.42, -0.90)).normalized()
    flat_fore = (fore - grip * fore.dot(grip)).normalized()
    # A relaxed hand hangs down; the grip runs through it.
    hang = V((0.05, -0.30, -1)).normalized()
    wide = V((-1, 0.1, 0)).normalized()
    hold = wrist + hang * 0.062 + wide * -0.004
    ahead = hang.cross(wide).normalized()
    if ahead.y > 0:
        ahead = -ahead
    grip = (ahead * 0.74 + hang * 0.67).normalized()
    ball("palm", wrist + hang * 0.036 + wide * 0.012, (0.044, 0.015, 0.034), "red", aim(hang, wide).to_3x3() @ Matrix.Rotation(math.pi / 2, 3, "X"))
    normal = hang - grip * hang.dot(grip)
    normal.normalize()
    out = grip.cross(normal).normalized()
    if out.dot(wide) < 0:
        out = -out
    for i in range(4):
        c = hold + grip * (i - 1.5) * 0.0165
        finger([c + (out * math.cos(a) + normal * math.sin(a)) * 0.0215 for a in (0.1, 1.1, 2.3, 3.5)])
    finger([hold + grip * 0.018 + out * 0.012 - normal * 0.026, hold + grip * 0.040 - out * 0.008 - normal * 0.016, hold + grip * 0.044 - out * 0.022 + normal * 0.004], 0.0102)
    tube("grip", [hold - grip * 0.100, hold + grip * 0.072], [0.0115, 0.0125], "leather", 10, 12)
    ball("pommel", hold - grip * 0.108, (0.019,) * 3, "gold")
    place = Matrix.Translation(hold) @ aim(grip, V((0.1, 0, 1))).to_4x4()
    plate("guard", [(0.070, -0.042), (0.090, -0.050), (0.099, 0.0), (0.090, 0.040), (0.070, 0.032)], 0.011, "gold", place, 0.15)
    top_edge = [(0.09, 0.024), (0.20, 0.036), (0.34, 0.054), (0.47, 0.094), (0.62, 0.180)]
    low_edge = [(0.612, 0.170), (0.46, 0.034), (0.32, -0.012), (0.20, -0.028), (0.09, -0.026)]
    outline = [(p.x, p.z) for p in curve([(x, 0, z) for x, z in top_edge], 22)] + [(p.x, p.z) for p in curve([(x, 0, z) for x, z in low_edge], 22)]
    plate("blade", outline, 0.007, "blade", place, 0.22)
    for y in (-1, 1):
        def etch(points, w, look):
            ribbon("stroke", [(place @ V((p.x, y * 0.0074, p.z)), place.to_3x3() @ V((0, y, 0))) for p in curve([(x, 0, z) for x, z in points], 24)], w, look, True, 0.0006)
        etch([(0.11, -0.006), (0.25, -0.002), (0.38, 0.018), (0.50, 0.070)], 0.0075, "paint")
        for x, z in ((0.18, -0.006), (0.27, 0.0), (0.36, 0.014)):
            etch([(x, z), (x + 0.03, z + 0.014), (x + 0.028, z + 0.026)], 0.0045, "paint")
    # The left hand rests on her hip.
    shoulder, elbow, wrist = joints["left"]
    fore = (wrist - elbow).normalized()
    inward = V((-0.42, -0.86, -0.30)).normalized()
    out = V((1, -0.25, 0.1))
    out = (out - inward * out.dot(inward)).normalized()
    wide = inward.cross(out).normalized()
    ball("palm", wrist + inward * 0.030, (0.042, 0.032, 0.015), "red", aim(inward, out))
    for i in range(4):
        s = (i - 1.5) * 0.0155
        long = (0.052, 0.062, 0.060, 0.048)[i]
        b = wrist + inward * 0.058 + wide * s
        finger([b, b + inward * long * 0.45 + out * 0.003, b + inward * long * 0.8 - out * 0.006 + wide * s * 0.2, b + inward * long - out * 0.018 + wide * s * 0.2])
    b = wrist + inward * 0.012 + wide * 0.026
    finger([b, b + inward * 0.012 + wide * 0.022, b + inward * 0.016 + wide * 0.042 - out * 0.008], 0.0100)
    return {"face": centre}
