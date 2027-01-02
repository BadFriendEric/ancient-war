// The Ember Dancer: the hide and skull of a great hound, and two torches that come down one after the other.
import { clamp } from '../draw';
import { arm, belt, capeLine, crestOf, ear, EMBERS, eyes, type Face, fist, flesh, hide, hollow, hood, lagOf, leg, skirt, skull, strip, tooth, torso } from './body';
import { burning, burst, licks, wheel } from './fire';
import { cracks, LAMPS } from './home';
import { FIRE, furry, ink, lashing, light, M, type Material, part, turnedAway } from './kit';
import type { Look } from '../levels';
import { type Build, chestAt, gripAt, headAt, type Grip, hipAt, type Joints, type Limb, type Pose, posed, step, STRIDE, type Tracks } from './motion';
import { angle, at, between, brushed, css, curve, form, type G, halo, last, luck, mix, nth, oval, plus, type Point, ribbon, sprite, stroke, TAU } from './paint';
import { type Character, type FirePlan, type Moment, type Worn } from './record';
import { onStage } from './stage';
import { STRIKE } from '../poses';

const BUILD: Build = { leg: 92, foot: 20, ankle: 9, torso: 57, shoulders: 46, hips: 31, arm: 81, neck: 5, head: 1.06 };
export const DANCER_STRIDE = STRIDE * BUILD.leg;

const REST: Pose = {
  hipX: 0, hipY: 0.9, lean: 0.14, yaw: 0.78, head: 0, nearX: -0.84, nearY: 0.2, nearTurn: -1.95, farX: 0.94, farY: 0.2, farTurn: -0.85,
  nearFoot: -0.44, nearLift: 0, nearRoll: 0.08, farFoot: 0.4, farLift: 0, farRoll: 0,
};

/** Weight goes back, the front foot flies forward, and everything follows it. The blow lands at 0.46. */
const ATTACK: Tracks = {
  hipX: [[0, 0], [0.12, -0.04], [0.32, -0.16], [0.4, -0.06], [0.47, 0.32], [0.56, 0.42], [0.68, 0.36], [0.9, 0.03], [1, 0]],
  hipY: [[0, 0.9], [0.3, 0.84], [0.4, 0.93], [0.48, 0.74], [0.57, 0.7], [0.7, 0.76], [0.9, 0.9], [1, 0.9]],
  lean: [[0, 0.14], [0.32, -0.14], [0.39, -0.1], [0.48, 0.42], [0.58, 0.54], [0.7, 0.4], [0.9, 0.14], [1, 0.14]],
  yaw: [[0, 0.78], [0.32, 1.15], [0.39, 1.1], [0.47, 0], [0.56, -0.3], [0.68, 0.1], [0.9, 0.78], [1, 0.78]],
  head: [[0, 0], [0.32, 0.1], [0.44, 0.06], [0.56, -0.12], [0.72, -0.06], [1, 0]],
  nearX: [[0, -0.84], [0.2, -0.8], [0.33, -0.52], [0.4, -0.16], [0.465, 0.78], [0.52, 0.84], [0.62, 0.5], [0.76, -0.1], [1, -0.84]],
  nearY: [[0, 0.2], [0.2, -0.2], [0.33, -0.72], [0.4, -0.86], [0.465, -0.02], [0.52, 0.42], [0.62, 0.72], [0.76, 0.68], [1, 0.2]],
  nearTurn: [[0, -1.95], [0.2, -2.5], [0.33, -2.65], [0.4, -2], [0.465, 0.1], [0.52, 0.8], [0.62, 1.5], [0.8, 1.2], [1, -1.95]],
  farX: [[0, 0.94], [0.2, 0.62], [0.36, 0.2], [0.46, 0.35], [0.54, 0.9], [0.6, 0.92], [0.72, 0.7], [0.9, 0.86], [1, 0.94]],
  farY: [[0, 0.2], [0.2, -0.4], [0.36, -0.86], [0.46, -0.8], [0.54, 0.1], [0.6, 0.36], [0.72, 0.5], [0.9, 0.24], [1, 0.2]],
  farTurn: [[0, -0.85], [0.2, -1.5], [0.36, -2.3], [0.46, -1.8], [0.54, 0.2], [0.6, 0.75], [0.72, 0.8], [0.9, -0.7], [1, -0.85]],
  nearFoot: [[0, -0.44], [0.44, -0.44], [0.54, -0.34], [0.74, -0.34], [0.88, -0.44], [1, -0.44]],
  nearRoll: [[0, 0.08], [0.3, 0], [0.42, 0.2], [0.48, 0.7], [0.56, 0.85], [0.68, 0.6], [0.88, 0.08], [1, 0.08]],
  farFoot: [[0, 0.4], [0.32, 0.4], [0.455, 0.98], [0.7, 0.98], [0.88, 0.4], [1, 0.4]],
  farLift: [[0, 0], [0.31, 0], [0.39, 0.17], [0.455, 0], [0.69, 0], [0.79, 0.12], [0.88, 0], [1, 0]],
  farRoll: [[0, 0], [0.3, 0], [0.35, 0.3], [0.44, -0.28], [0.47, 0], [0.67, 0], [0.74, 0.25], [0.85, -0.12], [0.89, 0], [1, 0]],
};

