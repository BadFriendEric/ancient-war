// What the special units share: wings, a hawk, its rider, and the cloth of their tribe. An ordinary unit is about 200
// tall, stands at 0,0 and faces right.
import { type Limb, reach } from '../../draw';
import type { Tribe } from '../../drawFigure';
import { between, blob, BONE, type Brush, CLOTHS, curve, DARK, disc, LEATHER, mix, OLD_BONE, type Point, poly, TAU, tube, WOOD } from '../brush';
import { clamp, luck, mixPoint, shaded as faded, span } from './motion';

const { fire: FIRE, air: AIR } = CLOTHS;
/** Air, but darker than a Wind Slinger, with tips that glow like coals. */
export const PLUME = { light: '#cdf0e6', main: '#74bfc0', mid: '#3a8494', dark: '#215365', deep: '#122d3c', tip: '#ff8434', hot: '#ffc44a', coal: '#f2602a', leg: '#e59a34', talon: '#ffc13d' };
/** The cloth that shows whose it is, even high above its ring: light, main and dark. */
export const TRIBE = [['#8fd4f2', '#3b7fb0', '#1f4a70'], ['#ff8a6a', '#c33a2c', '#701f26']] as const;
type Sway = (k: number) => number;

// ---------- Wings ----------

interface Feathered { far?: boolean; count?: number; wide?: number; ragged?: number; glow?: number }
/**
 * A wing that reaches from `s` along `span`, with feathers that trail along `back`. Where a wing points towards you,
 * its span gets short, so a beat never has to turn the feathers around.
 */
export function wing(brush: Brush, s: Point, span_: Point, back: Point, { far = false, count = 9, wide = 20, ragged = 0, glow = 0.5 }: Feathered = {}): void {
  const [vx, vy] = span_;
  const [cx, cy] = back;
  const on = (k: number, c = 0): Point => [s[0] + vx * k + cx * c, s[1] + vy * k + cy * c];
  const arm: Point[] = [s, on(0.32, 0.06), on(0.62, -0.06), on(0.92, 0.02)];
  const spine = curve(arm, 8);
  const root = (u: number) => spine[Math.round(u * (spine.length - 1))] as Point;
  const length = Math.hypot(vx, vy);
  // The long feathers, from the body to the tip. Those at the tip turn outwards.
  for (let i = 0; i < count; i++) {
    const u = i / (count - 1);
    const [x, y] = root(u);
    const out = u ** 2.2;
    const trail = 1 - 0.5 * out + 0.1 * Math.sin(u * Math.PI);
    const torn = 1 - ragged * luck(i) * 0.6;
    const tip: Point = [x + (cx * trail + vx * out * 0.52) * torn, y + (cy * trail + vy * out * 0.52) * torn];
    const burning = u > 0.3;
    brush.feather([x, y], tip, wide * (1 - out * 0.12), faded(far, i % 2 ? PLUME.dark : mix(PLUME.dark, PLUME.mid, 0.3)), faded(far, PLUME.deep), burning ? faded(far, i % 2 ? PLUME.tip : PLUME.coal) : undefined);
  }
  if (!far && length > 80) brush.halo(...on(1.2, 0.3), 46, glow * 0.45, FIRE.halo);
  // A shorter row over them, in two light colours.
  for (let i = 0; i < count - 2; i++) {
    const u = 0.04 + (i / (count - 2)) * 0.86;
    const [x, y] = root(u);
    brush.feather([x, y], [x + cx * 0.52 + vx * u * u * 0.16, y + cy * 0.52 + vy * u * u * 0.16], wide * 0.92, faded(far, i % 2 ? PLUME.main : PLUME.light), faded(far, PLUME.mid));
  }
  brush.fill(tube(arm, [wide * 1.1, wide * 0.8, wide * 0.6, wide * 0.16]), faded(far, PLUME.main), { to: faded(far, PLUME.dark), axis: [...s, ...on(0.8)], size: 0.5 });
}

