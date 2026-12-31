"""The Stormcaller: she rides a thundercloud, and her staff calls the lightning."""
from body import *
from gear import *
from moves import REST, breathe, drift, keyed
from slinger import feather

COLOURS = {
    "skin": "#c98a66", "face": "#d6966f", "hair": "#cdd4ee", "hair tip": "#ffb347", "cloth": "#4b3f8c", "second": "#e8762c", "light": "#e9ecfa", "leather": "#2a2a52", "metal": "#e6b65c", "blade": "#fff3cf", "bone": "#fbf1df",
    "cloud": "#565c8c", "hot": "#fff8d8", "warm": "#ffb63a", "deep": "#ff7a1c", "paint": "#ff8a2c", "iris": "#ffb432", "brow": "#6a6a9a",
}


def bolt(now, a, b, seed, wide, looks_wide=1.0):
    """A jagged line. It jumps to a new shape a few times in each movement."""
    beat = int(now.loop * 8)
    rng = random.Random(seed * 77 + beat)
    corners = [a] + [a.lerp(b, k / 5) + V((rng.uniform(-1, 1), 0, rng.uniform(-1, 1))) * (b - a).length * 0.13 for k in range(1, 5)] + [b]
    line = []
    for i in range(ROWS):
        q = i / LAST * 5
        k = min(4, int(q))
        line.append((corners[k].lerp(corners[k + 1], q - k), wide * (1 - 0.6 * i / LAST)))
    return line


