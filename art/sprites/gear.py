"""Things that several fighters share: trails, skirts, skulls, wind, and how arms and legs are dressed."""
from body import *


def slash(fig, s, inner, outer, look, late, long, depth):
    """The path of a tool, drawn behind it while it is fast. It is widest at the tool."""
    ob = fig.ribbon(look, None)

    def points(now):
        power = now.pose["trail"]
        if power <= 0.03:
            return None
        out = []
        for i in range(ROWS):
            q = i / LAST
            old = now.before(late + long * power * (1 - q))
            a, b = old.at(f"tool{s}", inner), old.at(f"tool{s}", outer)
            start = b.lerp(a, q**0.8 * min(1, power * 1.3))
            out += [v + V((0, depth, 0)) for v in (start, start.lerp(b, 0.5), b)]
        return out
    fig.flows[-1].shape = points
    return ob


def limbs(f, skin="skin", glove="cloth", boot="leather", cuff="metal", hand="leather", arm=1.0, leg=1.0, sleeve=None):
    for s in SIDES:
        f.limb(f"arm{s}", f"fore{s}", [r * arm for r in (0.040, 0.036, 0.031, 0.031, 0.024)], skin)
        f.tie(ball("shoulder", f.joint(f"arm{s}"), (0.050 * arm, 0.049 * arm, 0.049 * arm), sleeve or skin), f"arm{s}", "chest")
        if sleeve:
            f.limb(f"arm{s}", f"fore{s}", [r * arm for r in (0.052, 0.050, 0.050, 0.056)], sleeve, 0.0, 1.05)
        f.limb(f"arm{s}", f"fore{s}", [r * arm for r in (0.040, 0.041, 0.036, 0.037)], glove, 1.18, 1.98)
        for q, r in ((1.20, 0.043), (1.94, 0.039)):
            f.ring(f"arm{s}", f"fore{s}", q, r * arm, 0.033, cuff)
        f.hand(s, hand, 0.040 * arm)
        f.limb(f"leg{s}", f"shin{s}", [r * leg for r in (0.074, 0.070, 0.054, 0.044, 0.036, 0.028)], skin if boot != "leather" else skin)
        f.limb(f"leg{s}", f"shin{s}", [r * leg for r in (0.052, 0.054, 0.048, 0.037, 0.038)], boot, 1.02, 2.0)
        f.ring(f"leg{s}", f"shin{s}", 1.06, 0.058 * leg, 0.04, cuff)
        f.ring(f"leg{s}", f"shin{s}", 1.86, 0.043 * leg, 0.03, cuff)
        f.foot(s, boot, cuff, 0.042 * leg)


def trousers(f, look, wide=1.0):
    for s in SIDES:
        f.limb(f"leg{s}", f"shin{s}", [r * wide for r in (0.082, 0.082, 0.072, 0.062, 0.058)], look, 0.0, 1.10)


def skirt(f, panels, z=0.825):
    """Panels that swing: name, (x, y), half width, length, look, how far it stands out, and its end."""
    z += f.drop
    for name, (x, y), wide, long, look, spread, tail in panels:
        out = V((x, y, 0)).normalized()
        c = f.chain(name, "hips", [V((x, y, z)) + out * 0.10 * q * (0.6 + spread * 0.5) - V((0, 0, long * q)) for q in (0, 0.34, 0.67, 1)], stiff=0.30, wind=0.6)
        f.cloth(c, look, (wide * 0.8, wide, wide * 1.05), 0.014, tail, outward=out)
        if tail == "point":
            f.cloth(c, "metal", (wide * 0.16, wide * 0.16, wide * 0.18), 0, "point", thick=0.020, outward=out)


def side_locks(f, long=0.17, wide=0.024, look="hair"):
    for k in (-1, 1):
        a = k * 1.40
        c = f.chain(f"side{k}", "head", [f.H(on_head(a, 0.01, 0.012)), f.H(on_head(a, -0.075, 0.012)), f.H(on_head(a, -0.075, 0.010) + V((k * 0.004, -0.004, -long / 2))), f.H(on_head(a, -0.075, 0.008) + V((-k * 0.010, -0.010, -long)))], stiff=0.22, wind=0.6)
        f.lock(c.rest, wide, V((k, -0.5, 0)), look, c, full=0.35, root=0.8)


