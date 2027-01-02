// How Inked Beasts move, without anything about how they look. Poses are curves over time, a blow stops for a moment when it
// hits, and whatever hangs on a body is on springs, so that it arrives late and swings out.
import type { Action } from '../poses';
import { STRIKE } from '../poses';
import { clamp, lerp, type Point } from '../draw';

export type { Action };
export { clamp, lerp, STRIKE };
export const TAU = Math.PI * 2;
/** From 0 to 1, slow at both ends. */
export const ease = (t: number): number => { const c = clamp(t); return c * c * (3 - 2 * c); };

export type Walker = 'fox' | 'bird' | 'bear' | 'lion' | 'crocodile';
export type Animal = Walker | 'jellyfish';

// ---------- Curves ----------

type Key = readonly [at: number, value: number];
type Keys = readonly Key[];

/** A curve through all keys that never swings past one of them. `gain` is how much it gains in one round. */
function along(keys: Keys, t: number, gain = 0): number {
  const n = keys.length;
  const key = (i: number): Key => {
    const [at, v] = keys[((i % n) + n) % n] as Key;
    const rounds = Math.floor(i / n);
    return [at + rounds, v + rounds * gain];
  };
  let i = -1;
  while (key(i + 1)[0] <= t) i++;
  const slope = (k: number) => (key(k + 1)[1] - key(k)[1]) / (key(k + 1)[0] - key(k)[0]);
  const bend = (k: number) => { const [a, b] = [slope(k - 1), slope(k)]; return a * b <= 0 ? 0 : (2 * a * b) / (a + b); };
  const [[t0, a], [t1, b]] = [key(i), key(i + 1)];
  const h = t1 - t0;
  const s = (t - t0) / h;
  return a * (1 + 2 * s) * (1 - s) ** 2 + bend(i) * h * s * (1 - s) ** 2 + b * s * s * (3 - 2 * s) + bend(i + 1) * h * s * s * (s - 1);
}

/** A curve through keys, soft at every one of them. */
export function soft(keys: Keys, t: number): number {
  const i = Math.max(0, keys.findLastIndex(([at]) => at <= t));
  const a = keys[i] as Key;
  const b = keys[i + 1];
  return b === undefined ? a[1] : lerp(a[1], b[1], ease((t - a[0]) / (b[0] - a[0])));
}

type Tracks<Pose> = { readonly [Name in keyof Pose]?: Keys };
function posed<Pose extends object>(still: Pose, tracks: Tracks<Pose>, t: number, gains: { readonly [Name in keyof Pose]?: number } = {}): Pose {
  const made = { ...still };
  for (const name of Object.keys(tracks) as (keyof Pose)[]) {
    const keys = tracks[name];
    if (keys !== undefined) made[name] = along(keys, t, gains[name] ?? 0) as Pose[keyof Pose];
  }
  return made;
}

/** Time stops for a moment when the blow lands, and then catches up. */
const HOLD = 0.065;
function held(t: number): number {
  const end = STRIKE + HOLD;
  if (t <= STRIKE) return t;
  if (t <= end) return STRIKE + (t - STRIKE) * 0.1;
  const from = STRIKE + HOLD * 0.1;
  return from + (t - end) * ((1 - from) / (1 - end));
}

/** A foot in a walk: as fast as the ground while it stands, and a soft arc while it flies. */
function step(p: number, half: number, duty: number, high: number): Point {
  if (p < duty) return [lerp(half, -half, p / duty), 0];
  const v = (p - duty) / (1 - duty);
  const m = ((-2 * half) / duty) * (1 - duty);
  return [-half * (1 + 2 * v) * (1 - v) ** 2 + m * v * (1 - v) ** 2 + half * v * v * (3 - 2 * v) + m * v * v * (v - 1), high * Math.sin(Math.PI * v) ** 1.3];
}

// ---------- Poses ----------

/**
 * Hips and feet are in leg lengths, hands in arm lengths and as a turn around the shoulder, so that they move in curves: 0 is
 * forward and a quarter below 0 is up. `up` is in units, and `tall` squashes and stretches. Only the fox has a tail that it
 * strikes with: `turn`, `reach` and `bend`.
 */
interface Pose {
  hipX: number; hipY: number; lean: number; head: number; twist: number;
  nearA: number; nearR: number; farA: number; farR: number;
  nearF: number; nearL: number; farF: number; farL: number;
  turn: number; reach: number; bend: number;
  up: number; tall: number; angry: number;
}
const STILL: Pose = { hipX: 0, hipY: 0.9, lean: 0, head: 0, twist: 0, nearA: 0, nearR: 1, farA: 0, farR: 1, nearF: 0, nearL: 0, farF: 0, farL: 0, turn: 0, reach: 0, bend: 0, up: 0, tall: 1, angry: 0 };

