"""The Stone Bearer: broad as a wall, a bull's skull for a helmet, and fists of rock."""
from body import *
from gear import *
from moves import REST, breathe, keyed, stride

COLOURS = {
    "skin": "#b8784e", "face": "#c4845a", "hair": "#4a2c22", "hair tip": "#a8d63a", "cloth": "#5d8f2f", "second": "#9a5a2c", "light": "#ead9b4", "leather": "#4c3a30", "metal": "#d8a648", "blade": "#c8d0c8", "bone": "#f8ecd2",
    "fur": "#6a4a32", "stone": "#8d9489", "crystal": "#a6ee3c", "hot": "#fbffd0", "warm": "#c6f542", "deep": "#6fb81e", "paint": "#3fa8d8", "iris": "#a8ea2c", "brow": "#3a2018",
}


def crack(f, bone, points, wide, near=0.0):
    """A line of light in stone."""
    c = curve(points, ROWS)
    def shape(now):
        beat = 0.85 + 0.25 * math.sin(now.loop * math.tau * 2)
        return [(now.at(bone, p) + V((0, -near, 0)), wide * beat * (0.35 + 0.65 * math.sin(math.pi * i / LAST)) * (1.25 if i % 3 else 0.6)) for i, p in enumerate(c)]
    f.ribbon("warm", shape)