function poseAt(action: string, phase: number): Pose {
  const a = phase * TAU;
  if (action === 'attack') return posed(REST, ATTACK, phase);
  if (action === 'walk') {
    const [near, far] = [step((phase + 0.5) % 1), step(phase)];
    const s = Math.cos(a - 0.5);
    const bounce = Math.cos(a * 2);
    return {
      ...REST, hipX: 0.03 + 0.015 * Math.sin(a * 2), hipY: 0.855 + 0.036 * Math.cos(2 * (a - 0.3 * TAU)), lean: 0.24 + 0.025 * Math.cos(a * 2 - 0.4), yaw: 0.66 + 0.26 * s, head: 0.02 + 0.03 * Math.cos(a * 2 - 1.4),
      nearX: -0.76 - 0.1 * s, nearY: 0.3 + 0.05 * bounce, nearTurn: -2.25 - 0.14 * s, farX: 0.84 - 0.12 * s, farY: 0.24 + 0.04 * bounce, farTurn: -0.85 - 0.14 * s,
      nearFoot: near.x - 0.02, nearLift: near.lift, nearRoll: near.roll, farFoot: far.x - 0.02, farLift: far.lift, farRoll: far.roll,
    };
  }
  if (action === 'cheer') {
    // Both torches go up, again and again.
    const pump = Math.sin(phase * Math.PI) ** 2;
    return { ...REST, lean: -0.08, hipY: 0.88 + 0.07 * pump, head: -0.14 - 0.06 * pump, nearX: -0.5, nearY: -0.25 - 0.3 * pump, nearTurn: -1.95 + 0.25 * pump, farX: 0.66, farY: -0.2 - 0.3 * pump, farTurn: -1.15 - 0.2 * pump };
  }
  // Sways from hip to hip to a drum that only it can hear.
  const [sway, beat] = [Math.sin(a), Math.sin(a * 2)];
  return {
    ...REST, hipX: 0.06 * sway, hipY: REST.hipY - 0.018 - 0.022 * beat, lean: REST.lean - 0.05 * Math.sin(a - 0.5), yaw: REST.yaw + 0.12 * Math.sin(a - 0.4), head: 0.05 * Math.sin(a - 1.1) + 0.02 * Math.sin(a * 2 - 1),
    nearX: REST.nearX + 0.05 * Math.sin(a - 0.7), nearY: REST.nearY + 0.05 * Math.sin(a * 2 - 0.9), farX: REST.farX + 0.04 * Math.sin(a - 1), farY: REST.farY + 0.06 * Math.sin(a * 2 - 1.6), nearRoll: REST.nearRoll + 0.08 + 0.08 * sway,
  };
}