def streamer(f, name, bone, start, way, wide, look, stiff=0.08, weight=0.25, wind=1.8, flutter=2.6, tail="point", count=5, outward=(-1, 0, 0.5)):
    """A long scarf that flies behind."""
    c = f.chain(name, bone, [V(start) + V(way) * (i / count) for i in range(count + 1)], stiff=stiff, weight=weight, wind=wind, flutter=flutter)
    f.cloth(c, look, wide, 0.0, tail, outward=outward)
    return c


def bone_skull(f, rows, place, eyes, look="bone", bone="head", square=2.6):
    """A skull from (place along the nose, half width, up, down). `place` puts a point on the figure. The nose points to -y."""
    rings, n = [], 24
    for i in range(n):
        y = lerp(rows[0][0], rows[-1][0], i / (n - 1))
        w, up, down = table(rows, y)
        ring = []
        for j in range(20):
            c, s = math.cos(j / 20 * math.tau), math.sin(j / 20 * math.tau)
            c, s = (math.copysign(abs(x) ** (2 / square), x) for x in (c, s))
            ring.append(place(V((w * c, -y, up * s if s > 0 else down * s))))
        rings.append(ring)
    f.tie(loft("skull", rings, look), bone)
    for k in (-1, 1):
        for (x, y, z), size, name in eyes:
            f.tie(ball("socket", place(V((k * x, y, z))), size, name), bone)


def horn(f, points, sizes, look="bone", bone="head"):
    return f.tie(tube("horn", points, sizes, look, 18, 12), bone)


def rock(f, middle, size, look, bone, seed=1, points=10):
    """A stone with flat sides."""
    rng = random.Random(seed)
    import bmesh
    import bpy
    bm = bmesh.new()
    for _ in range(points + 8):
        v = V((rng.gauss(0, 1), rng.gauss(0, 1), rng.gauss(0, 1))).normalized()
        bm.verts.new(V(middle) + V((v.x * size[0], v.y * size[1], v.z * size[2])))
    bmesh.ops.convex_hull(bm, input=bm.verts)
    mesh = bpy.data.meshes.new("rock")
    bm.to_mesh(mesh)
    bm.free()
    mesh.materials.append(None)
    ob = bpy.data.objects.new("rock", mesh)
    ob["look"] = look
    bpy.context.scene.collection.objects.link(ob)
    return f.tie(ob, bone) if bone else ob


def rings_of_wind(f, middle, low, high, foot, top, count=5, looks=("deep", "warm", "hot"), rounds=2, back=True):
    """A whirlwind: flat rings, each a little further around. `middle(now)` is where it stands."""
    for i in range(count):
        q = i / (count - 1)
        for n, look in enumerate(looks[: 3 if i % 2 else 2]):
            def shape(now, q=q, n=n, i=i):
                m = middle(now)
                a0 = math.tau * (now.loop * rounds + i * 0.31) + n * 0.16
                r = lerp(foot, top, q**0.8) * (1 + 0.06 * math.sin(math.tau * (now.loop * rounds + q)))
                sway = 0.05 * math.sin(math.tau * (now.loop + q * 0.8)) * q
                line = []
                for j in range(ROWS):
                    t = j / LAST
                    a = a0 + t * math.tau * (0.80 - 0.05 * n)
                    line.append((m + V((math.cos(a) * r + sway, math.sin(a) * r * 0.6 - 0.012 * n, lerp(low, high, q) + math.sin(a) * r * 0.22)), 0.058 * (1, 0.55, 0.22)[n] * (0.5 + 0.9 * q) * max(0.02, math.sin(math.pi * t)) ** 0.6))
                return line
            f.ribbon(look, shape)


def crescent(middle, r, start, end, wide, flat=1.0, depth=0.0):
    """A thin moon as a line with widths."""
    out = []
    for i in range(ROWS):
        q = i / LAST
        a = lerp(start, end, q)
        out.append((middle + V((math.cos(a) * r, depth, math.sin(a) * r * flat)), wide * max(0.01, math.sin(math.pi * q)) ** 0.8))
    return out


__all__ = [n for n in dir() if not n.startswith("_")]
