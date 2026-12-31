// How the characters move. Every style uses the same poses, so only the drawing differs.
import { clamp, lerp, TAU } from './draw.js';

// Hands are measured in arm lengths from the shoulders' middle, feet in leg lengths from the
// middle of the body. Weapon angles: 0 points forward, negative points up.
const REST = {
  lean: 0.08,
  x: 0,
  crouch: 0.93,
  head: 0,
  near: [-0.4, 0.6],
  far: [0.6, 0.5],
  nearTurn: -1,
  farTurn: -1,
  feet: [-0.4, 0.42],
  lift: [0, 0],
  power: 0,
};

const TYPES = {
  dancer: {
    base: {
      lean: 0.2,
      crouch: 0.86,
      near: [-0.5, 0.42],
      far: [0.8, 0.12],
      nearTurn: -2.05,
      farTurn: -1.0,
      feet: [-0.55, 0.5],
    },
    attack: [[0.32, {
          lean: -0.22,
          x: -0.12,
          near: [-0.55, -0.62],
          far: [0.25, -0.92],
          nearTurn: -2.7,
          farTurn: -2.2,
          crouch: 0.95,
        }], [0.46, {
          lean: 0.52,
          x: 0.42,
          near: [0.85, 0.35],
          far: [0.98, 0.1],
          nearTurn: 0.55,
          farTurn: 0.1,
          crouch: 0.74,
          feet: [-0.75, 0.85],
          power: 1,
        }], [0.68, {
          lean: 0.46,
          x: 0.4,
          near: [0.7, 0.62],
          far: [0.92, 0.32],
          nearTurn: 0.95,
          farTurn: 0.45,
          crouch: 0.76,
          feet: [-0.75, 0.85],
        }]],
  },
  slinger: {
    base: {
      lean: -0.04,
      near: [-0.92, -0.08],
      far: [0.82, -0.02],
      nearTurn: 0,
      farTurn: 0,
      feet: [-0.42, 0.36],
    },
    attack: [[0.34, { lean: -0.3, x: -0.1, near: [-0.95, -0.42], far: [0.85, -0.3], crouch: 0.88 }], [0.46, {
          lean: 0.36,
          x: 0.24,
          near: [0.95, -0.12],
          far: [-0.35, 0.6],
          crouch: 0.85,
          feet: [-0.75, 0.6],
          power: 1,
        }], [0.68, {
          lean: 0.3,
          x: 0.22,
          near: [0.8, 0.3],
          far: [-0.4, 0.6],
          crouch: 0.86,
          feet: [-0.75, 0.6],
        }]],
  },
  bearer: {
    base: { lean: 0.1, crouch: 0.9, near: [-0.62, 0.72], far: [0.72, 0.62], feet: [-0.62, 0.62] },
    attack: [[0.36, {
          lean: -0.2,
          x: -0.08,
          near: [-0.42, -0.9],
          far: [0.45, -0.92],
          crouch: 0.97,
          head: -0.15,
        }], [0.48, {
          lean: 0.5,
          x: 0.3,
          near: [0.5, 0.86],
          far: [0.92, 0.72],
          crouch: 0.68,
          feet: [-0.8, 0.75],
          power: 1,
        }], [0.7, {
          lean: 0.46,
          x: 0.3,
          near: [0.48, 0.88],
          far: [0.9, 0.76],
          crouch: 0.7,
          feet: [-0.8, 0.75],
        }]],
  },
  spear: {
    base: { lean: 0.08, near: [-0.42, 0.5], far: [0.55, 0.22], feet: [-0.5, 0.45], crouch: 0.9 },
    attack: [[0.32, { lean: -0.14, x: -0.18, near: [-0.88, 0.22], far: [0.12, 0.14], crouch: 0.84 }], [0.43, {
          lean: 0.38,
          x: 0.6,
          near: [0.18, 0.2],
          far: [0.98, 0.06],
          crouch: 0.76,
          feet: [-0.9, 0.8],
          power: 1,
        }], [0.68, {
          lean: 0.32,
          x: 0.55,
          near: [0.12, 0.24],
          far: [0.95, 0.12],
          crouch: 0.78,
          feet: [-0.9, 0.8],
        }]],
  },
  champion: {
    base: {
      lean: 0.05,
      near: [-0.86, 0.4], far: [0.72, 0.3], nearTurn: -1.95,
      feet: [-0.46, 0.46],
      crouch: 0.95,
    },
    attack: [[0.36, {
          lean: -0.2,
          x: -0.1,
          near: [-0.3, -0.88],
          far: [0.5, -0.8],
          nearTurn: -1.9,
          crouch: 0.97,
          head: -0.12,
        }], [0.5, {
          lean: 0.36,
          x: 0.3,
          near: [0.62, 0.22],
          far: [1, -0.1],
          nearTurn: -0.35,
          crouch: 0.8,
          feet: [-0.8, 0.7],
          power: 1,
        }], [0.74, {
          lean: 0.32,
          x: 0.28,
          near: [0.6, 0.28],
          far: [0.95, 0],
          nearTurn: -0.3,
          crouch: 0.82,
          feet: [-0.8, 0.7],
        }]],
  },
  gatherer: {
    base: { lean: 0.12, near: [-0.1, 0.62], far: [0.62, 0.42], nearTurn: -0.7, feet: [-0.36, 0.4] },
    // Scoops embers from the ground and tips them into the basket on its back.
    attack: [[0.28, {
          lean: 0.62,
          near: [0.45, 0.8],
          far: [0.95, 0.72],
          nearTurn: 0.62,
          crouch: 0.8,
          feet: [-0.5, 0.5],
          head: -0.3,
        }], [0.42, {
          lean: 0.5,
          near: [0.5, 0.5],
          far: [0.98, 0.3],
          nearTurn: -0.1,
          crouch: 0.84,
          feet: [-0.5, 0.5],
          head: -0.2,
          power: 1,
        }], [0.66, {
          lean: -0.12,
          near: [-0.1, -0.35],
          far: [0.45, -0.55],
          nearTurn: -2.5,
          head: -0.2,
          power: 1,
        }], [0.78, { lean: -0.1, near: [-0.1, -0.35], far: [0.4, -0.55], nearTurn: -2.9, head: -0.2 }]],
  },
};

