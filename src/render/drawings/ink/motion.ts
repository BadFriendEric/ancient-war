// The skeleton of Beast Cloaks 3. Elbows and knees bend to one side only, and arms slow down before they are straight, so
// nothing flips or snaps. Feet stay where they are planted. Cloth and hair have weight, and follow the body by themselves.
import { clamp, lerp } from '../draw';
import { nth, plus, type Point, TAU, turned } from './paint';

export const ease = (t: number): number => { const c = clamp(t); return c * c * (3 - 2 * c); };

/**
 * Hips and feet are in leg lengths, hands in arm lengths from the middle of the shoulders, and all turns in radians.
 * `yaw` is how far the near shoulder is behind the far one.
 */
export interface Pose {
  hipX: number; hipY: number; lean: number; yaw: number; head: number;
  nearX: number; nearY: number; nearTurn: number; farX: number; farY: number; farTurn: number;
  /** Above 0, the far hand lets go of the shaft. */ farFree?: number;
  nearFoot: number; nearLift: number; nearRoll: number; farFoot: number; farLift: number; farRoll: number;
}
/** What a value is at each time from 0 to 1. */
export type Keys = readonly (readonly [time: number, value: number])[];
export type Tracks = Partial<Record<keyof Pose, Keys>>;

/** A curve that never swings past a value, so that a held pose is really held. */
function along(keys: Keys, t: number): number {
  let i = 0;
  while (i < keys.length - 2 && t > nth(keys, i + 1)[0]) i++;
  const slope = (k: number) => { const [a, b] = [nth(keys, k), nth(keys, k + 1)]; return (b[1] - a[1]) / (b[0] - a[0] || 1); };
  const bend = (k: number) => {
    if (k === 0 || k === keys.length - 1) return 0;
    const [a, b] = [slope(k - 1), slope(k)];
    return a * b <= 0 ? 0 : (2 * a * b) / (a + b);
  };
  const [[t0, a], [t1, b]] = [nth(keys, i), nth(keys, i + 1)];
  const h = t1 - t0;
  const s = clamp((t - t0) / h);
  return a * (1 + 2 * s) * (1 - s) ** 2 + bend(i) * h * s * (1 - s) ** 2 + b * s * s * (3 - 2 * s) + bend(i + 1) * h * s * s * (s - 1);
}

export function posed(base: Pose, tracks: Tracks, t: number): Pose {
  const made = { ...base };
  for (const [name, keys] of Object.entries(tracks)) made[name as keyof Pose] = along(keys, t);
  return made;
}

/** Half a stride in leg lengths, and the share of a step that a foot is on the ground. */
const [HALF, DUTY] = [0.56, 0.6];
/** How far one repeat of the walk goes, in leg lengths. */
export const STRIDE = (2 * HALF) / DUTY;

/** Where a foot is while it walks. It leaves and meets the ground at the speed of the ground. */
export function step(p: number): { x: number; lift: number; roll: number } {
  if (p < DUTY) {
    const u = p / DUTY;
    return { x: lerp(HALF, -HALF, u), lift: 0, roll: u < 0.18 ? -0.34 * (1 - ease(u / 0.18)) : 0.8 * ease((u - 0.58) / 0.42) };
  }
  const v = (p - DUTY) / (1 - DUTY);
  const m = ((-2 * HALF) / DUTY) * (1 - DUTY);
  const x = -HALF * (1 + 2 * v) * (1 - v) ** 2 + m * v * (1 - v) ** 2 + HALF * v * v * (3 - 2 * v) + m * v * v * (v - 1);
  return { x, lift: 0.17 * Math.sin(Math.PI * v) ** 1.4, roll: lerp(0.8, -0.34, ease(v * 1.15)) };
}

export interface Build { leg: number; foot: number; ankle: number; torso: number; shoulders: number; hips: number; arm: number; neck: number; head: number; /** Of limbs. */ thick?: number; /** Both hands hold one shaft. `farX` is then how far the far hand is from the near one. */ shaft?: boolean }
export interface Limb { from: Point; joint: Point; end: Point }
export interface Leg extends Limb { roll: number }
export interface Grip { at: Point; turn: number }
export interface Joints {
  hip: Point; chest: Point; neck: Point; lean: number; hipLean: number; head: number; yaw: number;
  near: Limb; far: Limb; nearLeg: Leg; farLeg: Leg; /** The front legs of an animal. */ others?: readonly Leg[]; nearGrip: Grip; farGrip: Grip;
}

