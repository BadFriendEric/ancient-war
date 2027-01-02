// The parts that every character shares: limbs, hands, hoods, skulls and hides.
import { clamp } from '../draw';
import { cast, curve, between, angle, at, blendOf, brushed, type Corner, css, form, type G, halo, last, luck, mix, muscle, nth, oval, plus, type Point, ribbon, shine, sprite, stroke, turned } from './paint';
import { furry, ink, light, M, type Material, part, tatters, turnedAway } from './kit';
import { type Build, type ChainPlan, chestAt, ease, type Grip, headAt, hipAt, type Joints, type Leg, type Limb } from './motion';
import type { Moment, Worn } from './record';
import type { Look } from '../levels';

/** How much the headwear grows with each level. The body keeps its size, so that fights stay easy to see. */
export const HEADWEAR: Record<Look, number> = { 1: 1, 2: 1.16, 3: 1.32 };

const DOWN = Math.PI / 2;
/** The skin of whoever is painted next. Gatherers set a brighter one, and put this back. */
export const flesh: { m: Material } = { m: M.SKIN };

// ---------- Limbs ----------

/** The toes stay flat on the ground while the heel lifts. */
export function foot(g: G, { end, roll }: Leg, { foot: f, ankle: h, thick = 1 }: Build, far: boolean): void {
  const put = ([x, y]: Point): Point => plus(end, turned([x, y], roll));
  const ball: Point = [f * 0.62, h];
  const tip = ([x, y]: Point): Point => put(plus(ball, turned([x - ball[0], y - ball[1]], roll > 0 ? -roll * 0.85 : 0)));
  part(g, form([
    put([-f * 0.28, -h * 0.75]), put([-f * 0.42, h * 0.45]), put([-f * 0.3, h]), put([f * 0.16, h * 0.9]), put([ball[0], h]),
    tip([f * 1.07, h]), tip([f * 1.18, h * 0.62]), tip([f * 0.66, h * 0.02]), put([f * 0.28, -h * 0.75]),
  ]), turnedAway(flesh.m, far), { drop: 2, size: 0.6 * thick });
}

export type Rows = readonly (readonly [number, number, number])[];
export const thicker = (rows: Rows, k: number): Rows => rows.map(([at, a, b]) => [at, a * k, b * k]);

export interface Wrap { from: number; turns: number; materials: readonly Material[] }
export function leg(g: G, l: Leg, b: Build, far: boolean, name: string, wrap: Wrap): void {
  const { from, joint, end } = l;
  const { thick = 1 } = b;
  foot(g, l, b, far);
  part(g, muscle(joint, end, thicker([[-0.06, 7, 7.6], [0.2, 10.6, 6.6], [0.46, 8.8, 5.8], [0.8, 5.2, 5], [1.04, 5.4, 5.6]], thick)), turnedAway(flesh.m, far), { drop: 0, size: 0.8 });
  for (let i = 0; i < wrap.turns; i++) {
    at(g, between(joint, end, wrap.from + (i * (0.98 - wrap.from)) / wrap.turns), angle(joint, end), () => { sprite(g, `${name}-wrap-${i}-${far}`, [-8, -14, 8, 14], (s) => {
      part(s, ribbon([[-1.4, -9.4 + i * 0.5], [1, 0], [-1, 9 - i * 0.5]], [5.4, 5.8, 5.4]), turnedAway(wrap.materials[i % wrap.materials.length] ?? M.ROPE, far), { drop: 1.5, size: 0.24, grain: 0.3 });
    }); }, 1, thick);
  }
  part(g, muscle(from, joint, thicker([[-0.08, 10.6, 12], [0.25, 12.6, 12], [0.6, 10, 10.4], [0.95, 7.6, 8.4], [1.08, 5.6, 6.6]], thick)), turnedAway(flesh.m, far), { drop: 3, size: 0.9, turn: 1.4 });
  rings(g, from, joint, [0.5, 0.64], 10 * thick, far);
}

