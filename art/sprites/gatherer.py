"""Gatherers: small, busy, with round ears on their hoods. They don't fight, so they wear no bone."""
from body import *
from gear import *
from moves import REST, breathe, stride

ELEMENTS = {
    "fire": {"cloth": "#d8432e", "second": "#8a2440", "light": "#ffd9a0", "hot": "#fff3b0", "warm": "#ffa02e", "deep": "#f0441c", "iris": "#ff9a26", "hair": "#7a2c22"},
    "water": {"cloth": "#2a6fd6", "second": "#1b3f8c", "light": "#d6f2ff", "hot": "#ffffff", "warm": "#7fe4ff", "deep": "#1f86f0", "iris": "#38baff", "hair": "#20305e"},
    "earth": {"cloth": "#6a9c34", "second": "#6a4526", "light": "#ecdcb0", "hot": "#fbffd0", "warm": "#c6f542", "deep": "#6fb81e", "iris": "#98d62a", "hair": "#4a3020"},
    "air": {"cloth": "#a9d9d6", "second": "#2f8f96", "light": "#ffffff", "hot": "#ffffff", "warm": "#a6fff0", "deep": "#35c9c4", "iris": "#34d2d6", "hair": "#8fb4b8"},
}
COMMON = {"skin": "#e0a67e", "face": "#eab48c", "leather": "#5a3a34", "metal": "#e6b65c", "blade": "#eef2f6", "wood": "#9a6a42", "brow": "#5a3428", "fur": "#c89a68"}


