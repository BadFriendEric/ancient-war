"""The Tide Spear: tall and calm, one long horn on his brow, and a trident longer than he is."""
from body import *
from gear import *
from moves import REST, breathe, drift, keyed, stride

COLOURS = {
    "skin": "#c98e68", "face": "#d69a74", "hair": "#1f3f9a", "hair tip": "#5ad8ff", "cloth": "#2257c4", "second": "#17336f", "light": "#e6f4ff", "leather": "#22305c", "metal": "#d9bc6a", "blade": "#e2f6ff", "bone": "#fbf1df",
    "fur": "#2f86b8", "hot": "#ffffff", "warm": "#7fe4ff", "deep": "#1f86f0", "paint": "#5ad8ff", "iris": "#3fc4ff", "brow": "#142a66",
}


def fin(f, points, look, tip, bone):
    """A fan of spines with skin between them."""
    for i, (a, b, w) in enumerate(points):
        f.lock([V(a), V(a).lerp(V(b), 0.5), V(b)], w, V((1, 0, 0)), look if i % 2 else tip, bone, thick=0.25, full=0.4, count=12, root=0.9)


def splash(f, late, long, wide, near):
    """Water that runs around him."""
    for n, look in enumerate(("deep", "warm", "hot")):
        def shape(now, n=n):
            root = now.at("hips", f.joint("hips"))
            line = []
            for i in range(ROWS):
                q = i / LAST
                a = math.tau * (now.loop + late) + q * long * (1 - 0.12 * n)
                r = 0.44 + 0.05 * math.sin(math.tau * (now.loop * 2 + q))
                p = root + V((math.cos(a) * r, math.sin(a) * 0.4, -0.12 + 0.30 * q + math.sin(a) * 0.10))
                line.append((p, wide * (1, 0.6, 0.22)[n] * max(0.01, math.sin(math.pi * q)) ** 0.7))
            return line
        f.ribbon(look, shape)


def wave(f):
    """A great wave behind him that curls over his head."""
    outline = [V((0.80, 0, -0.02)), V((0.30, 0, -0.01)), V((-0.22, 0, 0.03)), V((-0.66, 0, 0.18)), V((-0.90, 0, 0.62)), V((-0.72, 0, 1.18)), V((-0.22, 0, 1.52)), V((0.34, 0, 1.46)), V((0.56, 0, 1.16)), V((0.44, 0, 1.02))]
    rows = 64
    path = curve(outline, rows)
    for n, look in enumerate(("deep", "warm", "hot")):
        def shape(now, n=n):
            line = []
            x0 = now.at("hips", f.joint("hips")).x * 0.7 - 0.05
            for i, p in enumerate(path):
                q = i / (rows - 1)
                beat = math.sin(math.tau * (now.loop - q * 0.9))
                w = 0.05 * min(1, q * 6) + 0.23 * math.sin(math.pi * min(1, q * 1.10)) ** 1.1 * (1 - 0.35 * q)
                if q > 0.85:
                    w *= (1 - q) / 0.15 * 0.9 + 0.05
                inward = V((0.10 * n if q > 0.25 else 0, 0, -0.10 * n * q))
                line.append((V((x0, 0.55 - 0.01 * n, 0)) + p * (1 + 0.02 * beat) + inward, w * (1, 0.55, 0.12)[n]))
            return line
        f.ribbon(look, shape, rows)
    # Foam on its crest.
    for i in range(9):
        def foam(now, i=i):
            q = 0.42 + i * 0.058
            p = curve(outline, 60)[int(q * 59)]
            x0 = now.at("hips", f.joint("hips")).x * 0.7 - 0.05
            r = 0.062 * (1 + 0.35 * math.sin(math.tau * (now.loop * 2 + i * 0.31)))
            out = V((p.x + 0.10, 0, p.z - 0.65)).normalized()
            m = V((x0, 0.52, 0)) + p + out * 0.17
            return [(m + V((r * (t * 2 - 1), 0, 0)), r * math.sqrt(max(0.0001, 1 - (t * 2 - 1) ** 2))) for t in (j / LAST for j in range(ROWS))]
        f.ribbon("hot" if i % 3 else "warm", foam)