/** Rings of ochre that were put on with a finger. */
function rings(g: G, a: Point, b: Point, places: readonly number[], wide: number, far: boolean): void {
  for (const k of places) at(g, between(a, b, k), angle(a, b), () => { brushed(g, [[-1, -wide], [1.5, 0], [-1, wide]], ink(far ? '#8a4630' : '#ffb04a', 0.85), 2.5, 0.3); });
}

export function arm(g: G, { from, joint, end }: Limb, far: boolean, name: string, guard: (s: G) => void, thick = 1): void {
  const skin = turnedAway(flesh.m, far);
  const drop = far ? 0 : 4;
  part(g, muscle(joint, end, thicker([[-0.05, 6, 6.2], [0.25, 8.2, 7], [0.6, 6.2, 5.8], [1, 4.6, 4.6]], thick)), skin, { drop, size: 0.7 });
  at(g, joint, angle(joint, end), () => { sprite(g, `${name}-guard-${far}`, [0, -20, 50, 20], guard); }, 1, thick);
  part(g, muscle(from, joint, thicker([[-0.16, 7, 8], [0.12, 10, 9.4], [0.45, 8.6, 8], [0.8, 6.2, 6.6], [1.1, 4.8, 5.2]], thick)), skin, { drop, size: 0.8 });
  rings(g, from, joint, [0.42, 0.54], 9 * thick, far);
}

/** Fingers around a shaft that runs along x. */
export function fist(g: G, { at: place, turn }: Grip, far: boolean, thick = 1): void {
  at(g, place, turn, () => { sprite(g, `fist-${css(light.color)}-${css(flesh.m.base)}-${far}`, [-14, -14, 14, 14], (s) => {
    const [r, skin] = [8.4, turnedAway(flesh.m, far)];
    part(s, form([[-r, -r * 0.5], [-r * 0.5, -r], [r * 0.5, -r], [r, -r * 0.5], [r * 0.95, r * 0.4], [-r * 0.95, r * 0.4]]), skin, { drop: 0, size: 0.5 });
    [-0.78, -0.26, 0.26, 0.78].forEach((k, i) => {
      const [x, w, low] = [k * r, r * 0.29, 3.4 + r * (i === 0 || i === 3 ? 0.41 : 0.55)];
      part(s, form([[x - w, -r * 0.62], [x + w, -r * 0.66], [x + w * 1.05, low * 0.4], [x + w * 0.8, low], [x - w * 0.8, low], [x - w * 1.05, low * 0.4]]), skin, { drop: 1.4, size: 0.28 });
    });
    if (flesh.m === M.SKIN) part(s, ribbon([[-r, -5], [0, -7], [r, -5]], [4, 4.4, 4]), turnedAway(M.ROPE, far), { drop: 1, size: 0.24 });
  }); }, thick);
}

// ---------- The body ----------

export function torso(g: G, j: Joints, name: string, dress: (s: G) => void): void {
  at(g, j.hip, j.hipLean + j.lean * 0.25, () => { sprite(g, `${name}-torso`, [-46, -84, 46, 34], (s) => {
    part(s, form([[-20, -54], [0, -62], [20, -54], [20, -34], [13.6, -15], [16, 6], [0, 11], [-16, 6], [-13.6, -15], [-20, -34]]), flesh.m, {
      drop: 0, size: 1.2, turn: 1.5, paint: () => {
        brushed(s, [[-15, -37], [-2, -32], [3, -33], [17, -38]], ink(flesh.m.deep, 0.75), 3); brushed(s, [[3, -52], [2.4, -32], [2, -6]], ink(flesh.m.deep, 0.6), 2.4);
        for (const y of [-25, -17]) brushed(s, [[-8, y], [2, y + 2], [12, y - 1]], ink(flesh.m.deep, 0.5), 2);
      },
    });
    dress(s);
  }); }, 0.84 + clamp(j.yaw) * 0.16, 1);
}

/** Rows of a rope belt. */
export function belt(s: G, rows: readonly (readonly [number, Material])[]): void {
  for (const [y, m] of rows) part(s, ribbon([[-17.5, y - 1], [0, y + 2.6], [17.5, y - 1]], [5.4, 6.2, 5.4]), m, { drop: 2, size: 0.3, paint: () => { for (let i = -8; i < 9; i++) stroke(s, [[i * 2.4 - 2, y + 6], [i * 2.4 + 2, y - 4]], ink(m.deep, 0.5), 0.9); } });
}

