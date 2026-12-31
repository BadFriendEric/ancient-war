"""Everything that is built: lodges, castles, gathering sites, the great lodge and the altar.

One unit is 100 game pixels. The doorstep is at the origin, and buildings stand behind it.
"""
from body import *
from caller import bolt
from dancer import wolf
from gear import *
from slinger import feather

TILT = 0.29
COMMON = {
    "bone": "#fbf0de", "leather": "#4a3444", "wood": "#7d5238", "metal": "#e6b65c", "blade": "#efeaf2", "stone": "#8f8a9c", "ground": "#2c2038", "leaf": "#6d9c3a", "cloud": "#565c8c", "crystal": "#a6e83c", "light": "#f4ead6", "fur": "#5a2438",
    "hot": "#fff0b0", "warm": "#ffa32e", "deep": "#f4491c", "paint": "#ffd9a0", "iris": "#ffb432", "cloth": "#b8303a", "second": "#7c1f3c", "third": "#d8a24a",
}
FIRE = {"hot": "#fff0b0", "warm": "#ffa02e", "deep": "#f0441c"}
WATER = {"hot": "#ffffff", "warm": "#7fe4ff", "deep": "#1f86f0"}
EARTH = {"hot": "#fbffd0", "warm": "#c6f542", "deep": "#6fb81e"}
AIR = {"hot": "#ffffff", "warm": "#a6fff0", "deep": "#35c9c4"}


class Place:
    ribbon, lock = Figure.ribbon, Figure.lock

    def __init__(self, **colours):
        self.flows, self.bones, self.chains = [], None, None
        self.big, self.centre = 1.0, V((0, 0, 0))
        self.moves = {"idle": (16, 2.0, True, lambda t: {})}
        self.colours = {**COMMON, **colours}
        self.scale, self.tilt, self.blow = 100, TILT, 0
        self.view = (3.2, 2.8, -0.55, 0.0)
        self.rng = random.Random(4)

    def tie(self, ob, *_bones, **_how):
        return ob

    def H(self, v):
        return self.centre + V(v) * self.big

    def flame(self, at, high, wide, late=0.0, looks=("deep", "warm", "hot"), rounds=3, sway=0.30, when=None, lean=0.0):
        at = V(at)
        for n, look in enumerate(looks):
            size = (1.0, 0.68, 0.38)[n]

            def shape(now, size=size, n=n):
                k = 1.0 if when is None else when(now)
                if k <= 0.02:
                    return None
                beat = now.loop * rounds + late
                tall = high * size * k * (1 + 0.14 * math.sin(math.tau * beat))
                line = []
                for i in range(ROWS):
                    q = i / LAST
                    x = math.sin(math.tau * (beat - q * 0.8)) * sway * wide * q**1.2 + lean * high * q * q
                    line.append((at + V((x, -0.02 * n, tall * q)), wide * size * k * max(0.0, math.sin(math.pi * q**0.55)) ** 0.9 + 0.0004))
                return line
            self.ribbon(look, shape)

    def dot(self, look, where):
        """A round light. `where(now)` gives its middle and size, or None."""
        def shape(now):
            got = where(now)
            if got is None:
                return None
            m, r = got
            return [(m + V((r * (q * 2 - 1), 0, 0)), r * math.sqrt(max(0.0001, 1 - (q * 2 - 1) ** 2))) for q in (i / LAST for i in range(ROWS))]
        self.ribbon(look, shape)

    def embers(self, at, wide, high, count=5, size=0.030, look="warm", rounds=1):
        for i in range(count):
            def where(now, i=i):
                t = (now.loop * rounds + i / count) % 1
                return V(at) + V(((i / max(1, count - 1) - 0.5) * wide + 0.05 * math.sin(math.tau * (t + i * 0.3)), 0, high * t)), size * math.sin(math.pi * t) ** 0.5 * (1 - 0.5 * t)
            self.dot(look, where)

    def flat(self, outline, look, at=(0, 0, 0), thick=0.012, turn=0.0):
        return plate("flat", outline, thick, look, Matrix.Translation(V(at)) @ Matrix.Rotation(turn, 4, "Z"))

    def ground(self, wide, deep=None, y=None, look="ground", z=0.0):
        deep = deep or wide * 0.86
        return ball("ground", (0, deep * 0.62 if y is None else y, z - 0.02), (wide, deep, 0.035), look)


def dome(p, wide, deep, high, look, ribs=9, sag=0.05, y=None):
    """Hides over a frame. Gives a function for places on it: an angle, 0 in front, and a height from 0 to 1."""
    middle = deep if y is None else y

    def at(a, q, grow=0.0):
        r = max(0.0, 1 - q**2.3) ** 0.62
        k = 1 - sag * abs(math.sin(a * ribs / 2)) * (1 - q * 0.5)
        flare = 1 + 0.07 * max(0, 1 - q * 6)
        return V((math.sin(a) * (wide * r * k * flare + grow), middle - math.cos(a) * (deep * r * k * flare + grow), high * q + grow * q))
    rings = [[at(j / 72 * math.tau, i / 26 * 0.995) for j in range(72)] for i in range(27)]
    loft("hut", rings, look)

    def patch(a0, a1, q0, q1, look, grow=0.012, skew=0.0):
        rows = [[at(lerp(a0, a1, j / 8) + skew * (i / 6 - 0.5), lerp(q0, q1, i / 6), grow) for j in range(9)] for i in range(7)]
        ob = link_plain("patch", [v for r in rows for v in r], [(i * 9 + j, i * 9 + j + 1, i * 9 + j + 10, i * 9 + j + 9) for i in range(6) for j in range(8)], look)
        solid(ob, 0.012)
    p.patch = patch
    p.at = at
    return at


def door(p, wide, high, y=-0.02, frame="bone", glow=True, x=0.0):
    def arch(w, h):
        side = [(w, 0.0), (w * 1.02, h * 0.45), (w * 0.72, h * 0.82), (0, h)]
        return side + [(-a, b) for a, b in side[-2::-1]]
    p.flat(arch(wide * 1.02, high * 1.02), "hollow", (x, y, 0))
    if glow:
        for n, (look, k) in enumerate((("deep", 0.80), ("warm", 0.58), ("hot", 0.32))):
            p.flat(arch(wide * k, high * k), look, (x, y - 0.012 * (n + 1), 0), 0.006)
    if frame:
        line = [V((x + a, y - 0.03, b)) for a, b in arch(wide * 1.12, high * 1.10)]
        tube("frame", line, [0.045, 0.040, 0.036, 0.040, 0.045], frame, 40, 10)


def ribs(p, places, look="bone", thick=0.050):
    """Tusks that rise from the ground and lean over the roof: x at the foot, y, how high, and how far in."""
    for x, y, high, inward in places:
        k = 1 if x > 0 else -1
        tube("rib", [V((x, y, -0.02)), V((x + k * 0.05, y - 0.02, high * 0.40)), V((x - k * inward * 0.35, y, high * 0.78)), V((x - k * inward, y + 0.02, high))], [thick, thick * 0.92, thick * 0.66, 0.003], look, 24, 12)


def skull_at(p, at, size, turn, nod=0.0):
    """A place function for skulls on a wall. With `turn` the nose points to the right."""
    m = Matrix.Rotation(turn, 3, "Z") @ Matrix.Rotation(nod, 3, "X")
    return lambda v: V(at) + m @ (V(v) * size)


