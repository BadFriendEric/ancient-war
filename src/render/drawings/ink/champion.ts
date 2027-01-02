// The champion: a beast of the old forest that walks upright. Nobody is inside it. The skull is its face, and has the same
// outline as in version 2: tall, with a steep forehead, an angry brow and few but huge fangs. The owner turned down a
// flatter one that sat low between the shoulders. All four elements burn in its antlers and its staff. Light and marks are blue for you, and red for the enemy.
import { clamp } from '../draw';
import { STRIKE } from '../poses';
import { breaking } from './blows';
import { arm, belt, crestOf, fist, flesh, lagOf, leg, strip, tooth } from './body';
import { smear } from './fire';
import { bone, cracks, LAMPS, sign, TRIBE, type Tribe } from './home';
import { furry, ink, lashing, light, M, type Material, part, turnedAway } from './kit';
import { type Build, type ChainPlan, chestAt, ease, gripAt, type Grip, hipAt, type Joints, type Leg, type Pose, posed, STRIDE, type Tracks, walking } from './motion';
import { angle, at, brushed, css, curve, form, type G, halo, luck, mix, nth, oval, plus, type Point, ribbon, shine, sprite, stroke, TAU, turned } from './paint';
import type { Character, FirePlan, Moment, Worn } from './record';
import { onStage } from './stage';

const BUILD: Build = { leg: 108, foot: 29, ankle: 12, torso: 78, shoulders: 78, hips: 44, arm: 104, neck: 20, head: 1.44, thick: 1.34 };
export const CHAMPION_STRIDE = STRIDE * BUILD.leg;
/** The pelt of its lodge. */
export const PELT: Material = { hi: '#c89af0', base: '#6c3f98', low: '#3f2466', deep: '#150a2c' };
/** Its own fur is darker, so that bone and light stand out. */
const FUR: Material = { hi: '#8a5aa8', base: '#4a2a68', low: '#2c1846', deep: '#10061f' };
export const HIDE: Material = { hi: '#6f4a90', base: '#38205a', low: '#21123a', deep: '#0b0418' };
const FOUR = ['earth', 'water', 'air', 'fire'] as const;
export const CLOTHS: readonly Material[] = [M.MOSS, M.TIDE, M.CLOUD, M.HIDE];

// ---------- Movement ----------