/** Two bones of the same length from `from` towards `to`. `side` decides which way it bends, and never changes. */
export function limb(from: Point, to: Point, long: number, side: 1 | -1): Limb {
  const far = Math.hypot(to[0] - from[0], to[1] - from[1]) || 0.001;
  const soft = long * 0.92;
  const d = Math.max(1, far <= soft ? far : soft + long * 0.075 * (1 - Math.exp(-(far - soft) / (long * 0.075))));
  const [ux, uy] = [(to[0] - from[0]) / far, (to[1] - from[1]) / far];
  const out = Math.sqrt(Math.max(0, (long * 0.5) ** 2 - (d / 2) ** 2)) * side;
  return { from, joint: [from[0] + (ux * d) / 2 - uy * out, from[1] + (uy * d) / 2 + ux * out], end: [from[0] + ux * d, from[1] + uy * d] };
}

/** Where the ankle is when the foot rolls over its heel or its ball. */
function ankleOf(x: number, lift: number, roll: number, b: Build): Point {
  const pivot = roll > 0 ? b.foot * 0.62 : -b.foot * 0.34;
  return plus([x * b.leg + pivot, -lift * b.leg], turned([-pivot, -b.ankle], roll));
}

/** A point on a shaft, as close to `along` as an arm from `from` can reach. */
function slide(hold: Point, turn: number, along: number, from: Point, reach: number): Point {
  let k = along;
  while (k > 12) { const [x, y] = plus(hold, turned([k, 0], turn)); if (Math.hypot(x - from[0], y - from[1]) <= reach) break; k -= 1; }
  return plus(hold, turned([k, 0], turn));
}

/** What hips and feet do in a walk. Everyone adds their own way of holding themselves. */
export function walking(phase: number, high = 0.855, bounce = 0.036): Pick<Pose, 'hipX' | 'hipY' | 'nearFoot' | 'nearLift' | 'nearRoll' | 'farFoot' | 'farLift' | 'farRoll'> {
  const a = phase * TAU;
  const [near, far] = [step((phase + 0.5) % 1), step(phase)];
  return { hipX: 0.03 + 0.015 * Math.sin(a * 2), hipY: high + bounce * Math.cos(2 * (a - 0.3 * TAU)), nearFoot: near.x - 0.02, nearLift: near.lift, nearRoll: near.roll, farFoot: far.x - 0.02, farLift: far.lift, farRoll: far.roll };
}

export function solve(p: Pose, b: Build): Joints {
  const near = ankleOf(p.nearFoot, p.nearLift, p.nearRoll, b);
  const far = ankleOf(p.farFoot, p.farLift, p.farRoll, b);
  let hip: Point = [p.hipX * b.leg, -p.hipY * b.leg - b.ankle];
  // The hips sink when the feet are far apart, instead of the legs growing.
  for (const [x, y] of [near, far]) {
    const wide = Math.min(Math.abs(x - hip[0]), b.leg * 0.9);
    hip = [hip[0], Math.max(hip[1], y - Math.sqrt((b.leg * 0.985) ** 2 - wide * wide))];
  }
  const lean = p.lean * 1.15;
  const chest = plus(plus(hip, turned([0, -b.torso * 0.42], p.lean * 0.45)), turned([0, -b.torso * 0.58], lean));
  const shoulder = (side: number) => plus(chest, turned([side * p.yaw * b.shoulders * 0.46, 3 + side * -1.5], lean));
  const reach = (side: number, x: number, y: number) => limb(shoulder(side), [chest[0] + x * b.arm, chest[1] + y * b.arm], b.arm, 1);
  const nearArm = reach(-1, p.nearX, p.nearY);
  const onShaft = b.shaft === true && (p.farFree ?? 0) === 0;
  const farArm = onShaft ? limb(shoulder(1), slide(nearArm.end, p.nearTurn, p.farX * b.arm, shoulder(1), b.arm * 0.95), b.arm, 1) : reach(1, p.farX, p.farY);
  const farTurn = onShaft ? p.nearTurn : p.farTurn;
  const hipAt = (side: number): Point => [hip[0] + side * b.hips * 0.25 * clamp(0.6 + p.yaw * 0.4, 0.3, 1), hip[1] + 2];
  return {
    hip, chest, lean, hipLean: p.lean * 0.45, yaw: p.yaw, neck: plus(chest, turned([b.shoulders * 0.05, -b.neck], lean)), head: lean * 0.35 + p.head,
    near: nearArm, far: farArm, nearGrip: { at: nearArm.end, turn: p.nearTurn }, farGrip: { at: farArm.end, turn: farTurn },
    nearLeg: { ...limb(hipAt(-1), near, b.leg, -1), roll: p.nearRoll }, farLeg: { ...limb(hipAt(1), far, b.leg, -1), roll: p.farRoll },
  };
}

