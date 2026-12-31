"""Ways to build smooth shapes from a few numbers. Lengths are in metres, z is up, and people face -y."""
import math

import bmesh
import bpy
from mathutils import Matrix, Quaternion, Vector
from mathutils.bvhtree import BVHTree

V = Vector


def lerp(a, b, k):
    return a + (b - a) * k


def clamp(v, a=0.0, b=1.0):
    return max(a, min(b, v))


def table(rows, at):
    """Reads a row between rows, smoothly. The first number of each row is its place."""
    if at <= rows[0][0]:
        return rows[0][1:]
    for i in range(len(rows) - 1):
        if at <= rows[i + 1][0]:
            p, a, b, q = rows[max(0, i - 1)], rows[i], rows[i + 1], rows[min(len(rows) - 1, i + 2)]
            span = b[0] - a[0]
            t = (at - a[0]) / span
            out = []
            for k in range(1, len(a)):
                ma = (b[k] - p[k]) / ((b[0] - p[0]) or 1) * span
                mb = (q[k] - a[k]) / ((q[0] - a[0]) or 1) * span
                t2, t3 = t * t, t * t * t
                out.append((2 * t3 - 3 * t2 + 1) * a[k] + (t3 - 2 * t2 + t) * ma + (-2 * t3 + 3 * t2) * b[k] + (t3 - t2) * mb)
            return out
    return rows[-1][1:]


def curve(points, count):
    """A smooth line through points."""
    pts = [V(p) for p in points]
    out = []
    n = len(pts) - 1
    for j in range(count):
        u = j / (count - 1) * n
        i = min(int(u), n - 1)
        t = u - i
        p, a, b, q = pts[max(0, i - 1)], pts[i], pts[i + 1], pts[min(n, i + 2)]
        out.append(0.5 * (2 * a + (b - p) * t + (2 * p - 5 * a + 4 * b - q) * t * t + (3 * a - p - 3 * b + q) * t * t * t))
    return out


def link(name, verts, faces, material, smooth=True, tips=None):
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata([tuple(v) for v in verts], [], faces)
    if tips:
        layer = mesh.attributes.new("tip", "FLOAT", "POINT")
        layer.data.foreach_set("value", tips)
    bm = bmesh.new()
    bm.from_mesh(mesh)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(mesh)
    bm.free()
    mesh.polygons.foreach_set("use_smooth", [smooth] * len(mesh.polygons))
    ob = bpy.data.objects.new(name, mesh)
    bpy.context.scene.collection.objects.link(ob)
    ob["look"] = material
    mesh.materials.append(None)
    return ob


def loft(name, rings, material, smooth=True, tips=None, caps=True):
    n = len(rings[0])
    verts = [v for ring in rings for v in ring]
    faces = []
    for i in range(len(rings) - 1):
        for j in range(n):
            faces.append((i * n + j, i * n + (j + 1) % n, (i + 1) * n + (j + 1) % n, (i + 1) * n + j))
    if caps:
        faces += [tuple(range(n)), tuple(range((len(rings) - 1) * n, len(rings) * n))]
    all_tips = [t for t in tips for _ in range(n)] if tips else None
    return link(name, verts, faces, material, smooth, all_tips)


def tube(name, points, sizes, material, count=20, around=14, out=None, smooth=True, square=2.0, tip=False):
    """A tube through points. A size is a radius, or (width, thickness) with `out` as the way it faces."""
    path = curve(points, count)
    sizes = [s if isinstance(s, tuple) else (s, s) for s in sizes]
    rows = [(i / (len(sizes) - 1), *s) for i, s in enumerate(sizes)]
    rings = []
    side = None
    for i, p in enumerate(path):
        along = (path[min(i + 1, count - 1)] - path[max(i - 1, 0)]).normalized()
        if side is None:
            hint = V(out) if out else (V((0, 0, 1)) if abs(along.z) < 0.8 else V((0, 1, 0)))
            side = along.cross(hint).normalized()
        side = (side - along * side.dot(along)).normalized()
        up = side.cross(along)
        w, d = (max(0.0004, s) for s in table(rows, i / (count - 1)))
        ring = []
        for j in range(around):
            a = j / around * math.tau
            c, s = math.cos(a), math.sin(a)
            c, s = (math.copysign(abs(x) ** (2 / square), x) for x in (c, s))
            ring.append(p + side * c * w + up * s * d)
        rings.append(ring)
    return loft(name, rings, material, smooth, [i / (count - 1) for i in range(count)] if tip else None)