const smooth = (t) => t * t * (3 - 2 * t);

function blend(a, b, t) {
  const result = {};
  for (const key of Object.keys(REST)) {
    const [from, to] = [a[key], b[key]];
    result[key] = Array.isArray(from) ? from.map((v, i) => lerp(v, to[i], t)) : lerp(from, to, t);
  }
  return result;
}

export const DURATION = { idle: 2, walk: 0.72, attack: 1, work: 2.4 };
/** When the blow lands, as a share of the attack. */
export const STRIKE = 0.45;

/** `phase` runs from 0 to 1 through one repeat of the movement. */
export function poseOf(type, action, phase, time) {
  const base = { ...REST, ...TYPES[type].base };
  let pose = { ...base };
  if (action === 'attack' || action === 'work') {
    const keys = [[0, base],...TYPES[type].attack.map(([t, p]) => [t, { ...base, ...p }]), [1, base]];
    const i = keys.findLastIndex(([t]) => t <= phase);
    const [t0, from] = keys[i];
    const [t1, to] = keys[Math.min(i + 1, keys.length - 1)];
    const share = t1 > t0 ? clamp((phase - t0) / (t1 - t0)) : 0;
    // The blow itself accelerates. Everything else eases.
    pose = blend(from, to, i === 1 && action === 'attack' ? share * share : smooth(share));
  } else if (action === 'walk') {
    const foot = (p) => {
      p = ((p % 1) + 1) % 1;
      return p < 0.5
        ? [lerp(0.62, -0.62, p * 2), 0]
        : [lerp(-0.62, 0.62, smooth(p * 2 - 1)), -0.34 * Math.sin((p * 2 - 1) * Math.PI)];
    };
    const [a, b] = [foot(phase), foot(phase + 0.5)];
    const swing = Math.cos(phase * TAU);
    pose.feet = [a[0], b[0]];
    pose.lift = [a[1], b[1]];
    pose.lean = base.lean + 0.1;
    pose.crouch = 0.9 + 0.055 * Math.cos(phase * TAU * 2 + Math.PI);
    pose.near = [base.near[0] - swing * 0.2, base.near[1] - 0.05];
    pose.far = [base.far[0] + swing * 0.16, base.far[1] + 0.03];
    pose.nearTurn += swing * 0.12;
    pose.farTurn -= swing * 0.12;
    pose.head = 0.05 * Math.sin(phase * TAU * 2);
  } else {
    const breath = Math.sin(phase * TAU);
    pose.crouch += breath * 0.018;
    pose.near = [base.near[0], base.near[1] + breath * 0.045];
    pose.far = [base.far[0], base.far[1] + Math.sin(phase * TAU + 0.6) * 0.045];
    pose.nearTurn += breath * 0.06;
    pose.farTurn -= breath * 0.06;
    pose.lean += breath * 0.012;
    pose.head = Math.sin(phase * TAU + 1) * 0.035;
  }
  pose.action = action;
  pose.phase = phase;
  pose.time = time;
  pose.angry = action === 'attack' && phase > 0.12 && phase < 0.8 ? 1 : 0;
  pose.blink = action === 'idle' && phase > 0.86 && phase < 0.92;
  return pose;
}
