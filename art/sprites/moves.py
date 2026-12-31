"""How fighters stand, walk and strike.

A pose is a list of numbers. Hands are in arm lengths from their shoulder: (outward, ahead, up). Feet are in metres
from the middle of the figure: (outward, ahead, up). A tool points by (up, outward, spin) in radians.
"""
import math

TAU = math.tau
REST = {
    "side": 0.0, "forward": 0.0, "up": -0.035, "hipyaw": 0.0, "hippitch": 0.0, "hiproll": 0.0, "yaw": 0.0, "lean": 0.06, "roll": 0.0, "headyaw": -0.55, "headpitch": 0.02, "headroll": 0.0, "steady": 0.75, "knees": 0.0,
    "handR": (0.25, 0.35, -0.55), "handL": (0.35, 0.30, -0.60), "elbowR": (0.6, -1.0, -0.3), "elbowL": (0.6, -1.0, -0.3), "toolR": (0.6, 0.2, 0.0), "toolL": (0.6, 0.2, 0.0),
    "footR": (0.10, -0.10, 0.0), "footL": (0.10, 0.13, 0.0), "toeR": (0.0, 0.45), "toeL": (0.0, 0.1),
    "grip": 0.0, "goneR": 0.0, "goneL": 0.0, "glow": 0.0, "trail": 0.0, "burst": 0.0, "open": 0.0,
}


def mix(a, b, k):
    if isinstance(a, tuple):
        return tuple(x + (y - x) * k for x, y in zip(a, b))
    return a + (b - a) * k


def blend(a, b, k):
    return {name: mix(a[name], b[name], k) for name in a}


EASE = {
    "smooth": lambda t: t * t * (3 - 2 * t),
    "out": lambda t: 1 - (1 - t) ** 3,
    "in": lambda t: t**3,
    "line": lambda t: t,
    # Past the goal, and back.
    "over": lambda t: 1 + 2.2 * (t - 1) ** 3 + 1.2 * (t - 1) ** 2,
}


def keyed(base, keys, phase, end=None):
    """Goes through key poses. Each is (when, how to get there, what differs from the first pose).

    `end` is what differs in the last one, for angles that have gone around."""
    full = [(0.0, "line", base), *((at, ease, {**base, **change}) for at, ease, change in keys), (1.0, "smooth", {**base, **(end or {})})]
    for (t0, _, a), (t1, ease, b) in zip(full, full[1:]):
        if phase <= t1:
            return blend(a, b, EASE[ease]((phase - t0) / max(1e-6, t1 - t0)))
    return dict(base)


def plus(pose, **more):
    """The same pose with something added to some of its numbers."""
    out = dict(pose)
    for name, v in more.items():
        out[name] = tuple(x + y for x, y in zip(out[name], v)) if isinstance(v, tuple) else out[name] + v
    return out


def breathe(stand, phase, deep=1.0, sway=1.0):
    """Two breaths, and one slow shift of the weight."""
    deep, sway = deep * 1.7, sway * 1.6
    a, slow = math.sin(phase * TAU * 2), math.sin(phase * TAU)
    late = math.sin(phase * TAU * 2 - 0.9)
    return plus(stand, up=-0.010 * deep * (1 + a) / 2, lean=0.022 * a * deep, side=0.012 * slow * sway, yaw=0.05 * slow * sway, headpitch=-0.03 * late, headyaw=0.05 * slow, handR=(0.01 * late, 0.0, 0.035 * late * deep), handL=(0.01 * late, 0.0, 0.035 * math.sin(phase * TAU * 2 - 1.3) * deep), toolR=(0.07 * late, 0.0, 0.0), toolL=(0.06 * slow, 0.0, 0.0))


def stride(stand, phase, step=0.24, lift=0.11, bob=0.030, swing=0.25, lean=0.12, arms=("free", "free"), low=0.0):
    """One round of a walk: two steps. Each foot slides back at an even speed while it is on the ground."""
    out = dict(stand)
    out["footR"] = out["footL"] = (0.075, 0, 0)
    turn = math.sin(phase * TAU)
    for s, late in (("R", 0.0), ("L", 0.5)):
        t = (phase + late) % 1.0
        share = 0.56
        if t < share:
            k = t / share
            ahead, up, pitch = step * (1 - 2 * k), 0.0, max(0.0, (k - 0.72) / 0.28) * 0.75 - max(0.0, 1 - k / 0.15) * 0.35
            up = 0.045 * max(0.0, (k - 0.72) / 0.28)
        else:
            k = (t - share) / (1 - share)
            e = k * k * (3 - 2 * k)
            ahead, up, pitch = step * (2 * e - 1), lift * math.sin(math.pi * min(1, k * 0.92 + 0.12)), 0.75 * (1 - k) ** 1.5 - 0.35 * k
        out[f"foot{s}"] = (0.07, ahead, up)
        out[f"toe{s}"] = (pitch, 0.12)
    # Lowest when both feet are on the ground, highest when one passes the other.
    out["up"] = stand["up"] - low - bob * math.cos((phase + 0.03) * TAU * 2)
    out["lean"] = stand["lean"] + lean + 0.03 * math.cos(phase * TAU * 2)
    ahead = math.cos(phase * TAU)
    out["hipyaw"] = 0.22 * ahead
    out["yaw"] = stand["yaw"] * 0.4 - 0.42 * ahead * swing / 0.25
    out["hiproll"] = 0.06 * turn
    out["headpitch"] = stand["headpitch"] - 0.05 - 0.04 * math.cos(phase * TAU * 2 - 0.7)
    for s, way, how in (("R", -1, arms[0]), ("L", 1, arms[1])):
        k = way * ahead
        if how == "free":
            out[f"hand{s}"] = (0.30, 0.10 + 0.55 * k * swing / 0.25, -0.72 + 0.16 * abs(k))
        else:
            side, front, up = stand[f"hand{s}"]
            out[f"hand{s}"] = (side, front + 0.16 * k, up + 0.05 * math.sin(phase * TAU * 2))
            pitch, yaw, spin = stand[f"tool{s}"]
            out[f"tool{s}"] = (pitch + 0.10 * math.sin(phase * TAU * 2 - 0.8), yaw, spin)
    return out


def drift(stand, phase, lean=0.30):
    """For those who float: they lean into it, with their legs behind them."""
    a, slow = math.sin(phase * TAU * 2), math.sin(phase * TAU)
    return plus(stand, lean=lean + 0.03 * a, up=0.018 * a, headpitch=-lean * 0.3, footR=(0, -0.10 + 0.03 * slow, 0.02), footL=(0, -0.08 - 0.03 * slow, 0.02), side=0.01 * slow, handR=(0, 0.02 * slow, 0.03 * a), handL=(0, -0.02 * slow, 0.03 * a))