// The fox whips its burning tail over its head. It always points away from the shoulder, so that no flame crosses the face.
const FOX: Pose = { ...STILL, hipY: 0.87, lean: 0.12, nearA: 0.9, nearR: 0.6, farA: 0.5, farR: 0.7, nearF: -0.4, farF: 0.38, turn: -2.25, reach: 0.68, bend: -2.6 };
const WHIP: Tracks<Pose> = {
  hipX: [[0, 0], [0.16, -0.06], [0.31, -0.26], [0.39, -0.12], [0.46, 0.4], [0.56, 0.46], [0.7, 0.32], [0.88, 0.02]],
  hipY: [[0, 0.87], [0.16, 0.83], [0.3, 0.76], [0.39, 1], [0.46, 0.76], [0.56, 0.7], [0.7, 0.8], [0.84, 0.91], [0.93, 0.87]],
  lean: [[0, 0.12], [0.31, -0.3], [0.39, -0.2], [0.46, 0.34], [0.57, 0.42], [0.72, 0.22], [0.86, 0.06], [0.95, 0.12]],
  head: [[0, 0], [0.31, 0.16], [0.4, 0.08], [0.46, -0.1], [0.58, -0.16], [0.76, 0.04], [0.9, 0]],
  twist: [[0, 0], [0.31, -1], [0.39, -0.6], [0.47, 1], [0.58, 0.9], [0.8, 0]],
  nearF: [[0, -0.4], [0.46, -0.46], [0.72, -0.46], [0.86, -0.4]],
  farF: [[0, 0.38], [0.2, 0.34], [0.32, 0.2], [0.45, 0.9], [0.72, 0.9], [0.88, 0.38]],
  farL: [[0, 0], [0.19, 0], [0.33, 0.24], [0.45, 0], [0.71, 0], [0.8, 0.14], [0.89, 0]],
  up: [[0, 0], [0.3, 0], [0.39, 10], [0.455, 0], [0.9, 0]],
  tall: [[0, 1], [0.3, 0.93], [0.4, 1.09], [0.46, 0.92], [0.56, 0.95], [0.7, 1.03], [0.84, 1]],
  angry: [[0, 0], [0.12, 0], [0.34, 1], [0.66, 1], [0.84, 0]],
  turn: [[0, -2.25], [0.16, -2.4], [0.3, -2.8], [0.39, -1.9], [0.46, -0.3], [0.56, -0.06], [0.7, -0.3], [0.82, -1.5], [0.93, -2.3]],
  reach: [[0, 0.68], [0.3, 0.62], [0.39, 0.95], [0.46, 1.1], [0.58, 1.06], [0.7, 1.02], [0.82, 0.92], [0.93, 0.68]],
  bend: [[0, -2.6], [0.3, -2.95], [0.39, -2.2], [0.46, -1.2], [0.57, -1.05], [0.7, -1.2], [0.82, -1.9], [0.93, -2.6]],
  nearA: [[0, 0.9], [0.31, 0.2], [0.46, 2], [0.6, 2.3], [0.85, 0.9]],
  farA: [[0, 0.5], [0.31, 0], [0.46, 1.1], [0.6, 1.2], [0.85, 0.5]],
};
/** Skips from hip to hip, and its fire follows a little later. */
function foxWalk(phase: number): Pose {
  const a = phase * TAU;
  const [[nearF, nearL], [farF, farL]] = [step((phase + 0.5) % 1, 0.47, 0.42, 0.3), step(phase, 0.47, 0.42, 0.3)];
  const hop = Math.abs(Math.sin(a - 0.42 * Math.PI));
  const s = Math.cos(a - 0.4);
  return {
    ...FOX, nearF, nearL, farF, farL,
    turn: -2.25 + 0.13 * Math.cos(a - 1), bend: -2.6 + 0.08 * s, nearA: 0.9 + 0.5 * s, farA: 0.5 - 0.5 * s,
    hipX: 0.05 * Math.sin(a - 0.4), hipY: 0.84 + 0.07 * hop, lean: 0.14 + 0.05 * Math.sin(a * 2 - 0.6), head: 0.07 * Math.sin(a * 2 - 1.8) - 0.02,
    twist: s * 0.6, up: 9 * hop, tall: 0.965 + 0.07 * hop,
  };
}