def build(folder="gatherer", level=1):
    element = folder.replace("-gatherer", "") if folder != "gatherer" else "earth"
    f = Figure(seed=13, big=1.95, bulk=1.30, hip=0.40, chest=0.62, neck=0.74, head=0.765, shoulder=0.120, hips=0.066, arm=(0.150, 0.145), leg=(0.165, 0.160), ankle=0.065)
    T = lambda rows, look, *bones, **k: f.torso([(z - f.drop, w, a, b) for z, w, a, b in rows], look, *bones, **k)
    T([(0.36, 0.105, 0.088, 0.094), (0.46, 0.124, 0.104, 0.106), (0.58, 0.124, 0.106, 0.104), (0.68, 0.112, 0.088, 0.090), (0.74, 0.070, 0.058, 0.062)], "cloth")
    T([(0.485, 0.134, 0.114, 0.116), (0.530, 0.132, 0.114, 0.114)], "leather", "hips", "waist")
    f.tie(ball("buckle", V((0, -0.116, 0.508)), (0.026, 0.012, 0.024), "metal"), "waist")
    limbs(f, glove="cloth", boot="leather", hand="skin", arm=0.92, leg=0.86, cuff="light", sleeve="cloth")
    trousers(f, "second", 0.92)
    for k, (x, y) in enumerate(((0, -0.100), (-0.118, 0), (0.118, 0), (0, 0.108))):
        out = V((x, y, 0)).normalized()
        c = f.chain(f"hem{k}", "hips", [V((x, y, 0.47)) + out * 0.07 * q - V((0, 0, 0.17 * q)) for q in (0, 0.5, 1)], stiff=0.35, wind=0.6)
        f.cloth(c, "cloth", (0.085, 0.095, 0.100), 0.016, "point", outward=out)
        f.cloth(c, "light", (0.018, 0.018, 0.018), 0, "point", thick=0.018, outward=out)
    # A basket on the back, with some of what was gathered.
    f.tie(tube("basket", [V((0, 0.170, 0.46)), V((0, 0.185, 0.58)), V((0, 0.195, 0.70))], [0.080, 0.100, 0.112], "wood", 10, 14), "chest", "waist")
    for z, r in ((0.50, 0.092), (0.60, 0.107), (0.695, 0.116)):
        f.tie(tube("hoop", [V((0, 0.178 + 0.06 * (z - 0.5), z - 0.010)), V((0, 0.180 + 0.06 * (z - 0.5), z + 0.012))], [r, r], "leather", 4, 14), "chest", "waist")
    for i in range(5):
        a = i * 2.4
        f.tie(ball("load", V((math.cos(a) * 0.055, 0.195 + math.sin(a) * 0.045, 0.715 + 0.018 * (i % 2))), (0.044, 0.044, 0.044), "warm" if i % 2 else "deep"), "chest")
    for k in (-1, 1):
        f.tie(tube("strap", [V((k * 0.075, 0.10, 0.69)), V((k * 0.085, 0.0, 0.735)), V((k * 0.080, -0.100, 0.66)), V((k * 0.075, -0.112, 0.54))], [(0.016, 0.008)] * 3, "leather", 14, 8, out=V((0, -1, 1))), "chest", "waist")

    # ---------- Head ----------
    f.face(eye=1.30, brow=0.30, stern=0.15)
    f.bangs(((-1.0, -1.15, -0.030, 0.032, 0.008), (-0.6, -0.72, 0.004, 0.032, 0.010), (-0.2, -0.34, 0.012, 0.030, 0.012), (0.15, 0.05, -0.006, 0.026, 0.014), (0.5, 0.60, 0.008, 0.030, 0.011), (0.95, 1.12, -0.028, 0.032, 0.008)))
    hood = []
    for i in range(26):
        z = -0.150 + 0.335 * (1 - math.cos(i / 25 * math.pi)) / 2
        ring = []
        for j in range(48):
            a = j / 48 * math.tau
            # Round on top, whatever the head is like there.
            v = on_head(a, clamp(z, -0.146, 0.095), 0.026)
            crown = math.sqrt(max(0.0, 1 - (max(0.0, z - 0.095) / 0.091) ** 2))
            v.x, v.y = v.x * crown, v.y * crown
            v.z = z
            # Open in front, in the shape of an egg.
            open_ = clamp((1 - (v.x / 0.088) ** 2 - ((z + 0.020) / 0.112) ** 2) * 6)
            v.y += clamp(-v.y / 0.05) * 0.110 * open_
            ring.append(f.H(v))
        hood.append(ring)
    # The hood would put the whole face into the shade.
    f.tie(loft("hood", hood, "cloth"), "head")["clear"] = 1
    rim = [f.H(V((math.cos(a) * 0.094, -0.082 - 0.024 * (1 - abs(math.cos(a))), -0.020 + math.sin(a) * 0.118))) for a in (i / 24 * math.tau for i in range(25))]
    f.tie(tube("rim", rim, [0.022] * 3, "light", 49, 8), "head")["clear"] = 1
    for k in (-1, 1):
        f.tie(ball("ear", f.H((k * 0.094, 0.010, 0.150)), (0.072, 0.036, 0.072), "cloth"), "head")
        f.tie(ball("ear", f.H((k * 0.096, -0.014, 0.150)), (0.044, 0.024, 0.044), "light"), "head")
    c = f.chain("tip", "head", [f.H((0, 0.10, 0.10)), f.H((0, 0.165, 0.07)), f.H((0, 0.205, 0.0))], stiff=0.2, wind=1.0)
    f.lock(c.rest, 0.075, V((0, 1, 1)), "cloth", c, full=0.2, count=14, root=1.0)

    # ---------- A spade ----------
    place = f.tool_place("R")
    f.tie(tube("shaft", [place @ V((-0.26, 0, 0)), place @ V((0.24, 0, 0))], [0.017, 0.018], "wood", 10, 10), "toolR")
    f.plate("spade", [(0.21, -0.030), (0.25, -0.074), (0.38, -0.066), (0.46, 0.0), (0.38, 0.066), (0.25, 0.074), (0.21, 0.030)], 0.013, "blade", place, "toolR")
    f.tie(ball("load", place @ V((0.34, 0.022, 0)), (0.030, 0.030, 0.030), "warm"), "toolR")
    # A lump of the element flies from the spade into the basket.
    path = [(0.44, 0), (0.60, 0.5), (0.74, 1.0)]
    for n, (look, r) in enumerate((("deep", 0.060), ("warm", 0.040), ("hot", 0.018))):
        for late in (0.0, 0.045, 0.085):
            def lump(now, r=r, n=n, late=late):
                t = (now.phase - 0.47 - late) / 0.30
                if now.movement != "work" or not 0 <= t <= 1:
                    return None
                a = now.at("chest", V((0, -0.30, 0.95)))
                b = now.at("chest", V((0, 0.19, 0.74)))
                m = a.lerp(b, t) + V((0, -0.2 - 0.01 * n, 0.36 * math.sin(math.pi * t)))
                rr = r * (1 - 6 * late) * (1 - 0.3 * t)
                return [(m + V((rr * (q * 2 - 1), 0, 0)), rr * math.sqrt(max(0.0001, 1 - (q * 2 - 1) ** 2))) for q in (i / LAST for i in range(ROWS))]
            f.ribbon(look, lump)
    stand = {**REST, "up": -0.020, "yaw": -0.15, "lean": 0.04, "headyaw": -0.50, "handR": (0.30, 0.80, -0.50), "toolR": (1.05, 0.0, 0.0), "elbowR": (1.0, -0.8, 0.0), "handL": (0.45, 0.20, -0.72), "elbowL": (1.0, -0.8, 0.0), "footR": (0.085, -0.055, 0.0), "footL": (0.080, 0.070, 0.0)}
    lifted = {"forward": -0.02, "up": 0.0, "lean": -0.12, "yaw": -0.35, "headpitch": 0.10, "handR": (0.40, 0.45, 0.40), "toolR": (0.95, 0.0, 0.0), "grip": 0.17, "elbowL": (1.0, -0.2, -0.3)}
    dig = {"forward": 0.06, "up": -0.085, "lean": 0.62, "yaw": -0.10, "headpitch": -0.10, "handR": (0.25, 0.80, -0.62), "toolR": (-0.75, 0.0, 0.0), "grip": 0.17, "elbowL": (1.0, -0.2, -0.3), "footL": (0.090, 0.125, 0.0)}
    pry = {**dig, "up": -0.095, "lean": 0.55, "toolR": (-0.30, 0.0, 0.0), "handR": (0.25, 0.75, -0.66)}
    fling = {"forward": -0.03, "up": 0.015, "lean": -0.22, "yaw": -0.45, "headpitch": 0.12, "handR": (0.35, 0.35, 0.62), "toolR": (1.75, 0.0, 0.0), "grip": 0.17, "elbowL": (1.0, -0.2, -0.3)}

    def work(t):
        # Swings through all of it without stopping, and begins again.
        keys = [(0.0, {**stand, **lifted}), (0.20, {**stand, **dig}), (0.34, {**stand, **pry}), (0.50, {**stand, **fling}), (0.72, {**stand, **fling, "up": -0.01, "lean": -0.16, "toolR": (1.60, 0.0, 0.0)}), (1.0, {**stand, **lifted})]
        from moves import EASE, blend
        for (t0, a), (t1, b), ease in zip(keys, keys[1:], ("in", "smooth", "out", "smooth", "smooth")):
            if t <= t1:
                return blend(a, b, EASE[ease]((t - t0) / (t1 - t0)))
        return keys[0][1]
    f.moves = {
        "idle": (24, 2.0, True, lambda t: {**breathe(stand, t, deep=0.8, sway=1.0), "headroll": 0.10 * math.sin(t * math.tau)}),
        "walk": (18, 0.7, True, lambda t: stride(stand, t, step=0.135, lift=0.075, bob=0.022, swing=0.28, lean=0.10, arms=("hold", "free"), low=0.0)),
        "work": (32, 1.6, True, work),
    }
    f.blow, f.step, f.scale = 0, 0.135, 54
    f.view = (2.6, 2.0, -0.30, 0.0)
    f.colours = {**COMMON, **ELEMENTS[element]}
    return f
