// How the characters move.
import type { CombatantType, SpecialType, SummonType } from '../../sim';
import { clamp, lerp } from './draw';

/**
 * Everyone who can be drawn. A gatherer's attack is its work. The Stormcaller is a Ranged figure on
 * a cloud, in `evolving.ts`.
 */
export type Figure = Exclude<CombatantType, 'stormcaller' | SpecialType | SummonType | 'beast' | 'smallGolem'> | 'gatherer';

export type Action = 'idle' | 'walk' | 'attack';
/** Whoever wants to come to your village waves. */
export type GathererAction = Action | 'wave';

type Pair = readonly [number, number];

/**
 * Hands are measured in arm lengths from the middle of the shoulders, and feet in leg lengths from
 * the middle of the body. Weapon angles: 0 points forward, negative points up.
 */
interface Joints {
  lean: number;
  x: number;
  crouch: number;
  head: number;
  near: Pair;
  far: Pair;
  nearTurn: number;
  farTurn: number;
  feet: Pair;
  lift: Pair;
}

export interface Pose extends Joints {
  action: GathererAction;
  /** From 0 to 1 through one repeat of the movement. */
  phase: number;
  /** In seconds. Moves cloth and flames. */
  time: number;
  angry: boolean;
}

const REST: Joints = {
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
};

/** When the blow lands, as a share of the attack. */
export const STRIKE = 0.46;

/** When a gatherer's scoop hits the ground, when it flings what it found, and when that lands in the basket. */
export const GATHERING = { dig: 0.31, fling: 0.6, caught: 0.76 };

interface Moves {
  base: Partial<Joints>;
  /** Drawn back, the blow, and following through, with when each is reached. */
  attack: readonly (readonly [number, Partial<Joints>])[];
}

const MOVES: Record<Figure, Moves> = {
  melee: {
    base: { lean: 0.2, crouch: 0.86, near: [-0.5, 0.42], far: [0.8, 0.12], nearTurn: -2.05, feet: [-0.55, 0.5] },
    attack: [
      [0.32, { lean: -0.22, x: -0.12, near: [-0.55, -0.62], far: [0.25, -0.92], nearTurn: -2.7, farTurn: -2.2, crouch: 0.95 }],
      [STRIKE, { lean: 0.52, x: 0.42, near: [0.85, 0.35], far: [0.98, 0.1], nearTurn: 0.55, farTurn: 0.1, crouch: 0.74, feet: [-0.75, 0.85] }],
      [0.68, { lean: 0.46, x: 0.4, near: [0.7, 0.62], far: [0.92, 0.32], nearTurn: 0.95, farTurn: 0.45, crouch: 0.76, feet: [-0.75, 0.85] }],
    ],
  },
  ranged: {
    base: { lean: -0.04, near: [-0.92, -0.08], far: [0.82, -0.02], nearTurn: 0, farTurn: 0, feet: [-0.42, 0.36] },
    attack: [
      [0.34, { lean: -0.3, x: -0.1, near: [-0.95, -0.42], far: [0.85, -0.3], crouch: 0.88 }],
      [STRIKE, { lean: 0.36, x: 0.24, near: [0.95, -0.12], far: [-0.35, 0.6], crouch: 0.85, feet: [-0.75, 0.6] }],
      [0.68, { lean: 0.3, x: 0.22, near: [0.8, 0.3], far: [-0.4, 0.6], crouch: 0.86, feet: [-0.75, 0.6] }],
    ],
  },
  armored: {
    base: { lean: 0.1, crouch: 0.9, near: [-0.62, 0.72], far: [0.72, 0.62], feet: [-0.62, 0.62] },
    attack: [
      [0.36, { lean: -0.2, x: -0.08, near: [-0.42, -0.9], far: [0.45, -0.92], crouch: 0.97, head: -0.15 }],
      [STRIKE, { lean: 0.5, x: 0.3, near: [0.5, 0.86], far: [0.92, 0.72], crouch: 0.68, feet: [-0.8, 0.75] }],
      [0.7, { lean: 0.46, x: 0.3, near: [0.48, 0.88], far: [0.9, 0.76], crouch: 0.7, feet: [-0.8, 0.75] }],
    ],
  },
  antiArmor: {
    base: { near: [-0.42, 0.5], far: [0.55, 0.22], feet: [-0.5, 0.45], crouch: 0.9 },
    attack: [
      [0.32, { lean: -0.14, x: -0.18, near: [-0.88, 0.22], far: [0.12, 0.14], crouch: 0.84 }],
      [STRIKE, { lean: 0.38, x: 0.6, near: [0.18, 0.2], far: [0.98, 0.06], crouch: 0.76, feet: [-0.9, 0.8] }],
      [0.68, { lean: 0.32, x: 0.55, near: [0.12, 0.24], far: [0.95, 0.12], crouch: 0.78, feet: [-0.9, 0.8] }],
    ],
  },
  champion: {
    base: { lean: 0.05, near: [-0.86, 0.4], far: [0.72, 0.3], nearTurn: -1.95, feet: [-0.46, 0.46], crouch: 0.95 },
    attack: [
      [0.36, { lean: -0.2, x: -0.1, near: [-0.3, -0.88], far: [0.5, -0.8], nearTurn: -1.9, crouch: 0.97, head: -0.12 }],
      [STRIKE, { lean: 0.36, x: 0.3, near: [0.62, 0.22], far: [1, -0.1], nearTurn: -0.35, crouch: 0.8, feet: [-0.8, 0.7] }],
      [0.74, { lean: 0.32, x: 0.28, near: [0.6, 0.28], far: [0.95, 0], nearTurn: -0.3, crouch: 0.82, feet: [-0.8, 0.7] }],
    ],
  },
  // Swings its scoop into the ground, heaves it up, and flings it over the shoulder into the basket.
  gatherer: {
    base: { lean: 0.12, near: [-0.1, 0.62], far: [0.62, 0.42], nearTurn: -0.7, feet: [-0.36, 0.4] },
    attack: [
      [0.17, { lean: -0.16, x: -0.1, near: [-0.7, -0.12], far: [0.3, 0], nearTurn: -1.9, crouch: 1, head: -0.12 }],
      [GATHERING.dig, { lean: 0.72, x: 0.14, near: [0.45, 0.82], far: [0.95, 0.74], nearTurn: 0.66, crouch: 0.72, feet: [-0.56, 0.56], head: -0.3 }],
      [0.4, { lean: 0.64, x: 0.1, near: [0.55, 0.72], far: [0.98, 0.52], nearTurn: 0.12, crouch: 0.76, feet: [-0.56, 0.56], head: -0.3 }],
      [GATHERING.fling, { lean: -0.2, x: -0.06, near: [-0.05, -0.5], far: [0.4, -0.6], nearTurn: -2.5, crouch: 1.02, head: -0.22 }],
      [0.74, { lean: -0.1, near: [-0.2, -0.3], far: [0.4, -0.35], nearTurn: -2.85, crouch: 0.86, head: -0.1 }],
    ],
  },
};