// The bird throws its whole body after the blade.
const BIRD: Pose = { ...STILL, hipY: 0.93, lean: 0.02, nearA: -3.05, nearR: 0.9, farA: 0.05, farR: 0.82, nearF: -0.34, farF: 0.32 };
const THROW: Tracks<Pose> = {
  hipX: [[0, 0], [0.16, -0.1], [0.3, -0.3], [0.37, -0.16], [0.46, 0.3], [0.58, 0.42], [0.72, 0.28], [0.9, 0]],
  hipY: [[0, 0.93], [0.16, 0.83], [0.28, 0.8], [0.37, 1], [0.46, 0.92], [0.57, 0.74], [0.7, 0.82], [0.84, 0.96], [0.93, 0.93]],
  lean: [[0, 0.02], [0.3, -0.42], [0.37, -0.34], [0.46, 0.4], [0.57, 0.58], [0.72, 0.26], [0.86, -0.06], [0.95, 0.02]],
  head: [[0, 0], [0.3, 0.3], [0.38, 0.2], [0.46, -0.14], [0.58, -0.32], [0.76, 0.02], [0.9, 0]],
  twist: [[0, 0], [0.3, -1], [0.37, -0.7], [0.46, 0.8], [0.57, 1], [0.8, 0]],
  // Low behind the back, over the shoulder like a sling, across the body, and back below the face.
  nearA: [[0, -3.05], [0.17, -3.6], [0.3, -3.3], [0.37, -2.35], [0.46, -0.24], [0.57, 0.84], [0.68, 1], [0.8, 0.2], [0.87, 0.5], [0.95, 2.5]],
  nearR: [[0, 0.9], [0.17, 0.85], [0.3, 1], [0.37, 0.8], [0.46, 1], [0.57, 0.9], [0.68, 0.62], [0.8, 0.8], [0.88, 0.7], [0.95, 0.84]],
  farA: [[0, 0.05], [0.18, -0.35], [0.3, -0.6], [0.37, -0.4], [0.46, 1.5], [0.57, 2.9], [0.7, 2.6], [0.84, 0.8], [0.94, 0.05]],
  farR: [[0, 0.82], [0.3, 0.98], [0.46, 0.6], [0.57, 0.95], [0.72, 0.7], [0.9, 0.82]],
  nearF: [[0, -0.34], [0.3, -0.34], [0.4, -0.42], [0.5, -0.5], [0.72, -0.44], [0.88, -0.34]],
  nearL: [[0, 0], [0.4, 0], [0.5, 0.16], [0.6, 0.3], [0.74, 0], [0.9, 0]],
  farF: [[0, 0.32], [0.17, 0.32], [0.3, 0.1], [0.38, 0.5], [0.455, 0.8], [0.72, 0.8], [0.88, 0.32]],
  farL: [[0, 0], [0.16, 0], [0.3, 0.42], [0.38, 0.3], [0.455, 0], [0.71, 0], [0.8, 0.14], [0.89, 0]],
  up: [[0, 0], [0.3, 0], [0.39, 15], [0.455, 0], [0.9, 0]],
  tall: [[0, 1], [0.28, 0.93], [0.38, 1.1], [0.46, 0.97], [0.57, 0.93], [0.7, 1.02], [0.84, 1.03], [0.94, 1]],
  angry: [[0, 0], [0.12, 0], [0.34, 1], [0.66, 1], [0.84, 0]],
};
/** Long steps that hang in the air, with arms spread like wings that beat once for each of them. */
function birdWalk(phase: number): Pose {
  const a = phase * TAU;
  const [[nearF, nearL], [farF, farL]] = [step((phase + 0.5) % 1, 0.44, 0.44, 0.34), step(phase, 0.44, 0.44, 0.34)];
  const hang = (1 - Math.cos(2 * a - 0.9 * Math.PI)) / 2;
  const s = Math.cos(a - 0.4);
  const beat = Math.sin(2 * a - 0.9 * Math.PI - 0.7);
  return {
    ...BIRD, nearF, nearL, farF, farL,
    hipX: 0.02 * Math.sin(a), hipY: 0.85 + 0.08 * hang, lean: 0.12 - 0.05 * beat, head: 0.06 * Math.sin(2 * a - 2.4) - 0.02, twist: s * 0.5, up: 15 * hang, tall: 0.97 + 0.055 * hang,
    nearA: -3.3 + 0.36 * beat + 0.1 * s, nearR: 0.92, farA: 0.2 - 0.36 * beat + 0.1 * s, farR: 0.86,
  };
}
/** While the blade is out of the hand. It is back a little before the next attack begins. */
export const THROWN = [STRIKE, 0.84] as const;