const REST: Pose = {
  hipX: -0.02, hipY: 0.9, lean: 0.07, yaw: 0.86, head: 0.02, nearX: -0.62, nearY: 0.56, nearTurn: -1.95, farX: 0.72, farY: 0.5, farTurn: 0.6,
  nearFoot: -0.46, nearLift: 0, nearRoll: 0.06, farFoot: 0.42, farLift: 0, farRoll: 0,
};
/** Rears up with the staff behind its head, roars, and brings all four elements down at once. */
const ATTACK: Tracks = {
  hipX: [[0, -0.02], [0.14, 0.02], [0.33, -0.16], [0.4, -0.14], [0.47, 0.24], [0.54, 0.34], [0.7, 0.3], [0.9, 0], [1, -0.02]],
  hipY: [[0, 0.9], [0.14, 0.83], [0.33, 0.97], [0.4, 0.98], [0.47, 0.8], [0.53, 0.74], [0.68, 0.76], [0.9, 0.9], [1, 0.9]],
  lean: [[0, 0.07], [0.14, 0.14], [0.33, -0.26], [0.4, -0.28], [0.47, 0.3], [0.53, 0.42], [0.7, 0.36], [0.9, 0.07], [1, 0.07]],
  yaw: [[0, 0.84], [0.33, 1.15], [0.4, 1.1], [0.47, 0.25], [0.55, 0], [0.7, 0.15], [0.9, 0.84], [1, 0.84]],
  head: [[0, 0.02], [0.14, 0.1], [0.33, -0.2], [0.42, -0.22], [0.48, 0], [0.56, 0.02], [0.7, -0.02], [0.9, 0.02], [1, 0.02]],
  nearX: [[0, -0.62], [0.14, -0.68], [0.26, -0.7], [0.34, -0.8], [0.4, -0.76], [0.435, 0.16], [0.465, 0.86], [0.52, 0.84], [0.68, 0.74], [0.84, -0.1], [0.92, -0.54], [1, -0.62]],
  nearY: [[0, 0.56], [0.14, 0.36], [0.26, -0.2], [0.34, -0.72], [0.4, -0.84], [0.435, -0.74], [0.465, 0.14], [0.52, 0.42], [0.68, 0.44], [0.84, 0.66], [0.92, 0.6], [1, 0.56]],
  nearTurn: [[0, -1.95], [0.14, -2.05], [0.34, -2.5], [0.4, -2.56], [0.435, -1.5], [0.465, 0.06], [0.52, 0.42], [0.68, 0.34], [0.84, -1.2], [0.92, -1.85], [1, -1.95]],
  farX: [[0, 0.72], [0.2, 0.9], [0.34, 0.9], [0.4, 0.8], [0.48, -0.1], [0.56, -0.5], [0.7, -0.4], [0.88, 0.6], [1, 0.72]],
  farY: [[0, 0.5], [0.2, 0.1], [0.34, -0.3], [0.4, -0.34], [0.48, 0.5], [0.56, 0.6], [0.7, 0.66], [0.88, 0.58], [1, 0.5]],
  farTurn: [[0, 0.6], [0.34, -0.7], [0.48, 1.4], [0.6, 2], [0.88, 0.8], [1, 0.6]],
  nearRoll: [[0, 0.06], [0.3, 0], [0.42, 0.2], [0.48, 0.66], [0.56, 0.8], [0.7, 0.6], [0.88, 0.06], [1, 0.06]],
  farFoot: [[0, 0.42], [0.32, 0.42], [0.455, 0.86], [0.72, 0.86], [0.9, 0.42], [1, 0.42]],
  farLift: [[0, 0], [0.3, 0], [0.39, 0.2], [0.455, 0], [0.71, 0], [0.81, 0.09], [0.9, 0], [1, 0]],
  farRoll: [[0, 0], [0.3, 0], [0.36, 0.3], [0.44, -0.22], [0.47, 0], [0.7, 0], [0.77, 0.22], [0.86, -0.1], [0.91, 0], [1, 0]],
};
/** Its knees give way. It holds on to the staff for a moment, and then the head sinks. */
const FALL: Tracks = {
  hipX: [[0, -0.02], [0.2, -0.12], [0.55, 0.02], [1, 0.06]],
  hipY: [[0, 0.9], [0.2, 0.93], [0.55, 0.5], [0.75, 0.46], [1, 0.44]],
  lean: [[0, 0.07], [0.2, -0.16], [0.55, 0.3], [1, 0.54]],
  head: [[0, 0.02], [0.2, -0.3], [0.55, 0.1], [1, 0.36]],
  nearX: [[0, -0.62], [0.3, 0.1], [0.55, 0.56], [1, 0.62]], nearY: [[0, 0.56], [0.3, 0.2], [0.55, 0.3], [1, 0.34]], nearTurn: [[0, -1.95], [0.4, -1.65], [1, -1.36]],
  farX: [[0, 0.72], [0.5, 0.5], [1, 0.42]], farY: [[0, 0.5], [0.5, 0.8], [1, 0.9]], farTurn: [[0, 0.6], [1, 1.4]],
  nearFoot: [[0, -0.46], [1, -0.6]], nearRoll: [[0, 0.06], [0.5, 0.9], [1, 1.1]], farFoot: [[0, 0.42], [0.4, 0.5], [1, 0.5]],
};

function poseAt(action: string, phase: number): Pose {
  const a = phase * TAU;
  if (action === 'attack') return posed(REST, ATTACK, phase);
  if (action === 'fall') return posed(REST, FALL, phase);
  if (action === 'walk') {
    // It strides with its head held high, and the shoulders roll.
    const s = Math.cos(a - 0.5);
    return {
      ...REST, ...walking(phase, 0.86, 0.034), lean: 0.15 + 0.025 * Math.cos(a * 2 - 0.4), yaw: 0.76 + 0.24 * s, head: 0.01 - 0.035 * Math.cos(a * 2 - 0.9),
      nearX: -0.6 - 0.12 * s, nearY: 0.56 + 0.04 * Math.cos(a * 2 - 1), nearTurn: -2 - 0.07 * s, farX: 0.66 - 0.24 * s, farY: 0.6 + 0.05 * Math.cos(a * 2 - 0.9), farTurn: 0.95 - 0.3 * s,
    };
  }
  // Breathes deep, and looks for its enemy.
  const [breath, late] = [Math.sin(a), Math.sin(a - 0.8)];
  return {
    ...REST, hipY: 0.895 + 0.014 * breath, lean: 0.07 - 0.035 * breath, yaw: 0.86 + 0.05 * late, head: 0.02 + 0.05 * Math.sin(a - 1.2),
    nearX: -0.62 - 0.02 * late, nearY: 0.56 - 0.03 * late, nearTurn: -1.95 + 0.025 * late, farX: 0.72 + 0.03 * late, farY: 0.5 - 0.05 * late, farTurn: 0.6 - 0.12 * late,
  };
}
/** How wide the jaw is open, from 0 to 1. */
function roar({ action, phase }: Pick<Moment, 'action' | 'phase'>): number {
  if (action === 'attack') return ease((phase - 0.16) / 0.14) * (1 - ease((phase - 0.62) / 0.24));
  return action === 'fall' ? 0.9 * ease(phase / 0.2) * (1 - 0.6 * ease((phase - 0.5) / 0.4)) : 0;
}

// ---------- The head, with the neck at 0,0 ----------