def bird(p, at, size, turn, crest=4, looks=("cloth", "light"), beak="metal", wide=0.052):
    S = skull_at(p, at, size, turn, 0.05)
    bone_skull(p, [(-0.115, 0.030, 0.020, 0.030), (-0.07, 0.074, 0.054, 0.034), (0.0, 0.086, 0.062, 0.036), (0.06, 0.064, 0.046, 0.032), (0.10, 0.038, 0.030, 0.024), (0.18, 0.026, 0.024, 0.018), (0.28, 0.013, 0.013, 0.015), (0.32, 0.003, 0.003, 0.010)], S, [((0.066, -0.030, 0.014), (0.034, 0.046, 0.036), "hollow"), ((0.084, -0.038, 0.014), (0.017, 0.023, 0.018), "warm")])
    tube("beak", [S((0, -0.17, 0.004)), S((0, -0.29, 0.000)), S((0, -0.38, -0.040))], [(0.031 * size, 0.029 * size), (0.021 * size, 0.021 * size), (0.002, 0.002)], beak, 12, 10)
    for i in range(crest):
        q = i / max(1, crest - 1)
        start = S((0, 0.060, 0.030))
        feather(p, start, (-0.9 - 0.2 * q, 0.15, 0.95 - 1.05 * q), size * (0.30 - 0.05 * q), wide * size, looks[i % 2], looks[(i + 1) % 2])
    return S


def bull(p, at, size, turn, reach=1.0, moss=False):
    S = skull_at(p, at, size, turn, 0.62)
    bone_skull(p, [(-0.11, 0.050, 0.034, 0.030), (-0.05, 0.110, 0.058, 0.034), (0.02, 0.114, 0.060, 0.036), (0.09, 0.080, 0.050, 0.032), (0.17, 0.056, 0.040, 0.030), (0.24, 0.056, 0.034, 0.028), (0.275, 0.034, 0.018, 0.018)], S, [((0.066, -0.050, 0.044), (0.034, 0.042, 0.030), "hollow"), ((0.070, -0.054, 0.064), (0.016, 0.022, 0.014), "warm"), ((0.022, -0.245, 0.026), (0.012, 0.018, 0.012), "hollow")])
    for k in (-1, 1):
        horn(p, [S((k * 0.085, 0.045, 0.02)), S((k * 0.220 * reach, 0.035, 0.03)), S((k * 0.330 * reach, 0.01, 0.13)), S((k * 0.330 * reach, -0.03, 0.27))], [0.050 * size, 0.044 * size, 0.032 * size, 0.003])
        tube("band", [S((k * 0.150, 0.041, 0.024)), S((k * 0.200, 0.037, 0.028))], [0.053 * size, 0.052 * size], "third", 5, 12)
    return S


def narwhal(p, at, size, turn):
    S = skull_at(p, at, size, turn, 0.10)
    bone_skull(p, [(-0.120, 0.050, 0.034, 0.030), (-0.06, 0.094, 0.060, 0.036), (0.02, 0.094, 0.062, 0.036), (0.08, 0.068, 0.050, 0.034), (0.16, 0.044, 0.034, 0.028), (0.22, 0.026, 0.018, 0.018)], S, [((0.070, -0.045, 0.014), (0.036, 0.044, 0.034), "hollow"), ((0.086, -0.053, 0.014), (0.018, 0.022, 0.017), "warm")])
    base, tip = S((0, -0.06, 0.045)), S((0, -0.40, 0.330))
    horn(p, [base, base.lerp(tip, 0.5), tip], [0.036 * size, 0.024 * size, 0.002])
    for q in (0.18, 0.38):
        tube("band", [base.lerp(tip, q), base.lerp(tip, q + 0.06)], [(0.039 - 0.022 * q) * size, (0.038 - 0.022 * q) * size], "third", 4, 12)
    for y, dy, dz, w in ((0.00, 0.06, 0.24, 0.050), (0.045, 0.15, 0.22, 0.054), (0.085, 0.22, 0.13, 0.050), (0.10, 0.21, 0.02, 0.042)):
        p.lock([S((0, y, 0.03)), S((0, y + dy * 0.5, 0.03 + dz * 0.55)), S((0, y + dy, 0.03 + dz))], w * size, V((1, -1, 0)), "deep" if dz > 0.2 else "warm", "head", thick=0.3, full=0.4, count=12, root=0.9)
    return S


def pebbles(p, places, look="stone"):
    for i, (x, y, r) in enumerate(places):
        rock(p, (x, y, r * 0.42), (r, r * 0.8, r * 0.75), look, None, seed=i + 3)


def crag(p, x, y, wide, high, seed, look="stone", moss=True):
    """A slab of rock, broken at the top and grown over."""
    rng = random.Random(seed)
    lean = rng.uniform(-0.12, 0.12)
    rings = []
    turn = rng.uniform(0, 1)
    for q, w in ((0, 1.10), (0.45, 1.0), (0.82, 0.86), (1.0, 0.42)):
        rings.append([V((x + lean * high * q + math.cos(a) * wide * w * (1 + 0.10 * math.sin(a * 3 + seed)), y + math.sin(a) * wide * 0.7 * w, high * q + (0.10 * wide * math.cos(a + seed) if q > 0.5 else 0))) for a in (turn + j / 7 * math.tau for j in range(7))])
    loft("crag", rings, look, smooth=False)
    if moss:
        ball("moss", (x + lean * high, y, high * 0.93), (wide * 0.80, wide * 0.62, wide * 0.42), "leaf")
        for i in range(3):
            a = rng.uniform(-1.1, 1.1)
            ball("moss", (x + lean * high + math.sin(a) * wide * 0.62, y - math.cos(a) * wide * 0.52, high * (0.80 - 0.05 * i)), (wide * 0.30, wide * 0.22, wide * 0.34), "leaf")


def crystal(p, x, y, wide, high, lean, z=0.0, looks=("deep", "warm", "hot")):
    """Cut like a gem: each side has its own brightness."""
    m = Matrix.Translation(V((x, y, z))) @ Matrix.Rotation(lean, 4, "Y")
    w = wide / 2
    left = [(-w * 0.8, 0), (-w, high * 0.70), (0, high), (-w * 0.1, high * 0.60), (-w * 0.1, 0)]
    right = [(-w * 0.1, 0), (-w * 0.1, high * 0.60), (0, high), (w, high * 0.66), (w * 0.8, 0)]
    top = [(-w, high * 0.70), (0, high), (w * 0.35, high * 0.74), (-w * 0.1, high * 0.58)]
    plate("gem", [(-w * 1.02, 0), (-w * 1.22, high * 0.70), (0, high * 1.07), (w * 1.22, high * 0.66), (w * 1.02, 0)], 0.01, "leather", m @ Matrix.Translation(V((0, 0.03, 0))))
    for n, (outline, look) in enumerate(((right, looks[0]), (left, looks[1]), (top, looks[2]))):
        plate("gem", outline, 0.006, look, m @ Matrix.Translation(V((0, -0.012 * n, 0))))


def runes(p, x, y, z, size, look="warm"):
    p.flat([(a * size, b * size) for a, b in ((0.06, 1.0), (-0.34, 0.52), (0.04, 0.56), (-0.22, 0.0), (0.36, 0.62), (0.0, 0.62))], look, (x, y - 0.02, z))


def eyes(p, x, y, z, size, open_=1.0, looks=("deep", "warm", "hot")):
    """Narrow eyes of light under heavy brows."""
    for k in (-1, 1):
        shape = lambda s, o: [(k * a * s, b * s * o) for a, b in ((-1.0, -0.25), (-0.30, 0.42), (0.95, 0.80), (1.0, -0.15), (0.20, -0.62))]
        p.flat(shape(size * 1.32, 1.12), "hollow", (k * x, y, z))
        for n, look in enumerate(looks[1:]):
            p.flat(shape(size * (0.92, 0.50)[n], open_), look, (k * x, y - 0.015 * (n + 1), z), 0.005)


