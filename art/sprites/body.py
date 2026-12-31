"""What every fighter is made of: a body, a painted face, locks of hair, cloth, and fire that moves."""
import math
import random

import bpy
from mathutils import Matrix
from shapes import ball, bend, clamp, curve, lerp, link, loft, plate, soften, solid, surface, table, tube

from rig import SIDES, TURN, V, Rig

HEAD = [(-0.146, 0.008, 0.085, -0.05), (-0.140, 0.020, 0.092, -0.02), (-0.124, 0.040, 0.0965, 0.01), (-0.098, 0.063, 0.098, 0.045), (-0.066, 0.080, 0.097, 0.085), (-0.03, 0.090, 0.096, 0.110), (0.01, 0.098, 0.099, 0.122), (0.05, 0.102, 0.103, 0.124), (0.10, 0.091, 0.09, 0.108), (0.135, 0.062, 0.058, 0.07), (0.152, 0.008, 0.006, 0.01)]
WORLD = Matrix.Rotation(TURN, 4, "Z")
AWAY = V((0, 0, -60))
# How finely everything that flows is drawn.
ROWS = 28
LAST = ROWS - 1


def on_head(a, z, grow=0.0):
    """A place around the head. The angle is 0 in front and grows to its left."""
    w, front, back = table(HEAD, clamp(z, -0.146, 0.150))
    c = math.cos(a)
    return V(((w + grow) * math.sin(a), -((front if c > 0 else back) + grow) * c, z))


def attribute(ob, **values):
    for name, v in values.items():
        ob.data.attributes.new(name, "FLOAT", "POINT").data.foreach_set("value", v)


class Flow:
    """A shape that is worked out anew for each picture, such as a flame. It lives in the space of the screen."""

    def __init__(self, ob, shape):
        self.ob, self.shape = ob, shape

    def update(self, now):
        points = self.shape(now)
        self.ob.data.vertices.foreach_set("co", [c for p in (points or [AWAY] * len(self.ob.data.vertices)) for c in p])
        self.ob.data.update()