/** Where earth, water, air and fire burn. Two on each antler. */
export const TIPS: readonly Point[] = [[-73, -123], [81, -123], [54, -143], [-46, -143]];

/** A crown of two antlers, seen from the front, so that all four tips show. */
export function antlers(s: G): void {
  for (const side of [1, -1]) {
    const on = (list: readonly Point[]): Point[] => list.map(([x, y]) => [4 + side * x, y]);
    bone(s, on([[34, -84], [62, -94], [77, -121]]), [15, 12, 1.5], false);
    bone(s, on([[36, -112], [21, -127], [25, -146]]), [11, 8, 1], false);
    bone(s, on([[10, -54], [42, -86], [34, -118], [50, -142]]), [25, 20, 14, 1.5], false, 6);
  }
}

/** The upper half of the skull, which glares down to the right. Tall, with a steep forehead and few but huge fangs. */
export function greatSkull(s: G, paint: () => void): void {
  for (const [x, y, w, l] of [[22, -24, 5, 14], [35, -21, 5.8, 18], [49, -18, 5.2, 14], [67, -17, 7.4, 31]] as const) part(s, form([[x - w, y, true], [x + w, y, true], [x + w * 0.55, y + l * 0.55], [x - 2.5, y + l, true], [x - w * 0.9, y + l * 0.5]]), M.BONE, { drop: 2, size: 0.34, grain: 0.3 });
  part(s, form([[-24, -30], [-23, -58], [-5, -77], [23, -76], [43, -60], [61, -43], [81, -32], [84, -23], [79, -14], [56, -15], [34, -21], [14, -18], [4, -8], [-10, -10], [-20, -18]]), M.BONE, { drop: 5, size: 1.15, grain: 1, turn: 0.5, paint: () => {
    // Deep shadow below the cheekbone, and light on the forehead.
    brushed(s, [[-20, -18], [0, -14], [16, -26], [38, -28], [60, -22], [80, -20]], ink('#7a4c44', 0.75), 11, 0.5);
    brushed(s, [[-14, -60], [4, -71], [24, -68], [44, -52], [70, -35]], '#fffdf0', 8, 0.6);
    for (const line of [[[-12, -74], [-6, -62], [-14, -52], [-9, -43]], [[47, -56], [52, -45], [46, -38]], [[57, -46], [61, -37]], [[-6, -32], [4, -27], [2, -16]], [[26, -77], [29, -68], [24, -62]]] as Point[][]) { stroke(s, line, ink('#3a1c1e', 0.9), 1.9, false); stroke(s, line.map(([x, y]): Point => [x + 1.2, y + 1]), '#ffffff', 0.9, false); }
    for (let i = 0; i < 13; i++) brushed(s, [[-10 + i * 7, -10 - Math.min(i, 3) * 3], [-8 + i * 7, -17 - Math.min(i, 3) * 3], [-5 + i * 7, -22 - Math.min(i, 3) * 3 - luck(i) * 5]], css('#2a1a2c', 0.5), 1.6);
    paint();
  } });
  // A hole that ends in a point, below the brow.
  s.fillStyle = '#05010a'; s.fill(form([[-1, -46, true], [20, -55], [45, -40, true], [34, -27], [12, -28]]).path);
  s.fillStyle = '#12040c'; s.fill(form([[65, -32], [75, -28], [72, -20], [63, -24]]).path);
  browBlade(s);
}
/** A brow like a blade, which cuts off the eye below it. */
export function browBlade(s: G, shaded = true): void {
  part(s, form([[-8, -55, true], [6, -62], [24, -64], [54, -43, true], [42, -36, true], [21, -49], [1, -44, true]]), M.BONE, { drop: 4, size: 0.55, paint: () => { if (shaded) brushed(s, [[0, -48], [21, -52], [44, -39]], ink('#6a4040', 0.8), 5, 0.4); else for (let i = 0; i < 9; i++) { const x = -5 + i * 6 + luck(i) * 4; const y = -46 + Math.max(0, x - 18) * 0.42 - Math.max(0, Math.min(x, 18)) * 0.24; brushed(s, [[x, y], [x + 1, y - 3], [x + 3.5, y - 5 - luck(i * 3) * 5]], ink('#4a2c34', 0.45), 1.3); } } });
}

/** Paint on the skull: round for you, jagged for the enemy. */
export function marks(s: G, tribe: Tribe): void {
  const { glow, hot } = TRIBE[tribe].lamp;
  const line: Point[] = tribe === 0 ? [[-16, -36], [-15, -52], [-9, -61], [2, -67], [17, -68]] : [[-20, -38], [-9, -45], [-18, -53], [-4, -57], [-8, -69], [6, -63], [17, -72]];
  for (const [color, w] of [[glow, 7.5], [hot, 3]] as const) { stroke(s, line, color, w, tribe === 0); for (const x of [54, 63]) stroke(s, [[x, -47 + (x - 54) * 0.8], [x + 3, -37 + (x - 54) * 0.6]], color, w * 0.66, false); }
}

