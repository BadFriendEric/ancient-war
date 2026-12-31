"""The champion: crowned with antlers that carry all four elements. The tribes differ in colour, light and war paint."""
from body import *
from gear import *
from moves import REST, breathe, keyed, stride

TRIBES = {
    "champion": {"cloth": "#2a5bb8", "warm": "#7fd2ff", "deep": "#2b7fe0", "iris": "#49b8ff", "paint": "#3f9cf0", "hair tip": "#7fd2ff"},
    "champion-enemy": {"cloth": "#b3262e", "warm": "#ff8a5c", "deep": "#df2a2c", "iris": "#ff5a34", "paint": "#e8352c", "hair tip": "#ff7a55"},
}
COLOURS = {
    "skin": "#d8a184", "face": "#e4b094", "hair": "#efe8f4", "second": "#3a2c58", "light": "#f4ead6", "leather": "#2c2238", "metal": "#e8b856", "blade": "#f2ecff", "bone": "#fbf0de", "fur": "#352848",
    "hot": "#ffffff", "brow": "#8a7a9a",
}
FOUR = ("burn", "breeze", "bloom", "wave")


def build(folder="champion", level=1):
    f = Figure(seed=17, big=1.52, bulk=1.28, hip=0.76, chest=1.08, neck=1.25, head=1.29, shoulder=0.185, hips=0.085, arm=(0.24, 0.23), leg=(0.345, 0.34))
    enemy = folder == "champion-enemy"
    d = f.drop
    f.torso([(0.86, 0.108, 0.080, 0.084), (0.98, 0.122, 0.092, 0.088), (1.10, 0.150, 0.108, 0.096), (1.18, 0.142, 0.092, 0.086), (1.23, 0.080, 0.060, 0.062), (1.31, 0.046, 0.045, 0.047)], "leather")
    f.torso([(1.00, 0.136, 0.106, 0.098), (1.10, 0.162, 0.122, 0.108), (1.18, 0.152, 0.104, 0.098)], "cloth", "waist", "chest")
    f.torso([(1.150, 0.166, 0.122, 0.112), (1.195, 0.142, 0.098, 0.096)], "metal", "chest")
    f.torso([(0.69, 0.108, 0.084, 0.094), (0.76, 0.124, 0.092, 0.102), (0.86, 0.118, 0.088, 0.094)], "leather", "hips")
    f.torso([(0.830, 0.134, 0.102, 0.110), (0.885, 0.126, 0.098, 0.102)], "metal", "hips")
    f.tie(ball("buckle", V((0, -0.106, 0.858 + d)), (0.040, 0.018, 0.038), "bone"), "hips")
    f.tie(ball("gem", V((0, -0.124, 0.858 + d)), (0.020, 0.010, 0.020), "warm"), "hips")
    f.tie(ball("gem", V((0, -0.118, 1.10 + d)), (0.034, 0.016, 0.034), "warm"), "chest")
    limbs(f, glove="metal", boot="leather", hand="leather", arm=1.0, sleeve="leather")
    trousers(f, "second", 0.95)
    skirt(f, [("front", (0, -0.108), 0.080, 0.46, "cloth", 0, "point"), ("right", (-0.128, -0.02), 0.090, 0.36, "second", 1, "split"), ("left", (0.128, -0.02), 0.090, 0.36, "second", 1, "split")], 0.86)
    # A cloak in four strips behind, and a collar of dark feathers.
    for i, x in enumerate((-0.17, -0.06, 0.06, 0.17)):
        c = f.chain(f"cloak{i}", "chest", [V((x * (1 + 0.5 * q), 0.115 + 0.34 * q, 1.17 + d - 0.86 * q)) for q in (0, 0.2, 0.4, 0.6, 0.8, 1)], stiff=0.16, weight=0.60, wind=1.3, flutter=1.8 + 0.3 * i)
        f.cloth(c, "cloth" if i % 2 else "second", (0.085, 0.100, 0.115, 0.110), 0.012, "split", outward=(0, 1, 0.3))
    for row, (r, n, zed) in enumerate(((0.15, 13, 1.235), (0.19, 15, 1.195))):
        for i in range(n):
            a = i / n * math.tau
            out = V((math.cos(a), math.sin(a) * 0.78, 0))
            if out.y < -0.62 and abs(out.x) < 0.45:
                continue
            p = V((out.x * r, out.y * r, zed + d))
            f.lock([p, p + out * 0.075 + V((0, 0, 0.028)), p + out * 0.135 + V((0, 0, -0.050))], 0.050, out + V((0, 0, 1)), "fur", "chest", thick=0.3, count=10, root=0.8)

    # ---------- Head ----------
    def paint(decal, k):
        if enemy:
            # Jagged for them, smooth for you.
            for n in range(3):
                decal(lambda u: (k * (0.030 + 0.016 * n + 0.004 * u), -0.058 - 0.004 * n), lambda u: (k * (0.030 + 0.016 * n), -0.086 + 0.004 * n), [-1, -0.5, 0, 0.5, 1], 0.0016, "paint")
        else:
            decal(lambda u: (k * (0.050 + u * 0.026), -0.062 - 0.008 * (1 - u * u)), lambda u: (k * (0.050 + u * 0.026), -0.070 - 0.010 * (1 - u * u)), [i / 4 - 1 for i in range(9)], 0.0016, "paint")
    f.face(eye=1.0, brow=0.42, stern=1.5, lashes=True, marks=paint)
    f.cap(grow=0.011)
    f.bangs(((-1.25, -1.34, -0.110, 0.028, 0.010), (-0.95, -1.15, -0.070, 0.030, 0.014), (-0.60, -0.92, -0.022, 0.030, 0.018), (-0.26, -0.58, 0.006, 0.028, 0.022), (0.08, -0.12, -0.030, 0.022, 0.026), (0.40, 0.58, 0.006, 0.028, 0.020), (0.72, 0.98, -0.030, 0.030, 0.016), (1.15, 1.32, -0.105, 0.028, 0.010)))
    side_locks(f, 0.30, 0.030)
    for i in range(7):
        a = math.pi + (i - 3) * 0.38
        top = f.H(on_head(a, 0.040, 0.006))
        out = V((math.sin(a), -math.cos(a), 0))
        c = f.chain(f"hair{i}", "head", [top + out * 0.07 * math.sin(q * 2.2) + V((0, 0.22 * q, -0.60 * q)) for q in (0, 0.2, 0.4, 0.6, 0.8, 1)], stiff=0.09, weight=0.35, wind=1.6, flutter=2.0 + 0.3 * i)
        f.lock(c.rest, 0.070, out, "mane", c, full=0.4, count=26, root=0.8)
    # The skull of a stag as a crown.
    S = lambda v: f.H(V((0, -0.004, 0.130)) + Matrix.Rotation(0.12, 3, "X") @ (V(v) * 1.05))
    bone_skull(f, [(-0.125, 0.045, 0.030, 0.026), (-0.06, 0.094, 0.054, 0.030), (0.01, 0.098, 0.058, 0.032), (0.07, 0.072, 0.046, 0.030), (0.12, 0.048, 0.034, 0.028), (0.18, 0.038, 0.026, 0.024), (0.205, 0.022, 0.014, 0.014)], S, [((0.072, -0.052, 0.026), (0.036, 0.042, 0.030), "hollow"), ((0.082, -0.066, 0.024), (0.016, 0.019, 0.015), "warm")])
    n = 0
    for k in (-1, 1):
        beam = [S((k * x, y, z)) for x, y, z in ((0.060, 0.02, 0.040), (0.150, 0.05, 0.130), (0.245, 0.04, 0.240), (0.260, 0.00, 0.365), (0.215, -0.03, 0.450))]
        horn(f, beam, [0.036, 0.031, 0.027, 0.021, 0.006])
        for a, way, long in ((1, (0.10, -0.12, 0.10), 1.0), (2, (0.16, -0.04, 0.07), 1.0), (3, (-0.10, -0.05, 0.09), 0.9)):
            p = beam[a]
            q = p + V((k * way[0], way[1], way[2])) * long * 1.3
            horn(f, [p, p.lerp(q, 0.55) + V((0, 0, -0.012)), q], [0.024, 0.017, 0.002])
        for tip in (beam[-1], beam[2] + V((k * 0.21, -0.05, 0.10))):
            look = FOUR[n]
            f.tie(ball("orb", tip + V((0, 0, 0.022)), (0.062,) * 3, look), "head")
            f.tie(ball("orb", tip + V((0.010, -0.054, 0.036)), (0.024,) * 3, "hot"), "head")
            n += 1

    # ---------- A great blade on a long shaft ----------
    place = f.tool_place("R")
    f.tie(tube("shaft", [place @ V((-0.66, 0, 0)), place @ V((0.55, 0, 0))], [0.023, 0.023], "leather", 12, 10), "toolR")
    for x in (-0.60, 0.20, 0.46):
        f.tie(tube("collar", [place @ V((x, 0, 0)), place @ V((x + 0.06, 0, 0))], [0.032, 0.032], "metal", 5, 12), "toolR")
    top = [(0.50, 0.030), (0.66, 0.110), (0.86, 0.150), (1.06, 0.110), (1.24, 0.0)]
    low = [(1.22, -0.020), (1.02, -0.040), (0.90, -0.115), (0.72, -0.190), (0.60, -0.250), (0.62, -0.120), (0.50, -0.040)]
    edge = [(p.x, p.z) for p in curve([(x, 0, z) for x, z in top], 14)]
    f.plate("blade", edge + [(p.x, p.z) for p in curve([(x, 0, z) for x, z in low], 18)], 0.014, "blade", place, "toolR")
    inner = [(p.x, p.z) for p in curve([(0.54, 0, 0.010), (0.70, 0, 0.060), (0.87, 0, 0.092), (1.04, 0, 0.066), (1.20, 0, -0.004)], 14)]
    f.plate("edge", edge + inner[::-1], 0.017, "warm", place, "toolR")
    f.tie(ball("eye", place @ V((0.70, 0, -0.040)), (0.034, 0.030, 0.034), "deep"), "toolR")
    far, near = place @ V((1.20, 0, 0.02)), place @ V((0.40, 0, -0.02))
    # All four elements follow the blade.
    for n, look in enumerate(FOUR):
        slash(f, "R", near.lerp(far, 0.25 * n), near.lerp(far, 0.25 * n + 0.32), look, 0.0, 0.15 - 0.01 * n, 0.55 + 0.005 * n)
    slash(f, "R", near.lerp(far, 0.93), far, "hot", 0.0, 0.10, 0.54)

    stand = {**REST, "up": -0.050, "yaw": -0.45, "lean": 0.06, "headyaw": -0.45, "handR": (0.30, 0.78, -0.30), "toolR": (1.22, 0.0, 0.0), "elbowR": (1.0, -0.8, 0.0), "handL": (0.60, 0.30, -0.66), "elbowL": (1.0, -0.6, 0.0), "footR": (0.13, -0.18, 0.0), "footL": (0.12, 0.16, 0.0)}
    ready = {"forward": -0.12, "up": -0.03, "yaw": -0.85, "lean": -0.20, "headyaw": -0.45, "handR": (0.35, -0.30, 0.86), "toolR": (2.35, -0.20, 0.0), "elbowR": (1.0, 0.1, 0.5), "handL": (0.10, 0.92, 0.10), "footL": (0.12, 0.22, 0.06), "glow": 1.0}
    held = {**ready, "forward": -0.16, "yaw": -0.95, "lean": -0.26, "toolR": (2.50, -0.20, 0.0)}
    hit = {"forward": 0.30, "up": -0.19, "yaw": 0.45, "lean": 0.48, "headyaw": -0.35, "handR": (0.05, 0.95, -0.25), "toolR": (-0.18, 0.05, 0.0), "elbowR": (1.0, 0.0, 0.2), "handL": (0.80, -0.50, 0.05), "footL": (0.12, 0.50, 0.0), "footR": (0.13, -0.36, 0.0), "toeR": (0.7, 0.4), "trail": 1.0}
    after = {**hit, "forward": 0.33, "yaw": 0.70, "lean": 0.56, "handR": (-0.10, 0.85, -0.50), "toolR": (-0.62, -0.10, 0.0), "trail": 0.7}
    rest = {**after, "forward": 0.26, "lean": 0.40, "toolR": (-0.55, -0.05, 0.0), "trail": 0.0}
    f.moves = {
        "idle": (24, 2.0, True, lambda t: breathe(stand, t, deep=1.1, sway=1.2)),
        "walk": (16, 1.0, True, lambda t: stride(stand, t, step=0.29, lift=0.13, lean=0.08, arms=("hold", "free"), low=0.01)),
        "attack": (20, 0.9, False, lambda t: keyed(stand, [(0.22, "out", ready), (0.36, "smooth", held), (0.46, "in", hit), (0.55, "out", after), (0.72, "smooth", rest)], t)),
    }
    f.blow, f.step, f.scale = 9, 0.29, 66
    f.view = (5.4, 3.7, -0.45, 0.10)
    f.colours = {**COLOURS, **TRIBES[folder]}
    return f