class Figure(Rig):
    def __init__(self, seed=5, big=1.62, bulk=1.16, **build):
        super().__init__(build)
        self.rng = random.Random(seed)
        self.big, self.bulk = big, bulk
        self.flows = []
        # The chin rests just above the neck.
        self.centre = V((0, -0.012, self.build["head"] + 0.146 * big))

    def H(self, v):
        return self.centre + V(v) * self.big

    # ---------- Body ----------
    def torso(self, rows, look, *bones, square=2.2, puff=0.0):
        rings = []
        lows, highs = rows[0][0], rows[-1][0]
        for i in range(26):
            z = lerp(lows, highs, i / 25)
            w, front, back = table(rows, z)
            z += self.drop
            ring = []
            for j in range(36):
                a = j / 36 * math.tau
                c, s = math.cos(a), math.sin(a)
                c, s = (math.copysign(abs(x) ** (2 / square), x) for x in (c, s))
                fold = 1 + puff * math.sin(a * 11 + z * 30)
                ring.append(V((w * c * fold, (back if s > 0 else front) * s * fold, z)))
            rings.append(ring)
        return self.tie(loft("torso", rings, look), *(bones or ("hips", "waist", "chest")), blend=0.08)

    def limb(self, first, second, sizes, look, start=0.0, end=2.0, around=16):
        """A tube along two bones. Places run from 0 at the first joint to 2 at the last."""
        a, b, c = self.joint(first), self.joint(second), self.joint(second, 1)
        at = lambda q: a.lerp(b, q) if q <= 1 else b.lerp(c, q - 1)
        sizes = [r * self.bulk for r in sizes]
        n = max(6, len(sizes) * 5)
        ob = tube("limb", [at(lerp(start, end, i / (len(sizes) * 2))) for i in range(len(sizes) * 2 + 1)], sizes, look, n, around)
        return self.tie(ob, first, second)

    def ring(self, first, second, q, r, wide, look):
        a, b, c = self.joint(first), self.joint(second), self.joint(second, 1)
        at = lambda q: a.lerp(b, q) if q <= 1 else b.lerp(c, q - 1)
        r *= self.bulk
        return self.tie(tube("ring", [at(q - wide), at(q + wide)], [r, r], look, 4, 16), first if q < 1 else second)

    def hand(self, s, look, r=0.040):
        r *= self.bulk
        a, b = self.joint(f"hand{s}"), self.joint(f"hand{s}", 1)
        self.tie(ball("fist", a.lerp(b, 0.62), (r, r * 0.95, r * 1.02), look), f"hand{s}")
        k = SIDES[s]
        self.tie(tube("thumb", [a.lerp(b, 0.4) + V((-k * r * 0.5, -r * 0.7, 0)), a.lerp(b, 0.9) + V((-k * r * 0.3, -r * 1.05, 0))], [r * 0.42, r * 0.34], look, 6, 8), f"hand{s}")

    def foot(self, s, look, sole, r=0.042, long=0.135):
        r, long = r * self.bulk, long * 1.08
        at = self.joint(f"foot{s}")
        heel = at + V((0, 0.030, -0.030))
        self.tie(tube("foot", [heel, at + V((0, -0.018, -0.014)), at + V((0, -long * 0.62, -0.036)), at + V((0, -long, -0.046))], [(r * 0.92, 0.036), (r, 0.044), (r * 0.98, 0.028), (r * 0.5, 0.016)], look, 14, 14, out=V((0, 0, 1)), square=2.3), f"foot{s}")
        self.tie(tube("sole", [heel + V((0, 0.004, -0.030)), at + V((0, -long * 0.6, -0.062)), at + V((0, -long * 1.06, -0.060))], [(r * 0.98, 0.009), (r * 1.06, 0.009), (r * 0.5, 0.007)], sole, 10, 12, out=V((0, 0, 1)), square=3), f"foot{s}")

    # ---------- Head ----------
    def face(self, look="face", eye=1.0, brow=0.35, stern=1.0, mouth=True, lashes=True, marks=None):
        # Large enough to be seen in a unit of 100 pixels.
        eye = min(1.34, eye * 1.18)
        rings = []
        for i in range(44):
            z = -0.146 + 0.298 * (1 - math.cos(i / 43 * math.pi)) / 2
            ring = []
            for j in range(56):
                v = on_head(j / 56 * math.tau, z)
                if v.y < 0:
                    g = lambda x, sx, zz, sz: math.exp(-((x / sx) ** 2) - ((v.z - zz) / sz) ** 2)
                    v.y -= 0.012 * g(v.x, 0.008, -0.074, 0.010) + 0.004 * g(v.x, 0.008, -0.056, 0.018)
                    v.y += 0.004 * g(abs(v.x) - 0.042, 0.022, -0.030, 0.020)
                ring.append(v)
            rings.append(ring)
        head = loft("face", [[self.H(v) for v in r] for r in rings], look)
        normals = [((v.co - self.centre - V((0, 0, 0.0))) * 1.0) for v in head.data.vertices]
        # Lit like a smooth ball, so that shadows on it are simple shapes.
        head.data.normals_split_custom_set_from_vertices([(n + V((0, n.y * 0.25, 0))).normalized() for n in normals])
        self.tie(head, "head")
        tree = surface(head)

        def on(x, z, lift):
            hit = tree.ray_cast(self.H((x, -0.3, z)), V((0, 1, 0)))[0]
            return (hit or self.H((x, -0.09, z))) - V((0, lift * self.big, 0))

        def decal(top, low, us, lift, name, bone="head"):
            verts, faces, rows = [], [], 5
            for u in us:
                (x1, z1), (x2, z2) = top(u), low(u)
                verts += [on(lerp(x1, x2, k / (rows - 1)), lerp(z1, z2, k / (rows - 1)), lift) for k in range(rows)]
            for i in range(len(us) - 1):
                faces += [(i * rows + k, i * rows + k + 1, (i + 1) * rows + k + 1, (i + 1) * rows + k) for k in range(rows - 1)]
            return self.tie(link("decal", verts, faces, name), bone)

        self.on_face = decal
        U = [i / 9 - 1 for i in range(19)]
        for k in (-1, 1):
            ex, ez = k * 0.0425, -0.030
            X = lambda u: ex + k * u * 0.0265 * eye
            rise = lambda u: 0.0035 * u * stern
            top = lambda u: rise(u) + 0.0185 * eye * max(0, 1 - abs(u + 0.05) ** 2.4) ** 0.7
            low = lambda u: rise(u) - 0.0165 * eye * max(0, 1 - abs(u - 0.05) ** 2.4) ** 0.8
            decal(lambda u: (X(u), ez + top(u)), lambda u: (X(u), ez + low(u)), U, 0.0012, "white")

            def disc(r, rz, dz, lift, name, dx=0.0):
                def edge(sign):
                    def at(t):
                        x = clamp(-0.10 * k + dx * k + t * r, -1, 1)
                        return X(x), ez + max(low(x), min(top(x), dz + sign * rz * math.sqrt(max(0, 1 - t * t))))
                    return at
                decal(edge(1), edge(-1), U, lift, name)
            disc(0.60, 0.0205 * eye, 0.001, 0.0022, "iris")
            disc(0.25, 0.0085 * eye, 0.000, 0.0032, "pupil")
            disc(0.17, 0.0055 * eye, 0.0085 * eye, 0.0042, "spark", -0.22)
            lid = [-1.06 + i / 18 * 2.5 for i in range(19)]
            edge_low = lambda u: top(clamp(u, -1, 1)) + max(0, u - 1) * 0.016
            thick = 0.0078 if lashes else 0.0062
            decal(lambda u: (X(u), ez + edge_low(u) + thick * clamp((u + 1.10) / 0.9) * clamp((1.46 - u) / 0.4) + 0.0004), lambda u: (X(u), ez + edge_low(u) - 0.0014), lid, 0.0046, "lash")
            line = lambda u: 0.030 * eye + 0.0105 * u * stern + 0.003 * (1 - u * u)
            decal(lambda u: (X(u * 1.15), ez + line(u) + 0.0052 * brow / 0.35 * (1 - 0.7 * clamp(u))), lambda u: (X(u * 1.15), ez + line(u) - 0.0026 * (1 - clamp(u))), [-0.95 + i / 12 * 2 for i in range(13)], 0.0030, "brow")
            if marks:
                marks(decal, k)
        if mouth:
            decal(lambda u: (u * 0.0165 + 0.002, -0.1045 + 0.0022 * u + 0.0016), lambda u: (u * 0.0165 + 0.002, -0.1045 + 0.0022 * u - 0.0020 * (1 - u * u)), U, 0.0016, "mouth")
        for k in (-1, 1):
            self.tie(tube("ear", [self.H((k * (0.088 + 0.020 * q), 0.012 + 0.022 * q, -0.055 + 0.052 * q)) for q in (0, 0.4, 1.0)], [(0.012, 0.009), (0.019, 0.010), (0.008, 0.006)], "skin", 10, 10, out=V((k, -0.3, 0))), "head")
        return tree

    # ---------- Hair and cloth ----------
    def lock(self, points, wide, out, look="hair", to="head", thick=0.45, full=0.45, count=22, root=0.4):
        """A lock that swells and ends in a point. `to` is a bone or a chain."""
        path = curve(points, count)
        verts, faces, tips, over = [], [], [], []
        side, n = None, 10
        for i, p in enumerate(path):
            q = i / (count - 1)
            d = (path[min(i + 1, count - 1)] - path[max(i - 1, 0)]).normalized()
            side = d.cross(V(out)).normalized() if side is None else side
            side = (side - d * side.dot(d)).normalized()
            up = side.cross(d)
            w = wide * (lerp(root, 1, math.sin(q / full * math.pi / 2)) if q < full else max(0.02, math.cos((q - full) / (1 - full) * math.pi / 2) ** 0.85))
            for j in range(n):
                c, s = math.cos(j / n * math.tau), math.sin(j / n * math.tau)
                verts.append(p + side * c * w + up * s * w * thick * (1 - 0.25 * abs(c)))
                tips.append(q)
                over.append(c * 0.5 + 0.5)
                if i:
                    faces.append(((i - 1) * n + j, (i - 1) * n + (j + 1) % n, i * n + (j + 1) % n, i * n + j))
        faces += [tuple(range(n)), tuple(range((count - 1) * n, count * n))]
        ob = link_plain("lock", verts, faces, look)
        attribute(ob, tip=tips, across=over)
        return self.tie(ob, to) if isinstance(to, str) else self.hang(ob, to)

    def cap(self, look="hair", grow=0.010, line=0.085, wide=0.084):
        """Hair close to the head, open around the face."""
        rings = []
        for i in range(26):
            z = -0.085 + 0.250 * (1 - math.cos(i / 25 * math.pi)) / 2
            ring = []
            for j in range(48):
                v = on_head(j / 48 * math.tau, min(z, 0.149), grow)
                v.z = z
                v.y += clamp(-v.y / 0.05) * 0.075 * clamp((line - v.z) / 0.03) * clamp((wide - abs(v.x)) / 0.02)
                ring.append(self.H(v))
            rings.append(ring)
        return self.tie(loft("cap", rings, look), "head")

    def bangs(self, rows, look="hair", crown=(0.012, 0.0, 0.160)):
        for a, a_tip, z_tip, wide, lift in rows:
            c = V(crown)
            pts = [c + V((math.sin(a) * 0.016, -math.cos(a) * 0.012, 0)), on_head(a * 0.86, 0.128, lift + 0.004), on_head(a, 0.078, lift + 0.007), on_head(lerp(a, a_tip, 0.5), lerp(0.070, z_tip, 0.5), lift + 0.006), on_head(a_tip, z_tip, lift * 0.75)]
            self.lock([self.H(p) for p in pts], wide * self.big, V((math.sin(a), -math.cos(a), 0.15)), look, full=0.5)

    def cloth(self, chain, look, wide, bow=0.0, tail="point", thick=0.012, trim=None, outward=None, split=0.0):
        """A strip of cloth along a chain. Widths go from its start to its end."""
        path = curve(chain.rest, 16)
        out = V(outward) if outward else V((0, 1, 0))
        rows = [(i / (len(wide) - 1), w) for i, w in enumerate(wide)]
        cols = 9
        verts, faces, tips, over = [], [], [], []
        for i, p in enumerate(path):
            q = i / 15
            d = (path[min(i + 1, 15)] - path[max(i - 1, 0)]).normalized()
            side = d.cross(out).normalized()
            up = side.cross(d)
            w = table(rows, q)[0]
            for j in range(cols):
                t = j / (cols - 1) * 2 - 1
                drop = (1 - abs(t)) if tail == "point" else abs(t) if tail == "split" else 0.5
                extra = d * (drop - 0.5) * w * 0.9 * q**3
                verts.append(p + side * t * w + up * (-bow * t * t) + extra)
                tips.append(q)
                over.append(t * 0.5 + 0.5)
                if i and j:
                    a = i * cols + j
                    faces.append((a - cols - 1, a - cols, a, a - 1))
        ob = link_plain("cloth", verts, faces, look)
        attribute(ob, tip=tips, across=over)
        self.hang(ob, chain)
        solid(ob, thick)
        return ob

    def plate(self, name, outline, thick, look, place, bone, bevel=0.0):
        return self.tie(plate(name, outline, thick, look, place, bevel), bone)

    def tool_place(self, s):
        """Turns a drawing in x and z into a thing held in this hand: x runs along the tool."""
        at = self.joint(f"tool{s}")
        return Matrix.Translation(at) @ Matrix(((0, 0, 1), (0, 1, 0), (1, 0, 0))).to_4x4()

    # ---------- Fire and other things that flow ----------
    def ribbon(self, look, shape, rows=ROWS):
        """`shape(now)` gives (middle, half width) from start to end, on the screen, or None to hide it."""
        verts = [V((i * 0.01, j * 0.01, 0)) for i in range(rows) for j in range(3)]
        faces = [(i * 3 + j, i * 3 + j + 1, i * 3 + j + 4, i * 3 + j + 3) for i in range(rows - 1) for j in range(2)]
        ob = link_plain("flow", verts, faces, look)
        attribute(ob, tip=[i / (rows - 1) for i in range(rows) for _ in range(3)], across=[j / 2 for _ in range(rows) for j in range(3)])

        def points(now):
            line = shape(now)
            if line is None:
                return None
            out = []
            for i, (p, w) in enumerate(line):
                d = line[min(i + 1, rows - 1)][0] - line[max(i - 1, 0)][0]
                side = V((-d.z, 0, d.x))
                side = side.normalized() if side.length > 1e-6 else V((1, 0, 0))
                out += [p + side * w, p.copy(), p - side * w]
            return out
        self.flows.append(Flow(ob, points))
        return ob

    def flame(self, bone, at, high, wide, late=0.0, lean=(0.0, 0.0), looks=("deep", "warm", "hot"), rounds=4, near=0.0, power=None, sway=0.35):
        """A tongue of fire. `power(now)` makes it larger or smaller."""
        for n, look in enumerate(looks):
            size = (1.0, 0.66, 0.36)[n]

            def shape(now, size=size, n=n):
                k = 1.0 if power is None else power(now)
                if k <= 0.02:
                    return None
                root = now.at(bone, at)
                line = []
                beat = now.loop * rounds + late
                tall = high * size * k * (1 + 0.16 * math.sin(math.tau * beat))
                for i in range(ROWS):
                    q = i / LAST
                    wave = math.sin(math.tau * (beat - q * 0.85)) * sway * wide * q**1.2 * 1.6
                    drift = V((lean[0], 0, lean[1])) + now.wind * 0.03
                    p = root + V((wave, -near - 0.006 * n, tall * q)) + drift * high * size * q**1.6
                    line.append((p, wide * size * k * max(0.0, math.sin(math.pi * q**0.55)) ** 0.9 + 0.0004))
                return line
            self.ribbon(look, shape)


def link_plain(name, verts, faces, look):
    """Like `link`, but keeps every point in its place, so that what is known about each point stays right."""
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata([tuple(v) for v in verts], [], faces)
    mesh.polygons.foreach_set("use_smooth", [True] * len(faces))
    mesh.materials.append(None)
    ob = bpy.data.objects.new(name, mesh)
    ob["look"] = look
    bpy.context.scene.collection.objects.link(ob)
    return ob


__all__ = ["LAST", "ROWS", "AWAY", "random", "Figure", "Flow", "Matrix", "SIDES", "TURN", "V", "WORLD", "attribute", "ball", "bend", "clamp", "curve", "lerp", "link", "link_plain", "loft", "math", "on_head", "plate", "soften", "solid", "surface", "table", "tube"]