def pennant(p, x, y, high, look, late=0.0, way=1):
    tube("pole", [V((x, y, 0)), V((x, y, high))], [0.018, 0.014], "wood", 8, 8)
    ball("knob", (x, y, high), (0.028,) * 3, "metal")

    def shape(now):
        line = []
        for i in range(ROWS):
            q = i / LAST
            line.append((V((x + way * 0.27 * q, y - 0.01, high - 0.095 + 0.030 * math.sin(math.tau * (now.loop + late - q * 0.9)) * q)), 0.070 * (1 - q * 0.86)))
        return line
    p.ribbon(look, shape)


# ---------- Lodges ----------
def lodge(unit, level):
    looks = {
        "ember-dancer": {"cloth": "#c2352f", "second": "#7a1d38", "third": "#ff9a3c", "fur": "#5a2030", **FIRE},
        "wind-slinger": {"cloth": "#2f9fa0", "second": "#dff3f0", "third": "#ff8a34", "light": "#ffffff", **AIR},
        "stone-bearer": {"cloth": "#5f7f34", "second": "#4c3626", "third": "#e2ae52", **EARTH},
        "tide-spear": {"cloth": "#2455bf", "second": "#142c6c", "third": "#5ad8ff", **WATER},
        "stormcaller": {"cloth": "#4b3f8c", "second": "#e8762c", "third": "#ffb347", "light": "#e9ecfa", "hot": "#fff8d8", "warm": "#ffb63a", "deep": "#ff7a1c"},
        "champion": {"cloth": "#3f2a66", "second": "#241a3e", "third": "#e8b856", "hot": "#fff4c8", "warm": "#ffc04a", "deep": "#c65aff"},
    }[unit]
    dark = unit == "ember-dancer" and level == 3 or unit == "tide-spear" and level == 3
    if dark:
        looks |= {"cloth": "#4a1a2c" if unit == "ember-dancer" else "#16337e"}
    p = Place(**looks)
    grand = unit in ("stormcaller", "champion") or level > 1
    w, h = (0.60, 0.68) if grand else (0.50, 0.56)
    d = w * 0.80
    p.ground(w * 1.28, w * 1.0)
    dome(p, w, d, h, "cloth")
    # Hides of another colour, sewn on, and a band around the foot.
    for a0, a1, q0, q1, s in ((-1.35, -0.85, 0.10, 0.42, 0.12), (0.85, 1.30, 0.16, 0.50, -0.10), (0.52, 0.85, 0.52, 0.74, 0.1), (-0.75, -0.45, 0.50, 0.70, -0.1)):
        p.patch(a0, a1, q0, q1, "second", skew=s)
    for a0, a1 in ((-1.55, -0.50), (0.50, 1.55)):
        p.patch(a0, a1, 0.015, 0.075, "third", 0.018)
    for k in (-1, 1):
        p.patch(k * 0.95 - 0.02, k * 0.95 + 0.02, 0.60, 0.80, "third", 0.018)
    ribs(p, [(k * w * 0.70, 0.02, h * 1.32, w * 0.42) for k in (-1, 1)] + ([(k * w * 1.10, 0.16, h * 1.22, w * 0.42) for k in (-1, 1)] if grand else []), thick=0.045 if grand else 0.040)
    big = 1.75 if grand else 1.45
    look_at = V((-0.02, 0.05, h * 0.80))
    blaze = unit == "ember-dancer" and level == 3
    door(p, 0.155 * (1.15 if grand else 1), 0.29 * (1.15 if grand else 1), frame="wood" if not blaze else "leather")

    if unit == "ember-dancer":
        p.big = big * 0.62
        p.centre = V((-0.05, 0.02, h * 0.80))
        wolf(p, 1.25, V((0, 0, 0)), Matrix.Rotation(1.0, 3, "Z") @ Matrix.Rotation(0.10, 3, "X"))
        for k in (-1, 1):
            tube("torch", [V((k * w * 0.98, -0.14, 0)), V((k * w * 1.0, -0.14, 0.24))], [0.020, 0.034], "wood", 6, 8)
            p.flame((k * w * 1.0, -0.15, 0.22), 0.20 + 0.04 * level, 0.052 + 0.008 * level, 0.3 * k)
        if level > 1:
            for i, x in enumerate((-0.42, -0.26, -0.08, 0.12, 0.30, 0.44)):
                p.flame((x, 0.62, h * (0.98 - 1.4 * x * x)), (0.34, 0.46, 0.52, 0.50, 0.44, 0.32)[i], 0.10, i * 0.37)
            for k in (-1, 1):
                runes(p, k * w * 0.76, -0.045, h * 0.20, 0.24, "warm")
            p.embers((0, 0.0, h * 0.9), 0.9, 0.55, 6)
        if level > 2:
            for n, (look, r) in enumerate((("deep", 0.085), ("warm", 0.052), ("hot", 0.020))):
                for part in range(3):
                    def ring(now, r=r, part=part, n=n):
                        a0 = math.tau * (part / 3 + now.loop / 3)
                        return [(V((math.cos(a0 + q * 2.0) * 0.62, 0.80 - 0.01 * n, 0.72 + math.sin(a0 + q * 2.0) * 0.60)), r * max(0.03, math.sin(math.pi * q)) ** 0.5) for q in (i / LAST for i in range(ROWS))]
                    p.ribbon(look, ring)
            for i in range(9):
                a = i / 9 * math.tau

                def spike(now, a=a):
                    b = a + math.tau * now.loop / 9
                    out = V((math.cos(b), 0, math.sin(b)))
                    side = V((-out.z, 0, out.x))
                    return [(V((0, 0.84, 0.72)) + out * (0.62 + 0.24 * q) - side * 0.10 * q * q, 0.070 * (1 - q) ** 0.8 + 0.0004) for q in (i / LAST for i in range(ROWS))]
                p.ribbon("deep", spike)
            for x, tall in ((-0.10, 0.34), (0.10, 0.36), (0.0, 0.46)):
                p.flame((x, -0.10, 0.0), tall, 0.10, x * 5)
    elif unit in ("wind-slinger", "stormcaller"):
        storm = unit == "stormcaller"
        bird(p, look_at + V((-0.08, 0, 0.02)), big * 0.98, 1.10, 5 if grand else 4, ("second", "light") if storm else ("third", "light"), "third")
        for k, late in ((-1, 0), (1, 0.4)):
            pennant(p, k * w * 1.06, 0.02, h * 0.92, "warm" if not storm else "deep", late, k)
        if unit == "wind-slinger" and level > 1:
            # Wings of wind on both sides.
            for k in (-1, 1):
                for i in range(3 if level == 2 else 4):
                    for n, look in enumerate(("deep", "warm", "hot")):
                        def wing(now, k=k, i=i, n=n):
                            beat = 0.06 * math.sin(math.tau * (now.loop + i * 0.12))
                            root = V((k * 0.26, 0.45 - 0.01 * n, h * 0.86))
                            tip = root + V((k * (0.66 - 0.07 * i), 0, 0.42 - 0.24 * i + beat))
                            return [(root.lerp(tip, q) + V((0, 0, 0.16 * math.sin(math.pi * q))), 0.062 * (1, 0.6, 0.24)[n] * max(0.01, math.sin(math.pi * q**0.8)) ** 0.8) for q in (j / LAST for j in range(ROWS))]
                        p.ribbon(look, wing)
        if unit == "wind-slinger" and level > 2:
            rings_of_wind(p, lambda now: V((0, 0.42, 0)), h * 1.02, h * 1.85, 0.16, 0.56, count=5, rounds=1)
            rings_of_wind(p, lambda now: V((0, 0.10, 0)), 0.03, 0.10, 0.70, 0.78, count=2, rounds=1)
        if storm:
            for i, (x, y, z, r) in enumerate(((-0.46, 0.30, 0, 0.19), (-0.22, 0.20, 0.08, 0.25), (0.08, 0.16, 0.11, 0.27), (0.36, 0.24, 0.03, 0.22), (0.56, 0.32, -0.02, 0.15), (-0.62, 0.34, -0.03, 0.13), (0.0, 0.40, 0.14, 0.28))):
                ob = ball("puff", (0, 0, 0), (r, r * 0.8, r * 0.78), "cloud")
                base = [v.co.copy() for v in ob.data.vertices]
                p.flows.append(Flow(ob, lambda now, base=base, i=i, m=V((x, y, h * 1.50 + z)): [m + V((0.010 * math.sin(math.tau * (now.loop + i * 0.21)), 0, 0.014 * math.sin(math.tau * (now.loop + i * 0.13)))) + v * (1 + 0.03 * math.sin(math.tau * (now.loop + i * 0.37))) for v in base]))
            for n, (x, dx) in enumerate(((-0.44, -0.10), (0.46, 0.08), (0.22, 0.10))):
                for look, wide in (("deep", 0.034), ("hot", 0.016)):
                    def strike(now, n=n, x=x, dx=dx, look=look, wide=wide):
                        if (int(now.loop * 8) + n * 3) % 8 > 2:
                            return None
                        return bolt(now, V((x, -0.10 - (0.02 if look == "hot" else 0), h * 1.36)), V((x + dx, -0.20, h * (0.55 if n < 2 else 0.95))), n + 5, wide)
                    p.ribbon(look, strike)
    elif unit == "stone-bearer":
        bull(p, look_at + V((0.0, -0.02, 0.05)), big, 0.30, 1.0)
        if level == 1:
            pebbles(p, [(-0.54, -0.06, 0.11), (0.56, -0.04, 0.12), (0.42, -0.14, 0.07)])
        else:
            for i, (x, y, r, z) in enumerate([(-0.66, 0.10, 0.15, 0.50), (0.68, 0.12, 0.15, 0.56), (-0.80, -0.02, 0.10, 0.28), (0.82, 0.0, 0.10, 0.26)] + ([(-0.44, 0.52, 0.20, 0.96), (0.42, 0.56, 0.20, 0.90), (0.0, 0.74, 0.27, 1.22)] if level > 2 else [])):
                crag(p, x, y, r, z, i + 2)
            for k in (-1, 1):
                runes(p, k * 0.67, -0.045, 0.14, 0.24)
        if level > 2:
            for x, y, wide, tall, lean in ((-0.92, -0.10, 0.11, 0.30, -0.25), (0.94, -0.10, 0.12, 0.34, 0.22), (0.78, -0.16, 0.08, 0.20, 0.35), (-0.25, 0.48, 0.15, 0.62, -0.10), (0.24, 0.50, 0.14, 0.56, 0.12)):
                crystal(p, x, y, wide, tall, lean, 0 if y < 0 else 0.55)
            p.embers((0, -0.06, 0.1), 1.6, 0.7, 6, 0.022)
    elif unit == "tide-spear":
        narwhal(p, look_at + V((-0.08, 0, 0.03)), big * 1.02, 1.05)
        if level > 1:
            # Water around the foot of the lodge.
            for n, (look, r) in enumerate((("deep", 0.12), ("warm", 0.060), ("hot", 0.018))):
                p.ribbon(look, lambda now, r=r, n=n: [(V((lerp(-0.95, 0.95, q), -0.30 - 0.02 * n, 0.045 + 0.012 * math.sin(math.tau * (now.loop + q * 2)))), r * max(0.01, math.sin(math.pi * q)) ** 0.5) for q in (i / LAST for i in range(ROWS))])
            for k in (-1, 1) if level == 2 else ():
                for n, (look, r) in enumerate((("deep", 0.095), ("warm", 0.055), ("hot", 0.018))):
                    def arc(now, k=k, r=r, n=n):
                        line = [V((k * 0.14, 0.60, 0.72)), V((k * 0.40, 0.45, 0.98)), V((k * 0.74, 0.20, 0.74)), V((k * 0.86, -0.02, 0.0))]
                        return [(m + V((0, -0.012 * n, 0)), r * (0.45 + 0.75 * i / LAST) * (1 + 0.13 * math.sin(math.tau * (now.loop * 2 - i / LAST * 2))) * min(1, i / 5 + 0.05)) for i, m in enumerate(curve(line, ROWS))]
                    p.ribbon(look, arc)
        if level > 2:
            rows = 64
            path = curve([V((0.70, 0, -0.02)), V((0.0, 0, 0.0)), V((-0.56, 0, 0.12)), V((-0.86, 0, 0.52)), V((-0.74, 0, 1.02)), V((-0.30, 0, 1.34)), V((0.20, 0, 1.36)), V((0.48, 0, 1.12)), V((0.40, 0, 0.96))], rows)
            for n, look in enumerate(("deep", "warm", "hot")):
                def wave(now, n=n):
                    line = []
                    for i, m in enumerate(path):
                        q = i / (rows - 1)
                        w_ = 0.05 * min(1, q * 6) + 0.22 * math.sin(math.pi * min(1, q * 1.10)) ** 1.1 * (1 - 0.35 * q)
                        w_ *= (1 - q) / 0.15 * 0.9 + 0.05 if q > 0.85 else 1
                        line.append((m * (1 + 0.015 * math.sin(math.tau * (now.loop - q * 0.9))) + V((0.10 * n if q > 0.25 else 0, 0.86 - 0.01 * n, -0.10 * n * q)), w_ * (1, 0.55, 0.12)[n]))
                    return line
                p.ribbon(look, wave, rows)
            for i in range(9):
                def foam(now, i=i):
                    m = path[int((0.42 + i * 0.058) * (rows - 1))]
                    out = V((m.x + 0.10, 0, m.z - 0.60)).normalized()
                    return m + out * 0.16 + V((0, 0.80, 0)), 0.062 * (1 + 0.35 * math.sin(math.tau * (now.loop * 2 + i * 0.31)))
                p.dot("hot" if i % 3 else "warm", foam)
    else:
        S = skull_at(p, look_at + V((0.0, 0, 0.02)), big, 0.75, 0.0)
        bone_skull(p, [(-0.125, 0.045, 0.030, 0.026), (-0.06, 0.094, 0.060, 0.034), (0.01, 0.098, 0.064, 0.036), (0.07, 0.072, 0.052, 0.034), (0.14, 0.048, 0.038, 0.030), (0.22, 0.038, 0.028, 0.026), (0.255, 0.022, 0.014, 0.014)], S, [((0.072, -0.052, 0.018), (0.036, 0.042, 0.034), "hollow"), ((0.084, -0.064, 0.018), (0.017, 0.021, 0.017), "warm")])
        n = 0
        for k in (-1, 1):
            beam = [V((k * a, 0.10, h * 0.90 + b)) for a, b in ((0.10, 0), (0.24, 0.14), (0.36, 0.30), (0.34, 0.50))]
            horn(p, beam, [0.050, 0.042, 0.034, 0.010])
            for a, way in ((1, (0.18, 0.06)), (2, (0.18, 0.10)), (2, (-0.13, 0.10))):
                q = beam[a] + V((k * way[0], -0.03, way[1]))
                horn(p, [beam[a], beam[a].lerp(q, 0.55) + V((0, 0, -0.014)), q], [0.034, 0.024, 0.004])
            for tip, look in ((beam[-1], ("burn", "bloom")[n]), (beam[2] + V((k * 0.20, -0.03, 0.12)), ("breeze", "wave")[n])):
                p.dot(look, lambda now, tip=tip, n=n: (tip + V((0, -0.03, 0.030 + 0.012 * math.sin(math.tau * (now.loop + n * 0.3)))), 0.066))
                p.dot("hot", lambda now, tip=tip, n=n: (tip + V((0.015, -0.06, 0.045 + 0.012 * math.sin(math.tau * (now.loop + n * 0.3)))), 0.022))
            n += 1
        for x, look, late, way in ((-0.56, "burn", 0, -1), (0.56, "wave", 0.3, 1), (-0.50, "breeze", 0.5, -1), (0.50, "bloom", 0.8, 1)):
            pennant(p, x, -0.10 if abs(x) > 0.52 else 0.40, 0.50 if abs(x) > 0.52 else 0.82, look, late, way)
    return p


