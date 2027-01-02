// What the animals share: how they get from pose to pose, legs that bend in three places like those of real animals, and
// how someone falls apart. Their poses are those of version 2, whose movements stay as they were.
import { clamp, lerp } from '../draw';
import type { Key, Play, Pose as Posture } from '../fine/creatures/motion';
import { type Rows, strip } from './body';
import { sign, TRIBE, type Tribe } from './home';
import { type Material, part, turnedAway } from './kit';
import { ease, limb } from './motion';
import { angle, at, brushed, canvas, css, form, type G, halo, luck, muscle, nth, oval, type Point } from './paint';

/** Never stops on its way from pose to pose, except where it turns around. What lands a blow rushes into it. */
export const flowing: Play = <P extends Posture<P>>(list: readonly Key<P>[], t: number): P => {
  const i = Math.max(0, Math.min(list.length - 2, list.findLastIndex(([when]) => when <= t)));
  const [from, to] = [nth(list, i), nth(list, i + 1)];
  const h = to[0] - from[0] || 1;
  const s = clamp((t - from[0]) / h);
  const one = (pick: (pose: P) => number): number => {
    const [a, b] = [pick(from[1]), pick(to[1])];
    if (to[2] === 'fast') return lerp(a, b, s * s);
    const slope = (k: number) => { const [p, q] = [nth(list, k), nth(list, k + 1)]; return (pick(q[1]) - pick(p[1])) / (q[0] - p[0]); };
    const bend = (k: number) => {
      if (k === 0 || k === list.length - 1 || nth(list, k)[2] === 'fast' || nth(list, k + 1)[2] === 'fast') return 0;
      const [before, after] = [slope(k - 1), slope(k)];
      return before * after <= 0 ? 0 : (2 * before * after) / (before + after);
    };
    return a * (1 + 2 * s) * (1 - s) ** 2 + bend(i) * h * s * (1 - s) ** 2 + b * s * s * (3 - 2 * s) + bend(i + 1) * h * s * s * (s - 1);
  };
  const names = Object.keys(from[1]) as (keyof P)[];
  return Object.fromEntries(names.map((name) => {
    const value = (pose: P) => pose[name];
    return [name, typeof value(from[1]) === 'number' ? one((pose) => value(pose) as number) : [one((pose) => (value(pose) as Point)[0]), one((pose) => (value(pose) as Point)[1])]];
  })) as P;
};

// ---------- Legs ----------

export interface LegPlan {
  /** From the hip or shoulder to the heel, and from the heel to the toes. */
  long: number; heel: number;
  /** Which way the knee points: 1 back, like an elbow, and -1 forwards. */
  side: 1 | -1;
  /** How far the heel is behind the toes. */
  back: number;
  upper: Rows; lower: Rows; heelRows: Rows;
}
export interface Bent { from: Point; knee: Point; heel: Point; toes: Point }
export function bent(from: Point, toes: Point, { long, heel, side, back }: LegPlan): Bent {
  const a = angle(toes, from);
  const up = -Math.PI / 2 + (a + Math.PI / 2) * 0.45 - back;
  const at: Point = [toes[0] + Math.cos(up) * heel, toes[1] + Math.sin(up) * heel];
  const { joint, end } = limb(from, at, long, side);
  return { from, knee: joint, heel: end, toes };
}
export function beastLeg(g: G, { from, knee, heel, toes }: Bent, { upper, lower, heelRows }: LegPlan, m: Material, far: boolean): void {
  const skin = turnedAway(m, far);
  part(g, muscle(heel, toes, heelRows), skin, { drop: far ? 0 : 2, size: 0.45 });
  part(g, muscle(knee, heel, lower), skin, { drop: far ? 0 : 3, size: 0.6 });
  part(g, muscle(from, knee, upper), skin, { drop: far ? 0 : 3, size: 0.9, turn: 1.4 });
}

// ---------- What shows whose it is ----------

/** A strip of cloth that streams behind, with the sign of its tribe. */
export function streamer(g: G, line: readonly Point[], width: number, tribe: Tribe): void {
  const { cloth, mark } = TRIBE[tribe];
  strip(g, line, cloth, width, [[1.2, mark], [line.length - 2.2, mark]]);
  const middle = Math.floor(line.length / 2);
  at(g, nth(line, middle), 0, () => { sign(g, [0, 0], width * 0.26, tribe); });
}