def build(level=1):
    f = Figure(seed=9, bulk=1.12, leg=(0.32, 0.31), hip=0.70, chest=0.99, neck=1.13, head=1.17, shoulder=0.155)
    spirit = level == 3
    d = f.drop
    f.torso([(0.86, 0.092, 0.068, 0.070), (0.97, 0.104, 0.078, 0.076), (1.06, 0.124, 0.092, 0.082), (1.13, 0.116, 0.078, 0.074), (1.17, 0.066, 0.050, 0.054), (1.23, 0.040, 0.040, 0.042)], "skin")
    f.torso([(0.96, 0.112, 0.086, 0.084), (1.06, 0.132, 0.102, 0.090), (1.13, 0.126, 0.088, 0.084), (1.168, 0.082, 0.064, 0.066)], "cloth", "waist", "chest")
    f.torso([(1.115, 0.136, 0.102, 0.094), (1.150, 0.112, 0.082, 0.082)], "light", "chest")
    f.torso([(0.850, 0.104, 0.080, 0.084), (0.90, 0.102, 0.078, 0.080), (0.965, 0.112, 0.084, 0.084)], "second", "hips", "waist")
    f.torso([(0.69, 0.095, 0.075, 0.085), (0.74, 0.110, 0.082, 0.092), (0.80, 0.112, 0.082, 0.092), (0.862, 0.104, 0.080, 0.084)], "leather", "hips")
    f.torso([(0.826, 0.120, 0.092, 0.098), (0.862, 0.114, 0.088, 0.094)], "metal", "hips")
    limbs(f, glove="cloth", boot="leather", hand="skin", arm=0.98)
    trousers(f, "leather", 0.95)
    skirt(f, [("front", (0, -0.098), 0.062, 0.36, "light", 0, "point"), ("right", (-0.114, -0.02), 0.074, 0.28, "cloth", 1, "split"), ("left", (0.114, -0.02), 0.074, 0.28, "cloth", 1, "split"), ("back", (0, 0.10), 0.095, 0.40, "cloth", 1, "split")], 0.84)
    for s, k in SIDES.items():
        # Shells on his shoulders, and fins on his arms.
        at = f.joint(f"arm{s}")
        for i in range(3):
            p = at + V((k * (0.010 + 0.022 * i), 0, 0.050 - 0.030 * i))
            f.tie(ball("shell", p, (0.066, 0.066, 0.034), "light" if i % 2 else "cloth"), f"arm{s}", "chest")
        a, b = f.joint(f"fore{s}"), f.joint(f"hand{s}")
        fin(f, [(a.lerp(b, q) + V((0, 0.03, 0)), a.lerp(b, q) + V((k * 0.03, 0.13 - 0.03 * i, 0.05 - 0.02 * i)), 0.028) for i, q in enumerate((0.3, 0.5, 0.7))], "fur", "deep", f"fore{s}")

    # ---------- Head ----------
    f.face(eye=0.94, brow=0.40, stern=1.2, lashes=False, marks=lambda decal, k: decal(lambda u: (k * (0.052 + u * 0.022), -0.066 - 0.004 * u), lambda u: (k * (0.052 + u * 0.022), -0.072 - 0.004 * u), [-1, -0.5, 0, 0.5, 1], 0.0016, "paint"))
    f.cap(grow=0.011)
    f.bangs(((-1.25, -1.34, -0.095, 0.028, 0.010), (-0.95, -1.12, -0.060, 0.030, 0.014), (-0.62, -0.90, -0.020, 0.030, 0.018), (-0.30, -0.62, 0.004, 0.026, 0.020), (0.30, 0.62, 0.004, 0.026, 0.020), (0.62, 0.90, -0.020, 0.030, 0.018), (0.95, 1.12, -0.060, 0.030, 0.014), (1.25, 1.34, -0.095, 0.028, 0.010)), crown=(0, -0.02, 0.158))
    side_locks(f, 0.22, 0.026)
    for i in range(7):
        a = math.pi + (i - 3) * 0.36
        top = f.H(on_head(a, 0.030, 0.006))
        out = V((math.sin(a), -math.cos(a), 0))
        c = f.chain(f"hair{i}", "head", [top + out * 0.05 * math.sin(q * 2.4) + V((0, 0.10 * q, -0.56 * q * (1 - 0.06 * abs(i - 3)))) for q in (0, 0.2, 0.4, 0.6, 0.8, 1)], stiff=0.09, weight=0.42, wind=1.5, flutter=1.8 + 0.3 * i)
        f.lock(c.rest, 0.066, out, "mane", c, full=0.4, count=26, root=0.8)
    # One horn on a band of bone, and a fin like a crest.
    S = lambda v: f.H(V((0, -0.010, 0.128)) + Matrix.Rotation(0.06, 3, "X") @ V(v))
    bone_skull(f, [(-0.120, 0.050, 0.030, 0.026), (-0.06, 0.092, 0.052, 0.030), (0.02, 0.092, 0.054, 0.030), (0.08, 0.066, 0.042, 0.028), (0.135, 0.034, 0.026, 0.022), (0.160, 0.012, 0.010, 0.010)], S, [((0.070, -0.048, 0.022), (0.034, 0.040, 0.026), "hollow"), ((0.082, -0.056, 0.020), (0.015, 0.018, 0.013), "warm")])
    base, tip = S((0, -0.085, 0.030)), S((0, -0.360 - 0.03 * level, 0.250 + 0.03 * level))
    horn(f, [base, base.lerp(tip, 0.5), tip], [0.056, 0.036, 0.002])
    for q in (0.16, 0.34, 0.52):
        f.tie(tube("band", [base.lerp(tip, q), base.lerp(tip, q + 0.05)], [0.056 - 0.046 * q, 0.054 - 0.046 * q], "deep" if level > 1 else "cloth", 4, 12), "head")
    size = (0.8, 1.15, 1.5)[level - 1]
    fin(f, [(S((0, y, 0.040)), S((0, y + dy * size, 0.05 + dz * size)), 0.050 * (0.8 + 0.2 * size)) for y, dy, dz in ((-0.01, 0.05, 0.17), (0.03, 0.11, 0.18), (0.07, 0.17, 0.14), (0.10, 0.20, 0.07))], "cloth" if level == 1 else "deep", "fur" if level == 1 else "warm", "head")

    # ---------- The trident ----------
    place = f.tool_place("R")
    f.tie(tube("shaft", [place @ V((-0.72, 0, 0)), place @ V((0.62, 0, 0))], [0.021, 0.021], "metal" if not spirit else "light", 12, 10), "toolR")
    f.tie(tube("collar", [place @ V((0.56, 0, 0)), place @ V((0.66, 0, 0))], [0.026, 0.030], "metal", 6, 12), "toolR")
    big = (1.20, 1.32, 1.50)[level - 1]
    X = lambda x, z: (0.62 + x * big, z * big)
    f.plate("blade", [X(0, -0.026), X(0.12, -0.034), X(0.40, 0.0), X(0.12, 0.034), X(0, 0.026)], 0.012, "blade", place, "toolR")
    for k in (-1, 1):
        f.plate("blade", [X(*p) for p in ((0.02, k * 0.020), (0.04, k * 0.095), (0.12, k * 0.128), (0.31, k * 0.106), (0.13, k * 0.076), (0.08, k * 0.050))], 0.012, "warm" if level > 1 else "blade", place, "toolR")
    f.tie(tube("butt", [place @ V((-0.80, 0, 0)), place @ V((-0.70, 0, 0))], [0.004, 0.026], "metal", 6, 10), "toolR")
    # The thrust leaves lines of water beside the shaft.
    for n, (z, look, long, wide) in enumerate(((0.0, "deep", 0.95, 0.085), (0.0, "warm", 0.85, 0.050), (0.09, "warm", 0.60, 0.020), (-0.09, "warm", 0.64, 0.020), (0.0, "hot", 0.70, 0.018))):
        def shape(now, n=n, z=z, long=long, wide=wide):
            power = now.pose["trail"]
            if power <= 0.03:
                return None
            tip_ = now.at("toolR", place @ V((0.62 + 0.42 * big, 0, z)))
            root = now.at("toolR", place @ V((0.62 + 0.42 * big - long * (0.4 + 0.6 * power), 0, z)))
            return [(root.lerp(tip_, q) + V((0, -0.03 - 0.004 * n, 0.012 * math.sin(q * 9 + now.time * 40))), wide * big * power * max(0.01, math.sin(math.pi * q**1.7)) ** 0.8) for q in (i / LAST for i in range(ROWS))]
        f.ribbon(look, shape)
    if level == 2:
        splash(f, 0.0, 3.6, 0.050, 0)
        splash(f, 0.5, 2.6, 0.036, 0)
    if spirit:
        wave(f)
    f.level = level
    up = 0.08 if spirit else 0.0
    stand = {**REST, "up": -0.050 + up, "yaw": -0.55, "lean": 0.08, "headyaw": -0.45, "handR": (0.45, 0.05, -0.62), "toolR": (0.16, 0.10, 0.0), "elbowR": (1.0, -0.9, 0.0), "grip": 0.34, "elbowL": (0.9, -0.2, -0.6), "footR": (0.10, -0.17, 0.0), "footL": (0.09, 0.16, 0.0)}
    if spirit:
        stand |= {"footR": (0.08, -0.16, 0.07), "footL": (0.07, 0.10, 0.10), "toeR": (0.4, 0.4), "toeL": (0.3, 0.1)}
    ready = {"forward": -0.16, "up": -0.13 + up, "yaw": -1.10, "lean": 0.05, "headyaw": -0.45, "handR": (0.55, -0.75, -0.18), "toolR": (0.10, 0.02, 0.0), "elbowR": (1.0, -0.9, 0.5), "grip": 0.42, "footL": (0.08, 0.16, 0.03 + up)}
    held = {**ready, "forward": -0.20, "up": -0.15 + up, "yaw": -1.20, "handR": (0.55, -0.88, -0.14)}
    hit = {"forward": 0.30, "up": -0.19 + up, "yaw": 0.35, "lean": 0.36, "headyaw": -0.55, "handR": (0.02, 0.95, -0.12), "toolR": (0.02, 0.0, 0.0), "elbowR": (1.0, -0.3, 0.2), "grip": -0.22, "elbowL": (1.0, -0.3, -0.2), "footL": (0.09, 0.46, up), "footR": (0.10, -0.34, up), "toeR": (0.7, 0.4), "trail": 1.0}
    after = {**hit, "forward": 0.33, "trail": 0.7}
    rest = {**hit, "forward": 0.26, "yaw": 0.15, "handR": (0.10, 0.80, -0.20), "trail": 0.0}
    f.moves = {
        "idle": (24, 2.0, True, lambda t: breathe(stand, t, sway=1.2)),
        "walk": (16, 0.9, True, (lambda t: drift(stand, t, 0.16)) if spirit else (lambda t: stride(stand, t, step=0.24, lift=0.12, lean=0.10, arms=("hold", "hold"), low=0.02) | {"grip": 0.34, "yaw": -0.45 - 0.12 * math.cos(t * math.tau)})),
        "attack": (28, 2.2, False, lambda t: keyed(stand, [(0.24, "out", ready), (0.39, "smooth", held), (0.46, "in", hit), (0.56, "out", after), (0.72, "smooth", rest)], t)),
    }
    f.blow, f.step, f.scale = 13, 0.24, (62, 69, 77)[level - 1]
    f.view = (5.0, 3.2, -0.45, 0.25)
    f.colours = COLOURS if not spirit else {**COLOURS, "skin": "#3568c4", "face": "#5a94ea", "hair": "#2f9cf0", "hair tip": "#ffffff", "leather": "#101c4c", "second": "#0f2466", "cloth": "#1a48b8"}
    return f