/** A heavy lower jaw, with fangs that stand between those above. */
export function jaw(s: G): void {
  for (const [x, l, w] of [[17, 11, 4], [29, 15, 5], [43, 13, 4.6], [58, 25, 6]] as const) part(s, form([[x - w, 7, true], [x - w * 0.6, 2 - l * 0.5], [x + 2, 2 - l, true], [x + w * 0.8, 2 - l * 0.4], [x + w, 7, true]]), M.BONE, { drop: 2, size: 0.32, grain: 0.3 });
  part(s, form([[-9, -14], [6, -6], [30, 2], [57, 0], [71, -6], [70, 9], [58, 19], [38, 23], [12, 18], [-8, 6]]), M.BONE, { drop: 4, size: 0.9, grain: 1, paint: () => {
    brushed(s, [[-4, 4], [20, 17], [44, 20], [66, 10]], ink('#6a4040', 0.75), 9, 0.6); stroke(s, [[4, 5], [28, 12], [56, 9]], ink('#5e3326', 0.8), 1.8);
  } });
}

/** A wild mane in three layers, the darkest behind. It starts below the chin and ends behind the antlers. */
export function mane(g: G, lag: Point, sway: (offset: number) => number, shown: readonly number[] = [0, 1, 2]): void {
  for (const [layer, [count, from, size, m]] of ([[9, 1.5, 1.14, HIDE], [8, 1.72, 0.9, FUR], [6, 1.98, 0.64, FUR]] as const).entries()) for (let i = 0; i < count && shown.includes(layer); i++) {
    const a = from + i * (2.55 / count);
    const r = Math.round((68 + (i % 2) * 17 + luck(i * 7 + layer) * 8) * size);
    const root: Point = [-4 + Math.cos(a) * 8, -28 + Math.sin(a) * 8];
    const tip: Point = [root[0] + Math.cos(a) * r + lag[0] * size, root[1] + Math.sin(a) * r + lag[1] * size + sway(i * 0.8 + layer) * 2.4];
    at(g, root, angle(root, tip), () => { sprite(g, `champion-mane-${layer}-${i}`, [-14, -24, r + 6, 24], (s) => {
      part(s, ribbon([[-8, 0], [r * 0.3, -4], [r * 0.68, -5], [r, 4]], [34 * size, 32 * size, 20 * size, 0.5]), m, { drop: 3, size: 0.7, turn: 0, grain: 1, paint: () => {
        for (let n = 0; n < 8; n++) brushed(s, [[0, (-13 + n * 3.7) * size], [r * 0.5, (-13 + n * 3) * size], [r * 0.97, 2]], ink(n % 3 === 0 ? m.hi : n % 3 === 1 ? m.low : m.deep, n % 3 === 0 ? 0.5 : 0.8), 2, 0.7);
      } });
    }); }, Math.hypot(tip[0] - root[0], tip[1] - root[1]) / r, 1);
  }
}

export function championHead(g: G, now: Worn, tribe: Tribe): void {
  const { lamp } = TRIBE[tribe];
  const open = roar(now);
  const gone = now.action === 'fall' ? ease((now.phase - 0.45) / 0.4) : 0;
  at(g, now.joints.neck, now.joints.head, () => {
    sprite(g, 'champion-antlers', [-90, -155, 98, -40], antlers);
    mane(g, lagOf(now, BUILD.head), (offset) => now.wave(0.5, offset));
    // The throat is never quite dark, and full of light when it roars.
    const wide = 0.12 + 0.88 * open;
    g.fillStyle = css(mix(lamp.deep, '#0a0414', 0.7 - open * 0.6)); g.fill(form([[-4, -28], [22, -28], [56, -18], [56, -4 + wide * 20], [30, 6 + wide * 22], [2, 0]]).path);
    halo(g, 32, -4 + open * 8, 24 + 26 * open, lamp.glow, (0.35 + 0.6 * open) * (1 - gone));
    if (open > 0.05) {
      g.fillStyle = css(lamp.hot, 0.95); g.fill(form([[6, -20], [38, -18], [48, open * 8], [24, 4 + open * 14]]).path);
      g.fillStyle = lamp.core; g.fill(form([[13, -17], [32, -15], [38, open * 4], [23, open * 9]]).path);
    }
    at(g, [-4, -13], open * 0.56, () => { sprite(g, 'champion-jaw', [-16, -30, 80, 32], jaw); });
    sprite(g, `champion-skull-${tribe}`, [-34, -86, 92, 22], (s) => { greatSkull(s, () => { marks(s, tribe); }); });
    // One burning eye, cut off by the brow.
    const strong = (0.95 + open * 0.3 + 0.07 * now.wave(0.5)) * (1 - gone * 0.9);
    halo(g, 23, -38, 34 * strong, lamp.glow, strong);
    if (gone < 0.97) for (const [k, color, far] of [[1.2, lamp.glow, 12], [0.86, lamp.hot, 6], [0.46, lamp.core, 0]] as const) shine(g, form([[23 - 13 * k, -39 - 6 * k, true], [23 + 15 * k, -38 + 2 * k, true], [23 + 6 * k, -38 + 8 * k, true], [23 - 9 * k, -38 + 6 * k, true]]), css(color, 1 - gone), lamp.glow, far);
  }, BUILD.head);
}