def ball(name, center, size, material, turn=None):
    size = V(size) if not isinstance(size, float) else V((size,) * 3)
    rings = []
    for i in range(1, 14):
        a = i / 14 * math.pi
        ring = []
        for j in range(20):
            b = j / 20 * math.tau
            v = V((math.sin(a) * math.cos(b) * size.x, math.sin(a) * math.sin(b) * size.y, -math.cos(a) * size.z))
            ring.append(V(center) + (turn @ v if turn else v))
        rings.append(ring)
    return loft(name, rings, material)


def plate(name, outline, thick, material, place, bevel=0.0):
    """A flat shape with an edge that gets thinner. `outline` is in x and z; `place` puts it in the world."""
    n = len(outline)
    mid = V((sum(p[0] for p in outline) / n, 0, sum(p[1] for p in outline) / n))
    rings = []
    for y, k in ((-thick, 1 - bevel), (0, 1.0), (thick, 1 - bevel)):
        rings.append([place @ V((lerp(mid.x, x, k), y, lerp(mid.z, z, k))) for x, z in outline])
    return loft(name, rings, material, smooth=False)


def solid(ob, thick):
    """Gives a sheet of cloth some thickness."""
    m = ob.modifiers.new("thick", "SOLIDIFY")
    m.thickness, m.offset = thick, 0
    return ob


def soften(ob, levels=1):
    m = ob.modifiers.new("soft", "SUBSURF")
    m.levels = m.render_levels = levels
    return ob


def fuse(name, parts, material, voxel=0.007, rounds=5):
    """Melts shapes into one skin."""
    bm = bmesh.new()
    for ob in parts:
        bm.from_mesh(ob.data)
        bpy.data.objects.remove(ob)
    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    bm.free()
    mesh.materials.clear()
    mesh.materials.append(None)
    ob = bpy.data.objects.new(name, mesh)
    bpy.context.scene.collection.objects.link(ob)
    ob["look"] = material
    r = ob.modifiers.new("melt", "REMESH")
    r.mode, r.voxel_size, r.use_smooth_shade = "VOXEL", voxel, True
    s = ob.modifiers.new("smooth", "SMOOTH")
    s.factor, s.iterations = 0.5, rounds
    return ob


def surface(ob):
    graph = bpy.context.evaluated_depsgraph_get()
    return BVHTree.FromObject(ob, graph)


def bend(a, b, length, pole):
    """Where an elbow or knee is, between two points."""
    a, b, d = V(a), V(b), V(b) - V(a)
    dist = min(d.length, length * 1.995)
    d.normalize()
    b = a + d * dist
    way = V(pole) - d * V(pole).dot(d)
    way.normalize()
    return (a + b) / 2 + way * math.sqrt(max(0, length**2 - (dist / 2) ** 2)), b


def aim(direction, up=(0, 0, 1)):
    """A turn that points x along `direction`, with z near `up`."""
    x = V(direction).normalized()
    y = V(up).cross(x).normalized()
    return Matrix((x, y, x.cross(y))).transposed()


__all__ = ["V", "Matrix", "Quaternion", "aim", "ball", "bend", "clamp", "curve", "fuse", "lerp", "link", "loft", "plate", "soften", "solid", "surface", "table", "tube"]