/** Where the two wings of a bird are. `beat` runs from -1, all the way down, to 1. `open` from 0, folded, to 1. */
interface Wing { span: Point; back: Point }
export function wingsOf(beat: number, open: number, size = 1): { near: Wing; far: Wing } {
  const along = (down: Point, middle: Point, up: Point): Point => { const [x, y] = mixPoint(beat < 0 ? down : middle, beat < 0 ? middle : up, beat < 0 ? beat + 1 : beat); return [x * size, y * size]; };
  const near = { span: along([26, 132], [-18, 112], [-78, -150]), back: along([-82, 6], [-94, 2], [-88, 30]) };
  const far = { span: along([48, 46], [20, -132], [-10, -182]), back: along([-64, 2], [-88, -14], [-84, 14]) };
  const fold: Wing = { span: [-62 * size, 2 * size], back: [-84 * size, 34 * size] };
  const one = (w: Wing, dy: number): Wing => ({ span: mixPoint([fold.span[0], fold.span[1] + dy], w.span, open), back: mixPoint(fold.back, w.back, open) });
  return { near: one(near, 0), far: one(far, -10) };
}

// ---------- A hawk ----------

function talons(brush: Brush, [x, y]: Point, turn: number, open: number, far: boolean, size = 1): void {
  brush.at([x, y], turn, () => {
    for (const [a, long] of [[Math.PI - 0.5, 13], [0.5 + open * 0.5, 17], [-0.05, 22], [-0.4 - open * 0.5, 18]] as const) {
      const end: Point = [Math.cos(a) * long, Math.sin(a) * long * (open > 0.3 ? 1 : 0.5)];
      brush.fill(tube([[0, 0], end], [9, 6]), faded(far, PLUME.talon), { size: 0.35 });
      brush.at(end, a + 0.5, () => { brush.fill(poly([[-3, -4], [13, 2], [-2, 4]]), faded(far, '#3a2430'), { size: 0.2 }); });
    }
  }, size);
}

