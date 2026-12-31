"""The Wind Slinger: light on his feet, a crane's skull on his brow, and a ring of blades that he throws."""
from body import *
from gear import *
from moves import REST, breathe, drift, keyed, stride

COLOURS = {
    "skin": "#dfa47c", "face": "#e8b08a", "hair": "#e6f3f2", "hair tip": "#3fc6c4", "cloth": "#1f8f98", "second": "#e88a34", "light": "#eef8f2", "leather": "#2d4560", "metal": "#e6b65c", "blade": "#f2fbff", "bone": "#fbf1df",
    "fur": "#2b5f74", "hot": "#ffffff", "warm": "#a6fff0", "deep": "#2fc4c6", "paint": "#e87a2c", "iris": "#2fd8dc", "brow": "#7fa8ac",
}


def chakram(f, s, r, burning):
    place = f.tool_place(s)
    at = lambda a, rr, x=0.0: place @ V((r * 0.9 + math.cos(a) * rr, x, math.sin(a) * rr))
    rings = []
    for i in range(33):
        a = i / 32 * math.tau
        rings.append([at(a, r + dr, x) for dr, x in ((-0.026, 0), (0, 0.014), (0.026, 0), (0, -0.014))])
    f.tie(loft("ring", rings, "metal", caps=False), f"tool{s}")
    for n in range(4):
        a = n / 4 * math.tau + 0.5
        outline = [(r * 0.9 + math.cos(a + da) * rr, math.sin(a + da) * rr) for da, rr in ((-0.45, r), (-0.10, r * 1.16), (0.35, r * 1.30), (0.95, r * 1.72), (0.80, r * 1.28), (0.55, r * 1.02), (0.0, r * 0.96))]
        f.plate("blade", outline, 0.009, "blade", place, f"tool{s}")
    if burning:
        for n in range(2):
            def shape(now, n=n):
                if now.pose[f"gone{s}"] > 0.5:
                    return None
                m = now.at(f"tool{s}", place @ V((r * 0.9, 0, 0)))
                a = now.loop * math.tau * 2 + n * math.pi
                return crescent(m, r * 1.55, a, a + 2.2, 0.035, 1.0, 0.06)
            f.ribbon("warm", shape)
    return place @ V((r * 0.9, 0, 0))


def feather(f, start, way, long, wide, look, tip, bone="head"):
    way = V(way).normalized()
    pts = [V(start), V(start) + way * long * 0.5 + V((0, 0, long * 0.10)), V(start) + way * long]
    f.lock(pts, wide, V((1, 0, 0.2)), look, bone, thick=0.25, full=0.6, count=16, root=0.5)
    f.lock([p + V((0, 0, 0.002)) for p in (pts[1].lerp(pts[2], 0.35), pts[1].lerp(pts[2], 0.7), pts[2] + way * 0.012)], wide * 0.80, V((1, 0, 0.2)), tip, bone, thick=0.40, full=0.4, count=10, root=0.95)


def wing(f, k, late, long, high, wide):
    """A wing made of wind, behind the back."""
    for n, look in enumerate(("deep", "warm", "hot")):
        def shape(now, n=n):
            root = now.at("chest", V((k * 0.05, 0.10, f.joint("chest").z + 0.08)))
            beat = math.sin(math.tau * (now.loop + late)) * 0.10
            line = []
            for i in range(ROWS):
                q = i / LAST * (1 - 0.12 * n)
                a = lerp(2.75, 1.75, high) + beat * q + 0.5 * (1 - q)
                p = root + V((math.cos(a) * long * q, 0.10 + 0.02 * k - 0.005 * n, math.sin(a) * long * q + 0.05 * math.sin(math.pi * q)))
                line.append((p, wide * (1, 0.55, 0.22)[n] * max(0.01, math.sin(math.pi * q**0.8)) ** 0.8))
            return line
        f.ribbon(look, shape)