const TAU = Math.PI * 2;
const smooth = (t: number) => t * t * (3 - 2 * t);

function blend(a: Joints, b: Joints, t: number): Joints {
  const number = (key: 'lean' | 'x' | 'crouch' | 'head' | 'nearTurn' | 'farTurn') => lerp(a[key], b[key], t);
  const pair = (key: 'near' | 'far' | 'feet' | 'lift'): Pair => [lerp(a[key][0], b[key][0], t), lerp(a[key][1], b[key][1], t)];
  return {
    lean: number('lean'),
    x: number('x'),
    crouch: number('crouch'),
    head: number('head'),
    nearTurn: number('nearTurn'),
    farTurn: number('farTurn'),
    near: pair('near'),
    far: pair('far'),
    feet: pair('feet'),
    lift: pair('lift'),
  };
}

/** Adds up poses, each with its own weight. */
function combine(parts: readonly (readonly [number, Joints])[]): Joints {
  const sum = (value: (joints: Joints) => number) => parts.reduce((total, [weight, joints]) => total + weight * value(joints), 0);
  const pair = (key: 'near' | 'far' | 'feet' | 'lift'): Pair => [sum((joints) => joints[key][0]), sum((joints) => joints[key][1])];
  return {
    lean: sum(({ lean }) => lean),
    x: sum(({ x }) => x),
    crouch: sum(({ crouch }) => crouch),
    head: sum(({ head }) => head),
    nearTurn: sum(({ nearTurn }) => nearTurn),
    farTurn: sum(({ farTurn }) => farTurn),
    near: pair('near'),
    far: pair('far'),
    feet: pair('feet'),
    lift: pair('lift'),
  };
}

/** Swings through all poses without stopping at any of them, and repeats without a jump. */
function flow(base: Joints, moves: Moves, phase: number): Joints {
  const keys: [number, Joints][] = [[0, base], ...moves.attack.map(([at, joints]): [number, Joints] => [at, { ...base, ...joints }])];
  const key = (i: number): [number, Joints] => {
    const [at, joints] = keys[(i + keys.length) % keys.length] ?? [0, base];
    return [at + Math.floor(i / keys.length), joints];
  };
  const i = keys.findLastIndex(([at]) => at <= phase);
  const [[t0, p0], [t1, p1], [t2, p2], [t3, p3]] = [key(i - 1), key(i), key(i + 1), key(i + 2)];
  const long = t2 - t1;
  const t = (phase - t1) / long;
  // How fast it passes through this pose and the next one.
  const leave = (t * (1 - t) * (1 - t) * long) / (t2 - t0);
  const arrive = (t * t * (t - 1) * long) / (t3 - t1);
  const share = t * t * (3 - 2 * t);
  return combine([[-leave, p0], [1 - share - arrive, p1], [share + leave, p2], [arrive, p3]]);
}

