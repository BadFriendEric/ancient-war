"""A skeleton for a small fighter: bones, what hangs from them, and how they are set for a picture.

Lengths are in metres. In its own space a figure looks to -y, its left is +x, and up is +z. The whole figure is
then turned towards the right side of the screen, still a little towards the viewer.
"""
import math

import bpy
from mathutils import Matrix, Quaternion, Vector
from shapes import bend, clamp, lerp, link

V = Vector
TURN = math.radians(56)
SIDES = {"R": -1, "L": 1}


def frame(along, hint):
    """A set of axes with z along a direction and y as near as possible to the hint."""
    z = V(along).normalized()
    y = V(hint) - z * V(hint).dot(z)
    y = y.normalized() if y.length > 1e-4 else z.orthogonal().normalized()
    return Matrix((y.cross(z), y, z)).transposed()


def about(point, turn):
    return Matrix.Translation(point) @ turn.to_4x4() @ Matrix.Translation(-V(point))


def euler(yaw=0.0, pitch=0.0, roll=0.0):
    """Yaw turns to its left, pitch leans forward, and roll leans to its left. In radians."""
    return Matrix.Rotation(yaw, 3, "Z") @ Matrix.Rotation(pitch, 3, "X") @ Matrix.Rotation(roll, 3, "Y")


class Chain:
    """Something that hangs and swings, such as a ponytail or a coat tail."""

    def __init__(self, name, bone, points, stiff=0.12, weight=1.0, drag=0.10, wind=1.0, flutter=0.0):
        self.name, self.bone = name, bone
        self.rest = [V(p) for p in points]
        self.stiff, self.weight, self.drag, self.wind, self.flutter = stiff, weight, drag, wind, flutter
        self.lengths = [(b - a).length for a, b in zip(self.rest, self.rest[1:])]
        self.now = self.before = None

    def bones(self):
        return [f"{self.name}.{i}" for i in range(len(self.rest) - 1)]

    def swing(self, holder, seconds, wind, time):
        """Moves on by a moment. `holder` is where its bone is now."""
        want = [holder @ p for p in self.rest]
        if self.now is None:
            self.now, self.before = [p.copy() for p in want], [p.copy() for p in want]
        now, before = self.now, self.before
        for i in range(1, len(now)):
            speed = (now[i] - before[i]) * (1 - self.drag)
            before[i] = now[i].copy()
            push = V((0, 0, -9.8 * self.weight)) + wind * self.wind
            if self.flutter:
                push += V((0.3, 1, 0.5)) * (math.sin(time * math.tau * 1.5 - i * 1.1) * self.flutter)
            now[i] = now[i] + speed + push * seconds * seconds
        now[0] = want[0].copy()
        for i in range(1, len(now)):
            # Keeps some of its own shape, and all of its length.
            base = now[i - 1] + (want[i] - want[i - 1])
            now[i] = now[i].lerp(base, self.stiff)
            now[i] = now[i - 1] + (now[i] - now[i - 1]).normalized() * self.lengths[i - 1]