export interface HawkPose {
  at: Point;
  pitch: number;
  /** -1 with its wings all the way down, and 1 all the way up. */
  beat: number;
  /** From folded wings at 0 to open ones at 1. */
  open: number;
  nearFoot: Point;
  farFoot: Point;
  /** How far its claws are open. */
  nearGrip: number;
  farGrip: number;
  turn: number;
  shift: Point;
  gape: number;
  tail: number;
}
/** `rider` is painted between the back and the closer wing. Returns what paints that wing. */
export function hawk(brush: Brush, p: HawkPose, { time, rider, ragged = 0 }: { time: number; rider: (on: (x: number, y: number) => Point) => void; ragged?: number }): () => void {
  const { at, pitch, beat, open, tail } = p;
  const sway: Sway = (k) => Math.sin(time * TAU + k) * 3;
  const on = (x: number, y: number): Point => [at[0] + (x * Math.cos(pitch) - y * Math.sin(pitch)), at[1] + (x * Math.sin(pitch) + y * Math.cos(pitch))];
  const turned = ([x, y]: Point): Point => [(x * Math.cos(pitch) - y * Math.sin(pitch)), (x * Math.sin(pitch) + y * Math.cos(pitch))];
  const { near, far } = wingsOf(beat, open);
  wing(brush, on(26, -22), turned(far.span), turned(far.back), { far: true, wide: 23, ragged, count: 10 });
  const leg = ([x, y]: Point, grip: number, isFar: boolean) => {
    const limb = reach(on(isFar ? 22 : 2, 16), [x, y - 7], 39, 1);
    brush.fill(tube([limb.joint, limb.end], [11, 9]), faded(isFar, PLUME.leg), { size: 0.35 });
    talons(brush, limb.end, grip > 0.3 ? 0.9 - grip * 0.9 : 0, grip, isFar);
    brush.fill(tube([limb.from, between(limb.from, limb.joint, 0.55), limb.joint], [40, 30, 13]), faded(isFar, PLUME.main), { to: faded(isFar, PLUME.mid), axis: [...limb.from, ...limb.joint], size: 0.6 });
  };
  for (let i = 0; i < 5; i++) {
    const a = Math.PI + (i - 2) * (0.1 + tail * 0.16) - 0.12;
    const long = 104 - Math.abs(i - 2) * 9;
    brush.feather(on(-44, -2), on(-44 + Math.cos(a) * long, -2 + Math.sin(a) * long + sway(i) * 0.7), 24, i % 2 ? PLUME.main : PLUME.dark, i % 2 ? PLUME.mid : PLUME.deep, i % 2 ? undefined : PLUME.tip);
  }
  leg(p.farFoot, p.farGrip, true);
  brush.at(at, pitch, () => {
    brush.fill(blob([[-64, -6], [-36, -30], [14, -42], [54, -40], [74, -12], [58, 22], [14, 32], [-34, 18]], 7), PLUME.mid, {
      to: PLUME.dark, axis: [0, -40, -10, 30],
      inside: () => {
        // A pale breast with rows of short feathers.
        brush.light(blob([[84, -46], [40, -30], [22, 2], [0, 40], [60, 44], [96, 0]], 7), PLUME.main, PLUME.mid, [60, -30, 20, 30]);
        for (let i = 0; i < 15; i++) { const [x, y] = [76 - (i % 5) * 14 - Math.floor(i / 5) * 5, -22 + (i % 5) * 9 + Math.floor(i / 5) * 13] as const; brush.light(blob([[x - 8, y - 5], [x + 8, y - 5], [x + 6, y + 5], [x, y + 10], [x - 6, y + 5]], 7), i % 3 === 1 ? FIRE.main : mix(PLUME.main, PLUME.light, 0.45)); }
        for (const [x, y] of [[-34, -12], [-14, -22], [-20, 0], [4, -26]] as const) brush.stroke(curve([[x - 8, y - 3], [x - 1, y + 5], [x + 7, y - 2]], 4), PLUME.main, 3, 0.7);
      },
    });
  });
  leg(p.nearFoot, p.nearGrip, false);
  rider(on);
  // The neck stretches to wherever the head is, so that the head can stay still while it walks.
  const head = on(80 + p.shift[0], -58 + p.shift[1]);
  brush.fill(tube([on(40, -12), on(66, -36), head], [58, 48, 42]), PLUME.main, { to: PLUME.mid, axis: [...head, ...on(40, 10)], size: 0.7 });
  // Its collar stands out in points, like the hackles of a dog.
  for (const [row, wide_, color] of [[0.18, 30, PLUME.main], [0.58, 26, PLUME.light]] as const) {
    const c = mixPoint(on(46, -16), head, row);
    for (const k of [-1, -0.5, 0, 0.5, 1]) { const a = Math.atan2(head[1] - c[1], head[0] - c[0]) + Math.PI + k * 0.8; const r: Point = [c[0] - Math.sin(a) * k * 20, c[1] + Math.cos(a) * k * -20]; brush.feather(r, [r[0] + Math.cos(a) * 36, r[1] + Math.sin(a) * 36 + sway(k) * 0.5], wide_ * 0.72, color, PLUME.mid); }
  }
  brush.at(head, pitch * 0.25 + p.turn, () => {
    brush.at([-8, 50], 0, () => { hookedSkull(brush, p.gape); });
  }, 1.06);
  return () => { wing(brush, on(-2, -20), turned(near.span), turned(near.back), { wide: 25, ragged, count: 10 }); };
}