# ---------- Castles ----------
def castle(enemy):
    looks = {"cloth": "#b0282f", "second": "#5e1830", "third": "#ffb08a", "paint": "#e8352c", "iris": "#ff6a34"} if enemy else {"cloth": "#2a62bd", "second": "#1b2f6a", "third": "#9fd8ff", "paint": "#3f9cf0", "iris": "#5ac4ff"}
    p = Place(**looks)
    p.view = (3.6, 3.0, -0.60, 0.0)
    p.ground(0.86, 0.72)
    dome(p, 0.55, 0.50, 1.10, "cloth", ribs=11)
    for a0, a1, q0, q1, s in ((-1.35, -0.85, 0.10, 0.36, 0.12), (0.85, 1.30, 0.14, 0.42, -0.10), (0.75, 1.05, 0.50, 0.66, 0.1), (-1.0, -0.70, 0.48, 0.64, -0.1)):
        p.patch(a0, a1, q0, q1, "second", skew=s)
    for a0, a1 in ((-1.55, -0.45), (0.45, 1.55)):
        p.patch(a0, a1, 0.012, 0.055, "third", 0.018)
    ribs(p, [(k * 0.40, 0.0, 1.30, 0.20) for k in (-1, 1)] + [(k * 0.58, 0.16, 1.22, 0.24) for k in (-1, 1)], thick=0.055)
    door(p, 0.22, 0.42, frame="wood")
    # The skull of a giant above the gate.
    S = skull_at(p, (0, -0.02, 0.80), 2.05, 0.0, 0.85)
    bone_skull(p, [(-0.11, 0.050, 0.034, 0.030), (-0.05, 0.104, 0.062, 0.034), (0.02, 0.108, 0.064, 0.036), (0.08, 0.080, 0.052, 0.032), (0.15, 0.052, 0.042, 0.030), (0.21, 0.044, 0.034, 0.028), (0.240, 0.026, 0.018, 0.018)], S, [((0.056, -0.036, 0.052), (0.030, 0.036, 0.026), "hollow"), ((0.018, -0.195, 0.034), (0.010, 0.018, 0.010), "hollow")])
    for k in (-1, 1):
        ball("eye", S((k * 0.056, -0.040, 0.078)), (0.034, 0.024, 0.024), "warm")
        horn(p, [S((k * 0.085, 0.030, 0.02)), S((k * 0.200, 0.020, 0.05)), S((k * 0.290, 0.02, 0.16)), S((k * 0.250, 0.02, 0.30))], [0.092, 0.080, 0.058, 0.004])
        tube("tooth", [S((k * 0.034, -0.215, 0.00)), S((k * 0.040, -0.262, 0.00)), S((k * 0.034, -0.300, 0.01))], [0.030, 0.024, 0.002], "bone", 8, 8)
        # A mark of the tribe on its brow.
        tube("mark", [S((k * 0.040, 0.030, 0.072)), S((0, -0.004, 0.078))], [0.014, 0.018], "paint", 8, 8)
    # Towers of whole trees, with fire on top and the colours of the tribe.
    for k in (-1, 1):
        for i, x in enumerate((-0.10, 0.0, 0.10)):
            tube("log", [V((k * 0.755 + x * 0.8, 0.16 - 0.05 * (i == 1), 0)), V((k * 0.745 + x * 0.8, 0.16 - 0.05 * (i == 1), 1.06))], [0.052, 0.046], "wood", 6, 10)
        tube("top", [V((k * 0.745, 0.14, 1.04)), V((k * 0.745, 0.14, 1.14))], [0.155, 0.18], "bone", 4, 9)
        p.flame((k * 0.745, 0.10, 1.12), 0.34, 0.095, 0.4 * k)
        p.flat([(-0.090, 0.86), (0.090, 0.86), (0.090, 0.22), (0.0, 0.10), (-0.090, 0.22)], "cloth", (k * 0.75, 0.03, 0.06))
        p.flat([(-0.090, 0.86), (0.090, 0.86), (0.090, 0.79), (-0.090, 0.79)], "third", (k * 0.75, 0.015, 0.06))
        sign = [(0, 0.17), (0.055, 0.055), (0.17, 0), (0.055, -0.055), (0, -0.17), (-0.055, -0.055), (-0.17, 0), (-0.055, 0.055)] if enemy else [(math.cos(a) * 0.075, math.sin(a) * 0.105) for a in (i / 14 * math.tau for i in range(14))]
        p.flat([(x * 0.55, z * 0.75) if enemy else (x, z) for x, z in sign], "third", (k * 0.75, 0.012, 0.58))
        for i, (x, tall) in enumerate(((0.30, 0.24), (0.42, 0.32), (0.54, 0.28), (0.90, 0.20))):
            tube("stake", [V((k * x, -0.12 + 0.02 * i, 0)), V((k * x, -0.12 + 0.02 * i, tall * 0.75)), V((k * x, -0.12 + 0.02 * i, tall))], [0.036, 0.034, 0.003], "wood", 10, 8)
    p.embers((0, -0.04, 1.0), 2.0, 0.6, 5)
    return p