/** A light for each element in its antlers. They burn brighter before a blow, and go out when it falls. */
function crown(g: G, now: Moment): void {
  const power = now.action === 'attack' ? ease((now.phase - 0.1) / 0.25) * (1 - ease((now.phase - 0.5) / 0.3)) : 0;
  const size = now.action === 'fall' ? 1 - ease((now.phase - 0.2) / 0.5) : 1 + power * 0.35;
  if (size < 0.05) return;
  FOUR.forEach((element, i) => {
    const [x, y] = nth(TIPS, i);
    const { core, hot, glow, deep } = LAMPS[element];
    const place = plus(now.joints.neck, turned([x * BUILD.head, y * BUILD.head], now.joints.head));
    const float = plus(place, [now.wave(0.5, i * 1.6) * 2, -9 + now.wave(1, i * 2.1) * 2]);
    halo(g, ...float, 44 * size, glow, 0.75 + 0.1 * now.wave(1, i));
    // A wisp that stays behind.
    for (let n = 0; n < 3; n++) { const [t] = now.cycle(1, n / 3 + i * 0.21); g.fillStyle = css(hot, 1 - t); g.fill(oval(float[0] - t * 16 - now.ground * t * 0.06, float[1] - t * 24 + 2, 4.4 * (1 - t) * size).path); }
    for (const [color, r] of [[deep, 12.4], [glow, 10.4], [hot, 7.6], [core, 4.6]] as const) { g.fillStyle = color; g.fill(oval(float[0], float[1], r * size).path); }
  });
}

// ---------- The staff ----------

/** Between the horns of the staff, where the four lights are. */
export const TOP = 128;
export function staffArt(s: G): void {
  part(s, ribbon([[-106, 2], [-50, -2], [0, 0], [60, 3], [112, 0]], [8, 10, 11, 11, 14]), M.WOOD, { drop: 0, size: 0.5, turn: 0, grain: 1 });
  tooth(s, [-104, 2], Math.PI / 2, 18, 6);
  lashing(s, -66, 16, 6.6, M.RED); lashing(s, 24, 20, 7, M.ROPE); lashing(s, 74, 12, 7.4, M.MOSS);
  for (const k of [-1, 1]) bone(s, [[104, k * 4], [112, k * 30], [138, k * 46], [168, k * 40], [184, k * 22]], [15, 18, 15, 10, 1], k < 0, 3);
  lashing(s, 96, 20, 10, M.ROPE);
}
function staff(g: G, now: Moment, { at: hold, turn }: Grip): void {
  const gone = now.action === 'fall' ? 1 - ease((now.phase - 0.3) / 0.5) : 1;
  at(g, hold, turn, () => {
    sprite(g, 'champion-staff', [-120, -62, 190, 62], staffArt);
    if (gone > 0.03) {
      const power = now.action === 'attack' ? ease((now.phase - 0.1) / 0.3) * (1 - ease((now.phase - 0.55) / 0.3)) : 0;
      halo(g, TOP + 16, 0, (62 + power * 34) * gone, '#dfe8ff', 0.7);
      FOUR.forEach((element, i) => {
        const a = (i / 4) * TAU + now.phase * TAU * (now.action === 'attack' ? 2 : 1);
        const p: Point = [TOP + 16 + Math.cos(a) * 19, Math.sin(a) * 19];
        const { core, glow, hot } = LAMPS[element];
        brushed(g, Array.from({ length: 6 }, (_, n): Point => { const b = a - 1.3 + (n / 5) * 1.3; return [TOP + 16 + Math.cos(b) * 19, Math.sin(b) * 19]; }), css(glow, 0.9), 9 * gone, 0.6);
        halo(g, ...p, 18 * gone, glow, 0.9);
        for (const [color, r] of [[glow, 7.6], [hot, 5.6], [core, 3.2]] as const) { g.fillStyle = color; g.fill(oval(...p, r * gone).path); }
      });
      g.fillStyle = '#ffffff'; g.fill(oval(TOP + 16, 0, (6 + power * 3) * gone).path);
    }
  });
}

// ---------- Body ----------