const bony = { to: OLD_BONE, axis: [10, -74, 0, -24], shade: 0.3 } as const;
/** Short, deep and hooked: made for tearing, not for reaching far. The middle of the head is at 6, -50. */
export function hookedSkull(brush: Brush, gape = 0): void {
  const lit = FIRE.glow[1];
  const up = (list: readonly Point[]) => list.map(([x, y]): Point => [x, y - (gape * Math.max(0, x)) / 60]);
  // The lower beak.
  brush.at([14, -32], gape * 0.045, () => { brush.fill(blob([[-6, -8], [22, -4], [46, 2], [38, 10], [12, 9], [-6, 4]], 7), '#d8742a', { to: '#8a3a1e', axis: [0, 0, 40, 6], size: 0.5 }); });
  brush.fill(blob(up([[-20, -42], [-18, -62], [0, -76], [24, -76], [42, -68], [62, -64], [82, -48], [88, -24], [80, -2], [74, -20], [62, -31], [42, -33], [20, -31], [0, -33]]), 7), BONE, {
    ...bony,
    inside: () => {
      brush.light(poly(up([[46, -84], [51, -54], [46, -20], [110, 6], [110, -84]])), '#ffd24a', '#c8421c', [52, -60, 84, -6]);
      brush.stroke(up([[47, -72], [52, -54], [47, -30]]), '#a87c52', 2.4, 0.9);
      brush.stroke(curve(up([[56, -60], [74, -50], [81, -28]])), '#fff3c0', 4, 0.75);
      for (const p of [[[-6, -72], [-3, -63], [-10, -56]], [[30, -74], [33, -66]]] as Point[][]) brush.stroke(up(p), '#a87c52', 1.7, 0.8);
    },
  });
  brush.light(blob(up([[56, -54], [66, -50], [59, -46]]), 6), DARK);
  brush.light(blob(up([[7, -54], [20, -65], [36, -58], [37, -49], [26, -42], [12, -44]]), 7), DARK);
  const [x, y] = [24, -52 - gape * 0.4] as const;
  brush.halo(x, y, 20, 0.6, lit);
  brush.light(poly([[x - 9, y - 6], [x + 9, y], [x + 4, y + 6], [x - 7, y + 4]]), lit);
  brush.light(poly([[x - 5, y - 3.4], [x + 5, y], [x + 2, y + 3.4], [x - 4, y + 2]]), '#fff6c8');
  // An angry brow with a point, which no other skull has.
  brush.fill(poly(up([[-4, -62], [16, -74], [48, -60], [44, -53], [20, -62], [2, -56]])), BONE, { shade: 0.2, size: 0.5 });
}