# ---------- Sleeping giants ----------
def head_of_stone(p, rows, y, look, bumps=0.05, seed=1):
    """Rings of (height, half width, half depth) with flat sides, like a cliff."""
    rng = random.Random(seed)
    n = 11
    rough = [[1 + rng.uniform(-bumps, bumps) for _ in range(n)] for _ in rows]
    rings = [[V((math.cos((j + 0.5) / n * math.tau) * w * rough[i][j], y + math.sin((j + 0.5) / n * math.tau) * d * rough[i][j], z)) for j in range(n)] for i, (z, w, d) in enumerate(rows)]
    return loft("giant", rings, look, smooth=False)


def brows(p, x, y, z, size, look):
    for k in (-1, 1):
        rock(p, (k * x, y, z), (size, size * 0.40, size * 0.30), look, None, seed=8 + k)


def site(element):
    palette = {"fire": FIRE, "water": WATER, "earth": EARTH, "air": AIR}[element]
    p = Place(**palette)
    if element == "fire":
        p.colours |= {"stone": "#7a5060", "ground": "#33202c", "leather": "#4a2c3c"}
        p.ground(0.62, 0.54)
        head_of_stone(p, [(0, 0.44, 0.32), (0.22, 0.38, 0.29), (0.42, 0.27, 0.23), (0.56, 0.185, 0.17), (0.60, 0.15, 0.13)], 0.36, "stone", seed=3)
        for i, x in enumerate((-0.11, 0.0, 0.11)):
            p.flame((x, 0.30, 0.54), (0.26, 0.42, 0.30)[i], 0.085, i * 0.4)
        for x, y, r, z in ((-0.50, 0.30, 0.075, 0.30), (0.52, 0.32, 0.080, 0.36), (-0.40, 0.44, 0.080, 0.46), (0.42, 0.46, 0.085, 0.52)):
            crag(p, x, y, r, z, int(z * 100), moss=False)
        for k in (-1, 1):
            tube("horn", [V((k * 0.24, 0.16, 0.36)), V((k * 0.40, 0.10, 0.42)), V((k * 0.46, 0.08, 0.64))], [0.080, 0.058, 0.003], "leather", 16, 10)
            runes(p, k * 0.42, -0.06, 0.0, 0.10, "deep")
        eyes(p, 0.125, 0.045, 0.335, 0.066)
        brows(p, 0.135, 0.02, 0.425, 0.13, "leather")
        p.flat([(-0.20, 0), (-0.18, 0.15), (-0.08, 0.215), (0.08, 0.215), (0.18, 0.15), (0.20, 0)], "hollow", (0, 0.02, 0))
        for n, (look, r) in enumerate((("deep", 0.135), ("warm", 0.085), ("hot", 0.026))):
            path = curve([V((0, -0.005 - 0.01 * n, 0.15)), V((0, -0.05 - 0.01 * n, 0.05)), V((0.0, -0.18 - 0.01 * n, 0.03))], ROWS)
            p.ribbon(look, lambda now, path=path, r=r: [(m + V((0.010 * math.sin(math.tau * (now.loop - i / LAST)), 0, 0)), r * (0.75 + 0.95 * (i / LAST) ** 2) * (1 + 0.05 * math.sin(math.tau * (now.loop * 2 - i / LAST * 1.5))) * (1 if i < LAST - 6 else max(0.02, math.sqrt(1 - ((i - LAST + 6) / 6) ** 2)))) for i, m in enumerate(path)])
        for x, tall in ((-0.12, 0.10), (-0.04, 0.07), (0.04, 0.07), (0.12, 0.10)):
            tube("fang", [V((x, -0.045, 0.22)), V((x, -0.05, 0.22 - tall))], [0.028, 0.002], "bone", 6, 7)
        p.embers((0, 0.0, 0.50), 0.7, 0.62, 6)
    elif element == "water":
        p.colours |= {"stone": "#7f8aa6", "ground": "#28365c", "leather": "#4c587c"}
        p.ground(0.62, 0.54)
        for x, y, wide, tall, lean in ((-0.31, 0.40, 0.12, 0.34, -0.34), (0.31, 0.40, 0.12, 0.34, 0.34), (-0.17, 0.42, 0.13, 0.46, -0.16), (0.17, 0.42, 0.13, 0.46, 0.16), (0, 0.44, 0.15, 0.56, 0)):
            crystal(p, x, y, wide, tall, lean, 0.44)
        head_of_stone(p, [(0, 0.42, 0.31), (0.24, 0.43, 0.32), (0.44, 0.34, 0.27), (0.56, 0.17, 0.15)], 0.36, "stone", 0.04, seed=6)
        eyes(p, 0.20, 0.02, 0.345, 0.062)
        brows(p, 0.215, 0.00, 0.435, 0.13, "leather")
        for k in (-1, 1):
            ball("moss", (k * 0.33, 0.12, 0.42), (0.11, 0.09, 0.12), "leaf")
            ball("moss", (k * 0.40, 0.10, 0.31), (0.06, 0.06, 0.12), "leaf")
        p.flat([(-0.21, 0), (-0.19, 0.18), (0, 0.255), (0.19, 0.18), (0.21, 0)], "hollow", (0, 0.02, 0))
        for n, (look, r) in enumerate((("deep", 0.145), ("warm", 0.095), ("hot", 0.020))):
            p.ribbon(look, lambda now, r=r, n=n: [(V((0.05 * (n == 2) * math.sin(math.tau * now.loop), -0.01 - 0.012 * n - 0.03 * q, 0.215 * (1 - q * q))), r * (0.85 + 0.25 * q) * (1 + 0.05 * math.sin(math.tau * (now.loop * 3 - q * 2)))) for q in (i / LAST for i in range(ROWS))])
        for x, tall in ((-0.14, 0.11), (-0.06, 0.07), (0.06, 0.07), (0.14, 0.11)):
            tube("fang", [V((x, -0.05, 0.25)), V((x, -0.055, 0.25 - tall))], [0.030, 0.002], "bone", 6, 7)
        # The pool, and rings that spread on it.
        disc = lambda r: lambda now: [(V((r * (q * 2 - 1), -0.09, -0.012)), r * 0.24 * math.sqrt(max(0.0001, 1 - (q * 2 - 1) ** 2))) for q in (i / LAST for i in range(ROWS))]
        ball("pool", (0, -0.03, -0.004), (0.50, 0.30, 0.018), "deep")
        for late in (0, 0.5):
            for half in (0, 1):
                def ripple(now, late=late, half=half):
                    t = (now.loop + late) % 1
                    r = 0.12 + 0.34 * t
                    return [(V((math.cos(a) * r, -0.06 + math.sin(a) * r * 0.55, 0.035)), 0.011 * (1 - t) + 0.001) for a in (math.pi * (half + i / LAST) for i in range(ROWS))]
                p.ribbon("warm", ripple)
        for i in range(6):
            p.dot("hot", lambda now, i=i: (lambda t: (V(((i - 2.5) * 0.065 * (0.7 + t * 0.5), -0.12, 0.03 + 0.10 * math.sin(math.pi * t))), 0.026 * (1 - 0.6 * t)))((now.loop * 2 + i / 6) % 1))
        pebbles(p, [(-0.50, -0.06, 0.085), (-0.40, -0.16, 0.06), (0.46, -0.12, 0.08), (0.56, -0.02, 0.06)])
    elif element == "earth":
        p.colours |= {"stone": "#8b8896", "ground": "#34402c", "leather": "#565264"}
        p.ground(0.62, 0.54)
        for x, y, wide, tall, lean in ((-0.36, 0.40, 0.14, 0.32, -0.62), (0.36, 0.40, 0.14, 0.34, 0.62), (-0.20, 0.42, 0.16, 0.42, -0.28), (0.21, 0.42, 0.15, 0.40, 0.30), (0, 0.44, 0.19, 0.52, 0.02)):
            crystal(p, x, y, wide, tall, lean, 0.46)
        head_of_stone(p, [(0, 0.40, 0.31), (0.22, 0.43, 0.32), (0.42, 0.37, 0.29), (0.55, 0.20, 0.18)], 0.36, "stone", 0.04, seed=9)
        for i in range(9):
            a = (i - 4) * 0.36
            ball("moss", (math.sin(a) * 0.36, 0.36 - math.cos(a) * 0.29, 0.47 - 0.035 * abs(i - 4) - 0.02 * (i % 2)), (0.12, 0.09, 0.085), "leaf")
        ball("moss", (0, 0.36, 0.52), (0.34, 0.26, 0.09), "leaf")
        eyes(p, 0.165, 0.01, 0.245, 0.068)
        brows(p, 0.175, -0.015, 0.345, 0.145, "leather")
        rock(p, (0, -0.01, 0.20), (0.075, 0.07, 0.14), "stone", None, seed=12)
        p.flat([(-0.20, 0.02), (-0.15, 0.085), (0.15, 0.085), (0.20, 0.02), (0.13, 0.0), (-0.13, 0.0)], "hollow", (0, -0.015, 0))
        for k in (-1, 1):
            tube("fang", [V((k * 0.10, -0.05, -0.01)), V((k * 0.10, -0.05, 0.12))], [0.032, 0.002], "bone", 6, 7)
            runes(p, k * 0.335, 0.035, 0.06, 0.15)
        for x, y, wide, tall, lean in ((-0.52, 0.0, 0.10, 0.23, -0.22), (-0.43, -0.10, 0.08, 0.15, 0.2), (0.53, 0.0, 0.10, 0.25, 0.22), (0.43, -0.10, 0.07, 0.14, -0.2)):
            crystal(p, x, y, wide, tall, lean)
        p.embers((0, -0.06, 0.05), 1.1, 0.75, 7, 0.022)
    else:
        p.colours |= {"stone": "#7c86a0", "ground": "#3a4a58", "leather": "#56607a"}
        p.ground(0.62, 0.54)
        for k in (-1, 1):
            line = [V((k * 0.26, 0.10, 0.0)), V((k * 0.52, 0.16, 0.22)), V((k * 0.56, 0.18, 0.55)), V((k * 0.36, 0.18, 0.92))]
            tube("horn", line, [0.13, 0.115, 0.080, 0.004], "stone", 30, 9, smooth=False)
            for q in (0.18, 0.42, 0.64):
                m = curve(line, 51)
                a, b = m[int(q * 50)], m[int(q * 50) + 3]
                r = 0.128 - 0.075 * q
                tube("band", [a, b], [r, r], "warm", 4, 10)
            for i, dz in enumerate((0.0, -0.10)):
                def streamer_(now, k=k, i=i, dz=dz):
                    root = V((k * 0.52, 0.02, 0.62 + dz))
                    return [(root + V((k * -0.02 + 0.24 * q, 0, -0.05 * q + 0.035 * math.sin(math.tau * (now.loop + 0.3 * i - q)) * q)), 0.030 * (1 - 0.8 * q)) for q in (j / LAST for j in range(ROWS))]
                p.ribbon("burn" if i == 0 else "hot", streamer_)
        rings_of_wind(p, lambda now: V((0, 0.16, 0)), 0.04, 0.92, 0.10, 0.34, count=7, rounds=1)
        eyes(p, 0.115, -0.16, 0.52, 0.066)
        p.colours |= {"burn": "#ff8a34"}
        pebbles(p, [(-0.46, -0.08, 0.075), (0.48, -0.06, 0.08), (0.36, -0.14, 0.05)])
        p.embers((0, -0.10, 0.1), 0.8, 0.8, 5, 0.020, "hot")
    return p