const FACE: Face = {
  skull: [[-18, -42], [-16, -60], [-2, -73], [18, -74], [34, -66], [48, -58], [66, -54], [79, -47], [79, -37], [66, -31], [48, -32], [32, -29], [18, -32], [0, -35]],
  teeth: [[24, -33, 3, 9], [32, -32, 3.4, 12], [41, -32, 3, 9], [50, -33, 3, 10], [67, -34, 4.6, 24, 4]],
  seams: [[[[0, -73], [3, -67], [-1, -62], [3, -57]], 1.2], [[[3, -62], [-5, -60], [-12, -62]], 0.9], [[[46, -60], [49, -54], [46, -49], [50, -44]], 1.1]],
  paint: [[[[38, -66], [42, -57], [39, -48], [43, -38]], '#e0361c', 4.4], [[[46, -60], [50, -53], [48, -46], [51, -38]], '#ffa62c', 2.8]],
  nose: [[68, -49], [76, -46], [75, -41], [69, -43]],
};
/** What it is made of at each level. At level 3 the pelt is burnt, and so is its skin. */
interface Skin { name: string; pelt: Material; lining: Material; skin: Material; torch: number }
const CHAR: Material = { hi: '#a8584a', base: '#4a2028', low: '#2a111c', deep: '#0c050c' };
const SKINS: Record<Look, Skin> = {
  1: { name: 'dancer', pelt: M.HIDE, lining: M.LINING, skin: M.SKIN, torch: 1 },
  2: { name: 'dancer2', pelt: M.HIDE, lining: M.LINING, skin: M.SKIN, torch: 1.1 },
  3: { name: 'dancer3', pelt: CHAR, lining: M.COAL, skin: CHAR, torch: 1.16 },
};
const RUFF = { ...M.LINING, hi: '#b8452c' };

function guard(far: boolean) {
  return (s: G): void => {
    part(s, form([[9, -9], [20, -9.6], [32, -7], [32, 6.6], [20, 8.2], [9, 8.2]]), turnedAway(M.LEATHER, far), { drop: 2, size: 0.5, paint: () => { for (const x of [13, 20.5, 28]) { stroke(s, [[x, -12], [x + 1.6, 0], [x, 12]], ink(M.LEATHER.deep), 4.2); stroke(s, [[x - 0.4, -12], [x + 1.2, 0], [x - 0.4, 12]], ink(far ? M.ROPE.low : M.ROPE.hi), 2.4); } } });
  };
}

function torch(g: G, { at: place, turn }: Grip, far: boolean, size: number): void {
  at(g, place, turn, () => { sprite(g, `dancer-torch-${far}`, [-30, -18, 66, 18], (s) => {
    part(s, ribbon([[-20, 0], [0, -0.6], [34, 0.3], [46, 0]], [5.4, 6.4, 7.4, 9]), turnedAway(M.WOOD, far), { drop: 0, size: 0.35, turn: 0, grain: 1 });
    lashing(s, 14, 16, 4.6, turnedAway(M.LEAF, far));
    tooth(s, [-20, 0], Math.PI / 2, 8, 3.4);
    // A nest of fibre, soaked in oil. It glows between the cords.
    part(s, form([[30, -5], [38, -11], [51, -10.6], [59, 0], [51, 10.6], [38, 11], [30, 5]]), turnedAway(M.COAL, far), { drop: 2, size: 0.6, paint: () => { halo(s, 52, 0, 17, '#ff6a14', 0.95); for (let i = 0; i < 9; i++) brushed(s, [[33 + luck(i) * 8, -9 + i * 2.2], [43, -7 + i * 1.8], [56, -4 + i]], css(i % 2 === 1 ? '#ffb43c' : '#ff5a14', 0.9), 1.6); } });
    for (const x of [35, 41, 47]) part(s, ribbon([[x - 1.4, -10.6], [x + 1.6, 0], [x - 1.4, 10.6]], [2.6, 3, 2.6]), turnedAway(M.ROPE, far), { drop: 1.4, size: 0.2, grain: 0 });
  }); }, size);
}