// The bear pounds the ground with both fists.
const BEAR: Pose = { ...STILL, lean: 0.12, nearA: 2.05, nearR: 0.84, farA: 0.72, farR: 0.9, nearF: -0.5, farF: 0.5 };
const POUND: Tracks<Pose> = {
  hipX: [[0, 0], [0.2, -0.12], [0.34, -0.3], [0.41, -0.05], [0.46, 0.35], [0.62, 0.35], [0.85, 0]],
  hipY: [[0, 0.9], [0.2, 0.78], [0.35, 1.02], [0.41, 1.05], [0.46, 0.6], [0.62, 0.64], [0.85, 0.94], [0.94, 0.9]],
  lean: [[0, 0.12], [0.2, 0.02], [0.35, -0.36], [0.41, -0.2], [0.46, 0.46], [0.62, 0.48], [0.84, 0.06], [0.94, 0.12]],
  head: [[0, 0], [0.34, 0.14], [0.46, -0.12], [0.62, -0.2], [0.8, 0.05], [0.92, 0]],
  // Both fists go up behind the head, and come down together.
  nearA: [[0, 2.05], [0.12, 2.2], [0.24, 2.9], [0.35, 4.35], [0.4, 4.6], [0.46, 6.95], [0.64, 7], [0.82, 7.9], [0.94, TAU + 2.05]],
  nearR: [[0, 0.84], [0.2, 0.9], [0.35, 1.1], [0.46, 1.06], [0.64, 1.04], [0.9, 0.84]],
  farA: [[0, 0.72], [0.12, 0.85], [0.24, 0], [0.35, -1.1], [0.4, -0.9], [0.46, 0.34], [0.64, 0.38], [0.82, 0.6], [0.94, 0.72]],
  farR: [[0, 0.9], [0.2, 0.75], [0.35, 1.06], [0.46, 1.16], [0.64, 1.14], [0.9, 0.9]],
  up: [[0, 0], [0.3, 0], [0.4, 9], [0.455, 0], [0.9, 0]],
  tall: [[0, 1], [0.2, 0.96], [0.38, 1.07], [0.46, 0.9], [0.56, 0.94], [0.7, 1.02], [0.86, 1]],
  angry: [[0, 0], [0.14, 0], [0.34, 1], [0.66, 1], [0.84, 0]],
};
/** It stomps: everything sinks when a foot comes down, and the heavy fists swing far. */
function bearWalk(phase: number): Pose {
  const a = phase * TAU;
  const [[nearF, nearL], [farF, farL]] = [step((phase + 0.5) % 1, 0.46, 0.6, 0.34), step(phase, 0.46, 0.6, 0.34)];
  const s = Math.cos(a - 0.3);
  const sink = Math.cos(2 * a - 0.5);
  return { ...BEAR, nearF, nearL, farF, farL, hipX: 0.07 * Math.sin(a - 0.3), hipY: 0.86 + 0.05 * sink, lean: 0.14 + 0.05 * s, head: 0.05 * Math.sin(2 * a - 1.2), twist: s * 0.5, tall: 1 + 0.022 * sink, nearA: 1.9 + 0.42 * s, nearR: 0.8, farA: 0.9 - 0.42 * s, farR: 0.82 };
}

// The champions leap into their blow. The lion strikes with four claws, and the crocodile bites.
const HERO: Pose = { ...STILL, lean: 0.08, nearA: 1.95, nearR: 0.84, farA: 0.9, farR: 0.84, nearF: -0.5, farF: 0.5 };
const LEAP: Tracks<Pose> = {
  hipX: [[0, 0], [0.18, -0.12], [0.33, -0.34], [0.4, -0.05], [0.46, 0.44], [0.6, 0.46], [0.86, 0]],
  hipY: [[0, 0.9], [0.18, 0.78], [0.34, 1], [0.4, 1.04], [0.46, 0.7], [0.6, 0.72], [0.84, 0.93], [0.94, 0.9]],
  farF: [[0, 0.5], [0.2, 0.46], [0.33, 0.24], [0.45, 1], [0.72, 1], [0.88, 0.5]],
  farL: [[0, 0], [0.2, 0], [0.33, 0.3], [0.45, 0], [0.71, 0], [0.8, 0.16], [0.89, 0]],
  up: [[0, 0], [0.3, 0], [0.39, 13], [0.455, 0], [0.9, 0]],
  tall: [[0, 1], [0.2, 0.96], [0.38, 1.07], [0.46, 0.92], [0.56, 0.95], [0.72, 1.02], [0.86, 1]],
  angry: [[0, 0], [0.1, 0], [0.3, 1], [0.68, 1], [0.86, 0]],
};
const CLAW: Tracks<Pose> = {
  ...LEAP,
  lean: [[0, 0.08], [0.33, -0.32], [0.4, -0.2], [0.46, 0.36], [0.6, 0.42], [0.84, 0.04], [0.94, 0.08]],
  head: [[0, 0], [0.33, 0.12], [0.46, -0.16], [0.6, -0.2], [0.8, 0.04], [0.92, 0]],
  twist: [[0, 0], [0.33, -1], [0.4, -0.6], [0.47, 1], [0.6, 0.9], [0.82, 0]],
  nearA: [[0, 1.95], [0.14, 2.4], [0.25, 3.3], [0.34, 4.3], [0.4, 4.7], [0.46, 6.15], [0.56, 7.3], [0.66, 7.5], [0.84, 8], [0.94, TAU + 1.95]],
  nearR: [[0, 0.84], [0.34, 1.04], [0.46, 1.12], [0.6, 1.04], [0.9, 0.84]],
  farA: [[0, 0.9], [0.33, 0.1], [0.46, 2.2], [0.62, 2.4], [0.86, 0.9]],
};
const BITE: Tracks<Pose> = {
  ...LEAP,
  lean: [[0, 0.08], [0.33, -0.36], [0.4, -0.22], [0.46, 0.36], [0.6, 0.4], [0.84, 0.02], [0.94, 0.08]],
  head: [[0, 0], [0.2, -0.1], [0.34, -0.3], [0.4, -0.24], [0.46, 0.2], [0.58, 0.24], [0.76, -0.08], [0.92, 0]],
  nearA: [[0, 1.95], [0.33, 1.2], [0.46, 2.9], [0.62, 2.95], [0.86, 1.95]],
  nearR: [[0, 0.84], [0.33, 0.7], [0.46, 1], [0.64, 1], [0.88, 0.84]],
  farA: [[0, 0.9], [0.33, -0.3], [0.46, 1.9], [0.62, 2], [0.86, 0.9]],
};
function heroWalk(phase: number): Pose {
  const a = phase * TAU;
  const [[nearF, nearL], [farF, farL]] = [step((phase + 0.5) % 1, 0.5, 0.56, 0.36), step(phase, 0.5, 0.56, 0.36)];
  const s = Math.cos(a - 0.3);
  const rise = Math.cos(2 * a - 0.5);
  return { ...HERO, nearF, nearL, farF, farL, hipX: 0.06 * Math.sin(a - 0.3), hipY: 0.87 + 0.05 * rise, lean: HERO.lean + 0.06 + 0.04 * s, head: 0.05 * Math.sin(2 * a - 1.2) - 0.03, twist: s * 0.6, tall: 1 + 0.02 * rise, up: 3 + 3 * rise, nearA: HERO.nearA + 0.36 * s, farA: HERO.farA - 0.36 * s };
}