# ---------- The rest ----------
def great_lodge():
    p = Place(cloth="#6a4a3c", second="#4a2f38", third="#d8a24a", leaf="#5f8a3c", hot="#fff6c8", warm="#ffc04a", deep="#ff7a1c")
    p.view = (3.4, 3.0, -0.60, 0.0)
    p.ground(0.80, 0.62)
    dome(p, 0.70, 0.50, 0.62, "cloth", ribs=7, y=0.74)
    for a0, a1 in ((-1.7, -0.9), (0.9, 1.7)):
        p.patch(a0, a1, 0.45, 0.80, "leaf", 0.03)
    # Half a skull of something enormous. Its mouth is the door.
    rows = [(0.16, 0.36, 0.26, 0.30), (0.30, 0.41, 0.33, 0.34), (0.46, 0.42, 0.34, 0.36), (0.60, 0.36, 0.28, 0.32), (0.70, 0.24, 0.18, 0.22), (0.745, 0.06, 0.05, 0.06)]
    rings = []
    for i in range(24):
        z = lerp(0.16, 0.745, i / 23)
        w, front, back = table(rows, z)
        ring = []
        for j in range(44):
            a = j / 44 * math.tau
            c, s = (math.copysign(abs(x) ** 0.86, x) for x in (math.cos(a), math.sin(a)))
            # The edge of the jaw is higher in the middle, so that people can walk in.
            lift = max(0, 0.16 - (w * c) ** 2 * 1.3) * (1 - i / 23) if s < 0 else 0
            ring.append(V((w * c, 0.36 + (back if s > 0 else front) * s, z + lift)))
        rings.append(ring)
    loft("skull", rings, "bone")
    for k in (-1, 1):
        ball("socket", (k * 0.185, 0.065, 0.485), (0.120, 0.050, 0.095), "hollow", Matrix.Rotation(-k * 0.25, 3, "Y"))
        ball("nose", (k * 0.030, 0.005, 0.365), (0.018, 0.03, 0.034), "hollow", Matrix.Rotation(k * 0.3, 3, "Y"))
        horn(p, [V((k * 0.33, 0.30, 0.56)), V((k * 0.52, 0.26, 0.60)), V((k * 0.66, 0.24, 0.76)), V((k * 0.60, 0.22, 1.02))], [0.092, 0.080, 0.058, 0.003])
        tube("band", [V((k * 0.44, 0.275, 0.575)), V((k * 0.50, 0.265, 0.59))], [0.092, 0.090], "third", 5, 12)
        for x, tall in ((0.315, 0.24), (0.235, 0.15), (0.165, 0.10)):
            top = 0.16 + max(0, 0.16 - x * x * 1.3) + 0.03
            tube("fang", [V((k * x, 0.10 + x * 0.2, top)), V((k * x, 0.07 + x * 0.2, top - tall * 0.5)), V((k * x * 0.98, 0.08 + x * 0.2, top - tall))], [0.038, 0.030, 0.002], "bone", 10, 9)
        tube("mark", [V((k * 0.11, 0.045, 0.655)), V((0, 0.055, 0.605))], [0.012, 0.018], "third", 8, 8)
        # Asleep: a thin line of light. Awake: eyes.
        p.ribbon("warm", lambda now, k=k: [(V((k * (0.185 + 0.075 * (q * 2 - 1)), 0.005, 0.475 - 0.018 * (1 - (q * 2 - 1) ** 2))), 0.007 * math.sin(math.pi * q) + 0.001) for q in (i / LAST for i in range(ROWS))] if now.movement == "idle" else None)
        for n, (look, r) in enumerate((("deep", 0.088), ("warm", 0.066), ("hot", 0.034))):
            def eye(now, k=k, r=r, n=n):
                if now.movement == "idle":
                    return None
                strong = 1 + 0.10 * math.sin(math.tau * now.loop * 2) if now.movement == "awake" else 1 + 0.45 * power(now.phase)
                return [(V((k * 0.185 + r * strong * (q * 2 - 1) * 1.1, 0.010 - 0.012 * n, 0.485 + 0.10 * k * r * (q * 2 - 1))), r * strong * 0.72 * math.sqrt(max(0.0001, 1 - (q * 2 - 1) ** 2))) for q in (i / LAST for i in range(ROWS))]
            p.ribbon(look, eye)
    power = lambda t: min(1.0, t * 6, (1 - t) * 2)
    p.flat([(-0.29, 0), (-0.27, 0.20), (-0.16, 0.33), (0.16, 0.33), (0.27, 0.20), (0.29, 0)], "hollow", (0, 0.13, 0))
    for n, (look, k) in enumerate((("deep", 0.80), ("warm", 0.56), ("hot", 0.30))):
        def inside(now, k=k, n=n):
            if now.movement == "idle":
                return None
            s = k * (1 + 0.05 * math.sin(math.tau * (now.loop * 2 + n * 0.2)) if now.movement == "awake" else 0.4 + 0.75 * power(now.phase))
            return [(V((0.26 * s * (q * 2 - 1), 0.10 - 0.01 * n, 0.15 * s)), 0.17 * s * math.sqrt(max(0.0001, 1 - (q * 2 - 1) ** 4)) ** 0.8) for q in (i / LAST for i in range(ROWS))]
        p.ribbon(look, inside)
    # A roar: rings of light that leave its mouth.
    for i in range(3):
        for half in (0, 1):
            def shout(now, i=i, half=half):
                t = (now.phase - 0.08 - i * 0.16) / 0.5
                if now.movement != "roar" or not 0 < t < 1:
                    return None
                r = 0.20 + 0.62 * t
                return [(V((math.cos(a) * r, -0.12, 0.26 + math.sin(a) * r * 0.62)), 0.045 * (1 - t) * max(0.02, math.sin(math.pi * (a % math.pi) / math.pi)) ** 0.5) for a in (math.pi * (half + i / LAST) for i in range(ROWS))]
            p.ribbon(("deep", "warm", "hot")[i], shout)
    p.moves = {"idle": (16, 2.0, True, lambda t: {}), "awake": (16, 2.0, True, lambda t: {}), "roar": (12, 0.9, False, lambda t: {})}
    return p