def build(level=1):
    f = Figure(seed=7, bulk=1.12, leg=(0.31, 0.30), hip=0.68, chest=0.97, neck=1.11, head=1.15, shoulder=0.158)
    spirit = level == 3
    f.torso([(0.88, 0.090, 0.066, 0.068), (0.97, 0.104, 0.076, 0.076), (1.06, 0.122, 0.088, 0.082), (1.13, 0.116, 0.076, 0.074), (1.17, 0.066, 0.050, 0.054), (1.23, 0.040, 0.040, 0.042)], "skin")
    f.torso([(0.85, 0.100, 0.078, 0.082), (0.95, 0.110, 0.084, 0.084), (1.05, 0.130, 0.098, 0.090), (1.13, 0.126, 0.086, 0.082), (1.165, 0.080, 0.062, 0.064)], "cloth")
    f.torso([(0.69, 0.095, 0.075, 0.085), (0.74, 0.110, 0.082, 0.092), (0.80, 0.112, 0.082, 0.092), (0.862, 0.104, 0.080, 0.084)], "leather", "hips")
    f.torso([(0.832, 0.118, 0.092, 0.096), (0.872, 0.112, 0.088, 0.092)], "second", "hips")
    f.tie(ball("buckle", V((0, -0.096, 0.852 + f.drop)), (0.026, 0.012, 0.026), "metal"), "hips")
    limbs(f, glove="leather", boot="leather", hand="skin", arm=0.96, sleeve="light")
    trousers(f, "light", 1.05)
    skirt(f, [("front", (0, -0.098), 0.060, 0.30, "cloth", 0, "point"), ("right", (-0.112, -0.02), 0.070, 0.24, "cloth", 1, "split"), ("left", (0.112, -0.02), 0.070, 0.24, "cloth", 1, "split"), ("back", (0, 0.10), 0.085, 0.42, "cloth", 1, "split")], 0.84)
    # A scarf around his neck, with two long ends.
    f.tie(tube("scarf", [V((math.cos(a) * 0.082, math.sin(a) * 0.072 - 0.004, 1.165 + f.drop + 0.012 * math.sin(a * 2))) for a in (i / 10 * math.tau for i in range(11))], [0.034] * 3, "second", 24, 10), "chest")
    for i, (x, zed, long, wide) in enumerate(((-0.04, 0.02, 0.62, 0.055), (0.05, -0.02, 0.50, 0.046))):
        streamer(f, f"scarf{i}", "chest", (x, 0.075, 1.165 + f.drop), (x * 1.4, long, 0.16 + zed), (wide, wide * 1.2, wide * 1.35, wide), "second", weight=0.20, wind=2.0, flutter=3.0 + i, tail="split")

    # ---------- Head ----------
    f.face(eye=0.98, brow=0.42, stern=1.4, lashes=False, marks=lambda decal, k: decal(lambda u: (k * (0.030 + u * 0.004), -0.070 + 0.010 * u), lambda u: (k * (0.052 + u * 0.004), -0.070 + 0.010 * u), [-1, -0.5, 0, 0.5, 1], 0.0016, "paint"))
    f.cap(grow=0.012)
    f.bangs(((-1.25, -1.35, -0.050, 0.030, 0.012), (-0.95, -1.25, -0.030, 0.032, 0.018), (-0.60, -1.00, -0.004, 0.032, 0.024), (-0.22, -0.62, 0.000, 0.030, 0.030), (0.10, -0.22, -0.028, 0.026, 0.034), (0.45, 0.62, 0.014, 0.030, 0.026), (0.80, 1.02, -0.006, 0.032, 0.020), (1.15, 1.34, -0.050, 0.030, 0.012)))
    # Short hair, blown back.
    for i in range(20):
        a = 1.5 + (i % 10) / 9 * 3.3
        row = i // 10
        z = 0.095 - row * 0.085
        p = on_head(a, z, 0.0)
        out = V((math.sin(a), -math.cos(a), 0.25 - 0.3 * row))
        f.lock([f.H(p), f.H(p + out * 0.045 + V((0, 0.020, 0.010))), f.H(p + out * 0.060 + V((0, 0.080, -0.010 - 0.02 * row)))], 0.052, out, "mane", full=0.3, count=14, root=0.8)
    # The crane: a long beak over his brow, and feathers swept back.
    S = lambda v: f.H(V((0, -0.020, 0.140)) + Matrix.Rotation(-0.10, 3, "X") @ (V(v) * 0.92))
    bone_skull(f, [(-0.115, 0.030, 0.020, 0.030), (-0.07, 0.074, 0.050, 0.030), (0.0, 0.084, 0.056, 0.030), (0.06, 0.062, 0.042, 0.028), (0.10, 0.036, 0.028, 0.022), (0.20, 0.022, 0.020, 0.016), (0.34, 0.011, 0.010, 0.010), (0.40, 0.003, 0.003, 0.004)], S, [((0.066, -0.030, 0.020), (0.020 * 1.6, 0.034 * 1.3, 0.022 * 1.5), "hollow"), ((0.082, -0.036, 0.020), (0.010 * 1.6, 0.014 * 1.5, 0.011 * 1.5), "warm")])
    f.tie(tube("beak", [S((0, -0.24, 0.002)), S((0, -0.34, -0.002)), S((0, -0.420, -0.016))], [(0.028, 0.026), (0.018, 0.017), (0.002, 0.002)], "second", 12, 10), "head")
    for i, (x, zed, long, look, tip) in enumerate(((0, 0.55, 0.40, "light", "second"), (-0.045, 0.30, 0.38, "cloth", "light"), (0.045, 0.36, 0.38, "cloth", "light"), (-0.07, 0.05, 0.34, "light", "second"), (0.07, 0.10, 0.34, "light", "second"))):
        feather(f, S((x, 0.080, 0.030)), (x * 2.2, 1, zed), long, 0.050, look, tip)

    # ---------- What he throws ----------
    r = 0.150 + 0.015 * level
    ring = chakram(f, "R", r, level >= 2)
    if level >= 2:
        chakram(f, "L", r * 0.82, False)
        for k, late, long, high, wide in ((-1, 0.0, 0.62, 0.45, 0.085), (1, 0.15, 0.66, 0.80, 0.085)) if level == 2 else ((-1, 0.0, 1.00, 0.10, 0.12), (-1, 0.12, 1.12, 0.45, 0.14), (1, 0.22, 1.15, 0.78, 0.14), (1, 0.34, 0.95, 1.10, 0.12)):
            wing(f, k, late, long, high, wide)
    far = ring + (ring - f.joint("toolR")).normalized() * r * 1.5
    slash(f, "R", ring, far, "deep", 0.0, 0.14, 0.60)
    slash(f, "R", ring.lerp(far, 0.45), far, "warm", 0.0, 0.11, 0.59)
    if spirit:
        rings_of_wind(f, lambda now: V((now.at("hips", f.joint("hips")).x * 0.6, 0.0, 0.0)), 0.04, 0.62, 0.10, 0.36, 6)
    f.level = level
    up = 0.16 if spirit else 0.0
    stand = {**REST, "up": -0.050 + up, "yaw": -0.25, "lean": 0.08, "handR": (0.60, -0.30, -0.50), "toolR": (2.55, -0.55, 0.0), "elbowR": (1.0, -0.7, 0.1), "handL": (0.55, 0.45, -0.30), "elbowL": (0.9, -0.6, -0.5), "toolL": (0.9, 0.3, 0.0), "footR": (0.10, -0.15, 0.0), "footL": (0.09, 0.14, 0.0)}
    if spirit:
        stand |= {"footR": (0.05, -0.10, 0.20), "footL": (0.04, 0.02, 0.24), "toeR": (0.9, 0.2), "toeL": (0.8, 0.1)}
    ready = {"forward": -0.10, "up": -0.11 + up, "yaw": -1.25, "lean": 0.02, "headyaw": -0.30, "handR": (0.55, -0.75, 0.10), "toolR": (2.75, -0.35, 0.0), "handL": (0.1, 0.95, 0.05), "footL": (0.08, 0.16, 0.05 + up)}
    held = {**ready, "forward": -0.13, "yaw": -1.40, "handR": (0.55, -0.85, 0.18), "toolR": (2.85, -0.30, 0.0)}
    hit = {"forward": 0.22, "up": -0.11 + up, "yaw": 0.75, "lean": 0.32, "headyaw": -0.45, "handR": (0.10, 0.98, 0.16), "toolR": (0.15, 0.10, 0.0), "elbowR": (1.0, 0.0, 0.2), "handL": (0.80, -0.55, -0.10), "footL": (0.09, 0.40, up), "footR": (0.10, -0.30, 0.02 + up), "toeR": (0.75, 0.4), "trail": 1.0}
    after = {**hit, "forward": 0.25, "yaw": 1.0, "lean": 0.40, "handR": (-0.15, 0.90, -0.15), "toolR": (-0.3, -0.2, 0.0), "goneR": 1.0, "trail": 0.0}
    back = {**after, "forward": 0.10, "yaw": 0.2, "lean": 0.12, "handR": (0.45, 0.70, 0.35), "toolR": (1.4, 0.0, 0.0)}
    caught = {**back, "goneR": 0.0, "yaw": -0.10, "handR": (0.60, 0.30, 0.30), "toolR": (2.0, -0.2, 0.0)}
    f.moves = {
        "idle": (24, 2.0, True, lambda t: breathe(stand, t, sway=1.4)),
        "walk": (16, 0.8, True, (lambda t: drift(stand, t)) if spirit else (lambda t: stride(stand, t, step=0.25, lift=0.15, lean=0.16, arms=("hold", "free"), low=0.02))),
        "attack": (24, 1.4, False, lambda t: keyed(stand, [(0.22, "out", ready), (0.36, "smooth", held), (0.46, "in", hit), (0.52, "out", after), (0.72, "smooth", back), (0.84, "out", caught)], t)),
    }
    f.blow, f.step, f.scale = 11, 0.25, (62, 69, 78)[level - 1]
    f.colours = COLOURS if not spirit else {**COLOURS, "skin": "#1d5a6c", "face": "#2a7484", "hair": "#c8fff6", "hair tip": "#ffffff", "cloth": "#0f5f70", "light": "#9fe8e2", "leather": "#143a50"}
    return f