def build(level=1):
    f = Figure(seed=21, bulk=1.12)
    d = f.drop
    f.torso([(0.86, 0.088, 0.066, 0.068), (0.95, 0.088, 0.068, 0.068), (1.05, 0.108, 0.088, 0.078), (1.12, 0.104, 0.072, 0.070), (1.165, 0.060, 0.045, 0.050), (1.23, 0.036, 0.036, 0.038)], "skin")
    f.torso([(0.85, 0.098, 0.076, 0.080), (0.95, 0.098, 0.076, 0.076), (1.05, 0.118, 0.100, 0.088), (1.11, 0.114, 0.086, 0.082)], "cloth")
    f.torso([(1.095, 0.122, 0.098, 0.090), (1.130, 0.112, 0.082, 0.082)], "light", "chest")
    f.torso([(0.69, 0.095, 0.075, 0.085), (0.75, 0.112, 0.082, 0.095), (0.862, 0.100, 0.078, 0.082)], "leather", "hips")
    f.torso([(0.825, 0.120, 0.092, 0.100), (0.866, 0.112, 0.088, 0.094)], "second", "hips")
    f.torso([(1.175, 0.044, 0.042, 0.046), (1.215, 0.042, 0.041, 0.044)], "second", "chest")
    limbs(f, glove="cloth", boot="leather", hand="skin", arm=0.95)
    skirt(f, [("front", (0, -0.098), 0.070, 0.40, "light", 0, "point"), ("right", (-0.114, -0.02), 0.090, 0.42, "cloth", 1.2, "split"), ("left", (0.114, -0.02), 0.090, 0.42, "cloth", 1.2, "split"), ("back", (0, 0.10), 0.120, 0.46, "cloth", 1.4, "split")], 0.84)
    for k in (-1, 1):
        streamer(f, f"sash{k}", "chest", (k * 0.09, 0.07, 1.13 + d), (k * 0.10, 0.60, 0.06), (0.050, 0.066, 0.074, 0.050), "second" if k < 0 else "light", weight=0.16, wind=2.2, flutter=3.0, tail="split")
    # ---------- Head ----------
    f.face(eye=1.06, brow=0.36, stern=1.1, marks=lambda decal, k: decal(lambda u: (k * (0.048 + u * 0.007), -0.058 - 0.008 * (1 + u)), lambda u: (k * (0.048 + u * 0.002), -0.066 - 0.012 * (1 + u)), [-1, -0.5, 0, 0.5, 1], 0.0016, "paint"))
    f.cap(grow=0.012)
    f.bangs(((-1.25, -1.34, -0.100, 0.028, 0.010), (-0.92, -1.10, -0.060, 0.030, 0.014), (-0.55, -0.80, -0.006, 0.030, 0.018), (-0.18, -0.42, 0.006, 0.030, 0.022), (0.16, 0.02, -0.036, 0.024, 0.026), (0.46, 0.55, 0.010, 0.028, 0.019), (0.80, 0.98, -0.020, 0.030, 0.015), (1.18, 1.30, -0.095, 0.028, 0.010)))
    side_locks(f, 0.26, 0.028)
    # Wild hair that floats as if charged.
    for i in range(11):
        a = math.pi + (i - 5) * 0.30
        zed = 0.085 - 0.030 * (i % 3)
        top = f.H(on_head(a, zed, 0.0))
        out = V((math.sin(a), -math.cos(a), 0))
        rise = (0.16, 0.05, -0.10)[i % 3]
        c = f.chain(f"hair{i}", "head", [top + out * (0.10 * q + 0.05 * math.sin(q * 3)) + V((0, 0.34 * q, rise * q - 0.16 * q * q)) for q in (0, 0.25, 0.5, 0.75, 1)], stiff=0.13, weight=0.10, wind=1.3, flutter=3.0 + 0.4 * (i % 4))
        f.lock(c.rest, 0.058, out + V((0, 0, 0.4)), "mane", c, full=0.4, count=24, root=0.8)
    S = lambda v: f.H(V((0, -0.016, 0.142)) + Matrix.Rotation(-0.16, 3, "X") @ (V(v) * 0.90))
    bone_skull(f, [(-0.115, 0.030, 0.020, 0.030), (-0.07, 0.074, 0.050, 0.030), (0.0, 0.084, 0.056, 0.030), (0.06, 0.062, 0.042, 0.028), (0.10, 0.036, 0.028, 0.022), (0.18, 0.024, 0.022, 0.016), (0.28, 0.012, 0.012, 0.014), (0.32, 0.003, 0.003, 0.010)], S, [((0.066, -0.030, 0.020), (0.032, 0.044, 0.033), "hollow"), ((0.082, -0.036, 0.020), (0.016, 0.021, 0.016), "warm")])
    f.tie(tube("beak", [S((0, -0.17, 0.004)), S((0, -0.27, 0.000)), S((0, -0.335, -0.035))], [(0.030, 0.028), (0.020, 0.020), (0.002, 0.002)], "second", 12, 10), "head")
    for x, zed, long, look, tip in ((0, 0.9, 0.46, "second", "light"), (-0.05, 0.62, 0.44, "light", "second"), (0.05, 0.66, 0.44, "light", "second"), (-0.08, 0.30, 0.36, "second", "light"), (0.08, 0.34, 0.36, "second", "light")):
        feather(f, S((x, 0.080, 0.030)), (x * 2.4, 1, zed), long, 0.052, look, tip)

    # ---------- The staff: a broken ring with a storm inside ----------
    place = f.tool_place("R")
    f.tie(tube("shaft", [place @ V((-0.62, 0, 0)), place @ V((0.44, 0, 0))], [0.019, 0.020], "leather", 12, 10), "toolR")
    m = place @ V((0.62, 0, 0))
    ring = []
    for i in range(29):
        a = 0.45 + i / 28 * (math.tau - 0.9)
        r, w = 0.175, 0.026 * (0.35 + 0.65 * math.sin(math.pi * i / 28))
        ring.append([place @ V((0.62 + math.cos(a) * (r + dr), x, math.sin(a) * (r + dr))) for dr, x in ((-w, 0), (0, w * 0.8), (w * 1.5, 0), (0, -w * 0.8))])
    f.tie(loft("ring", ring, "metal"), "toolR")
    f.tie(ball("heart", m, (0.052,) * 3, "warm"), "toolR")
    f.tie(ball("heart", m + V((0, -0.02, 0)), (0.030, 0.040, 0.030), "hot"), "toolR")
    for n in range(3):
        def spark(now, n=n):
            a = math.tau * (n / 3 + int(now.loop * 8) * 0.37)
            root = now.at("toolR", m) + V((0, -0.03, 0))
            r = 0.17 * (1 + 0.8 * now.pose["glow"])
            return bolt(now, root, root + V((math.cos(a) * r, 0, math.sin(a) * r)), n + 1, 0.016 * (1 + now.pose["glow"]))
        f.ribbon("hot", spark)

    # ---------- The cloud ----------
    puffs = [(-0.44, 0.02, 0.17, 0.17), (-0.24, -0.16, 0.22, 0.20), (0.02, -0.22, 0.20, 0.23), (0.27, -0.14, 0.21, 0.21), (0.47, 0.03, 0.16, 0.17), (0.12, 0.14, 0.24, 0.26), (-0.14, 0.12, 0.26, 0.25), (-0.60, 0.10, 0.12, 0.11), (0.62, 0.10, 0.12, 0.11), (0.0, -0.10, 0.09, 0.22)]
    for i, (x, y, z, r) in enumerate(puffs):
        ob = ball("puff", V((0, 0, 0)), (r, r * 0.8, r * 0.80), "cloud")
        base = [v.co.copy() for v in ob.data.vertices]

        def drift_(now, x=x, y=y, z=z, i=i, base=base):
            float_ = V((x * 1.0 + 0.012 * math.sin(math.tau * (now.loop + i * 0.21)), y, z + 0.018 * math.sin(math.tau * (now.loop + i * 0.13)) + 0.02))
            grow = 1 + 0.03 * math.sin(math.tau * (now.loop * 1 + i * 0.37))
            return [float_ + v * grow for v in base]
        f.flows.append(Flow(ob, drift_))
    for n, (x, z, dx, dz) in enumerate(((-0.36, 0.14, 0.24, -0.14), (0.10, 0.18, 0.26, -0.10), (0.34, 0.08, -0.20, -0.16), (-0.12, 0.10, -0.16, -0.20))):
        def flicker(now, n=n, x=x, z=z, dx=dx, dz=dz):
            on = (int(now.loop * 8) + n * 3) % 4 < 2 or now.pose["glow"] > 0.6
            return bolt(now, V((x, -0.46, z + 0.08)), V((x + dx, -0.46, z + dz)), n + 9, 0.020) if on else None
        f.ribbon("warm" if n % 2 else "hot", flicker)
    # The strike itself: light gathers above the staff, and leaps ahead.
    for n, (wide, look) in enumerate(((0.115, "deep"), (0.070, "warm"), (0.032, "hot"))):
        def strike(now, wide=wide, n=n):
            power = now.pose["trail"]
            if power < 0.05:
                return None
            root = now.at("toolR", m)
            return [(p + V((0, -0.05 - 0.01 * n, 0)), w * power) for p, w in bolt(now, root, root + V((0.85, 0, 0.05)), 40, wide)]
        f.ribbon(look, strike)
    lift = 0.30
    stand = {**REST, "up": -0.02 + lift, "yaw": -0.30, "lean": 0.04, "handR": (0.30, 0.82, -0.20), "toolR": (1.30, 0.0, 0.0), "elbowR": (1.0, -0.8, -0.2), "handL": (0.62, 0.30, -0.42), "elbowL": (1.0, -0.5, -0.4), "footR": (0.10, -0.12, lift), "footL": (0.09, 0.11, lift)}
    ready = {"up": 0.02 + lift, "yaw": -0.55, "lean": -0.16, "headpitch": -0.18, "handR": (0.40, 0.10, 0.88), "toolR": (1.80, 0.0, 0.0), "handL": (0.85, 0.10, 0.45), "glow": 0.8}
    held = {**ready, "lean": -0.24, "handR": (0.38, -0.02, 0.96), "toolR": (1.95, 0.0, 0.0), "glow": 1.0}
    hit = {"forward": 0.10, "up": -0.06 + lift, "yaw": 0.40, "lean": 0.34, "headpitch": 0.0, "handR": (0.05, 0.95, 0.12), "toolR": (0.12, 0.0, 0.0), "elbowR": (1.0, 0.0, 0.2), "handL": (0.80, -0.50, -0.05), "glow": 1.0, "trail": 1.0}
    after = {**hit, "forward": 0.12, "trail": 0.5, "glow": 0.6}
    rest = {**hit, "forward": 0.06, "lean": 0.22, "handR": (0.20, 0.80, 0.0), "toolR": (0.45, 0.0, 0.0), "trail": 0.0, "glow": 0.0}
    f.moves = {
        "idle": (24, 2.0, True, lambda t: breathe(stand, t, sway=1.3)),
        "walk": (16, 1.0, True, lambda t: {**drift(stand, t, 0.14), "footR": stand["footR"], "footL": stand["footL"]}),
        "attack": (22, 1.6, False, lambda t: keyed(stand, [(0.24, "out", ready), (0.38, "smooth", held), (0.46, "in", hit), (0.56, "out", after), (0.72, "smooth", rest)], t)),
    }
    f.blow, f.step, f.scale, f.stride = 10, 0.24, 70, 60
    f.view = (4.4, 3.4, -0.45, 0.10)
    f.colours = COLOURS
    return f
