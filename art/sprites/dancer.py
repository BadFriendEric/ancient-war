"""The Ember Dancer: quick, close, with a huge curved blade and a wolf's skull in her burning hair."""
from body import *
from gear import *
from moves import REST, breathe, drift, keyed, stride

COLOURS = {
    "skin": "#e8a878", "face": "#edb084", "hair": "#c8202e", "hair tip": "#ff9a3c", "cloth": "#c4283a", "second": "#8a1c40", "light": "#f7e9d8", "leather": "#4a2c44", "metal": "#e9b45a", "blade": "#efe6ee", "bone": "#fbf0de",
    "fur": "#4a2c3c", "hot": "#fff3b0", "warm": "#ffa02e", "deep": "#f0441c", "paint": "#d8322f", "iris": "#ffa526",
}


def wolf(fig, scale, spot, tilt, bone="head", jaw=True):
    """A wolf's skull. Its nose points to -y and its eyes look up."""
    S = lambda v: fig.H(spot + tilt @ (V(v) * scale))
    skull = [(-0.150, 0.050, 0.028, -0.022), (-0.11, 0.098, 0.050, -0.026), (-0.05, 0.116, 0.058, -0.026), (0.01, 0.108, 0.052, -0.024), (0.055, 0.080, 0.040, -0.024), (0.10, 0.056, 0.031, -0.022), (0.17, 0.045, 0.026, -0.020), (0.225, 0.037, 0.023, -0.018), (0.254, 0.016, 0.010, -0.012)]
    rings = []
    for i in range(26):
        y = lerp(-0.150, 0.254, i / 25)
        w, up, down = table(skull, y)
        ring = []
        for j in range(20):
            c, s = math.cos(j / 20 * math.tau), math.sin(j / 20 * math.tau)
            c, s = (math.copysign(abs(x) ** (2 / 2.6), x) for x in (c, s))
            ring.append(S((w * c, -y, up * s if s > 0 else -down * s)))
        rings.append(ring)
    bone_ob = loft("skull", rings, "bone")
    tree = surface(bone_ob)
    fig.tie(bone_ob, bone)
    up = tilt @ V((0, 0, 1))

    def patch(shape, look, lift, k):
        cx, cy = (sum(p[n] for p in shape) / len(shape) for n in (0, 1))
        edge = [V((*a, 0)).lerp(V((*b, 0)), i / 4) for a, b in zip(shape, shape[1:] + shape[:1]) for i in range(4)]
        verts, faces, n = [], [], len(edge)
        ray = (tilt @ V((0.6 * k * (1 if cx else 0), 0, 1))).normalized()
        for q in (0.0, 0.5, 1.0):
            for p in edge:
                at = S((k * lerp(cx, p.x, q), lerp(cy, p.y, q), 0.04))
                verts.append((tree.ray_cast(at + ray * 0.3, -ray)[0] or at) + ray * lift)
        for r in range(2):
            faces += [(r * n + i, r * n + (i + 1) % n, (r + 1) * n + (i + 1) % n, (r + 1) * n + i) for i in range(n)]
        fig.tie(link("patch", verts, faces, look), bone)
    patch(((-0.014, 0.09), (0.014, 0.09), (0.030, -0.02), (0.0, -0.100), (-0.030, -0.02)), "paint", 0.002, 1)
    for k in (-1, 1):
        patch(((0.026, -0.076), (0.066, -0.058), (0.110, -0.006), (0.100, 0.030), (0.064, 0.010), (0.040, -0.022)), "hollow", 0.003, k)
        patch(((0.046, -0.050), (0.074, -0.038), (0.096, -0.006), (0.076, -0.004)), "warm", 0.006, k)
        for y, x, long in ((-0.216, 0.030, 0.075), (-0.160, 0.042, 0.040), (-0.105, 0.050, 0.034)) if jaw else ():
            fig.tie(tube("tooth", [S((k * x, y, -0.008)), S((k * x, y - 0.002, -0.008 - long * 0.55)), S((k * x * 0.94, y + long * 0.12, -0.008 - long))], [r * scale for r in (0.014, 0.011, 0.001)], "bone", 7, 7), bone)
        out = tilt @ V((0, -1, 0.2))
        ear = lambda r: [(w * scale * 1.25 * fig.big, d * scale * fig.big) for w, d in r]
        fig.tie(tube("wolf ear", [S((k * 0.070, 0.085, 0.030)), S((k * 0.096, 0.105, 0.120)), S((k * 0.118, 0.150, 0.225))], ear(((0.046, 0.018), (0.038, 0.015), (0.001, 0.001))), "fur", 12, 10, out=out), bone)
        fig.tie(tube("wolf ear", [S((k * 0.071, 0.068, 0.046)), S((k * 0.096, 0.086, 0.115)), S((k * 0.114, 0.132, 0.195))], ear(((0.026, 0.008), (0.022, 0.007), (0.001, 0.001))), "cloth", 12, 10, out=out), bone)
    return S