/** Everyone breathes, and looks around once. */
const standing = (still: Pose) => (phase: number): Pose => {
  const a = phase * TAU;
  const look = Math.exp(-(((phase - 0.62) / 0.1) ** 2));
  return {
    ...still, hipY: still.hipY - 0.012 * Math.sin(a), lean: still.lean + 0.012 * Math.sin(a - 0.5), head: still.head + 0.02 * Math.sin(a - 0.9) - 0.1 * look, tall: 1 + 0.008 * Math.sin(a),
    nearR: still.nearR + 0.03 * Math.sin(a - 0.6), turn: still.reach > 0 ? still.turn + 0.1 * Math.sin(a - 1) : still.turn,
  };
};

// ---------- Bodies ----------

interface Build { leg: number; torso: number; shoulders: number; hips: number; limb: number; arm: number; hand: number; foot: number; head: number; scale: number }
interface Kind {
  build: Build;
  /** Half a step in leg lengths, and the share of the time that a foot is on the ground. */
  gait: readonly [half: number, duty: number];
  /** Which way the knees bend. */
  knee: 1 | -1;
  /** How far it squashes and stretches. */
  rubber: number;
  moves: Record<Action, (phase: number) => Pose>;
}
const KINDS: Record<Walker, Kind> = {
  fox: {
    build: { leg: 34.32, torso: 54, shoulders: 50.6, hips: 46.8, limb: 17.4, arm: 55.04, hand: 13.5, foot: 24.8, head: 1.24, scale: 0.945 },
    gait: [0.47, 0.42], knee: -1, rubber: 2.1,
    moves: { walk: foxWalk, attack: (phase) => posed(FOX, WHIP, held(phase)), idle: standing(FOX) },
  },
  bird: {
    build: { leg: 38.48, torso: 50, shoulders: 44, hips: 40.95, limb: 14.5, arm: 55.04, hand: 12, foot: 24.8, head: 1.24, scale: 0.924 },
    gait: [0.44, 0.44], knee: 1, rubber: 2.1,
    moves: { walk: birdWalk, attack: (phase) => posed(BIRD, THROW, held(phase), { nearA: TAU }), idle: standing(BIRD) },
  },
  bear: {
    build: { leg: 39.2, torso: 65.72, shoulders: 85.8, hips: 74.1, limb: 24.65, arm: 80.96, hand: 26.6, foot: 29.45, head: 1, scale: 1.056 },
    gait: [0.46, 0.6], knee: -1, rubber: 2.1,
    moves: { walk: bearWalk, attack: (phase) => posed(BEAR, POUND, held(phase), { nearA: TAU }), idle: standing(BEAR) },
  },
  lion: {
    build: { leg: 51.8, torso: 82.88, shoulders: 105.3, hips: 66.5, limb: 24.65, arm: 89.76, hand: 26.35, foot: 32, head: 1.12, scale: 1.14 },
    gait: [0.5, 0.56], knee: -1, rubber: 1.3,
    moves: { walk: heroWalk, attack: (phase) => posed(HERO, CLAW, held(phase), { nearA: TAU }), idle: standing(HERO) },
  },
  crocodile: {
    build: { leg: 47.6, torso: 82.88, shoulders: 105.3, hips: 72.2, limb: 24.65, arm: 83.6, hand: 23.8, foot: 32, head: 1.02, scale: 1.18 },
    gait: [0.5, 0.56], knee: -1, rubber: 1.3,
    moves: { walk: heroWalk, attack: (phase) => posed(HERO, BITE, held(phase)), idle: standing(HERO) },
  },
};
/** How large the jellyfish is, and how far it gets with one pulse, in its own units. */
const JELLY = { scale: 0.903, stride: 72 };