/** One long leaf of cloth, pointed at its end, with woven arrows. */
export function plume(g: G, line: readonly Point[], m: Material, wide: number): void {
  const n = line.length - 1;
  part(g, ribbon(line, line.map((_, i) => wide * Math.sin(Math.PI * (0.2 + 0.8 * (i / n)) ** 1.15) + 1)), m, { drop: 4, size: 0.7, origin: nth(line, 0), turn: 1.5, grain: 1, paint: () => {
    brushed(g, line, ink(m.hi, 0.6), 3, 0.4);
    for (const i of [2, 4, 5, 6]) { const [a, b] = [nth(line, i), nth(line, i + 1)]; at(g, a, angle(a, b), () => { stroke(g, [[-7, -wide * 0.7], [3, 0], [-7, wide * 0.7]], ink(i === 4 ? '#fff0d0' : m.hi), 2.8, false); }); }
  } });
}

/** A deep chest in short fur, with cords and the tribe's sign on the belt. */
export function trunkArt(s: G, tribe: Tribe): void {
    part(s, form([[-40, -86], [0, -98], [42, -84], [50, -58], [38, -24], [30, 8], [0, 16], [-30, 8], [-32, -24], [-45, -56]]), HIDE, { drop: 0, size: 1.8, turn: 1.5, grain: 1, paint: () => {
      for (let row = 0; row < 8; row++) for (let i = 0; i < 12; i++) { const [x, y] = [-46 + i * 9 + (row % 2) * 4, -94 + row * 12]; brushed(s, [[x, y], [x + 1, y + 8], [x - 2 + luck(i + row) * 4, y + 17]], ink(mix(HIDE.low, HIDE.hi, luck(row * 12 + i) * 0.9), 0.85), 4.6, 0.8); }
      // Light between its ribs.
      for (const k of [-60, -46, -32]) cracks(s, [[[10, k + 4], [22, k], [34, k - 8]]], TRIBE[tribe].lamp, 1.6);
      brushed(s, [[6, -74], [14, -56], [34, -52]], ink(HIDE.deep, 0.8), 6, 0.6); brushed(s, [[10, -36], [20, -34], [32, -38]], ink(HIDE.deep, 0.7), 4, 0.6);
    } });
    // Teeth of everything that it has beaten.
    const cord = curve([[-34, -84], [-8, -50], [18, -44], [42, -70]], 6);
    stroke(s, cord, ink('#24121a'), 6); stroke(s, cord, ink(M.ROPE.base), 3.4);
    for (let i = 3; i < cord.length - 2; i += 2) tooth(s, nth(cord, i), (i / cord.length - 0.5) * -0.5, 15 + luck(i) * 7, 4);
    at(s, [0, 0], 0, () => { belt(s, [[-7, M.LEATHER], [-1, M.ROPE], [5, M.LEATHER]]); }, 1.95, 1.6);
    sign(s, [20, 3], 10, tribe);
}
function trunk(g: G, j: Joints, tribe: Tribe): void {
  at(g, j.hip, j.hipLean + j.lean * 0.3, () => { sprite(g, `champion-trunk-${tribe}`, [-70, -112, 72, 40], (s) => { trunkArt(s, tribe); }); });
}
/** A collar of fur around the neck. The head stands on it. */
export function collarArt(s: G): void {
    const edge: Point[] = [[-54, 14], [-42, 26], [-24, 30], [-4, 37], [16, 34], [36, 26], [50, 12]];
    furry(s, curve(edge, 4), ([x]) => Math.PI / 2 - x * 0.006, HIDE, { long: 24, wide: 7, rows: 3 });
    part(s, form([[-54, 14], [-50, -10], [-28, -32], [0, -38], [30, -30], [48, -8], [50, 12], [36, 26], [16, 34], [-4, 37], [-24, 30], [-42, 26]]), FUR, { drop: 2, size: 1.3, turn: 1.5, grain: 1, paint: () => { for (let row = 0; row < 5; row++) for (let i = 0; i < 13; i++) { const [x, y] = [-56 + i * 9 + (row % 2) * 4, -34 + row * 14]; brushed(s, [[x, y], [x * 1.04, y + 10], [x * 1.1, y + 22]], ink(mix(FUR.low, FUR.hi, luck(row * 13 + i) * 0.8), 0.9), 5.5, 0.8); } } });
}
const collar = (g: G, j: Joints): void => { at(g, chestAt(j, 2, -6), j.lean, () => { sprite(g, 'champion-collar', [-70, -50, 72, 66], collarArt); }); };
/** A small plate of bone on the near shoulder, well below the jaw. */
export function plateArt(s: G, tribe: Tribe, hairy = true): void {
    if (hairy) furry(s, curve([[-21, 8], [-8, 14], [6, 14], [18, 8]], 3), () => Math.PI / 2, FUR, { long: 14, wide: 5, rows: 3 });
    part(s, form([[-25, 9, true], [-23, -8], [-8, -20], [10, -19], [22, -6], [21, 8, true], [10, 5], [-2, 9], [-13, 5]]), M.BONE, { drop: 4, size: 0.7, grain: 1 });
    sign(s, [-1, -6], 7.6, tribe);
}
function plate(g: G, { near, lean }: Joints, tribe: Tribe): void {
  const turn = clamp((angle(near.from, near.joint) - Math.PI / 2) * 0.4, -0.45, 0.5) + lean * 0.3;
  at(g, plus(near.from, [-4, 7]), turn, () => { sprite(g, `champion-plate-${tribe}`, [-34, -28, 34, 36], (s) => { plateArt(s, tribe); }); });
}