export function tooth(s: G, place: Point, turn: number, long: number, wide = 3.6): void {
  at(s, place, turn, () => { part(s, form([[-wide, -1, true], [wide, -1, true], [wide * 0.5, long * 0.5], [0, long, true], [-wide * 0.5, long * 0.5]]), M.BONE, { drop: 2, size: 0.28, grain: 0.2 }); });
}

// ---------- The head, in a space where the face is around 7, -25 ----------

export interface Face {
  /** The skull that is worn over the hood. */
  skull: readonly Corner[];
  /** x, y, half the width, length, and how far it bends back. */
  teeth: readonly (readonly [number, number, number, number, number?])[];
  seams: readonly (readonly [readonly Point[], number])[];
  paint: readonly (readonly [readonly Point[], string, number])[];
  nose: readonly Corner[];
}

/** The hood, the darkness inside it, and fur around it. */
export function hood(s: G, m: Material, ruff: Material): void {
  part(s, form([[-22, 5], [-34, -13], [-36, -40], [-25, -64], [-3, -73], [20, -66], [31, -44], [30, -20], [19, -2], [4, 7]]), m, {
    drop: 0, size: 1.5, turn: 2, paint: () => {
      const folds: [Point[], number, number][] = [[[[-4, -74], [-19, -50], [-21, -20], [-11, 6]], 8, 0.5], [[[-20, -66], [-31, -40], [-30, -14]], 6, 0.4]];
      for (const [p, w, a] of folds) { brushed(s, p, ink(m.deep, a), w, 0.8); brushed(s, p.map(([x, y]): Point => [x + 5, y]), ink(m.hi, a * 0.9), w * 0.35, 0.8); }
    },
  });
  s.fillStyle = blendOf(s, [10, -46, 10, 0], ['#040108', '#0d0410', '#1c0a18']);
  s.fill(form([[-7, -44], [8, -48], [27, -42], [30, -24], [20, -6], [4, -2], [-9, -12], [-13, -28]]).path);
  furry(s, curve([[-7, -44], [-13, -28], [-9, -12], [4, -2], [20, -5], [30, -22]], 12), ([x, y]) => Math.atan2(y + 24, x - 10) + 0.3, ruff, { long: 5, wide: 2.6, rows: 3 });
}

export function skull(s: G, { skull: outline, teeth, seams, paint, nose }: Face): void {
  for (const [x, y, w, l, bow = 2] of teeth) part(s, form([[x - w, y - 4], [x + w, y - 4], [x + w * 0.62 - bow * 0.3, y + l * 0.5], [x - bow, y + l, true], [x - w * 0.8, y + l * 0.5]]), M.BONE, { drop: 2, size: Math.min(0.5, 0.18 + w * 0.05), grain: 0.2 });
  const shape = form(outline);
  const end = shape.box[2];
  part(s, shape, M.BONE, {
    size: 1.1, drop: 6, grain: 0.85, turn: -0.3, paint: () => {
      brushed(s, [[-18, -38], [6, -39], [30, -36], [end - 22, -37], [end - 6, -40]], ink('#9a6a4b', 0.6), 9, 0.6);
      brushed(s, [[12, -73], [32, -66], [48, -58], [end - 14, -50]], ink('#fffdf0', 0.9), 5, 0.7);
      brushed(s, [[-15, -56], [-8, -48], [-8, -39]], ink('#a8774f', 0.5), 7, 0.6);
      for (const [p, w] of seams) { stroke(s, p, ink('#5e3326', 0.8), w); stroke(s, p.map(([x, y]): Point => [x + 1, y + 0.8]), ink('#fffbe6', 0.8), 0.7); }
      for (let i = 0; i < 26; i++) { s.fillStyle = ink('#7c4c36', 0.14 + luck(i) * 0.2); s.fill(oval(-18 + luck(i * 3 + 2) * 88, -72 + luck(i * 3 + 1) * 40, 0.5 + luck(i * 7) * 1.1).path); }
      // Shadow in strokes of ink.
      for (let i = 0; i < 13; i++) brushed(s, [[-13 + i * 5.8, -37], [-10 + i * 5.8, -42], [-6 + i * 5.8, -46 - luck(i) * 5]], css('#2a1a2c', 0.5), 1.2);
      for (const [p, c, w] of paint) brushed(s, p, ink(c, 0.92), w, 0.3);
    },
  });
  const socket = form([[9, -52], [16, -60], [28, -57], [33, -49], [26, -42], [13, -43]]);
  cast(s, socket, 0, 0, 5, 'rgba(70,20,20,0.9)');
  s.fillStyle = blendOf(s, [10, -58, 30, -42], ['#05020c', '#12060e', '#4a1620']); s.fill(socket.path);
  part(s, form([[4, -57], [15, -67], [30, -62], [39, -51], [36, -48], [28, -56], [16, -59], [8, -52]]), M.BONE, { drop: 3, size: 0.45 });
  s.fillStyle = '#1c0812'; s.fill(form(nose).path);
}