/** Seconds of one attack, and how many game pixels it walks in a second. Both as in the game, so that springs swing as they should. */
const PACE: Record<Animal, { attack: number; speed: number }> = {
  fox: { attack: 1, speed: 77 },
  bird: { attack: 1.1, speed: 32.6 },
  bear: { attack: 1.5, speed: 16.3 },
  jellyfish: { attack: 2.2, speed: 28.5 },
  lion: { attack: 0.9, speed: 24.5 },
  crocodile: { attack: 0.9, speed: 24.5 },
};
/** Game pixels per unit of a drawing. The same as in version 2. */
export const SCALE = 0.455;

export const scaleOf = (animal: Animal): number => (animal === 'jellyfish' ? JELLY : KINDS[animal].build).scale;
/** How far one round of the walk goes, in the units of a drawing. `size` is how much larger a level is. */
export function strideOf(animal: Animal, size = 1): number {
  if (animal === 'jellyfish') return JELLY.stride * JELLY.scale * size;
  const { gait: [half, duty], build: { leg, scale } } = KINDS[animal];
  return ((2 * half) / duty) * leg * scale * size;
}
export function secondsOf(animal: Animal, action: Action, size = 1): number {
  const { attack, speed } = PACE[animal];
  return action === 'idle' ? 2 : action === 'attack' ? attack : (strideOf(animal, size) * SCALE) / speed;
}

export interface Limb { from: Point; joint: Point; end: Point }
/** Two bones that always bend to the same side and never snap straight. */
function limb(from: Point, to: Point, long: number, side: number): Limb {
  const [dx, dy] = [to[0] - from[0], to[1] - from[1]];
  const far = Math.hypot(dx, dy) || 0.001;
  const least = long * 0.9;
  const d = far <= least ? far : least + long * 0.085 * (1 - Math.exp(-(far - least) / (long * 0.085)));
  const [ux, uy] = [dx / far, dy / far];
  const out = Math.sqrt(Math.max(0, (long / 2) ** 2 - (d / 2) ** 2)) * side;
  return { from, joint: [from[0] + (ux * d) / 2 - uy * out, from[1] + (uy * d) / 2 + ux * out], end: [from[0] + ux * d, from[1] + uy * d] };
}

/** Turns a point of a part into one of the whole animal. */
export const placed = ([x0, y0]: Point, turn: number, k = 1) => (x: number, y: number): Point => [x0 + (x * Math.cos(turn) - y * Math.sin(turn)) * k, y0 + (x * Math.sin(turn) + y * Math.cos(turn)) * k];

/** What every body has. Feet stand at 0,0, and everything is in the units of the drawing. */
export interface Joints {
  action: Action;
  phase: number;
  pose: { readonly head: number; readonly tall: number; readonly angry: number };
  lean: number;
  hip: Point;
  neck: Point;
  /** Turns a point around the hips into one of the whole animal. */
  local: (x: number, y: number) => Point;
  near: Limb;
  far: Limb;
}
/** The tail as four points of a curve. Its tip burns. */
export type Tail = readonly [Point, Point, Point, Point];
export interface WalkerJoints extends Joints {
  pose: Readonly<Pose>;
  b: Readonly<Build>;
  legs: readonly [near: Limb, far: Limb];
  tail: Tail;
}

const wrapped = (phase: number) => ((phase % 1) + 1) % 1;
const polar = ([x, y]: Point, a: number, r: number): Point => [x + Math.cos(a) * r, y + Math.sin(a) * r];
const TAIL = 178;