function back(g: G, now: Moment, pelt: Material): void {
  const tail = now.lines['tail'] ?? [];
  part(g, ribbon(tail, [7, 11, 17, 22, 23, 18, 10, 0.5]), pelt, { drop: 0, size: 0.9, origin: nth(tail, 0), turn: 2.4, paint: () => {
    brushed(g, tail.slice(4), ink('#3a1018'), 26, 0.6);
    for (let i = 1; i < 7; i++) for (const k of [-9, 0, 9]) { const [a, b] = [nth(tail, i), nth(tail, i + 1)]; brushed(g, [[a[0], a[1] + k * 0.5], between([a[0], a[1] + k], [b[0], b[1] + k], 0.6), [b[0] - 3, b[1] + k * 0.6]], ink(k < 0 ? pelt.hi : pelt.low, 0.85), 3.6); }
  } });
  const along = angle(nth(tail, 3), nth(tail, 6));
  furry(g, curve(tail, 5).slice(8, -2), (_, i) => along + (i % 2 === 1 ? 0.75 : -0.75), pelt, { long: 11, wide: 3.4 });
  hide(g, now, ['cloak0', 'cloak1', 'cloak2', 'cloak3'], {
    m: pelt,
    dip: (k, across, n) => [[...between(across(k + 0.3, n), across(k + 0.3, n - 2), 0.45), true], [...across(k + 0.5, n), true], [...between(across(k + 0.72, n), across(k + 0.72, n - 2), 0.55), true]],
    paint: (across, n) => {
      for (const q of [0.5, 1.5, 2.5]) { const fold = Array.from({ length: n }, (_, i) => across(q, i + 1)); brushed(g, fold, ink(pelt.deep, 0.6), 12, 0.8); brushed(g, fold.map(([x, y]): Point => [x + 5, y - 1]), ink(pelt.hi, 0.55), 4.4, 0.8); }
      // Tufts that lie over each other, from the hem up.
      for (let row = n - 1; row >= 1; row--) for (let i = 0; i < 11; i++) {
        const q = ((i + (row % 2) * 0.5 + luck(5 + row * 9 + i) * 0.5) / 11) * 3;
        if (q > 3) continue;
        const [a, b] = [across(q, row), across(q, row + 1)];
        const [dx, dy] = [b[0] - a[0], b[1] - a[1]];
        brushed(g, [a, [a[0] + dx * 0.6 + 1.5, a[1] + dy * 0.6], [a[0] + dx * 1.15 - 2, a[1] + dy * 1.15]], ink(mix(pelt.low, pelt.hi, clamp(luck(5 + row * 13 + i * 3) * 0.9 + 0.12 - row * 0.03)), 0.85), 4.6, 0.8);
      }
    },
  });
}

/** The paws of the beast are knotted over the chest. */
const dress = (pelt: Material) => (s: G): void => {
  const paws: [Point, Point, Point][] = [[[-22, -56], [-12, -46], [0, -37]], [[22, -56], [14, -46], [3, -37]]];
  for (const p of paws) part(s, ribbon(p, [13, 11.7, 9.7]), pelt, { drop: 4, size: 0.5, paint: () => { for (let i = 0; i < 9; i++) brushed(s, [between(p[0], p[2], i / 9), between(p[0], p[2], i / 9 + 0.18)].map(([x, y]): Point => [x + luck(i) * 8 - 4, y + luck(i * 3) * 8 - 4]), ink(pelt.hi, 0.7), 2.4); } });
  for (const [x, r] of [[-5, 0.35], [7, -0.3]] as const) at(s, [x, -33], r, () => { part(s, form([[-5, -6], [5, -6], [6, 5], [0, 9], [-6, 5]]), pelt, { drop: 3, size: 0.4 }); for (const c of [-4, 0, 4]) tooth(s, [c, 6], 0, 7, 1.7); });
  part(s, oval(1, -38, 5.4, 5), M.ROPE, { drop: 3, size: 0.35 });
  belt(s, [[-7, M.ROPE], [-1.4, M.LEAF], [4.2, M.ROPE]]);
};

/** A mane of coarse hair whose ends have caught fire. */
function mane(g: G, now: Worn, lag: Point, { pelt, lining, name }: Skin): void {
  for (let row = 0; row < 2; row++) for (let i = 0; i < 8; i++) {
    const a = -2.95 + i * 0.2 + row * 0.08;
    const r = (38 - row * 9) * (0.85 + luck(i + row * 9) * 0.34) + 8;
    const root: Point = [-16 + i * 1.6, -38 - i * 3];
    const tip = plus(root, [Math.cos(a) * r + lag[0], Math.sin(a) * r + lag[1] + now.wave(0.5, i) * 1.6]);
    at(g, root, angle(root, tip), () => { sprite(g, `${name}-lock-${row}-${i}`, [-12, -20, r + 14, 18], (s) => {
      part(s, ribbon([[0, 0], [r * 0.5, -4.5], [r, 0]], [17, 12, 0.5]), row === 1 ? pelt : lining, { drop: 0, size: 0.5 });
      halo(s, r * 0.9, -1, 11, FIRE.glow, 0.6); brushed(s, [[r * 0.67, -3.6], [r * 0.85, -2], [r, 0]], css('#ffb03c', 0.95), 3.2, 0.7);
    }); }, Math.hypot(tip[0] - root[0], tip[1] - root[1]) / r, 1);
  }
}