class Rig:
    """Bones by name: (parent, head, tail)."""

    def __init__(self, build):
        b = self.build = {"hip": 0.64, "chest": 0.93, "neck": 1.07, "head": 1.115, "shoulder": 0.150, "hips": 0.075, "arm": (0.205, 0.195), "leg": (0.29, 0.28), "ankle": 0.07, **build}
        # Shapes are given for hips at a height of 0.74.
        self.drop = b["hip"] - 0.74
        z = b["neck"] - 0.05
        self.bones = {
            "hips": (None, V((0, 0, b["hip"])), V((0, 0, b["hip"] + 0.12))),
            "waist": ("hips", V((0, 0, b["hip"] + 0.12)), V((0, 0, b["chest"]))),
            "chest": ("waist", V((0, 0, b["chest"])), V((0, 0, b["neck"]))),
            "head": ("chest", V((0, 0.01, b["neck"])), V((0, 0.0, b["head"] + 0.3))),
        }
        for s, k in SIDES.items():
            shoulder = V((k * b["shoulder"], 0.01, z))
            elbow = shoulder + V((k * 0.05, 0.02, -b["arm"][0])).normalized() * b["arm"][0]
            wrist = elbow + V((k * 0.02, -0.03, -b["arm"][1])).normalized() * b["arm"][1]
            hip = V((k * b["hips"], 0, b["hip"]))
            knee = hip + V((k * 0.01, -0.015, -b["leg"][0])).normalized() * b["leg"][0]
            ankle = knee + V((0, 0.015, -b["leg"][1])).normalized() * b["leg"][1]
            self.bones |= {
                f"arm{s}": ("chest", shoulder, elbow), f"fore{s}": (f"arm{s}", elbow, wrist), f"hand{s}": (f"fore{s}", wrist, wrist + (wrist - elbow).normalized() * 0.07),
                f"tool{s}": (f"hand{s}", wrist + (wrist - elbow).normalized() * 0.045, wrist + (wrist - elbow).normalized() * 0.045 + V((0, 0, 0.2))),
                f"leg{s}": ("hips", hip, knee), f"shin{s}": (f"leg{s}", knee, ankle), f"foot{s}": (f"shin{s}", ankle, ankle + V((0, -0.13, -0.04))),
            }
        self.chains = []
        self.parts = []
        self.armature = None

    def joint(self, name, end=0):
        return self.bones[name][1 + end].copy()

    def chain(self, name, bone, points, **how):
        made = Chain(name, bone, points, **how)
        self.chains.append(made)
        parent = bone
        for i, own in enumerate(made.bones()):
            self.bones[own] = (parent, made.rest[i], made.rest[i + 1])
            parent = own
        return made

    # ---------- Tying shapes to bones ----------
    def tie(self, ob, *bones, blend=0.045):
        """Every point follows the nearest of these bones, and bends softly between two of them."""
        self.parts.append(ob)
        if len(bones) == 1:
            ob.vertex_groups.new(name=bones[0]).add(range(len(ob.data.vertices)), 1.0, "REPLACE")
            return ob
        groups = [ob.vertex_groups.new(name=b) for b in bones]
        spans = [self.bones[b][1:] for b in bones]
        for v in ob.data.vertices:
            far = []
            for a, b in spans:
                d = b - a
                t = clamp((v.co - a).dot(d) / d.length_squared)
                far.append((v.co - a - d * t).length)
            least = min(far)
            shares = [math.exp(-(((f - least) / blend) ** 2)) for f in far]
            total = sum(shares)
            for g, share in zip(groups, shares):
                if share / total > 0.01:
                    g.add([v.index], share / total, "REPLACE")
        return ob

    def hang(self, ob, chain):
        """Follows a chain from its start to its end."""
        self.parts.append(ob)
        names = chain.bones()
        groups = [ob.vertex_groups.new(name=b) for b in names]
        total = sum(chain.lengths)
        ends = [sum(chain.lengths[: i + 1]) for i in range(len(names))]
        for v in ob.data.vertices:
            # How far along the chain this point is.
            best, at = 1e9, 0.0
            for i, (a, b) in enumerate(zip(chain.rest, chain.rest[1:])):
                d = b - a
                t = clamp((v.co - a).dot(d) / d.length_squared)
                f = (v.co - a - d * t).length
                if f < best:
                    best, at = f, ends[i] - chain.lengths[i] * (1 - t)
            place = at / total * len(names) - 0.5
            i = int(clamp(math.floor(place), 0, len(names) - 1))
            k = clamp(place - i) if i < len(names) - 1 and place > 0 else 0
            groups[i].add([v.index], 1 - k, "REPLACE")
            if k > 0:
                groups[i + 1].add([v.index], k, "REPLACE")
        return ob

    def make(self):
        """The bones in Blender, for the pictures and for whoever opens the file."""
        data = bpy.data.armatures.new("bones")
        ob = self.armature = bpy.data.objects.new("bones", data)
        bpy.context.scene.collection.objects.link(ob)
        bpy.context.view_layer.objects.active = ob
        bpy.ops.object.mode_set(mode="EDIT")
        for name, (parent, a, b) in self.bones.items():
            bone = data.edit_bones.new(name)
            bone.head, bone.tail = a, b
            if parent:
                bone.parent = data.edit_bones[parent]
        bpy.ops.object.mode_set(mode="OBJECT")
        ob.matrix_world = Matrix.Rotation(TURN, 4, "Z")
        for part in self.parts:
            if part.vertex_groups:
                part.modifiers.new("bones", "ARMATURE").object = ob
                # Bends first, gets thickness and smoothness later.
                if len(part.modifiers) > 1:
                    part.modifiers.move(len(part.modifiers) - 1, 0)
            part.matrix_world = ob.matrix_world
        for p in ob.pose.bones:
            p.rotation_mode = "QUATERNION"

    # ---------- Setting a pose ----------
    def solve(self, pose):
        """Where every bone of the body goes: a matrix from its place at rest to its place in the pose."""
        b, out = self.build, {}
        hips = self.joint("hips")
        place = V((pose["side"], -pose["forward"], pose["up"])) * 1.0
        out["hips"] = Matrix.Translation(place) @ about(hips, euler(pose["hipyaw"], pose["hippitch"], pose["hiproll"]))
        turn = [pose["yaw"], pose["lean"], pose["roll"]]
        half = euler(*(v * 0.45 for v in turn))
        rest = euler(*(v * 0.55 for v in turn))
        out["waist"] = out["hips"] @ about(self.joint("waist"), half)
        out["chest"] = out["waist"] @ about(self.joint("chest"), rest)
        # The head looks ahead, whatever the body does.
        chest = out["chest"].to_3x3()
        look = euler(pose["headyaw"], pose["headpitch"], pose["headroll"])
        level = chest.to_quaternion().slerp(Quaternion(), pose["steady"]).to_matrix()
        out["head"] = Matrix.Translation(out["chest"] @ self.joint("head")) @ (level @ look).to_4x4() @ Matrix.Translation(-self.joint("head"))
        for s, k in SIDES.items():
            shoulder = out["chest"] @ self.joint(f"arm{s}")
            reach = sum(b["arm"])
            side, ahead, up = pose[f"hand{s}"]
            target = shoulder + V((k * side, -ahead, up)) * reach
            if s == "L" and pose["grip"]:
                # The left hand holds the tool of the right one, this far along it.
                base = self.joint("toolR")
                target = out["toolR"] @ (base + V((0, 0, pose["grip"])))
            pole = pose[f"elbow{s}"]
            self.reach(out, f"arm{s}", f"fore{s}", shoulder, target, V((k * pole[0], -pole[1], pole[2])), b["arm"], V((k, 1, 0)))
            out[f"hand{s}"] = out[f"fore{s}"].copy()
            pitch, yaw, spin = pose[f"tool{s}"]
            point = V((k * math.sin(yaw) * math.cos(pitch), -math.cos(yaw) * math.cos(pitch), math.sin(pitch)))
            flat = V((k * math.cos(yaw), math.sin(yaw), 0))
            turned = frame(point, Quaternion(point, spin) @ flat)
            base = self.joint(f"tool{s}")
            # Something thrown is out of sight until it comes back.
            away = V((0, 0, -60.0 if pose[f"gone{s}"] > 0.5 else 0.0))
            out[f"tool{s}"] = Matrix.Translation(out[f"hand{s}"] @ base + away) @ turned.to_4x4() @ Matrix.Translation(-base)
            hip = out["hips"] @ self.joint(f"leg{s}")
            side, ahead, up = pose[f"foot{s}"]
            pitch, toe = pose[f"toe{s}"]
            ankle = V((k * side, -ahead, b["ankle"] + up))
            way = V((k * (0.25 + pose["knees"]), -1, 0.1))
            self.reach(out, f"leg{s}", f"shin{s}", hip, ankle, way, b["leg"], V((0, -1, 0)))
            at = self.joint(f"foot{s}")
            out[f"foot{s}"] = Matrix.Translation(out[f"shin{s}"] @ at) @ euler(k * toe, pitch, 0).to_4x4() @ Matrix.Translation(-at)
        return out

    def reach(self, out, first, second, start, target, pole, lengths, hint):
        way = V(target) - start
        far = sum(lengths) * 0.995
        near = abs(lengths[0] - lengths[1]) + 0.02
        if way.length > far:
            way = way.normalized() * far
        elif way.length < near:
            way = (way.normalized() if way.length > 1e-4 else V((0, -1, 0))) * near
        middle, end = bend(start, start + way, sum(lengths) / 2, pole)
        for name, a, b in ((first, start, middle), (second, middle, end)):
            _, ra, rb = self.bones[name]
            turn = frame(b - a, pole) @ frame(rb - ra, hint).transposed()
            out[name] = Matrix.Translation(a) @ turn.to_4x4() @ Matrix.Translation(-ra)

    def follow(self, out, chain):
        """Turns the points of a chain into bones."""
        holder = out[chain.bone]
        last = holder.to_3x3()
        for i, name in enumerate(chain.bones()):
            a, b = chain.now[i], chain.now[i + 1]
            ra, rb = chain.rest[i], chain.rest[i + 1]
            swing = (last @ (rb - ra)).rotation_difference(b - a).to_matrix()
            last = swing @ last
            out[name] = Matrix.Translation(a) @ last.to_4x4() @ Matrix.Translation(-ra)

    def apply(self, out, key=None):
        own = self.armature.pose.bones
        for name, (parent, _, _) in self.bones.items():
            rest = self.armature.data.bones[name].matrix_local
            now = out[name] @ rest
            if parent:
                before = self.armature.data.bones[parent].matrix_local
                now = (before.inverted() @ rest).inverted() @ (out[parent] @ before).inverted() @ now
            else:
                now = rest.inverted() @ now
            own[name].matrix_basis = now
            if key is not None:
                own[name].keyframe_insert("location", frame=key)
                own[name].keyframe_insert("rotation_quaternion", frame=key)


__all__ = ["Rig", "SIDES", "TURN", "V", "euler", "frame", "lerp", "link"]