function attack(base: Joints, moves: Moves, phase: number): Joints {
  const keys: [number, Joints][] = [[0, base], ...moves.attack.map(([at, joints]): [number, Joints] => [at, { ...base, ...joints }]), [1, base]];
  const next = keys.findIndex(([at]) => at > phase);
  const [from, to] = [keys[next - 1], keys[next]];
  if (from === undefined || to === undefined) return base;
  const share = clamp((phase - from[0]) / (to[0] - from[0]));
  // The blow itself accelerates. Everything else eases.
  return blend(from[1], to[1], next === 2 ? share * share : smooth(share));
}

function walk(base: Joints, phase: number): Joints {
  const foot = (p: number): Pair =>
    p < 0.5
      ? [lerp(0.62, -0.62, p * 2), 0]
      : [lerp(-0.62, 0.62, smooth(p * 2 - 1)), -0.34 * Math.sin((p * 2 - 1) * Math.PI)];
  const [a, b] = [foot(phase), foot((phase + 0.5) % 1)];
  const swing = Math.cos(phase * TAU);
  return {
    ...base,
    feet: [a[0], b[0]],
    lift: [a[1], b[1]],
    lean: base.lean + 0.1,
    crouch: 0.9 - 0.055 * Math.cos(phase * TAU * 2),
    near: [base.near[0] - swing * 0.2, base.near[1] - 0.05],
    far: [base.far[0] + swing * 0.16, base.far[1] + 0.03],
    nearTurn: base.nearTurn + swing * 0.12,
    farTurn: base.farTurn - swing * 0.12,
    head: 0.05 * Math.sin(phase * TAU * 2),
  };
}

function breathe(base: Joints, phase: number): Joints {
  const breath = Math.sin(phase * TAU);
  return {
    ...base,
    crouch: base.crouch + breath * 0.02,
    near: [base.near[0], base.near[1] + breath * 0.045],
    far: [base.far[0], base.far[1] + Math.sin(phase * TAU + 0.6) * 0.045],
    nearTurn: base.nearTurn + breath * 0.06,
    farTurn: base.farTurn - breath * 0.06,
    lean: base.lean + breath * 0.012,
    head: Math.sin(phase * TAU + 1) * 0.035,
  };
}

const KNEELS: Partial<Joints> = { lean: 0.46, x: 0.05, crouch: 0.5, head: 0.42, near: [-0.95, 0.1], far: [0.62, 0.95], nearTurn: -1.72, feet: [-0.92, 0.5] };

/** A champion that falls to its knees and holds on to its staff. `phase` runs from 0 to 1. */
export function kneelingPose(phase: number): Pose {
  const base = { ...REST, ...MOVES.champion.base };
  const hit = { ...base, lean: -0.24, x: -0.1, head: -0.3, crouch: 0.86 };
  const down = { ...base, ...KNEELS };
  // Thrown back by the last blow, and then its legs give way.
  const joints = phase < 0.25 ? blend(base, hit, smooth(phase / 0.25)) : blend(hit, down, ((phase - 0.25) / 0.75) ** 1.7);
  return { ...joints, action: 'idle', phase, time: phase, angry: false };
}

/** One arm high up, from side to side, with a small bounce for each time. */
function wave(base: Joints, phase: number): Joints {
  const swing = Math.sin(phase * TAU);
  return { ...base, lean: -0.06 + swing * 0.05, head: swing * 0.08, crouch: 0.97 + Math.cos(phase * TAU * 2) * 0.05, far: [0.52 + swing * 0.42, -1.02] };
}

/** `phase` runs from 0 up to 1. */
export function poseOf(type: Figure, action: GathererAction, phase: number, time: number): Pose {
  const moves = MOVES[type];
  const base = { ...REST, ...moves.base };
  const joints = action === 'attack' ? (type === 'gatherer' ? flow : attack)(base, moves, phase) : action === 'walk' ? walk(base, phase) : action === 'wave' ? wave(base, phase) : breathe(base, phase);
  return { ...joints, action, phase, time, angry: type !== 'gatherer' && action === 'attack' && phase > 0.12 && phase < 0.8 };
}