def build(level=1):
    f = Figure(seed=11)
    b = f.build
    burning = level >= 2
    spirit = level == 3
    skin = "skin"
    # ---------- Body ----------
    f.torso([(0.88, 0.078, 0.060, 0.062), (0.97, 0.092, 0.070, 0.070), (1.05, 0.108, 0.088, 0.078), (1.12, 0.104, 0.072, 0.070), (1.165, 0.060, 0.045, 0.050), (1.23, 0.034, 0.034, 0.036)], skin)
    f.torso([(0.985, 0.103, 0.083, 0.082), (1.03, 0.114, 0.098, 0.088), (1.075, 0.116, 0.100, 0.088), (1.115, 0.110, 0.086, 0.083)], "cloth", "waist", "chest")
    f.torso([(1.098, 0.119, 0.099, 0.090), (1.118, 0.117, 0.094, 0.090)], "metal", "chest")
    f.torso([(0.850, 0.094, 0.074, 0.078), (0.90, 0.086, 0.068, 0.070), (0.945, 0.090, 0.070, 0.072)], "light", "hips", "waist", puff=0.012)
    f.torso([(0.690, 0.095, 0.075, 0.085), (0.74, 0.112, 0.082, 0.095), (0.80, 0.112, 0.080, 0.092), (0.862, 0.098, 0.076, 0.080)], "leather", "hips")
    f.torso([(0.815, 0.121, 0.092, 0.102), (0.852, 0.113, 0.090, 0.096)], "metal", "hips")
    f.tie(ball("buckle", V((0, -0.098, 0.832 + f.drop)), (0.030, 0.014, 0.028), "warm"), "hips")
    f.torso([(1.180, 0.040, 0.039, 0.042), (1.212, 0.039, 0.038, 0.041)], "leather", "chest")
    for s, k in SIDES.items():
        f.limb(f"arm{s}", f"fore{s}", [0.040, 0.036, 0.031, 0.031, 0.024], skin)
        f.tie(ball("shoulder", f.joint(f"arm{s}"), (0.044, 0.043, 0.043), skin), f"arm{s}", "chest")
        f.limb(f"arm{s}", f"fore{s}", [0.040, 0.041, 0.036, 0.037], "cloth", 1.18, 1.98)
        f.ring(f"arm{s}", f"fore{s}", 1.20, 0.043, 0.035, "metal")
        f.ring(f"arm{s}", f"fore{s}", 1.94, 0.039, 0.030, "metal")
        f.ring(f"arm{s}", f"fore{s}", 0.55, 0.041, 0.035, "metal")
        f.hand(s, "leather")
        f.limb(f"leg{s}", f"shin{s}", [0.074, 0.070, 0.054, 0.044, 0.036, 0.028], skin)
        f.limb(f"leg{s}", f"shin{s}", [0.052, 0.054, 0.048, 0.037, 0.038], "leather", 1.02, 2.0)
        f.ring(f"leg{s}", f"shin{s}", 1.06, 0.058, 0.04, "metal")
        f.ring(f"leg{s}", f"shin{s}", 1.86, 0.043, 0.03, "metal")
        knee = f.joint(f"shin{s}")
        f.tie(tube("guard", [knee + V((0, -0.030, 0.052)), knee + V((0, -0.060, 0.0)), knee + V((0, -0.044, -0.070))], [(0.008, 0.006), (0.036, 0.018), (0.006, 0.006)], "bone", 12, 10, out=V((0, -1, 0))), f"shin{s}")
        f.foot(s, "leather", "metal")
    # A mantle of fur over the right shoulder.
    at = f.joint("armR")
    for row, (r, n, drop) in enumerate(((0.020, 6, 0.0), (0.044, 8, -0.020))):
        for i in range(n):
            a = lerp(-1.9, 1.9, i / (n - 1))
            out = V((-math.cos(a), -math.sin(a), 0))
            p = at + V((0, 0, 0.045 + drop)) + out * r
            f.tie(tube("fur", [p, p + out * 0.034 - V((0, 0, 0.012)), p + out * 0.046 - V((0, 0, 0.085))], [(0.022, 0.013), (0.026, 0.014), (0.001, 0.001)], "fur", 9, 8, out=out + V((0, 0, 0.5))), "armR", "chest")

    # ---------- Skirt and tails ----------
    z = 0.825 + f.drop
    panels = {"front": ((0, -0.098), 0.056, 0.27, "second", 0), "right": ((-0.112, -0.028), 0.075, 0.20, "cloth", 1), "left": ((0.112, -0.028), 0.075, 0.20, "cloth", 1), "back": ((0, 0.108), 0.085, 0.24, "cloth", 1)}
    for name, ((x, y), wide, long, look, spread) in panels.items():
        out = V((x, y, 0)).normalized()
        c = f.chain(name, "hips", [V((x, y, z)) + out * 0.10 * q * (0.6 + spread * 0.5) - V((0, 0, long * q)) for q in (0, 0.34, 0.67, 1)], stiff=0.30, wind=0.6)
        f.cloth(c, look, (wide * 0.8, wide, wide * 1.05), 0.014, "point" if name == "front" else "split", outward=out)
        trim = f.cloth(c, "metal", (wide * 0.16, wide * 0.16, wide * 0.18), 0, "point", thick=0.020, outward=out) if name == "front" else None
    for k in (-1, 1):
        c = f.chain(f"tail{k}", "hips", [V((k * (0.060 + 0.05 * q), 0.110 + 0.34 * q, z - 0.44 * q)) for q in (0, 0.25, 0.5, 0.75, 1)], stiff=0.07, wind=1.2, flutter=2.5)
        f.cloth(c, "second", (0.042, 0.062, 0.070, 0.058), 0.010, "point", outward=(0, 1, 0.2))

    # ---------- Head ----------
    f.face(eye=1.12, marks=lambda decal, k: decal(lambda u: (k * (0.056 + u * 0.017), -0.066 + 0.006 * u + 0.004 * (1 - u * u)), lambda u: (k * (0.056 + u * 0.017), -0.066 + 0.006 * u - 0.004 * (1 - u * u)), [i / 4 - 1 for i in range(9)], 0.0016, "paint"))
    f.cap()
    f.bangs(((-1.25, -1.32, -0.090, 0.028, 0.010), (-0.92, -1.10, -0.058, 0.030, 0.013), (-0.55, -0.78, -0.002, 0.030, 0.016), (-0.18, -0.40, 0.008, 0.030, 0.020), (0.16, 0.00, -0.040, 0.025, 0.024), (0.46, 0.52, 0.012, 0.028, 0.018), (0.80, 0.95, -0.010, 0.030, 0.015), (1.18, 1.30, -0.085, 0.028, 0.010)))
    for k in (-1, 1):
        a = k * 1.40
        c = f.chain(f"side{k}", "head", [f.H(on_head(a, 0.01, 0.012)), f.H(on_head(a, -0.075, 0.012)), f.H(on_head(a, -0.075, 0.010) + V((k * 0.004, -0.004, -0.085))), f.H(on_head(a, -0.075, 0.008) + V((-k * 0.010, -0.010, -0.170)))], stiff=0.22, wind=0.6)
        f.lock(c.rest, 0.024, V((k, -0.5, 0)), "hair", c, full=0.35, root=0.8)
    root = V((0, 0.112, 0.105))
    for i in range(12):
        a = lerp(-0.55, math.pi + 0.55, i / 11)
        c, s = math.cos(a), math.sin(a)
        f.lock([f.H(v) for v in (V((c * 0.094, -0.030 + 0.02 * s, 0.050 + s * 0.094)), V((c * 0.112, 0.036, 0.046 + s * 0.114)), V((c * 0.074, 0.092, 0.076 + s * 0.076)), root + V((c * 0.014, 0.004, s * 0.014)))], 0.036, V((c, 0.1, s + 0.05)), full=0.55)
    f.tie(tube("tie", [f.H(root + V((0, -0.002, 0))), f.H(root + V((0, 0.026, 0.010)))], [0.044, 0.040], "metal", 5, 14), "head")
    # The ponytail: five heavy strands, each with its own swing.
    long = (0.62, 0.70, 0.78)[level - 1]
    for i, (x, zed, size, share) in enumerate(((0, 0.0, 0.088, 1.0), (-0.07, 0.05, 0.066, 0.84), (0.07, 0.03, 0.066, 0.90), (-0.03, -0.07, 0.056, 0.70), (0.04, 0.09, 0.052, 0.62))):
        top = f.H(root + V((0, 0.022, 0.008)))
        pts = [top]
        for n in range(1, 7):
            q = n / 6
            pts.append(top + V((x * (0.4 + q), 0.14 + 0.24 * q + zed * 0.4, 0.095 * math.sin(q * 2.6) + zed * (1 - q) - long * share * q**1.35)))
        c = f.chain(f"tail.{i}", "head", pts, stiff=0.10 + 0.012 * i, weight=0.26, wind=1.9, flutter=2.4 + i * 0.4)
        f.lock(pts, size, V((x * 8, 0.5, 1)), "mane" if not spirit else ("deep" if i % 2 else "warm"), c, thick=0.55, full=0.42, count=30, root=0.5)
    d = V((-0.72, -0.34, 0.60)).normalized()
    up = V((0.20, 0.30, 1))
    up = (up - d * up.dot(d)).normalized()
    wolf(f, 0.62, V((0, 0.026, 0.062)) + d * 0.122, Matrix((up.cross(d), up, d)).transposed())

    # ---------- The blade ----------
    place = f.tool_place("R")
    f.tie(tube("grip", [place @ V((-0.075, 0, 0)), place @ V((0.075, 0, 0))], [0.014, 0.015], "leather", 6, 10), "toolR")
    f.tie(ball("pommel", place @ V((-0.085, 0, 0)), (0.022,) * 3, "metal"), "toolR")
    f.plate("guard", [(0.070, -0.055), (0.098, -0.066), (0.112, 0.0), (0.100, 0.052), (0.070, 0.044)], 0.017, "metal", place, "toolR", 0.15)
    grow = (1.0, 1.10, 1.22)[level - 1]
    top = [(0.10, 0.036), (0.24, 0.040), (0.42, 0.074), (0.60, 0.150), (0.82, 0.320)]
    low = [(0.80, 0.290), (0.70, 0.040), (0.50, -0.088), (0.28, -0.098), (0.10, -0.050)]
    outline = [(p.x * grow, p.z) for p in curve([(x, 0, z) for x, z in top], 14)] + [(p.x * grow, p.z) for p in curve([(x, 0, z) for x, z in low], 14)]
    f.plate("blade", outline, 0.010, "blade", place, "toolR", 0.0)
    inner = [(p.x * grow, p.z) for p in curve([(0.12, 0, 0.014), (0.28, 0, 0.006), (0.46, 0, 0.026), (0.64, 0, 0.104), (0.81, 0, 0.302)], 14)]
    f.plate("edge", outline[:14] + inner[::-1], 0.013, "warm" if burning else "paint", place, "toolR", 0.0)
    blade_end, blade_start = place @ V((0.80 * grow, 0, 0.29)), place @ V((0.30 * grow, 0, -0.03))
    slash(f, "R", blade_start, blade_end, "deep", 0.0, 0.16, 0.05)
    slash(f, "R", blade_start.lerp(blade_end, 0.35), blade_end, "warm", 0.0, 0.12, 0.04)
    slash(f, "R", blade_start.lerp(blade_end, 0.72), blade_end, "hot", 0.0, 0.10, 0.03)

    # ---------- Fire ----------
    palm = f.joint("handL", 1) + V((0, 0, -0.02))
    f.flame("handL", palm, 0.24 * (1 + 0.25 * (level - 1)), 0.070 * (1 + 0.2 * (level - 1)), 0.0, near=0.05, power=lambda now: 1 + 0.6 * now.pose["glow"])
    f.flame("handL", palm + V((0, 0, 0.02)), 0.14, 0.040, 0.45, lean=(-0.5, 0), looks=("deep", "warm"), near=0.03)
    if burning:
        for i, (q, z) in enumerate(((0.26, 0.02), (0.42, 0.04), (0.58, 0.10))):
            f.flame("toolR", place @ V((q * grow, 0, z)), 0.16 + 0.05 * level, 0.048 + 0.008 * level, i * 0.37, lean=(-0.55, 0), near=-0.05, looks=("deep", "warm"), power=lambda now: 1 - 0.5 * now.pose["trail"])
        crown = [(-0.06, 0.10, 0.10), (0.0, 0.12, 0.14), (0.05, 0.13, 0.08)] + ([(-0.03, 0.05, 0.15), (0.03, 0.02, 0.15)] if spirit else [])
        for i, p in enumerate(crown):
            f.flame("head", f.H(p), 0.26 + 0.09 * level, 0.075 + 0.012 * level, i * 0.29, lean=(-0.65, 0), near=-0.10 - 0.01 * i)
    if spirit:
        halo(f)
        f.spirit = True
    f.level = level
    stand = {**REST, "up": -0.055, "yaw": -0.30, "lean": 0.10, "headyaw": -0.52, "handR": (0.55, -0.42, -0.62), "toolR": (3.05, -0.65, 0.0), "elbowR": (1.0, -0.6, 0.2), "handL": (0.45, 0.62, -0.28), "elbowL": (0.8, -0.6, -0.8), "footR": (0.10, -0.15, 0.0), "footL": (0.09, 0.15, 0.0)}
    if spirit:
        stand |= {"up": 0.10, "footR": (0.06, -0.12, 0.10), "footL": (0.05, 0.05, 0.16), "toeR": (0.7, 0.2), "toeL": (0.5, 0.1)}
    ready = {"forward": -0.10, "up": -0.12 + (0.14 if spirit else 0), "yaw": -0.95, "lean": -0.02, "headyaw": -0.50, "handR": (0.35, -0.55, 0.42), "toolR": (2.35, -0.30, 0.0), "elbowR": (1.0, -0.4, 0.6), "handL": (0.2, 0.90, -0.05), "footL": (0.08, 0.10, 0.03 + (0.12 if spirit else 0)), "glow": 0.6}
    held = {**ready, "forward": -0.13, "yaw": -1.05, "handR": (0.35, -0.60, 0.50), "toolR": (2.20, -0.20, 0.0), "glow": 1.0}
    hit = {"forward": 0.26, "up": -0.17 + (0.16 if spirit else 0), "yaw": 0.55, "lean": 0.42, "headyaw": -0.45, "handR": (0.05, 0.92, -0.18), "toolR": (-0.30, 0.05, 0.0), "elbowR": (1.0, 0.0, 0.3), "handL": (0.75, -0.50, -0.25), "footL": (0.09, 0.42, 0.0 + (0.12 if spirit else 0)), "footR": (0.10, -0.30, 0.0 + (0.12 if spirit else 0)), "toeR": (0.7, 0.4), "trail": 1.0}
    after = {**hit, "forward": 0.28, "yaw": 0.95, "handR": (-0.55, 0.62, -0.45), "toolR": (-1.10, -0.35, 0.0), "trail": 0.75}
    rest = {**after, "forward": 0.22, "yaw": 0.80, "lean": 0.30, "handR": (-0.45, 0.55, -0.55), "toolR": (-1.45, -0.45, 0.0), "trail": 0.0}
    f.moves = {
        "idle": (24, 2.0, True, lambda t: breathe(stand, t, sway=1.4)),
        "walk": (16, 0.8, True, (lambda t: drift(stand, t)) if spirit else (lambda t: stride(stand, t, step=0.23, lift=0.13, lean=0.20, arms=("hold", "free"), low=0.03))),
        "attack": (20, 1.1, False, lambda t: keyed(stand, [(0.22, "out", ready), (0.36, "smooth", held), (0.46, "in", hit), (0.54, "out", after), (0.72, "smooth", rest)], t, {"toolR": (3.05 - math.tau, -0.65, 0.0)})),
    }
    f.blow, f.step = 9, 0.23
    f.scale = (64, 72, 80)[level - 1]
    if spirit:
        f.view = (5.2, 4.0, -0.75, 0.10)
    f.colours = COLOURS if not spirit else {**COLOURS, "skin": "#6e2c40", "face": "#96404a", "hair": "#e23a1c", "hair tip": "#ffd257", "leather": "#24121e", "light": "#7a2430"}
    return f