export function claws(g: G, { at: place, turn }: Grip, far: boolean, spread: number): void {
  const m = turnedAway(HIDE, far);
  at(g, place, turn, () => {
    part(g, form([[-13, -10], [4, -14], [17, -10], [20, 2], [14, 12], [-4, 13], [-14, 8]]), m, { drop: far ? 0 : 3, size: 0.7 });
    for (const [i, [x, y, a]] of ([[12, -11, -0.55], [18, -4, -0.18], [18, 4, 0.2], [10, 11, 0.75]] as const).entries()) at(g, [x, y], a * (0.7 + spread), () => {
      part(g, ribbon([[-5, 0], [7, -2], [15, 1]], [10, 9, 7]), m, { drop: 1.5, size: 0.35 });
      part(g, ribbon([[13, 0], [23, 0], [32, 7 + (i % 2) * 2]], [7, 5, 0.5]), turnedAway(M.BONE, far), { drop: 1.5, size: 0.3, grain: 0.3 });
    });
  });
}
/** Three claws on a foot, which roll with it. */
export function toes(g: G, { end, roll }: Leg, far: boolean): void {
  for (const [x, y] of [[BUILD.foot * 0.8, 9], [BUILD.foot * 1.02, 7], [BUILD.foot * 1.2, 4]] as const) at(g, plus(end, turned([x, y], Math.min(roll, 0.12))), Math.min(roll, 0.12), () => { part(g, ribbon([[-5, -2], [5, -1], [13, 5]], [7, 6, 0.6]), turnedAway(M.BONE, far), { drop: 1.5, size: 0.3, grain: 0.3 }); });
}
/** Long hair below the knee and at the elbow. */
export function tufts(g: G, a: Point, b: Point, far: boolean, side: number): void {
  const along = angle(a, b);
  const points = Array.from({ length: 7 }, (_, i): Point => { const k = -0.05 + i * 0.1; return plus([a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k], turned([0, side * (11 - i * 0.6)], along)); });
  furry(g, points, () => along + side * 0.55, turnedAway(HIDE, far), { long: 12, wide: 4.2, rows: 2 });
}

/** A cuff of bone with a line of light. */
export const guard = (far: boolean, tribe: Tribe) => (s: G): void => {
  for (const x of [6, 36]) part(s, ribbon([[x - 1.4, -9], [x + 1.4, 0], [x - 1.4, 9]], [6, 6.4, 6]), turnedAway(M.LEATHER, far), { drop: 1, size: 0.24 });
  part(s, form([[9, -11, true], [33, -9, true], [35, 0], [33, 8.6, true], [9, 10.6, true], [11, 0]]), turnedAway(M.BONE, far), { drop: 2, size: 0.5, grain: 0.6 });
  cracks(s, [[[14, 3], [19, -3], [24, 3], [29, -2]]], TRIBE[tribe].lamp, 1.3);
};

// ---------- The blow ----------

/** Where the staff lands, each element breaks out in its own direction. */
function unity(g: G, [x, y]: Point, p: number): void {
  const out = ease(p * 3.2); const fade = 1 - ease((p - 0.25) / 0.75);
  halo(g, x, y - 20, 105 * fade + 1, '#e8f0ff', 0.7 * fade);
  FOUR.forEach((element, n) => {
    const { core, hot, glow, deep } = LAMPS[element];
    for (let i = 0; i < 5; i++) {
      const a = -2.7 + n * 0.72 + (i - 2) * 0.14; const far = (72 + luck(n * 9 + i) * 62) * out;
      const [cos, sin] = [Math.cos(a), Math.sin(a)];
      const line: Point[] = [[x + cos * far * (0.2 + p * 0.7), y + sin * far * (0.2 + p * 0.7)], [x + cos * far * 0.75 - sin * 7, y + sin * far * 0.75 + cos * 7], [x + cos * (far + p * 34), y + sin * (far + p * 34)]];
      for (const [color, w] of [[deep, 17], [glow, 13], [hot, 7.5], [core, 3]] as const) brushed(g, line, css(color, Math.min(1, fade * 1.5)), w * (0.25 + 0.75 * fade), 0.85);
    }
  });
  for (let i = 0; i < 28; i++) { const a = -2.9 + luck(i * 11) * 2.7; const far = (40 + luck(i * 5) * 120) * (out * 0.6 + p * 0.5); g.fillStyle = css(LAMPS[nth(FOUR, i % 4)].hot, fade); g.fill(oval(x + Math.cos(a) * far, y + Math.sin(a) * far + p * p * 60, (1.4 + luck(i * 9) * 2.6) * (1 - p * 0.7)).path); }
}