/** Colours from the edge to the middle, the light in the skull, and eyes as x, y, half the width and tilt. */
export interface Glow { glow: string; hot: string; core: string; sockets: readonly Point[]; eyes: readonly (readonly [number, number, number, number])[] }
export const EMBERS: Glow = { glow: '#ff6a14', hot: '#ff9a24', core: '#fff6cf', sockets: [[22, -50]], eyes: [[1, -22, 8.4, 0.3], [19, -22, 7.4, -0.26]] };

/** Two eyes in the dark, and a light in the skull. */
/** Only the light in the skull, for one that nobody wears. */
export const hollow = (glow: Glow): Glow => ({ ...glow, eyes: [] });
export function eyes(g: G, { action, phase }: Pick<Moment, 'action' | 'phase'>, { glow, hot, core, sockets, eyes: places }: Glow = EMBERS): void {
  const angry = action === 'attack' ? ease((phase - 0.08) / 0.2) * (1 - ease((phase - 0.7) / 0.2)) : 0;
  for (const [x, y] of sockets) { halo(g, x, y, 15, glow, 0.8); shine(g, oval(x, y, 2.8), core, glow, 7); }
  for (const [x, y, w, tilt] of places) at(g, [x, y], tilt, () => {
    halo(g, 0, 0, 19 + angry * 6, glow, 0.65 + angry * 0.25);
    const h = 4.8 - angry * 1.4;
    shine(g, form([[-w, -h * 0.6, true], [w * 0.2, -h * 0.5], [w, h * 0.2, true], [w * 0.2, h], [-w * 0.6, h * 0.7]]), hot, glow, 5);
    g.fillStyle = core; g.fill(form([[-w * 0.6, -h * 0.3, true], [w * 0.2, -h * 0.25], [w * 0.66, h * 0.16, true], [0, h * 0.6]]).path);
  });
}

/** An ear in the space of the head: hide outside, and lighter skin inside. `lag` is how far its tip stays behind. */
export function ear(g: G, name: string, root: Point, tip: Point, wide: number, bend: number, m: Material, lining: Material, lag: Point): void {
  const long = Math.hypot(tip[0] - root[0], tip[1] - root[1]);
  const end = plus(tip, lag);
  at(g, root, angle(root, end), () => { sprite(g, name, [-12, -wide * 1.5, long + 8, wide * 1.5], (s) => {
    part(s, form([[-4, -wide * 0.7], [long * 0.3, -wide * 1.05 + bend * 0.5], [long * 0.72, -wide * 0.62 + bend], [long, bend * 1.3, true], [long * 0.7, wide * 0.55 + bend * 0.6], [long * 0.3, wide * 0.9], [-4, wide * 0.7]]), m, { drop: 3, size: 0.7 });
    part(s, form([[3, -wide * 0.25], [long * 0.34, -wide * 0.5 + bend * 0.5], [long * 0.86, bend * 1.1, true], [long * 0.6, wide * 0.36 + bend * 0.6], [long * 0.25, wide * 0.62]]), lining, { drop: 2, size: 0.5 });
  }); }, Math.hypot(end[0] - root[0], end[1] - root[1]) / long, 1);
}