// ---------- The end ----------

/** Falls apart into flakes, `k` of the way from 0 to 1. What is left burns along its edges if it has a `glow`. */
export function dissolve(body: G, k: number, [left, up, right, down]: readonly [number, number, number, number], glow: string | null, seed = 0): void {
  if (k <= 0) return;
  const every = 15;
  const spots: { p: Point; r: number }[] = [];
  for (let x = left, i = seed; x < right; x += every) for (let y = up; y < down; y += every, i++) {
    // From the top down, like ash that the wind takes away.
    const late = ((y - up) / (down - up)) * 0.4 + luck(i * 3) * 0.3;
    const r = every * 1.25 * ease((k - late) / 0.3);
    if (r > 0.3) spots.push({ p: [x + (luck(i * 5) - 0.5) * every, y + (luck(i * 7) - 0.5) * every], r });
  }
  body.save();
  if (glow !== null) { body.globalCompositeOperation = 'source-atop'; body.fillStyle = glow; for (const { p, r } of spots) body.fill(oval(p[0], p[1], r + 3.4).path); }
  body.globalCompositeOperation = 'destination-out'; body.fillStyle = '#000';
  for (const { p, r } of spots) body.fill(oval(p[0], p[1], r).path);
  body.restore();
}
/** Takes the colour out of everything that has been painted, `k` of it from 0 to 1. */
export function drain(body: G, k: number): void {
  const grey = canvas(body.canvas.width, body.canvas.height);
  if (grey === null || k <= 0) return;
  grey.drawImage(body.canvas, 0, 0);
  grey.globalCompositeOperation = 'source-in'; grey.fillStyle = '#808080'; grey.fillRect(0, 0, grey.canvas.width, grey.canvas.height);
  body.save(); body.setTransform(1, 0, 0, 1, 0, 0);
  body.globalCompositeOperation = 'saturation'; body.globalAlpha = k; body.drawImage(grey.canvas, 0, 0);
  body.restore();
}
/** Flakes that fly away from something that falls apart. */
export function flakes(g: G, k: number, [left, up, right, down]: readonly [number, number, number, number], colors: readonly string[], many = 40): void {
  if (k <= 0 || k >= 1) return;
  for (let i = 0; i < many; i++) {
    const [x, y] = [lerp(left, right, luck(i * 3)), lerp(up, down, luck(i * 5))];
    const t = clamp((k - ((y - up) / (down - up)) * 0.35) / 0.65);
    if (t <= 0) continue;
    const r = (2.4 + luck(i * 7) * 4.6) * (1 - t);
    const p: Point = [x - t * (20 + luck(i * 11) * 70), y - t * (30 + luck(i * 13) * 80)];
    at(g, p, i + t * 4, () => { g.fillStyle = css(nth(colors, i % colors.length), 1 - t * t); g.fill(form([[-r, 0, true], [0, -r * 0.7], [r, 0, true], [0, r * 0.6]]).path); });
  }
}

/** Three marks of claws that are torn into the air. `t` runs from 0 to 1. */
export function rake(g: G, t: number, place: Point, size: number, turn: number, tones: readonly string[]): void {
  if (t <= 0 || t >= 1) return;
  at(g, place, turn, () => {
    halo(g, 8, 0, 80, nth(tones, 1), 0.5 * (1 - t));
    for (const k of [-1, 0, 1]) {
      const all = Array.from({ length: 10 }, (_, i): Point => { const q = i / 9; return [-34 + q * 50 + k * 15 + Math.sin(q * Math.PI) * 12, -54 + q * 104 - Math.abs(k) * 6]; });
      const line = all.slice(Math.floor(clamp((t - 0.4) / 0.6) * 9), 2 + Math.ceil(clamp(t / 0.25) * 8));
      if (line.length < 3) continue;
      tones.forEach((color, i) => { brushed(g, line, css(color, i === 0 ? 0.9 : 1), nth([17, 12, 7, 3], i) * (1 - t * 0.6), 0.8); });
    }
  }, size);
}