/** Points on a body that leans. */
export const chestAt = (j: Joints, x: number, y: number): Point => plus(j.chest, turned([x, y], j.lean));
export const hipAt = (j: Joints, x: number, y: number): Point => plus(j.hip, turned([x, y], j.hipLean));
export const headAt = (j: Joints, size: number, x: number, y: number): Point => plus(j.neck, turned([x * size, y * size], j.head));
export const gripAt = ({ at, turn }: Grip, x: number, y = 0): Point => plus(at, turned([x, y], turn));

export interface ChainPlan {
  count: number; long: number; stiff: number; drag: number; weight: number; wind: number; curl?: number; bend: number;
  at: (j: Joints) => Point; turn: (j: Joints) => number;
}
/** From -1 to 1 and back, about this many times a second. In a loop, always a whole number of times. */
export type Wave = (perSecond: number, offset?: number) => number;

/**
 * A strip of cloth or hair. Every piece turns on the end of the one before, pulled by its weight, the wind and the
 * movement of the body. It can only bend so far, so it never crumples or stretches.
 */
export class Chain {
  readonly #plan: ChainPlan;
  readonly #seed: number;
  #turns: number[];
  readonly #spins: number[];
  #pull: Point = [0, 0];
  #speed: Point = [0, 0];
  #at: Point;

  constructor(plan: ChainPlan, seed: number, j: Joints) {
    this.#plan = plan;
    this.#seed = seed;
    this.#at = plan.at(j);
    this.#turns = Array.from({ length: plan.count - 1 }, (_, i) => plan.turn(j) + (plan.curl ?? 0) * i);
    this.#spins = this.#turns.map(() => 0);
  }

  step(dt: number, j: Joints, blow: number, wave: Wave): void {
    const { long, stiff, drag, weight, wind, curl = 0, bend } = this.#plan;
    const at = this.#plan.at(j);
    const pull = (d: 0 | 1, speed: number) => {
      // The body drags the cloth along, but never violently.
      const jolt = clamp((this.#speed[d] - speed) / dt, -9000, 9000) * 0.5;
      return lerp(this.#pull[d], jolt - speed * 2.4, 1 - Math.exp(-dt * 30));
    };
    const speed: Point = [(at[0] - this.#at[0]) / dt, (at[1] - this.#at[1]) / dt];
    this.#pull = [pull(0, speed[0]), pull(1, speed[1])];
    this.#speed = speed;
    this.#at = at;
    let before = this.#plan.turn(j);
    this.#turns = this.#turns.map((a, i) => {
      const gust = wind * (1 + 0.55 * wave(0.5, this.#seed - i * 0.6) + 0.3 * wave(1, this.#seed * 2 - i * 0.95));
      const torque = (-Math.sin(a) * (this.#pull[0] + blow * gust) + Math.cos(a) * (this.#pull[1] + weight)) / (long * 0.62);
      const rest = before + (i === 0 ? 0 : curl);
      const spin = (nth(this.#spins, i) + (torque + stiff * (rest - a)) * dt) * Math.exp(-drag * dt);
      const next = clamp(a + spin * dt, rest - bend, rest + bend);
      this.#spins[i] = (next - a) / dt;
      before = next;
      return next;
    });
  }

  get line(): Point[] {
    const out: Point[] = [this.#at];
    const piece = this.#plan.long / this.#turns.length;
    for (const a of this.#turns) out.push(plus(nth(out, out.length - 1), [Math.cos(a) * piece, Math.sin(a) * piece]));
    return out;
  }
}
export { TAU };