/** How far the chain `crest` stays behind the head, in the space of the head. Hair and ears follow it. */
export const crestOf = (size: number): ChainPlan => ({ count: 4, long: 60, stiff: 260, drag: 11, weight: 0, wind: 0.4, bend: 0.14, at: (j) => headAt(j, size, -14, -50), turn: (j) => -2.4 + j.head });
export function lagOf({ lines, joints: { head } }: Worn, size: number): Point {
  const line = lines['crest'] ?? [[0, 0]];
  const aim = plus(nth(line, 0), turned([60, 0], -2.4 + head));
  const [x, y] = turned([last(line)[0] - aim[0], last(line)[1] - aim[1]], -head);
  return [x / size, y / size];
}

// ---------- Cloth and hide ----------

export type Across = (q: number, n: number) => Point;
export interface HideLook { m: Material; /** Points of the hem after each line, as corners. */ dip: (k: number, across: Across, end: number) => Corner[]; paint: (across: Across, end: number) => void }
/** Hide that hangs between several lines, from one shoulder to the other. */
export function hide(g: G, { lines, joints }: Moment, names: readonly string[], { m, dip, paint }: HideLook): void {
  const hung = names.map((name) => lines[name] ?? [[0, 0] as Point]);
  const end = nth(hung, 0).length - 1;
  const across: Across = (q, n) => { const k = Math.min(hung.length - 2, Math.floor(q)); return between(nth(nth(hung, k), n), nth(nth(hung, k + 1), n), q - k); };
  tatters(g, across, hung.length - 1, end, m);
  const [first, final] = [nth(hung, 0), last(hung)];
  const top = chestAt(joints, -2, -5);
  const hem = hung.flatMap((line, k): Corner[] => [[...last(line), true], ...(k === hung.length - 1 ? [] : dip(k, across, end))]);
  part(g, form([top, nth(first, 1), nth(first, 3), nth(first, end - 2), ...hem, nth(final, end - 2), nth(final, 3), nth(final, 1), chestAt(joints, -25, 3)]), m, { drop: 0, size: 1.4, origin: top, turn: 1.9, grain: 0.7, paint: () => { paint(across, end); } });
}

/** A hanging strip of cloth, with woven bands. */
export function strip(g: G, line: readonly Point[], m: Material, width: number, bands: readonly (readonly [number, string])[] = []): void {
  part(g, ribbon(line, line.map((_, i) => width * (1 + 0.1 * i - (i === line.length - 1 ? 0.35 : 0)))), m, {
    drop: 4, size: 0.7, origin: nth(line, 0), turn: 1.5, paint: () => {
      for (const [n, color] of bands) {
        const [a, b] = [nth(line, Math.floor(n)), nth(line, Math.floor(n) + 1)];
        at(g, between(a, b, n % 1), angle(a, b), () => { stroke(g, Array.from({ length: 7 }, (_, q): Point => [q % 2 === 1 ? 1.8 : -1.8, -width * 0.7 + (q * width * 1.4) / 6]), ink(color), 1.9, false); });
      }
    },
  });
}
/** What holds such a strip at the belt. */
export const skirt = (x: number, turn: number, long: number): ChainPlan => ({ count: 6, long, stiff: 90, drag: 8, weight: 1100, wind: 0.6, bend: 0.28, at: (j) => hipAt(j, x, 0), turn: (j) => DOWN + turn + j.hipLean });
/** One line of a cloak. */
export const capeLine = (root: Point, turn: number, long: number, k: number): ChainPlan => ({ count: 8, long, stiff: 70, drag: 6, weight: 820, wind: 1 + k * 0.2, curl: 0.03, bend: 0.3, at: (j) => chestAt(j, ...root), turn: (j) => DOWN + turn + j.lean * 0.5 });
export { mix };