export interface HunterPose { hip: Point; lean: number; head: number; near: Point; far: Point; nearFoot: Point; farFoot: Point }
const USUAL = { torso: 46, sw: 44, hw: 30, arm: 52, leg: 46, limb: 12, foot: 14, hand: 7 };
/** A small hunter of air and fire. `near` and `far` are its hands. Points are in the drawing, not in its body. */
export function hunter(brush: Brush, p: HunterPose, { time, weapon, angry }: { time: number; weapon: () => void; angry: boolean }): void {
  const b = USUAL;
  const local = (x: number, y: number): Point => [p.hip[0] + x * Math.cos(p.lean) - y * Math.sin(p.lean), p.hip[1] + x * Math.sin(p.lean) + y * Math.cos(p.lean)];
  const sway: Sway = (k) => Math.sin(time * TAU + k) * 4;
  const arm = (side: number, hand: Point, bend: number) => reach(local(side * b.sw * 0.4, -b.torso * 0.84), hand, b.arm * 0.52, bend);
  const leg = (side: number, foot: Point) => reach(local(side * b.hw * 0.25, -2), foot, b.leg * 0.54, -1);
  const limbs = { near: arm(-1, p.near, 1), far: arm(1, p.far, -1) };
  const w = b.limb;
  const armOf = ({ from, joint, end }: Limb, far: boolean) => {
    brush.fill(tube([from, joint, end], [w * 1.25, w * 1.05, w * 0.85]), faded(far, AIR.dark), { size: 0.6 });
    brush.fill(tube([between(joint, end, 0.25), between(joint, end, 0.8)], [w * 1.4, w * 1.2]), faded(far, FIRE.main), { to: faded(far, FIRE.dark), axis: [...joint, ...end], size: 0.5 });
    brush.fill(disc(...end, b.hand * 1.05), faded(far, AIR.deep), { size: 0.5 });
  };
  const legOf = (side: number, foot: Point, far: boolean) => {
    const { from, joint, end } = leg(side, foot);
    brush.fill(tube([from, joint, end], [w * 1.55, w * 1.15, w * 0.85]), faded(far, '#4f4a63'), { size: 0.6 });
    for (const k of [0.45, 0.68]) brush.fill(tube([between(joint, end, k), between(joint, end, k + 0.08)], [w * 1.3, w * 1.2]), faded(far, k < 0.5 ? '#c99a63' : FIRE.main), { size: 0.3 });
    const f = b.foot;
    brush.at(end, clamp(Math.atan2(end[1] - joint[1], end[0] - joint[0]) - Math.PI / 2, -0.9, 0.9), () => { brush.fill(blob([[-f * 0.5, f * 0.35], [-f * 0.55, -f * 0.4], [f * 0.1, -f * 0.48], [f * 0.9, -f * 0.05], [f * 0.95, f * 0.35]]), faded(far, '#9a6240'), { size: 0.5 }); });
  };
  armOf(limbs.far, true);
  legOf(1, p.farFoot, true);
  legOf(-1, p.nearFoot, false);
  brush.at(p.hip, p.lean, () => {
    const { torso: h, sw, hw } = b;
    brush.fill(blob([[-hw * 0.5, 2], [-hw * 0.46, -h * 0.34], [-sw * 0.46, -h * 0.8], [-sw * 0.24, -h], [sw * 0.26, -h], [sw * 0.48, -h * 0.8], [hw * 0.5, -h * 0.34], [hw * 0.55, 2]], 7), AIR.mid, { to: AIR.deep, axis: [0, -h, 0, 0] });
    for (const [x, long, color] of [[-10, 30, AIR.main], [11, 28, AIR.mid], [0, 34, FIRE.main]] as const) brush.fill(blob([[x - 7, -4], [x + 7, -4], [x + 7 + sway(x) * 0.5, long * 0.6], [x + sway(x), long], [x - 7 + sway(x) * 0.5, long * 0.6]], 8), color, { to: mix(color, '#14324a', 0.5), axis: [0, 0, 0, long], size: 0.5 });
    brush.fill(tube([[-hw * 0.6, -5], [0, -1], [hw * 0.62, -5]], [10, 11, 10]), LEATHER, { size: 0.5 });
    for (let i = 0; i < 5; i++) { const q = i / 4 - 0.5; brush.feather([q * sw * 1.05, -h * 0.98 + Math.abs(q) * 12], [q * sw * 1.3 + sway(i) * 0.4, -h * 0.98 + 30 + Math.abs(q) * 12], 16, i % 2 ? AIR.main : AIR.light, AIR.dark); }
  });
  brush.at(local(2, -b.torso * 0.95), p.lean * 0.4 + p.head, () => {
    for (const [i, a, long] of [[0, -2.72, 64], [1, -2.98, 80], [2, -3.24, 62]] as const) brush.feather([-16, -46 + i * 12], [-16 + Math.cos(a) * long + sway(i), -46 + i * 12 + Math.sin(a) * long + sway(i + 1)], 16, i % 2 ? FIRE.main : AIR.light, i % 2 ? FIRE.dark : AIR.mid, i % 2 ? PLUME.hot : FIRE.main);
    brush.fill(blob([[-24, 6], [-36, -28], [-26, -56], [4, -66], [30, -50], [26, -30], [30, -8], [10, 7]], 7), AIR.main, { to: AIR.dark, axis: [8, -60, -22, 4], inside: () => { for (const q of [[[-10, -60], [-24, -34], [-18, 4]], [[-2, -56], [-15, -34], [-13, 2]]] as Point[][]) brush.stroke(curve(q), AIR.deep, 2.6, 0.5); } });
    brush.light(blob([[-16, -4], [-14, -30], [6, -40], [28, -34], [30, -12], [14, 4]], 7), DARK);
    brush.eyes([[2, -17, 10], [21, -17, -9]], angry ? 10 : 8.5, 1.1, FIRE.glow, FIRE.halo);
    brush.fill(blob([[-30, -36], [-20, -56], [6, -66], [32, -52], [52, -34], [50, -14], [40, -30], [24, -38], [4, -44], [-16, -36]], 7), BONE, { to: OLD_BONE, axis: [0, -60, 0, -30], size: 0.6, inside: () => { brush.light(poly([[34, -60], [36, -20], [70, -10], [70, -60]]), '#ffc94a', '#c8421c', [36, -46, 50, -16]); } });
  }, 1.1);
  brush.at(limbs.near.end, 0, weapon);
  armOf(limbs.near, false);
}