def halo(f):
    """A turning wheel of fire behind her."""
    middle = V((-0.05, 0.55, 0.98))
    for n, (look, r, wide) in enumerate((("deep", 0.70, 0.080), ("warm", 0.70, 0.046), ("hot", 0.70, 0.016))):
        for part in range(3):
            def shape(now, r=r, wide=wide, part=part, n=n):
                root = now.at("hips", f.joint("hips")) + V((0, 0, 0))
                centre = V((root.x - 0.04, middle.y - 0.01 * n, root.z + 0.22))
                a0 = part / 3 * math.tau + now.loop * math.tau / 3
                line = []
                for i in range(60):
                    q = i / 59
                    a = a0 + q * math.tau / 3 * 0.97
                    rr = r * (1 + 0.012 * math.sin(a * 9 + now.loop * math.tau * 2))
                    line.append((centre + V((math.cos(a) * rr, 0, math.sin(a) * rr)), wide * (0.35 + 0.65 * math.sin(math.pi * q) ** 0.6)))
                return line
            f.ribbon(look, shape, 60)
    for i in range(12):
        def spike(now, i=i):
            root = now.at("hips", f.joint("hips"))
            a = (i / 12) * math.tau + now.loop * math.tau / 3
            centre = V((root.x - 0.04, middle.y + 0.02, root.z + 0.22))
            d, t = V((math.cos(a), 0, math.sin(a))), V((-math.sin(a), 0, math.cos(a)))
            tall = 0.22 * (1 + 0.25 * math.sin(math.tau * (now.loop * 2 + i * 0.37)))
            return [(centre + d * (0.67 + tall * q) - t * 0.11 * q * q, 0.085 * (1 - q) ** 0.8 + 0.0004) for q in (k / LAST for k in range(ROWS))]
        f.ribbon("deep", spike)