/** Where every joint of an animal with two legs is. */
export function jointsOf(animal: Walker, action: Action, phase: number): WalkerJoints {
  const { build: b, knee, rubber, moves } = KINDS[animal];
  const raw = moves[action](wrapped(phase));
  const pose = { ...raw, tall: 1 + (raw.tall - 1) * rubber, up: raw.up * 1.25 };
  const { lean, twist, reach } = pose;
  const hip: Point = [pose.hipX * b.leg, -b.leg * pose.hipY - b.foot * 0.35 - pose.up];
  const local = placed(hip, lean);
  const chest = local(0, -b.torso * 0.84);
  // The shoulders turn: the near one goes forward while the far one goes back.
  const arm = (side: number, turn: number, r: number) => {
    const from = local(side * b.shoulders * 0.42 * (1 - Math.abs(twist) * 0.35) - side * twist * 5, -b.torso * 0.84 - side * twist * 2.5);
    return limb(from, [chest[0] + Math.cos(turn) * r * b.arm + twist * 4, chest[1] + Math.sin(turn) * r * b.arm], b.arm, 1);
  };
  const lifted = action === 'attack' ? pose.up * 0.5 : 0;
  const leg = (side: number, foot: number, lift: number) => limb(local(side * b.hips * 0.26, -2), [foot * b.leg, -lift * b.leg - b.foot * 0.35 - lifted], b.leg * 1.04, knee);
  const root = local(-b.hips * 0.34, -6);
  return {
    action, phase, pose, b, lean, hip, local,
    near: arm(-1, pose.nearA, pose.nearR), far: arm(1, pose.farA, pose.farR),
    legs: [leg(-1, pose.nearF, pose.nearL), leg(1, pose.farF, pose.farL)],
    neck: local(0, -b.torso),
    tail: [root, polar(root, -3.05, 0.42 * Math.min(1, reach) * TAIL), polar(root, pose.bend, reach * (0.98 + 0.5 * clamp((reach - 0.75) / 0.3)) * TAIL), polar(root, pose.turn, reach * TAIL)],
  };
}

// ---------- The jellyfish gathers a ball of water, and throws it ----------

interface Spell { lift: number; lean: number; head: number; push: number; raise: number; charge: number; tall: number; angry: number }
const CALM: Spell = { lift: 0, lean: 0.03, head: 0, push: 0, raise: 0.15, charge: 0.36, tall: 1, angry: 0 };
const CAST: Tracks<Spell> = {
  lift: [[0, 0], [0.16, -5], [0.38, 20], [0.43, 24], [0.46, 2], [0.56, -4], [0.72, 3], [0.9, 0]],
  lean: [[0, 0.03], [0.34, -0.2], [0.42, -0.26], [0.46, 0.34], [0.58, 0.38], [0.78, 0.06], [0.92, 0.03]],
  head: [[0, 0], [0.36, 0.12], [0.46, -0.1], [0.6, -0.12], [0.8, 0.03], [0.92, 0]],
  push: [[0, 0], [0.34, -0.35], [0.42, -0.45], [0.46, 1], [0.58, 0.95], [0.76, 0.2], [0.92, 0]],
  raise: [[0, 0.15], [0.14, 0.2], [0.34, 1], [0.42, 1.08], [0.46, 0.5], [0.58, 0.42], [0.76, 0.2], [0.92, 0.15]],
  tall: [[0, 1], [0.16, 0.97], [0.4, 1.05], [0.46, 0.94], [0.56, 0.96], [0.72, 1.02], [0.9, 1]],
  angry: [[0, 0], [0.12, 0], [0.32, 1], [0.64, 1], [0.84, 0]],
};
function spellOf(action: Action, phase: number): Spell {
  const a = phase * TAU;
  if (action === 'walk') return { ...CALM, lift: 7 * Math.sin(a), lean: 0.14 + 0.04 * Math.sin(a + 1), head: 0.04 * Math.sin(a - 1), tall: 1 + 0.018 * Math.cos(a) };
  if (action === 'idle') return { ...CALM, lift: 4 * Math.sin(a), lean: 0.03 + 0.02 * Math.sin(a - 0.8), head: 0.03 * Math.sin(a - 1.2), tall: 1 + 0.01 * Math.cos(a) };
  // The ball grows until it is thrown. Then a small one comes back.
  const charge = phase < STRIKE + 0.008 ? 0.36 + 0.68 * ease((phase - 0.1) / 0.3) : 0.36 * ease((phase - 0.66) / 0.26);
  return { ...posed(CALM, CAST, held(phase)), charge };
}

export interface JellyJoints extends Joints {
  pose: Readonly<Spell>;
  orb: Point;
}
/** How high it floats. */
const FLOATS = 78;
export function jellyJoints(action: Action, phase: number): JellyJoints {
  const raw = spellOf(action, wrapped(phase));
  const pose = { ...raw, tall: 1 + (raw.tall - 1) * 2 };
  const { lean, push, lift } = pose;
  const raise = clamp(pose.raise);
  // After the throw the arms open wide, one up and one down.
  const open = clamp(push);
  const hip: Point = [push * 24, -FLOATS - lift];
  const local = placed(hip, lean);
  // The ball is above the head while it grows, and far in front when it leaves.
  const orb: Point = [lerp(74, 30, raise) + push * 66, lerp(-76, -226, raise) + open * 78 - lift * 0.4];
  const arm = (side: -1 | 1): Limb => ({
    from: local(side * 20, -4),
    joint: local(side * 20 + 34 - raise * (side < 0 ? 84 : -6), 18 - pose.raise * 60 + (side < 0 ? 34 : -44) * open),
    end: [orb[0] + side * 13 - 3 - open * (side < 0 ? 34 : 4), orb[1] + 20 + pose.charge * 10 + open * (side < 0 ? 4 : -62)],
  });
  return { action, phase, pose, lean, hip, local, orb, near: arm(-1), far: arm(1), neck: local(0, -14) };
}