/** `empty` is the headwear alone, as it hangs over the door of the lodge. */
export function dancerHead(g: G, now: Worn, empty = false, level: Look = 1): void {
  const skin = SKINS[level]; const { pelt, lining, name } = skin;
  const lag = lagOf(now, BUILD.head);
  const some = (k: number): Point => [lag[0] * k, lag[1] * k];
  at(g, now.joints.neck, now.joints.head, () => {
    mane(g, now, lag, skin);
    ear(g, `${name}-ear-far`, [9, -66], [19, -112], 11, -3, turnedAway(pelt, true), turnedAway(level === 3 ? M.TIP : lining, true), some(0.4));
    if (!empty) sprite(g, `${name}-hood`, [-60, -100, 60, 34], (s) => { hood(s, pelt, RUFF); if (level === 3) cracks(s, [[[-27, -6], [-24, -24], [-30, -38], [-22, -54]], [[-24, -24], [-17, -30]]], LAMPS.fire, 1.8); });
    ear(g, `${name}-ear`, [-7, -64], [-13, -118], 13, -4, pelt, level === 3 ? M.TIP : lining, some(0.5));
    sprite(g, `${name}-skull`, [-40, -100, 110, 20], (s) => {
      skull(s, FACE);
      // At higher levels, fire shines through the bone.
      if (level > 1) cracks(s, [[[4, -72], [9, -65], [5, -60], [12, -55]], [[9, -65], [17, -68]], [[40, -60], [46, -54], [43, -48], [52, -43]], [[46, -54], [56, -53]]], LAMPS.fire, 1.6);
    });
    eyes(g, now, empty ? hollow(EMBERS) : EMBERS);
  }, BUILD.head);
}

const fire = (grip: 'nearGrip' | 'farGrip', seed: number, size: number): FirePlan => ({ at: (j) => gripAt(j[grip], 47 * size), root: (j) => gripAt(j[grip], 12), size: size ** 2, seed });
type Lick = readonly [root: Point, turn: number, long: number, wide: number];

/** Where its pelt burns: along the hem of the cloak, and at the end of its tail. */
function burningPelt({ lines }: Moment, level: Look): Lick[] {
  const k = level === 2 ? 0.9 : 1.12;
  const hung = ['cloak0', 'cloak1', 'cloak2', 'cloak3'].map((name) => lines[name] ?? [[0, 0] as Point]);
  const hem = Array.from({ length: 7 }, (_, i): Lick => {
    const q = i / 2; const n = Math.min(2, Math.floor(q)); const [a, b] = [nth(hung, n), nth(hung, n + 1)];
    const end = between(last(a), last(b), q - n); const before = between(nth(a, a.length - 3), nth(b, b.length - 3), q - n);
    return [between(end, before, 0.25), angle(before, end), (40 + (i % 2) * 16) * k, 17 * k ** 0.5];
  });
  const tail = lines['tail'] ?? [[0, 0] as Point];
  const along = angle(nth(tail, tail.length - 3), last(tail));
  return [...hem, ...[[0, 46], [-0.5, 32], [0.5, 30]].map(([turn = 0, long = 0]): Lick => [between(last(tail), nth(tail, tail.length - 2), 0.6), along + turn, long * k, 15 * k])];
}
/** Hair that burns, behind the head. */
function burningMane(now: Moment, level: Look): Lick[] {
  const lag = lagOf(now, BUILD.head);
  return Array.from({ length: 5 }, (_, i): Lick => { const a = -3.2 + i * 0.2; return [headAt(now.joints, BUILD.head, -16 + Math.cos(a) * 20 + lag[0] * 0.5 + i * 3, -42 + Math.sin(a) * 18 + lag[1] * 0.5), a + now.joints.head + lag[1] * 0.01, (32 + (i % 2) * 14) * (level === 2 ? 1 : 1.12), level === 2 ? 15 : 17]; });
}
/** Light in the cracks of burnt limbs. */
const limb = ({ from, joint, end }: Limb): Point[] => [0.3, 0.55, 0.8].map((k, i) => plus(between(from, joint, k), [i % 2 === 0 ? 2.4 : -2.4, 0])).concat([0.1, 0.35, 0.6, 0.85].map((k, i) => plus(between(joint, end, k), [i % 2 === 0 ? 2 : -2, 0])));
/** Its heart is a fire, too. */
function glowing(g: G, j: Joints): void {
  cracks(g, [limb(j.nearLeg), limb(j.farLeg), [chestAt(j, -14, 12), chestAt(j, -4, 20), chestAt(j, 6, 14), chestAt(j, 15, 24)]], LAMPS.fire, 1.7);
  const [x, y] = chestAt(j, 2, 24); halo(g, x, y, 34, FIRE.glow, 0.95); g.fillStyle = FIRE.light; g.fill(oval(x, y, 7, 8.4).path); g.fillStyle = FIRE.white; g.fill(oval(x, y, 4, 5).path);
}

