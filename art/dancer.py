"""The Ember Dancer: a woman of Fire with a mane like a flame, a wolf skull pushed up like a visor and a fang blade."""
import math
import random

from shapes import *

POSES = {
    "stance": {
        "hips": (-0.02, 0.03, -0.055), "turn": 0.12, "lean": 0.13, "side": -0.09, "twist": -0.36, "head": (-0.06, 0.03, 0.22),
        "right": ((-0.47, 0.20, 1.02), (-1, 0.7, 0.1)), "left": ((0.26, -0.44, 1.40), (0.8, 0.2, -1)),
        "feet": ((-0.20, 0.22, 0.0, -0.55), (0.15, -0.24, 0.0, 0.10)), "blade": (-0.60, 0.62, -0.42), "wind": 0.5,
    },
    "strike": {
        "hips": (0.02, -0.16, -0.27), "turn": 0.25, "lean": 0.62, "side": 0.05, "twist": 0.55, "head": (-0.42, 0.0, -0.62),
        "right": ((-0.06, -0.82, 1.10), (-1, -0.2, 0.4)), "left": ((0.42, 0.38, 1.12), (1, 0.4, 0.4)),
        "feet": ((-0.14, 0.66, 0.0, -0.4), (0.12, -0.52, 0.0, 0.05)), "blade": (0.05, -0.97, 0.12), "wind": 1.0,
    },
}

# Height; half the width; how far it reaches to the front and the back.
TORSO = [(0.82, 0.10, 0.075, 0.09), (0.88, 0.158, 0.098, 0.122), (0.94, 0.160, 0.100, 0.125), (1.02, 0.128, 0.092, 0.09), (1.09, 0.107, 0.084, 0.07), (1.17, 0.121, 0.098, 0.078), (1.26, 0.140, 0.130, 0.088), (1.33, 0.146, 0.108, 0.088), (1.40, 0.132, 0.068, 0.078), (1.45, 0.06, 0.045, 0.055)]
HEAD = [(-0.150, 0.010, 0.088, -0.062), (-0.142, 0.026, 0.096, -0.035), (-0.122, 0.043, 0.101, -0.002), (-0.09, 0.066, 0.102, 0.035), (-0.05, 0.090, 0.102, 0.082), (0.0, 0.101, 0.099, 0.114), (0.05, 0.106, 0.104, 0.124), (0.10, 0.093, 0.09, 0.108), (0.135, 0.062, 0.058, 0.07), (0.152, 0.008, 0.006, 0.01)]


def section(rows, at, grow=0.0, square=2.25, around=40):
    w, front, back = table(rows, at)
    ring = []
    for j in range(around):
        a = j / around * math.tau
        c, s = math.cos(a), math.sin(a)
        c, s = (math.copysign(abs(x) ** (2 / square), x) for x in (c, s))
        ring.append(V(((w + grow) * c, ((back if s > 0 else front) + grow) * s, at)))
    return ring