const shawl = (x: number, turn: number, long: number, k: number): ChainPlan => ({ count: 8, long, stiff: 62, drag: 6, weight: 820, wind: 1 + k * 0.16, curl: 0.02, bend: 0.3, at: (j) => chestAt(j, x, 14), turn: (j) => Math.PI / 2 + turn + j.lean * 0.5 });
const flap = (x: number, turn: number, long: number): ChainPlan => ({ count: 6, long, stiff: 95, drag: 8.5, weight: 1300, wind: 0.5, bend: 0.25, at: (j) => hipAt(j, x, 5), turn: (j) => Math.PI / 2 + turn + j.hipLean });
/** One trail for each element, side by side. */
const trail = (i: number): FirePlan => ({ at: (j) => gripAt(j.nearGrip, TOP + 46 - i * 15), root: (j) => gripAt(j.nearGrip, TOP + 26 - i * 15), size: 1, seed: i });
/** How long its attack takes in the game. */
export const ATTACK_SECONDS = 1;
const LANDS: Point = [246, -12];

export const champion = (tribe: Tribe): Character => ({
  build: BUILD, poseAt, tips: (j) => [gripAt(j.nearGrip, TOP + 16)], fires: FOUR.map((_, i) => trail(i)),
  chains: {
    cloak0: shawl(6, 0.04, 138, 0), cloak1: shawl(-6, 0.18, 150, 1), cloak2: shawl(-16, 0.34, 152, 2), cloak3: shawl(-24, 0.52, 146, 3),
    flap0: flap(-16, 0.1, 54), flap1: flap(-8, 0.04, 50), flap2: flap(10, -0.03, 50), flap3: flap(18, -0.1, 54), skirt: flap(1, 0, 74), crest: crestOf(BUILD.head),
  },
  draw: (g, now) => {
    const { joints: j, lines, trails, phase } = now;
    const wrap = { from: 0.44, turns: 4, materials: CLOTHS };
    const { cloth, mark } = TRIBE[tribe];
    const isSwung = now.action === 'attack' && phase > 0.38 && phase < STRIKE + 0.12;
    // Only what came after the staff began to move, or the trail starts with a knot.
    const swung = Math.round(((phase - 0.4) * ATTACK_SECONDS) / now.tick);
    light.color = '#dfe6ff'; flesh.m = HIDE;
    if (isSwung) trails.forEach((one, i) => { const { glow, hot, core, deep } = LAMPS[nth(FOUR, i)]; smear(g, { ...one, past: one.past.slice(0, Math.max(1, swung)) }, now.tick, [[deep, 1], [glow, 0.84], [hot, 0.46], [core, 0.18]]); });
    onStage(g, (body) => {
      [0, 1, 2, 3].forEach((i) => { plume(body, lines[`cloak${String(i)}`] ?? [], nth(CLOTHS, i), 27); });
      arm(body, j.far, true, 'champion', guard(true, tribe), BUILD.thick); tufts(body, j.far.joint, j.far.end, true, 1);
      claws(body, { at: j.farGrip.at, turn: angle(j.far.joint, j.far.end) * 0.5 + j.farGrip.turn * 0.5 }, true, roar(now));
      leg(body, j.farLeg, BUILD, true, 'champion', wrap); toes(body, j.farLeg, true); tufts(body, j.farLeg.joint, j.farLeg.end, true, 1);
      leg(body, j.nearLeg, BUILD, false, 'champion', wrap); toes(body, j.nearLeg, false); tufts(body, j.nearLeg.joint, j.nearLeg.end, false, 1);
      [3, 2, 1, 0].forEach((i) => { plume(body, lines[`flap${String([0, 3, 1, 2][i] ?? 0)}`] ?? [], nth(CLOTHS, i), 19); });
      trunk(body, j, tribe);
      strip(body, lines['skirt'] ?? [], cloth, 24, [[1.6, mark], [2.4, cloth.deep as string], [3.2, mark]]);
      collar(body, j);
      championHead(body, now, tribe);
      staff(body, now, j.nearGrip);
      arm(body, j.near, false, 'champion', guard(false, tribe), BUILD.thick); tufts(body, j.near.joint, j.near.end, false, 1);
      plate(body, j, tribe);
      fist(body, j.nearGrip, false, BUILD.thick);
    }, [290, 520, 440, 60]);
    flesh.m = M.SKIN;
    crown(g, now);
    const p = (phase - STRIKE) / 0.36;
    if (now.action === 'attack' && p > 0 && p < 1) { breaking(g, LANDS, p, 0.9); unity(g, LANDS, p); }
  },
});