export const dancer = (level: Look): Character => {
  const { name, pelt, lining, skin, torch: size } = SKINS[level];
  return {
    build: BUILD, poseAt, fires: [fire('nearGrip', 1, size), fire('farGrip', 10.7, size)],
    tips: (j) => [gripAt(j.nearGrip, 47 * size), gripAt(j.farGrip, 47 * size)],
    chains: {
      cloak0: capeLine([-2, 4], 0.08, 72, 0), cloak1: capeLine([-12, 0], 0.32, 88, 1), cloak2: capeLine([-20, 3], 0.56, 92, 2), cloak3: capeLine([-22, 12], 0.8, 76, 3),
      skirt0: skirt(-11, 0.16, 44), skirt1: skirt(1, 0.02, 52), skirt2: skirt(11, -0.14, 42),
      tail: { count: 8, long: 92, stiff: 42, drag: 5, weight: 380, wind: 1.1, curl: 0.16, bend: 0.35, at: (j) => hipAt(j, -12, -2), turn: (j) => 2.35 + j.hipLean },
      crest: crestOf(BUILD.head),
    },
    ...(level === 3 ? { aura: (g: G, now: Moment) => { wheel(g, chestAt(now.joints, -8, 6), 98, now, now.action === 'attack' ? 3 : 1, 0.44); } } : {}),
    draw: (g, now) => {
      const { joints: j, lines, trails: [near, far] } = now;
      const wrap = { from: 0.34, turns: level === 3 ? 0 : 6, materials: [M.LEAF, M.ROPE, M.ROPE] };
      if (far !== undefined) burning(g, now, far);
      if (level > 1) licks(g, [...burningPelt(now, level), ...burningMane(now, level)], now);
      light.color = '#ffb878';
      flesh.m = skin;
      onStage(g, (body) => {
        back(body, now, pelt);
        torch(body, j.farGrip, true, size); fist(body, j.farGrip, true);
        arm(body, j.far, true, name, guard(true));
        leg(body, j.farLeg, BUILD, true, name, wrap); leg(body, j.nearLeg, BUILD, false, name, wrap);
        strip(body, lines['skirt0'] ?? [], lining, 14); strip(body, lines['skirt2'] ?? [], lining, 13);
        strip(body, lines['skirt1'] ?? [], level === 3 ? M.TIP : M.LEAF, 16, [[2.2, '#ffd98a'], [2.9, '#6b1420'], [3.6, '#ffd98a']]);
        torso(body, j, name, dress(pelt));
        if (level === 3) glowing(body, j);
        dancerHead(body, now, false, level);
        torch(body, j.nearGrip, false, size);
        arm(body, j.near, false, name, guard(false)); fist(body, j.nearGrip, false);
        if (level === 3) cracks(body, [limb(j.near).slice(0, 3)], LAMPS.fire, 1.7);
        // The fire lights whoever carries it.
        body.globalCompositeOperation = 'source-atop';
        for (const { past } of now.trails) halo(body, ...nth(past, 0).tip, 105 * size, '#ff6a24', 0.26 * (1 + 0.12 * now.wave(4.5)));
      }, [240, 340, 260, 40]);
      flesh.m = M.SKIN;
      if (near !== undefined) burning(g, now, near);
      const p = (now.phase - STRIKE - 0.025) / 0.36;
      if (now.action === 'attack' && p > 0 && p < 1) burst(g, [BUILD.leg * 1.62, -BUILD.leg * 0.92], p, 0.9 * size);
    },
  };
};