// ---------- What hangs on a body ----------

/** How far three weights hang behind, each pulled by the one before. The last one is the tip, which swings out the furthest. */
type Tiers = readonly [Point, Point, Point];
type Hanging = 'cape' | 'head';
const SPRINGS: Record<Hanging, readonly [stiff: number, damp: number]> = { cape: [420, 15], head: [620, 17] };
const ANCHORS: Record<Hanging, (joints: Joints) => Point> = {
  cape: ({ neck }) => neck,
  head: ({ neck, lean, pose }) => placed(neck, lean * 0.45 + pose.head)(0, -90),
};
const limited = (v: number, most: number) => most * Math.tanh(v / most);

const jointsAt = (animal: Animal, action: Action, phase: number): Joints => (animal === 'jellyfish' ? jellyJoints(action, phase) : jointsOf(animal, action, phase));

/** Each weight for every picture of a movement that repeats. */
function swing(animal: Animal, action: Action, count: number, seconds: number, name: Hanging): Tiers[] {
  const STEPS = Math.max(count, 120);
  const SUB = 4;
  const dt = seconds / STEPS / SUB;
  const wind = action === 'walk' ? PACE[animal].speed * (animal === 'fox' ? 0.16 : 0.34) : 3;
  const [stiff, damp] = SPRINGS[name];
  const at = Array.from({ length: STEPS + 1 }, (_, i) => ANCHORS[name](jointsAt(animal, action, i / STEPS)));
  const spot = (i: number) => at[i] as Point;
  const weight = () => ({ x: spot(0)[0], y: spot(0)[1], vx: 0, vy: 0 });
  const weights = [weight(), weight(), weight()] as const;
  const swings = new Map<number, Tiers>();
  const offset = ({ x, y }: { x: number; y: number }, [ax, ay]: Point, k: number): Point => [limited(x - ax, 30 + k * 16), limited(y - ay, 22 + k * 10)];
  // After a few rounds it swings the same way every time.
  for (let round = 0; round < 4; round++) for (let i = 0; i < STEPS; i++) {
    if (round === 3) swings.set(i, [offset(weights[0], spot(i), 0), offset(weights[1], spot(i), 1), offset(weights[2], spot(i), 2)]);
    for (let sub = 0; sub < SUB; sub++) {
      const s = sub / SUB;
      let goal: Point = [lerp(spot(i)[0], spot(i + 1)[0], s), lerp(spot(i)[1], spot(i + 1)[1], s)];
      for (const n of weights) {
        n.vx += ((goal[0] - wind / 3 - n.x) * stiff - n.vx * damp) * dt;
        n.vy += ((goal[1] - n.y) * stiff - n.vy * damp) * dt;
        n.x += n.vx * dt;
        n.y += n.vy * dt;
        goal = [n.x, n.y];
      }
    }
  }
  return Array.from({ length: count }, (_, f) => swings.get(Math.round((f / count) * STEPS)) as Tiers);
}

/** How far a point of it hangs behind. `k` runs from 0 where it is fixed to 1 at its tip. */
export type Lag = (k: number) => Point;
const NONE: Point = [0, 0];
const between = (tiers: Tiers): Lag => (k) => {
  const q = clamp(k, 0, 1.15) * 3;
  const i = Math.min(2, Math.floor(q));
  const [a, b] = [tiers[i - 1] ?? NONE, tiers[i] ?? NONE];
  const x = lerp(a[0], b[0], q - i);
  // It hardly swings forward, because the body is in its way.
  return [x > 0 ? x * 0.4 : x, lerp(a[1], b[1], q - i)];
};

const known = new Map<string, Record<Hanging, Tiers[]>>();
/** How everything hangs in one picture of a movement. */
export function lagsOf(animal: Animal, action: Action, phase: number, count: number, size: number): Record<Hanging, Lag> {
  const key = [animal, action, count, size].join();
  const seconds = secondsOf(animal, action, size);
  let all = known.get(key);
  if (all === undefined) known.set(key, all = { cape: swing(animal, action, count, seconds, 'cape'), head: swing(animal, action, count, seconds, 'head') });
  const i = Math.round(phase * count) % count;
  return { cape: between(all.cape[i] as Tiers), head: between(all.head[i] as Tiers) };
}