def build(pose, short_hair=False):
    P = POSES[pose]
    rng = random.Random(7)
    wind = P["wind"]
    hips = V(P["hips"])
    pelvis = Matrix.Rotation(P["turn"], 3, "Z")

    def body(v):
        """From standing straight to this pose, for everything from the hips up."""
        v = V(v)
        k = clamp((v.z - 0.95) / 0.32)
        def turned(q):
            return Quaternion((0, 0, 1), P["turn"] + P["twist"] * q) @ Quaternion((1, 0, 0), P["lean"] * q) @ Quaternion((0, 1, 0), P["side"] * q)
        return hips + V((0, 0, 0.92)) + turned(k * 0.55) @ V((0, 0, v.z - 0.92)) + turned(k) @ V((v.x, v.y, 0))

    def around(rows, grow=0.0):
        return [[body(v) for v in section(TORSO, z, grow)] for z in rows]

    span = lambda a, b, n: [a + (b - a) * i / (n - 1) for i in range(n)]

    # ---------- Skin ----------
    parts = [loft("torso", around(span(0.82, 1.45, 30)), "skin")]
    joints = {}
    for name, side in (("right", -1), ("left", 1)):
        target, pole = P[name]
        shoulder = body((side * 0.150, 0.008, 1.375))
        elbow, wrist = bend(shoulder, V(target), 0.265, pole)
        joints[name] = (shoulder, elbow, wrist)
        parts.append(tube("arm", [shoulder - (shoulder - body((0, 0.01, 1.37))) * 0.35, shoulder, shoulder.lerp(elbow, 0.5), elbow, elbow.lerp(wrist, 0.35), wrist], [0.046, 0.047, 0.037, 0.030, 0.034, 0.021], "skin", 28))
    legs = []
    for side, (fx, fy, fz, toe) in ((-1, P["feet"][0]), (1, P["feet"][1])):
        hip = hips + pelvis @ V((side * 0.082, 0.0, 0.0)) + V((0, 0, 0.90))
        ankle = V((fx, fy, fz + 0.075))
        way = V((math.sin(toe) * 0.7 + side * 0.15, -1, 0.1))
        knee, ankle = bend(hip, ankle, 0.432, way)
        legs.append((hip, knee, ankle, toe))
        parts.append(tube("leg", [hip + V((0, 0, 0.02)), hip.lerp(knee, 0.3), hip.lerp(knee, 0.7), knee, knee.lerp(ankle, 0.3), knee.lerp(ankle, 0.7), ankle], [0.088, 0.086, 0.064, 0.050, 0.054, 0.038, 0.030], "skin", 34, 18))
    neck_low, neck_high = body((0, 0.02, 1.40)), body((0, 0.0, 1.51))
    parts.append(tube("neck", [neck_low, neck_high], [0.046, 0.041], "skin", 8))
    fuse("skin", parts, "skin")

    # ---------- Head ----------
    hx, hy, hz = P["head"]
    lean = P["lean"]
    turn = (Quaternion((0, 0, 1), P["turn"] + P["twist"] + hz) @ Quaternion((1, 0, 0), lean + hx) @ Quaternion((0, 1, 0), hy)).to_matrix()
    centre = body((0, -0.018, 1.46)) + turn @ V((0, -0.012, 0.155))
    H = lambda v: centre + turn @ V(v)
    rings = []
    for i in range(44):
        z = -0.150 + 0.302 * (1 - math.cos(i / 43 * math.pi)) / 2
        ring = section(HEAD, z, 0, 2.15, 48)
        for v in ring:
            if v.y < 0:
                # A small nose, and hollows for the eyes.
                v.y -= 0.0155 * math.exp(-((v.x / 0.0105) ** 2) - ((z + 0.058) / 0.017) ** 2) + 0.006 * math.exp(-((v.x / 0.009) ** 2) - ((z + 0.035) / 0.03) ** 2)
                v.y += 0.005 * math.exp(-(((abs(v.x) - 0.045) / 0.028) ** 2) - ((z + 0.018) / 0.026) ** 2)
        rings.append(ring)
    head = loft("face", [[H(v) for v in r] for r in rings], "face")
    # Light falls on an anime face as if it were an egg, which keeps the shadows clean.
    normals = []
    inverse = turn.transposed()
    for v in head.data.vertices:
        q = inverse @ (v.co - centre)
        egg = V((q.x / 0.0105, q.y / 0.0125, (q.z - 0.01) / 0.026)).normalized()
        normals.append((turn @ (egg * 0.82 + (inverse @ v.normal) * 0.18)).normalized())
    head.data.normals_split_custom_set_from_vertices(normals)
    tree = surface(head)
    for side in (-1, 1):
        ear = [H((side * (0.098 + 0.02 * k), 0.012 + 0.022 * k, -0.045 + 0.075 * k)) for k in (0, 0.35, 0.7, 1.0)]
        tube("ear", ear, [(0.014, 0.008), (0.022, 0.009), (0.017, 0.007), (0.002, 0.002)], "skin", 12, 10, out=turn @ V((side, -0.3, 0)))

    def decal(name, top, low, us, lift, material):
        """A shape painted on the face, between two lines."""
        verts, faces = [], []
        rows = 7
        for u in us:
            (x1, z1), (x2, z2) = top(u), low(u)
            for k in range(rows):
                x, z = lerp(x1, x2, k / (rows - 1)), lerp(z1, z2, k / (rows - 1))
                hit = tree.ray_cast(H((x, -0.3, z)), turn @ V((0, 1, 0)))[0]
                verts.append((hit or H((x, -0.09, z))) - turn @ V((0, lift, 0)))
        for i in range(len(us) - 1):
            for k in range(rows - 1):
                a = i * rows + k
                faces.append((a, a + 1, a + rows + 1, a + rows))
        ob = link(name, verts, faces, material)
        ob["flat"] = True
        return ob

    U = span(-1, 1, 25)
    for side in (-1, 1):
        ex, ez = side * 0.0465, -0.022
        X = lambda u: ex + side * u * 0.0295
        slope = lambda u: 0.0052 * u
        top = lambda u: slope(u) + 0.0235 * max(0, 1 - abs(u + 0.02) ** 2.6) ** 0.75
        low = lambda u: slope(u) - 0.0195 * max(0, 1 - abs(u) ** 2.4) ** 0.8
        decal("white", lambda u: (X(u), ez + top(u)), lambda u: (X(u), ez + low(u)), U, 0.0012, "white")
        def disc(name, r, rz, dz, lift, look, dx=0.0):
            def edge(sign):
                def at(t):
                    x = -0.04 + dx + t * r
                    z = dz + sign * rz * math.sqrt(max(0, 1 - t * t))
                    return X(x), ez + max(low(x) + 0.0003, min(top(x) - 0.0003, z))
                return at
            decal(name, edge(1), edge(-1), U, lift, look)
        disc("iris edge", 0.60, 0.0252, 0.001, 0.0018, "iris edge")
        disc("iris", 0.53, 0.0228, 0.0005, 0.0022, "iris")
        disc("iris light", 0.40, 0.0085, -0.0095, 0.0026, "iris light")
        disc("pupil", 0.22, 0.0104, 0.0015, 0.0030, "pupil")
        disc("lid shade", 0.57, 0.0065, 0.0162, 0.0032, "lash")
        disc("spark", 0.17, 0.0052, 0.0088, 0.0038, "spark", -side * 0.24)
        disc("spark", 0.09, 0.0028, -0.0085, 0.0038, "spark", side * 0.26)
        wing = [1.0 * u for u in span(-1.04, 1.30, 25)]
        lash_low = lambda u: top(clamp(u, -1, 1)) + (max(0, u - 1) * 0.022) - 0.0008
        decal("lash", lambda u: (X(u), ez + lash_low(u) + 0.0012 + 0.0062 * clamp((u + 1.04) / 1.2) * clamp((1.30 - u) / 0.34)), lambda u: (X(u), ez + lash_low(u)), wing, 0.0036, "lash")
        decal("lash", lambda u: (X(u), ez + low(u)), lambda u: (X(u), ez + low(u) - 0.0018 * (1 - abs(u - 0.4))), span(-0.35, 1, 14), 0.0022, "lash")
        brow = lambda u: 0.034 + 0.0095 * u - 0.0055 * u * u
        decal("brow", lambda u: (X(u * 1.05), ez + brow(u) + 0.0034 * (1 - 0.75 * clamp(u))), lambda u: (X(u * 1.05), ez + brow(u) - 0.0022 * (1 - clamp(u))), span(-0.95, 1.08, 18), 0.002, "brow")
    mouth = lambda t: -0.0935 - 0.0012 * math.cos(t * math.pi) * 0.6 + 0.0014 * abs(t)
    decal("mouth", lambda t: (t * 0.019, mouth(t) + 0.0012 * (1 - t * t)), lambda t: (t * 0.019, mouth(t) - 0.0013 * (1 - t * t)), U, 0.0018, "mouth")
    decal("lip", lambda t: (t * 0.0085, -0.1035), lambda t: (t * 0.0085, -0.1035 - 0.0022 * (1 - t * t)), U, 0.0016, "lip")
    # Paint on both cheeks: her own mark, three licks of a flame.
    for side in (-1, 1):
        for n, (x, z, long) in enumerate(((0.050, -0.066, 0.026), (0.058, -0.078, 0.021), (0.052, -0.089, 0.015))):
            decal("mark", lambda t: (side * (x + t * long / 2), z + t * 0.006 + 0.0026 * (1 - t * t)), lambda t: (side * (x + t * long / 2), z + t * 0.006 - 0.0014 * (1 - t * t)), U, 0.0015, "glow")

    # ---------- Hair ----------
    cap = []
    for i in range(26):
        z = -0.075 + 0.247 * (1 - math.cos(i / 25 * math.pi)) / 2
        ring = section([(a + (0.012 if a > 0.1 else 0), w + 0.013, f + 0.013, b + 0.016) for a, w, f, b in HEAD], z, 0, 2.1, 48)
        for v in ring:
            front = clamp((-v.y - 0.01) / 0.05)
            v.y += front * 0.085 * clamp((0.085 - v.z) / 0.03)
        cap.append([H(v) for v in ring])
    loft("cap", cap, "hair")

    def lock(points, wide, out, count=22, look="hair", thick=0.42):
        return tube("lock", points, [(wide * 0.55, wide * thick * 0.6), (wide, wide * thick), (wide * 0.82, wide * thick * 0.85), (wide * 0.42, wide * thick * 0.5), (0.0006, 0.0006)], look, count, 10, out=out, square=1.55, tip=True)

    # Fringe, with a gap for the eyes.
    for x, z, tx, tz, wide in ((-0.074, 0.098, -0.108, -0.085, 0.026), (-0.052, 0.112, -0.086, 0.016, 0.026), (-0.026, 0.120, -0.050, 0.012, 0.025), (0.004, 0.122, -0.006, -0.014, 0.023), (0.028, 0.120, 0.038, 0.014, 0.025), (0.054, 0.112, 0.078, 0.012, 0.026), (0.076, 0.098, 0.108, -0.075, 0.026)):
        depth = lambda q: -math.sqrt(max(0.0, 1 - (q / 0.128) ** 2)) * 0.122
        lock([H((x * 0.8, depth(x) + 0.045, z + 0.026)), H((x, depth(x) - 0.012, z - 0.012)), H((lerp(x, tx, 0.65), depth(lerp(x, tx, 0.65)) - 0.017, lerp(z, tz, 0.55))), H((tx, depth(tx) - 0.004, tz))], wide, turn @ V((x * 3, -1, 0.2)))
    for side in (-1, 1):
        lock([H((side * 0.088, -0.02, 0.09)), H((side * 0.118, -0.034, 0.0)), H((side * 0.112, -0.046, -0.11)), H((side * 0.092, -0.050, -0.23 - 0.02 * side))], 0.021, turn @ V((side, -0.4, 0)))
    # The mane: tied high, then it burns away behind her.
    root = V((0, 0.105, 0.115))
    ball("tie", H(root + V((0, 0.018, 0.01))), (0.045, 0.045, 0.045), "gold")
    back = turn @ V((0, 1, 0))
    back = V((back.x, back.y, 0)).normalized()
    across = V((back.y, -back.x, 0))
    for i in range(38):
        q = (i + 0.5) / 38
        ring = i * 2.39996
        spread = math.sqrt(q)
        ox, oz = math.cos(ring) * spread, math.sin(ring) * spread
        long = lerp(0.98, 0.62, q) * rng.uniform(0.85, 1.12)
        start = H(root + V((ox * 0.022, 0.0, oz * 0.022)))
        rise = 0.17 + 0.11 * oz
        fall = lerp(0.78, 0.10, wind) * long
        far = long * lerp(0.48, 0.98, wind)
        wave = rng.uniform(-0.07, 0.07)
        points = [start, start + back * 0.10 + across * ox * 0.055 + V((0, 0, rise * 0.62)), start + back * (far * 0.42 + 0.04) + across * (ox * 0.12 + wave) + V((0, 0, rise * 0.75 - fall * 0.16)), start + back * far * 0.76 + across * (ox * 0.17 - wave) + V((0, 0, oz * 0.10 - fall * 0.52)), start + back * far + across * (ox * 0.19 + wave) + V((0, 0, oz * 0.20 - fall * 0.80 + rng.uniform(0, 0.16)))]
        lock(points, rng.uniform(0.036, 0.052), across * ox + V((0, 0, oz + 0.4)), 30, "mane")

    # ---------- The skull ----------
    tilt = Matrix.Rotation(0.30, 3, "X")
    S = lambda v: H(V((0, -0.055, 0.150)) + tilt @ (V(v) * 1.0))
    skull = [(0.150, 0.058, 0.030, -0.030), (0.11, 0.104, 0.052, -0.036), (0.05, 0.119, 0.060, -0.034), (-0.01, 0.112, 0.054, -0.030), (-0.055, 0.082, 0.040, -0.028), (-0.10, 0.056, 0.030, -0.026), (-0.17, 0.044, 0.026, -0.024), (-0.225, 0.038, 0.024, -0.022), (-0.256, 0.018, 0.010, -0.016)]
    rows = sorted((-y, w, up, low) for y, w, up, low in skull)
    rings = []
    for i in range(34):
        y = lerp(rows[0][0], rows[-1][0], i / 33)
        w, up, low = table(rows, y)
        ring = []
        for j in range(28):
            a = j / 28 * math.tau
            c, s = math.cos(a), math.sin(a)
            c, s = (math.copysign(abs(x) ** (2 / 2.7), x) for x in (c, s))
            z = up * s if s > 0 else -low * s
            ridge = 0.010 * math.exp(-((w * c / 0.016) ** 2)) * max(0, s)
            socket = 0.020 * math.exp(-((abs(w * c) - 0.074) / 0.026) ** 2 - ((-y + 0.012) / 0.030) ** 2) * max(0, s)
            ring.append(S((w * c, -y, z + ridge - socket)))
        rings.append(ring)
    bone = surface(loft("skull", rings, "bone"))
    for side in (-1, 1):
        # Sockets with corners, painted onto the bone, with an ember inside.
        for shape, lift, look in ((((0.030, -0.070), (0.066, -0.052), (0.108, -0.006), (0.100, 0.024), (0.066, 0.006), (0.044, -0.022)), 0.0015, "dark"), (((0.052, -0.044), (0.074, -0.034), (0.094, -0.006), (0.076, -0.012)), 0.003, "glow")):
            cx, cy = (sum(p[n] for p in shape) / len(shape) for n in (0, 1))
            ray = turn @ tilt @ V((side * 0.62, -0.1, 0.78)).normalized()
            verts, faces = [], []
            edge = [V(a).lerp(V(b), k / 5) for a, b in zip(shape, shape[1:] + shape[:1]) for k in range(5)]
            for q in (0.0, 0.35, 0.7, 1.0):
                for p in edge:
                    x, y = lerp(cx, p.x, q), lerp(cy, p.y, q)
                    hit = bone.ray_cast(S((side * x, y, 0.045)) + ray * 0.2, -ray)[0]
                    verts.append((hit or S((side * x, y, 0.045))) + ray * lift)
            n = len(edge)
            for r in range(3):
                faces += [(r * n + k, r * n + (k + 1) % n, (r + 1) * n + (k + 1) % n, (r + 1) * n + k) for k in range(n)]
            link("socket", verts, faces, look)["flat"] = True
        ball("nostril", S((side * 0.014, -0.240, 0.015)), (0.007, 0.012, 0.006), "dark", turn @ tilt)
        for y, x, long in ((-0.216, 0.031, 0.074), (-0.160, 0.041, 0.030), (-0.130, 0.045, 0.026), (-0.100, 0.051, 0.024), (-0.07, 0.064, 0.022)):
            tube("tooth", [S((side * x, y, -0.014)), S((side * x, y - 0.002, -0.014 - long * 0.55)), S((side * x * 0.94, y + long * 0.12, -0.014 - long))], [0.0095, 0.0075, 0.0008], "bone", 9, 8)
        tube("ear", [S((side * 0.070, 0.085, 0.030)), S((side * 0.092, 0.105, 0.105)), S((side * 0.108, 0.150, 0.195))], [(0.044, 0.020), (0.036, 0.016), (0.001, 0.001)], "fur", 14, 10, out=turn @ V((0, -1, 0)))
        tube("ear", [S((side * 0.071, 0.070, 0.040)), S((side * 0.092, 0.089, 0.105)), S((side * 0.105, 0.132, 0.170))], [(0.026, 0.010), (0.022, 0.009), (0.001, 0.001)], "red", 14, 10, out=turn @ V((0, -1, 0)))
    plate("paint", [(-0.007, 0.05), (0.007, 0.05), (0.017, -0.03), (0.0, -0.075), (-0.017, -0.03)], 0.004, "red", Matrix.Translation(S((0, 0.03, 0.066))) @ (turn @ tilt @ Matrix.Rotation(math.pi / 2, 3, "X")).to_4x4())

    # ---------- Clothes ----------
    def wrap(name, a, b, grow, look, n=9, dip=None):
        rows = []
        for i in range(n):
            q = i / (n - 1)
            edge = grow * (0.55 + 0.45 * math.sin(clamp(q * 1.06 + 0.02) * math.pi) ** 0.4)
            ring = []
            for v in section(TORSO, lerp(a, b, q), edge):
                d = dip(v, q) if dip else 0
                w2, f2, k2 = table(TORSO, v.z + d)
                w1, f1, k1 = table(TORSO, v.z)
                ring.append(body((v.x * (w2 + edge) / (w1 + edge), v.y * ((f2 + edge) / (f1 + edge) if v.y < 0 else (k2 + edge) / (k1 + edge)), v.z + d)))
            rows.append(ring)
        return soften(loft(name, rows, look), 1)

    wrap("top", 1.185, 1.345, 0.013, "red", 12, lambda v, q: q * (-0.018 * math.exp(-((v.x / 0.05) ** 2)) if v.y < 0 else -0.02) + (1 - q) * (-0.012 * math.exp(-((v.x / 0.045) ** 2)) if v.y < 0 else 0))
    wrap("hem", 1.170, 1.196, 0.019, "gold", 5, lambda v, q: -0.012 * math.exp(-((v.x / 0.045) ** 2)) if v.y < 0 else 0)
    # One strap over the shoulder, and a collar of fur.
    strap = [body(v) for v in ((-0.055, -0.128, 1.315), (-0.082, -0.095, 1.385), (-0.088, -0.02, 1.432), (-0.080, 0.06, 1.40), (-0.05, 0.098, 1.31))]
    tube("strap", strap, [(0.022, 0.008)] * 3, "red2", 22, 10, out=body((-0.1, -0.5, 1.6)) - body((0, 0, 1.4)))
    collar = body((0, 0.012, 1.437))
    base = (Quaternion((0, 0, 1), P["turn"] + P["twist"]) @ Quaternion((1, 0, 0), lean)).to_matrix()
    for i in range(26):
        a = i / 26 * math.tau + rng.uniform(-0.05, 0.05)
        way = V((math.cos(a) * 0.092, math.sin(a) * 0.078, 0))
        p = collar + base @ (way * 0.72 + V((0, 0, 0.026)))
        tube("fur", [p, collar + base @ (way * 1.25 + V((0, 0, 0.018))), collar + base @ (way * 1.62 + V((0, 0, -0.035 - rng.uniform(0, 0.02))))], [(0.017, 0.012), (0.018, 0.011), (0.001, 0.001)], "fur", 9, 8, out=base @ (way + V((0, 0, 0.1))))
    # Belt, skirt of torn panels, and a sash that flies.
    wrap("belt", 0.945, 1.0, 0.017, "gold", 7)
    wrap("belt", 0.985, 1.022, 0.012, "red2", 5)
    def panel(a0, a1, long, look, grow, points):
        rows = 12
        cols = 13
        verts, faces, tips = [], [], []
        for i in range(rows):
            q = i / (rows - 1)
            for j in range(cols):
                t = j / (cols - 1)
                a = lerp(a0, a1, t)
                torn = 1 - 0.34 * abs(math.sin((t * points) * math.pi)) if points else 1 - 0.5 * abs(t - 0.5) * 2
                z = -q * long * torn
                w, f, k = table(TORSO, 0.965)
                flare = grow + q * (0.085 + 0.05 * wind)
                x, y = (w + flare) * math.cos(a), ((k if math.sin(a) > 0 else f) + flare) * math.sin(a)
                fold = 0.010 * q * math.sin(t * 19 + a0 * 3)
                p = hips + pelvis @ V((x * (1 + fold), y * (1 + fold), 0)) + V((0, 0, 0.965 + z))
                p += back * (q**1.6) * (0.05 + 0.30 * wind) + V((0, 0, q * q * 0.12 * wind))
                verts.append(p)
                tips.append(q)
        for i in range(rows - 1):
            for j in range(cols - 1):
                c = i * cols + j
                faces.append((c, c + 1, c + cols + 1, c + cols))
        return solid(link("panel", verts, faces, look, tips=tips), 0.006)
    pi = math.pi
    panel(0.12 * pi, 0.88 * pi, 0.40, "cloth", 0.020, 3)
    panel(-0.66 * pi, -0.34 * pi, 0.36, "cloth", 0.022, 0)
    panel(0.80 * pi, 1.24 * pi, 0.25, "cloth", 0.026, 2)
    panel(-0.24 * pi, 0.20 * pi, 0.25, "cloth", 0.026, 2)
    hip = hips + pelvis @ V((-0.155, 0.02, 0)) + V((0, 0, 0.975))
    for k, (long, sway) in enumerate(((0.62, 0.05), (0.52, -0.07))):
        fall = lerp(0.82, 0.18, wind) * long
        far = lerp(0.42, 0.95, wind) * long
        side = across * (0.05 + sway)
        tube("sash", [hip, hip + side + back * far * 0.3 - V((0, 0, fall * 0.25)), hip + side * 0.4 + back * far * 0.65 - V((0, 0, fall * 0.55)), hip + side * 1.6 + back * far - V((0, 0, fall))], [(0.020, 0.006), (0.034, 0.005), (0.036, 0.005), (0.004, 0.003)], "sash", 26, 10, out=across, tip=True)
    ball("knot", hip, (0.034, 0.034, 0.030), "gold")
    ball("buckle", hips + pelvis @ V((0, -0.128, 0)) + V((0, 0, 0.972)), (0.030, 0.014, 0.030), "bone")
    ball("buckle", hips + pelvis @ V((0, -0.140, 0)) + V((0, 0, 0.972)), (0.014, 0.008, 0.014), "glow")
    # Shorts, wraps on the thighs, greaves of bone, and boots.
    fused = [loft("shorts", [[hips + pelvis @ V((v.x, v.y, 0)) + V((0, 0, v.z)) for v in section(TORSO, z, 0.007)] for z in span(0.83, 0.97, 10)], "dark cloth")]
    for hip, knee, ankle, toe in legs:
        fused.append(tube("shorts", [hip + V((0, 0, 0.03)), hip.lerp(knee, 0.18), hip.lerp(knee, 0.36)], [0.094, 0.095, 0.088], "dark cloth", 12, 20))
    fuse("shorts", fused, "dark cloth", 0.008, 4)
    for n, (hip, knee, ankle, toe) in enumerate(legs):
        axis = (knee - hip).normalized()
        if n == 0:
            for q in (0.50, 0.555):
                p = hip.lerp(knee, q)
                tube("thigh band", [p - axis * 0.011, p + axis * 0.011], [0.084 - q * 0.014] * 2, "gold", 5, 20)
        front = V((math.sin(toe), -math.cos(toe), 0))
        tube("stocking", [hip.lerp(knee, 0.80), knee, knee.lerp(ankle, 0.35), knee.lerp(ankle, 0.8), ankle], [0.0640, 0.0575, 0.0600, 0.0430, 0.037], "dark cloth", 22, 18)
        shin = [knee.lerp(ankle, q) + front * 0.012 for q in (0.12, 0.36, 0.66, 0.92)]
        tube("greave", shin, [0.062, 0.064, 0.053, 0.041], "bone", 18, 16, square=2.6)
        tube("kneecap", [knee + front * 0.036 + V((0, 0, 0.062)), knee + front * 0.052, knee + front * 0.042 - V((0, 0, 0.055))], [(0.004, 0.004), (0.041, 0.024), (0.028, 0.018)], "bone", 14, 12, out=front)
        for q in (0.34, 0.62):
            p = knee.lerp(ankle, q) + front * 0.006
            d = (ankle - knee).normalized() * 0.010
            r = table([(0.12, 0.062), (0.36, 0.064), (0.66, 0.053), (0.92, 0.041)], q)[0] + 0.0055
            p = knee.lerp(ankle, q) + front * 0.012
            tube("strap", [p - d, p + d], [r, r], "red2", 4, 16, square=2.6)
        heel = ankle - front * 0.030 - V((0, 0, 0.034))
        tube("boot", [heel, ankle + front * 0.022 - V((0, 0, 0.022)), ankle + front * 0.085 - V((0, 0, 0.042)), ankle + front * 0.150 - V((0, 0, 0.052))], [(0.034, 0.036), (0.040, 0.046), (0.040, 0.030), (0.022, 0.018)], "boot", 16, 14, out=V((0, 0, 1)), square=2.4)
        tube("cuff", [ankle + V((0, 0, 0.034)), ankle - V((0, 0, 0.012))], [0.046, 0.047], "boot", 6, 16)
    for name, (shoulder, elbow, wrist) in joints.items():
        axis = (elbow - shoulder).normalized()
        p = shoulder.lerp(elbow, 0.52)
        for d in (-0.016, 0.012):
            tube("ring", [p + axis * (d - 0.006), p + axis * (d + 0.006)], [0.0455, 0.0455], "gold", 4, 18)
        fore = (wrist - elbow).normalized()
        tube("bracer", [elbow.lerp(wrist, q) for q in (0.24, 0.5, 0.80, 1.0)], [0.043, 0.043, 0.034, 0.031], "bone", 14, 14, square=2.5)
        for q in (0.34, 0.62, 0.88):
            c = elbow.lerp(wrist, q)
            r = table([(0.24, 0.043), (0.5, 0.043), (0.8, 0.034), (1.0, 0.031)], q)[0] + 0.005
            tube("lace", [c - fore * 0.006, c + fore * 0.006], [r, r], "red2", 4, 14, square=2.5)

    # ---------- Hands and the blade ----------
    def finger(points, r=0.0098):
        return tube("finger", points, [r * 1.08, r, r * 0.92, r * 0.72], "skin", 12, 8)
    shoulder, elbow, wrist = joints["right"]
    grip = V(P["blade"]).normalized()
    fore = (wrist - elbow).normalized()
    fore_flat = (fore - grip * fore.dot(grip)).normalized()
    hold = wrist + fore * 0.052
    wide = grip.cross(fore_flat).normalized()
    ball("palm", wrist + fore * 0.030 + wide * 0.010, (0.040, 0.020, 0.034), "skin", aim(fore, grip))
    for i in range(4):
        c = hold + grip * (i - 1.5) * 0.0175 + wide * 0.0
        r = 0.0245
        finger([c + (wide * math.cos(a) + fore_flat * math.sin(a)) * r for a in (0.35, 1.35, 2.5, 3.6)])
    finger([hold + grip * 0.030 + wide * 0.018 - fore_flat * 0.028, hold + grip * 0.044 - wide * 0.004 - fore_flat * 0.020, hold + grip * 0.040 - wide * 0.022], 0.0115)
    tube("grip", [hold - grip * 0.105, hold + grip * 0.075], [0.0125, 0.0135], "dark cloth", 10, 12)
    ball("pommel", hold - grip * 0.115, (0.021, 0.021, 0.021), "gold")
    up = V((0, 0, 1)) - grip * grip.z
    flat = aim(grip, up if pose == "strike" else -up)
    place = Matrix.Translation(hold) @ flat.to_4x4()
    plate("guard", [(0.072, -0.044), (0.092, -0.050), (0.100, 0.0), (0.092, 0.040), (0.072, 0.034)], 0.013, "gold", place, 0.15)
    top_edge = [(0.09, 0.028), (0.20, 0.046), (0.34, 0.075), (0.47, 0.125), (0.60, 0.225)]
    low_edge = [(0.585, 0.185), (0.45, 0.042), (0.32, -0.020), (0.20, -0.042), (0.09, -0.034)]
    outline = [(p.x, p.z) for p in curve([(x, 0, z) for x, z in top_edge], 18)] + [(p.x, p.z) for p in curve([(x, 0, z) for x, z in low_edge], 18)]
    plate("blade", outline, 0.009, "blade", place, 0.30)
    vein = curve([(0.11, 0, -0.004), (0.24, 0, 0.004), (0.36, 0, 0.030), (0.47, 0, 0.082)], 20)
    for y in (-0.0095, 0.0095):
        tube("vein", [place @ V((p.x, y, p.z)) for p in vein[::3]], [0.0015, 0.0062, 0.0050, 0.0008], "glow", 22, 8)
    # The other hand is open.
    shoulder, elbow, wrist = joints["left"]
    fore = (wrist - elbow).normalized()
    out = V((0, 0, 1)) if pose == "stance" else V((0.2, 0.3, 1))
    out = (out - fore * out.dot(fore)).normalized()
    across_hand = fore.cross(out).normalized()
    ball("palm", wrist + fore * 0.042, (0.044, 0.034, 0.017), "skin", aim(fore, out))
    for i in range(4):
        s = (i - 1.5) * 0.0165
        long = (0.060, 0.070, 0.068, 0.054)[i if across_hand.dot(turn @ V((1, 0, 0))) < 0 else 3 - i]
        b = wrist + fore * 0.074 + across_hand * s
        finger([b, b + fore * long * 0.45 + across_hand * s * 0.25 + out * 0.004, b + fore * long * 0.8 + across_hand * s * 0.45 + out * 0.018, b + fore * long + across_hand * s * 0.5 + out * 0.034])
    thumb = -1 if across_hand.dot(turn @ V((1, 0, 0))) > 0 else 1
    b = wrist + fore * 0.022 + across_hand * thumb * 0.026
    finger([b, b + fore * 0.022 + across_hand * thumb * 0.016 + out * 0.008, b + fore * 0.044 + across_hand * thumb * 0.022 + out * 0.022], 0.0112)
    return {"hand": wrist + fore * 0.07 + out * 0.10, "face": centre, "tip": place @ V((0.5, 0, 0.12))}