def altar():
    p = Place(stone="#8a86a0", leather="#4a4662")
    p.view = (1.8, 2.0, -0.40, 0.0)
    p.ground(0.24, 0.20, 0.02)
    tube("foot", [V((0, 0, 0)), V((0, 0, 0.12)), V((0, 0, 0.26))], [0.135, 0.075, 0.115], "stone", 12, 8, smooth=False)
    tube("bowl", [V((0, 0, 0.22)), V((0, 0, 0.29)), V((0, 0, 0.36))], [0.09, 0.19, 0.225], "stone", 10, 10, smooth=False)
    tube("rim", [V((0, 0, 0.345)), V((0, 0, 0.385))], [0.240, 0.240], "leather", 4, 10, smooth=False)
    ball("inside", (0, 0, 0.386), (0.195, 0.195, 0.012), "hollow")
    for k in (-1, 0, 1):
        tube("claw", [V((k * 0.17, -0.10 - 0.09 * (k == 0), 0.20)), V((k * 0.23, -0.12 - 0.13 * (k == 0), 0.32)), V((k * 0.22, -0.12 - 0.11 * (k == 0), 0.45))], [0.026, 0.024, 0.002], "bone", 10, 8)
    on = lambda name: lambda now: 1.0 if now.movement == name else 0.0
    for i, x in enumerate((-0.09, 0.09, 0.0)):
        p.flame((x, -0.03, 0.375), (0.26, 0.28, 0.42)[i], 0.085, i * 0.37, when=on("fire"))
    pool = lambda name, r, z=0.40, dy=0.0: lambda now: (V((0, 0, 0)), 0) and None if now.movement != name else [(V((r * (q * 2 - 1), -0.05 - dy, z)), r * 0.30 * math.sqrt(max(0.0001, 1 - (q * 2 - 1) ** 2))) for q in (i / LAST for i in range(ROWS))]
    for n, (look, r) in enumerate((("deep", 0.185), ("warm", 0.130), ("hot", 0.055))):
        p.ribbon(look, pool("water", r, 0.40, 0.01 * n))
    for i in range(5):
        for n, look in enumerate(("deep", "warm")):
            def jet(now, i=i, n=n):
                if now.movement != "water":
                    return None
                way = (i - 2) * 0.085
                tall = 0.34 - 0.05 * abs(i - 2) + 0.03 * math.sin(math.tau * (now.loop * 2 + i * 0.2))
                return [(V((way * q * 1.6, -0.07 - 0.01 * n, 0.40 + 4 * tall * q * (1 - q) * (0.85 if i == 2 else 1))), (0.030, 0.015)[n] * (1 - 0.6 * q) * (1 + 0.3 * math.sin(math.tau * (now.loop * 3 - q * 2)))) for q in (j / LAST * (0.5 if i == 2 else 1) for j in range(ROWS))]
            p.ribbon(look, jet)
    for i, (x, tall, wide, lean) in enumerate(((-0.10, 0.27, 0.10, -0.38), (0.10, 0.27, 0.10, 0.38), (0.0, 0.42, 0.135, 0.0))):
        for n, (look, shape) in enumerate((("deep", ((0, 0.8), (0.70, 1.0), (1, 0.0))), ("warm", ((0, 0.45), (0.70, 0.6), (1, 0.0))), ("hot", ((0.45, 0.0), (0.72, 0.30), (0.97, 0.0))))):
            def gem(now, x=x, tall=tall, wide=wide, lean=lean, n=n, shape=shape, i=i):
                if now.movement != "earth":
                    return None
                up = V((math.sin(lean), 0, math.cos(lean)))
                side = V((up.z, 0, -up.x))
                rise = 0.012 * math.sin(math.tau * (now.loop + i * 0.3))
                rows_ = [(q, shape[0][1] + (shape[1][1] - shape[0][1]) * (q - shape[0][0]) / (shape[1][0] - shape[0][0]) if q < shape[1][0] else shape[1][1] * (shape[2][0] - q) / (shape[2][0] - shape[1][0])) for q in (lerp(shape[0][0], shape[2][0], j / LAST) for j in range(ROWS))]
                return [(V((x, -0.05 - 0.012 * n, 0.37 + rise)) + up * tall * q - side * (0.10 * wide * n), wide / 2 * max(0.002, w)) for q, w in rows_]
            p.ribbon(look, gem)
    rings = Place.__new__(Place)
    rings.flows = []
    rings_of_wind(rings, lambda now: V((0, -0.02, 0)), 0.42, 0.84, 0.06, 0.19, count=5, rounds=2)
    for flow in rings.flows:
        shape = flow.shape
        flow.shape = lambda now, shape=shape: shape(now) if now.movement == "air" else None
        p.flows.append(flow)
    plain = p.colours
    p.colours = lambda movement, phase: {**plain, **{"fire": FIRE, "water": WATER, "earth": EARTH, "air": AIR}.get(movement, FIRE)}
    p.moves = {name: (16, 2.0, True, lambda t: {}) for name in ("idle", "fire", "water", "earth", "air")}
    return p