def build(level=1):
    grown = level >= 2
    giant = level == 3
    f = Figure(seed=3, big=1.50, bulk=1.75, shoulder=0.245, hips=0.110, hip=0.58, chest=0.90, neck=1.09, head=1.10, arm=(0.225, 0.215), leg=(0.26, 0.25), ankle=0.085)
    d = f.drop
    f.torso([(0.86, 0.156, 0.115, 0.115), (0.98, 0.178, 0.130, 0.124), (1.10, 0.218, 0.148, 0.134), (1.20, 0.205, 0.122, 0.118), (1.25, 0.096, 0.072, 0.074), (1.32, 0.054, 0.052, 0.054)], "skin")
    f.torso([(0.90, 0.168, 0.124, 0.124), (1.00, 0.188, 0.140, 0.132), (1.10, 0.228, 0.158, 0.144), (1.19, 0.215, 0.134, 0.128)], "leather", "waist", "chest")
    f.torso([(0.68, 0.130, 0.100, 0.110), (0.76, 0.150, 0.110, 0.118), (0.84, 0.150, 0.110, 0.116), (0.90, 0.142, 0.106, 0.110)], "leather", "hips")
    f.torso([(0.850, 0.166, 0.126, 0.130), (0.915, 0.158, 0.120, 0.124)], "metal", "hips")
    f.tie(ball("buckle", V((0, -0.128, 0.884 + d)), (0.050, 0.020, 0.044), "bone"), "hips")
    f.tie(ball("gem", V((0, -0.146, 0.884 + d)), (0.024, 0.012, 0.022), "warm"), "hips")
    # A plate of stone on her chest.
    for i, (x, z, w, h) in enumerate(((-0.075, 1.10, 0.085, 0.075), (0.075, 1.10, 0.085, 0.075), (0.0, 1.00, 0.080, 0.060))):
        rock(f, (x * 1.2, -0.130, z + d), (w * 1.2, 0.050, h * 1.1), "stone", "chest", 20 + i, 14)
    limbs(f, glove="leather", boot="fur", hand="stone", arm=1.05, leg=1.05)
    skirt(f, [("front", (0, -0.130), 0.085, 0.30, "cloth", 0, "point"), ("right", (-0.160, -0.03), 0.105, 0.22, "cloth", 1, "split"), ("left", (0.160, -0.03), 0.105, 0.22, "cloth", 1, "split"), ("back", (0, 0.13), 0.120, 0.28, "second", 1, "split")], 0.87)
    # Fists of rock, larger than her head.
    fist = (0.178, 0.196, 0.225)[level - 1]
    for s, k in SIDES.items():
        m = f.joint(f"hand{s}").lerp(f.joint(f"hand{s}", 1), 0.4)
        rock(f, m, (fist * 0.86, fist * 0.92, fist), "stone", f"hand{s}", 5 + k, 20)
        rock(f, m + V((0, -fist * 0.55, -fist * 0.45)), (fist * 0.66, fist * 0.42, fist * 0.42), "stone", f"hand{s}", 9 + k, 14)
        f.tie(tube("band", [m + V((0, 0, fist * 0.80)), m + V((0, 0, fist * 1.10))], [fist * 0.72, fist * 0.62], "metal", 5, 16), f"fore{s}")
        crack(f, f"hand{s}", [m + V((-0.5 * fist, -0.86 * fist, 0.45 * fist)), m + V((0.10 * fist, -0.98 * fist, 0.15 * fist)), m + V((-0.18 * fist, -1.0 * fist, -0.12 * fist)), m + V((0.42 * fist, -0.90 * fist, -0.5 * fist))], 0.014 + 0.004 * level, 0.07)
        shoulder = f.joint(f"arm{s}")
        size = (0.130, 0.150, 0.180)[level - 1]
        rock(f, shoulder + V((k * 0.030, 0, 0.040)), (size, size * 0.95, size * 0.80), "stone", f"arm{s}", 30 + k, 18)
        if grown:
            for i, (x, y, tall) in enumerate(((0.02, 0.02, 0.20), (0.07, -0.01, 0.15), (-0.03, 0.03, 0.13))):
                p = shoulder + V((k * x, y, 0.09))
                f.tie(tube("crystal", [p, p + V((k * 0.05, 0.02, tall * 0.7)) * 1.0, p + V((k * 0.08, 0.03, tall)) * 1.05], [0.034, 0.032, 0.001], "crystal", 6, 5, smooth=False), f"arm{s}")

    # ---------- Head ----------
    f.face(eye=0.98, brow=0.5, stern=1.5, lashes=True, marks=lambda decal, k: decal(lambda u: (k * (0.050 + u * 0.020), -0.064), lambda u: (k * (0.050 + u * 0.020), -0.074), [-1, -0.5, 0, 0.5, 1], 0.0016, "paint"))
    f.cap(grow=0.010)
    f.bangs(((-1.2, -1.28, -0.070, 0.030, 0.010), (-0.8, -0.98, -0.030, 0.030, 0.013), (-0.4, -0.55, 0.012, 0.028, 0.014), (0.0, -0.05, 0.020, 0.026, 0.015), (0.4, 0.50, 0.012, 0.028, 0.014), (0.8, 0.98, -0.030, 0.030, 0.013), (1.2, 1.28, -0.070, 0.030, 0.010)))
    # Two heavy braids.
    for k in (-1, 1):
        top = f.H(on_head(k * 1.7, -0.06, 0.010))
        c = f.chain(f"braid{k}", "head", [top + V((k * 0.035 * q, -0.10 * q, -0.34 * q)) for q in (0, 0.25, 0.5, 0.75, 1)], stiff=0.16, weight=0.8, wind=0.7)
        for i in range(6):
            q = i / 6
            p = top + V((k * 0.035 * q, -0.10 * q, -0.34 * q))
            f.hang(ball("knot", p + V((0, 0, -0.03)), (0.052 - 0.012 * q, 0.050 - 0.012 * q, 0.042), "hair"), c)
        f.hang(tube("ring", [top + V((k * 0.034, -0.10, -0.335)), top + V((k * 0.036, -0.104, -0.365))], [0.038, 0.036], "metal", 4, 12), c)
        f.lock([top + V((k * 0.036, -0.104, -0.36)), top + V((k * 0.040, -0.115, -0.40)), top + V((k * 0.044, -0.12, -0.46))], 0.040, V((0, -1, 0)), "mane", c, full=0.3, count=10, root=0.9)
    # The bull: a helmet with very wide horns.
    S = lambda v: f.H(V((0, 0.004, 0.100)) + Matrix.Rotation(0.30, 3, "X") @ V(v))
    bone_skull(f, [(-0.140, 0.060, 0.050, 0.030), (-0.08, 0.116, 0.080, 0.040), (0.0, 0.122, 0.084, 0.040), (0.07, 0.100, 0.070, 0.040), (0.13, 0.066, 0.048, 0.036), (0.165, 0.052, 0.036, 0.030), (0.180, 0.030, 0.020, 0.016)], S, [((0.078, -0.080, 0.036), (0.040, 0.036, 0.036), "hollow"), ((0.082, -0.100, 0.034), (0.017, 0.015, 0.016), "warm")])
    long = (1.0, 1.12, 1.30)[level - 1]
    for k in (-1, 1):
        p = [S((k * x * (long if x > 0.12 else 1), y, z * long)) for x, y, z in ((0.09, 0.0, 0.040), (0.21, 0.01, 0.050), (0.32, 0.0, 0.110), (0.355, -0.02, 0.215), (0.33, -0.03, 0.285))]
        horn(f, p, [0.070 * (0.9 + 0.1 * level), 0.062, 0.046, 0.026, 0.003])
        for q in (0.25, 0.45):
            i = q * 4
            a, b = p[int(i)], p[int(i) + 1]
            m = a.lerp(b, i % 1)
            f.tie(tube("band", [m - (b - a) * 0.09, m + (b - a) * 0.09], [0.068 - 0.05 * q, 0.066 - 0.05 * q], "metal", 4, 12), "head")
    # A line of paint down the skull.
    f.tie(tube("paint", [S((0, 0.06, 0.082)), S((0, -0.03, 0.088)), S((0, -0.10, 0.072))], [(0.012, 0.006), (0.026, 0.006), (0.006, 0.004)], "paint", 10, 8, out=(0, -0.3, 1)), "head")

    if giant:
        # A mountain grows on her back: broken peaks, with crystals between them.
        rng = random.Random(7)
        for i, (x, y, z, w, tall, lean) in enumerate(((-0.20, 0.46, 0.86, 0.200, 0.62, -0.40), (0.06, 0.30, 0.92, 0.250, 1.10, -0.10), (0.48, 0.16, 0.90, 0.190, 0.80, 0.34), (-0.02, 0.50, 0.92, 0.150, 0.86, -0.34))):
            rings = []
            for q, r in ((-0.15, 0.85), (0.20, 1.0), (0.48, 0.74), (0.52, 0.60), (0.78, 0.40), (0.82, 0.27), (1.0, 0.02)):
                rings.append([V((x + lean * q * tall * 0.8 + math.cos(a) * w * r * rng.uniform(0.82, 1.14), y + 0.02 + math.sin(a) * w * r * 0.8 * rng.uniform(0.82, 1.14), z + d + tall * q + (0.05 * math.sin(a * 2 + i) if 0 < q < 1 else 0))) for a in (j / 6 * math.tau + i for j in range(6))])
            f.tie(loft("peak", rings, "stone", smooth=False), "chest")
        for x, y, z, tall, lean in ((0.22, 0.12, 1.18, 0.52, 0.16), (-0.12, 0.30, 1.16, 0.56, -0.22), (0.62, 0.06, 1.10, 0.34, 0.44), (-0.26, 0.40, 1.02, 0.40, -0.46)):
            low = V((x, y, z + d))
            for look, k in (("deep", 1.0), ("warm", 0.62), ("hot", 0.26)):
                f.lock([low - V((0, 0.012 / k, 0)), low + V((lean * tall * 0.5, -0.012 / k, tall * 0.5 * (0.4 + 0.6 * k))), low + V((lean * tall, -0.012 / k, tall * (0.4 + 0.6 * k)))], 0.062 * k, V((-1, -0.7, 0)), look, "chest", thick=0.3, full=0.25, count=8, root=0.8)
        for x, y, z, r in ((-0.10, 0.20, 1.22, 0.10), (0.16, 0.14, 1.26, 0.11), (0.40, 0.08, 1.20, 0.09), (-0.26, 0.34, 1.12, 0.09)):
            f.tie(ball("moss", V((x, y, z + d)), (r, r * 0.8, r * 0.6), "cloth"), "chest")
    # The ground breaks where she strikes.
    for i in range(7):
        way = (i - 3) / 3
        def shard(now, way=way, i=i):
            # Shoots up with the blow, stands for a moment, and sinks.
            t = now.phase - 0.436
            power = min(1.0, t / 0.035) * min(1.0, max(0.0, (0.30 - t) / 0.14)) if now.movement == "attack" else 0.0
            if power <= 0.03:
                return None
            hands = now.at("handR", f.joint("handR", 1))
            base = V((hands.x + way * (0.16 + 0.22 * (1 - power)) * (1 + 0.2 * level), -0.35, 0.0))
            tall = (0.52 - 0.16 * abs(way)) * (1 + 0.25 * (level - 1)) * power
            lean = way * 0.6
            return [(base + V((lean * tall * q, 0, tall * q)), 0.085 * (1 - q) ** 0.7 * (1 if i % 2 else 0.75) + 0.0004) for q in (j / LAST for j in range(ROWS))]
        f.ribbon("stone" if i % 2 else "warm", shard)
    f.level = level
    stand = {**REST, "up": -0.045, "yaw": -0.16, "lean": 0.12, "headyaw": -0.55, "handR": (0.62, 0.30, -0.66), "elbowR": (1.2, -0.4, 0.2), "handL": (0.62, 0.45, -0.55), "elbowL": (1.2, -0.4, 0.2), "footR": (0.150, -0.12, 0.0), "footL": (0.150, 0.14, 0.0), "knees": 0.4}
    ready = {"forward": -0.08, "up": -0.02, "yaw": -0.10, "lean": -0.22, "headpitch": 0.10, "headyaw": -0.45, "handR": (0.35, 0.10, 0.92), "handL": (0.30, 0.15, 0.92), "elbowR": (1.2, 0.3, 0.2), "elbowL": (1.2, 0.3, 0.2)}
    held = {**ready, "forward": -0.10, "up": 0.02, "lean": -0.32, "handR": (0.28, -0.12, 0.98), "handL": (0.24, -0.08, 0.98)}
    hit = {"forward": 0.16, "up": -0.20, "yaw": 0.05, "lean": 0.85, "headpitch": -0.25, "handR": (0.10, 0.78, -0.62), "handL": (0.10, 0.80, -0.60), "elbowR": (1.2, 0.2, 0.3), "elbowL": (1.2, 0.2, 0.3), "footL": (0.150, 0.26, 0.0), "footR": (0.150, -0.18, 0.0), "trail": 1.0}
    after = {**hit, "up": -0.22, "trail": 0.0}
    rest = {**hit, "up": -0.17, "lean": 0.70, "trail": 0.0}
    f.moves = {
        "idle": (24, 2.0, True, lambda t: breathe(stand, t, deep=1.3, sway=1.0)),
        "walk": (16, 1.0, True, lambda t: stride(stand, t, step=0.19, lift=0.10, bob=0.028, swing=0.18, lean=0.05, arms=("free", "free"), low=0.02) | {"handR": (0.62, 0.30 - 0.30 * math.cos(t * math.tau), -0.62), "handL": (0.62, 0.30 + 0.30 * math.cos(t * math.tau), -0.62), "knees": 0.4, "roll": 0.07 * math.sin(t * math.tau)}),
        "attack": (24, 1.8, False, lambda t: keyed(stand, [(0.24, "out", ready), (0.37, "smooth", held), (0.46, "in", hit), (0.56, "out", after), (0.72, "smooth", rest)], t)),
    }
    f.blow, f.step, f.scale = 11, 0.19, (62, 70, 79)[level - 1]
    f.colours = COLOURS if not giant else {**COLOURS, "skin": "#4c5a48", "face": "#5a6a52", "hair": "#6fae2c", "leather": "#2e3a2c", "hair tip": "#e2ff6a"}
    return f