/** A long lance with a head of bone. */
export function lance(brush: Brush, turn: number, long: number): void {
  brush.at([0, 0], turn, () => {
    brush.fill(tube([[-long * 0.42, 0], [long * 0.5, 0]], [7, 9]), WOOD, { size: 0.5 });
    brush.fill(tube([[long * 0.34, 0], [long * 0.44, 0]], [12, 12]), FIRE.main, { size: 0.4 });
    brush.fill(blob([[long * 0.42, -4], [long * 0.52, -13], [long * 0.78, 0], [long * 0.52, 12], [long * 0.42, 4]], 9), BONE, { to: OLD_BONE, axis: [0, -10, 0, 12], size: 0.5 });
  });
}
/** The cloth of its tribe, which streams behind whoever wears it: round at the end for you, torn for the enemy. */
export function pennant(brush: Brush, at: Point, turn: number, long: number, tribe: Tribe, time: number): void {
  const [light, main, dark] = TRIBE[tribe];
  const w = (k: number) => Math.sin(time * TAU - k * 3) * 5 * k;
  const edge: Point[] = tribe === 0 ? [[-long, 6 + w(1)], [-long * 1.12, 15 + w(1)], [-long, 24 + w(1)]] : [[-long * 1.16, 4 + w(1)], [-long * 0.82, 11 + w(0.9)], [-long * 1.2, 18 + w(1)], [-long * 0.8, 23 + w(0.9)], [-long * 1.06, 31 + w(1)]];
  brush.at(at, turn, () => {
    const points: Point[] = [[2, 0], [-long * 0.5, 3 + w(0.5)], ...edge, [-long * 0.5, 24 + w(0.5)], [0, 18]];
    brush.fill(tribe === 0 ? blob(points, 8) : poly(points), main, { to: dark, axis: [0, 0, -long, 10], size: 0.5, inside: () => { brush.stroke([[0, 9], [-long * 0.5, 13 + w(0.5)], [-long * 1.1, 16 + w(1)]], light, 5); } });
  });
}
/** Three marks of claws. */
export function rake(brush: Brush, t: number, [x, y]: Point, size: number, turn = 0): void {
  if (t <= 0 || t >= 1) return;
  brush.at([x, y], turn, () => {
    for (const k of [-1, 0, 1]) {
      const path = curve([[-34, -52 + k * 4], [8 + k * 17, -14], [14 + k * 20, 48 - Math.abs(k) * 10]]).slice(Math.floor(span(t, 0.45, 1) * 9));
      if (path.length < 3) continue;
      const wide = (w: number) => path.map((_, i) => Math.max(0.4, w * Math.sin(((i + 0.5) / path.length) * Math.PI) * (1 - t * 0.5)));
      brush.light(tube(path, wide(15)), FIRE.glow[2]);
      brush.light(tube(path, wide(9)), FIRE.glow[1]);
      brush.light(tube(path, wide(4)), '#ffffff');
    }
  }, size);
}