def plot():
    p = Place(ground="#7a5a44", leather="#4a3240", stone="#8f8a9c", warm="#ffc04a")
    p.ground(0.54, 0.44, 0.16, "leather")
    ball("dirt", (0, 0.16, -0.005), (0.47, 0.37, 0.035), "ground")
    rng = random.Random(3)
    for i in range(15):
        a = i / 15 * math.tau + rng.uniform(-0.08, 0.08)
        r = rng.uniform(0.060, 0.090)
        rock(p, (math.cos(a) * 0.52, 0.16 + math.sin(a) * 0.43, r * 0.45), (r, r * 0.85, r * 0.72), "stone", None, seed=i + 40)
    for i in range(5):
        a = rng.uniform(0, math.tau)
        ball("clod", (math.cos(a) * 0.26, 0.16 + math.sin(a) * 0.18, 0.026), (0.05, 0.04, 0.010), "leather")
    pennant(p, -0.42, 0.40, 0.34, "warm", 0.0, 1)
    pennant(p, 0.42, 0.40, 0.34, "warm", 0.4, 1)
    return p


def build(folder, level=1):
    if folder.endswith("-site"):
        return site(folder[:-5])
    if folder.startswith("castle"):
        return castle(folder.endswith("enemy"))
    if folder == "great-lodge":
        return great_lodge()
    if folder == "altar":
        return altar()
    if folder == "plot":
        return plot()
    return lodge(folder[: -len("-lodge")], level)
