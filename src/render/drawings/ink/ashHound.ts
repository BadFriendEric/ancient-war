// The Ash Hound: burnt down to ash and bone, with a fire along its back that never went out. It is the animal itself, lean
// and grey, while the Ember Dancer only wears the hide of one. Its poses are those of version 2.
import { clamp, lerp } from '../draw';
import { type HoundMove, houndPose } from '../fine/creatures/hound';
import { STRIKE } from '../poses';
import { beastLeg, bent, dissolve, flakes, flowing, type LegPlan, rake, streamer } from './beasts';
import { ear, type Face, skull, tooth } from './body';
import { burst, licks } from './fire';
import { cracks, LAMPS, TRIBE, type Tribe } from './home';
import { FIRE, furry, ink, light, M, type Material, part, turnedAway } from './kit';
import { type Build, ease, type Joints } from './motion';
import { angle, at, between, brushed, type Corner, css, curve, form, type G, halo, inside, last, luck, nth, oval, plus, type Point, ribbon, shine, sprite, turned } from './paint';
import type { Character, Moment } from './record';
import { onStage } from './stage';

const ASH: Material = { hi: '#d6ccd2', base: '#857b88', low: '#4b4254', deep: '#17111e' };
const CHARRED: Material = { hi: '#6f5f6c', base: '#3c3140', low: '#221a29', deep: '#0c0811' };
const SOOT = ['#8a808c', '#4b4254', '#c4bac2', '#ff7a2c'] as const;
/** How many seconds one round of each movement counts in the poses of version 2. */
const TIMES: Record<HoundMove, number> = { idle: 2, walk: 1, attack: 1, cheer: 1, fall: 1 };
const poseOf = (action: string, phase: number) => houndPose(action as HoundMove, phase, phase * (TIMES[action as HoundMove]), flowing);
type Dog = ReturnType<typeof poseOf>;

const BUILD: Build = { leg: 80, foot: 16, ankle: 8, torso: 40, shoulders: 62, hips: 130, arm: 40, neck: 10, head: 1, thick: 0.8 };
const middleOf = ({ hip, chest, arch }: Dog): Point => [(hip[0] + chest[0]) / 2, (hip[1] + chest[1]) / 2 - arch];
function jointsAt(action: string, phase: number): Joints {
  const p = poseOf(action, phase);
  const mid = middleOf(p);
  const lean = angle(p.hip, p.chest);
  const paw = ([x, y]: Point) => ({ from: p.hip, joint: p.hip, end: [x, y - BUILD.ankle] as Point, roll: 0 });
  const arm = { from: p.chest, joint: p.chest, end: p.chest };
  const grip = { at: p.head, turn: p.turn };
  return {
    hip: [mid[0] + 2, mid[1] + 10], chest: [mid[0] + 4, mid[1] - 20], neck: p.head, lean, hipLean: lean, head: p.turn, yaw: 1, near: arm, far: arm, nearGrip: grip, farGrip: grip,
    nearLeg: paw(p.nearHind), farLeg: paw(p.farHind), others: [paw(p.farFront), paw(p.nearFront)],
  };
}

// ---------- Its body ----------

const HIND: LegPlan = { long: 80, heel: 27, side: -1, back: 0.2, upper: [[-0.44, 5, 6], [-0.3, 14, 15], [-0.05, 20, 19], [0.5, 15, 13], [0.9, 8, 8], [1.08, 5, 7]], lower: [[-0.08, 7, 8], [0.2, 9, 7], [0.6, 5.4, 4.6], [1.04, 4.6, 4.4]], heelRows: [[-0.08, 4.6, 5.6], [0.3, 4.4, 4.2], [1, 4.4, 4.2]] };
const FRONT: LegPlan = { long: 74, heel: 14, side: 1, back: -0.1, upper: [[-0.5, 4, 5], [-0.34, 11, 11], [-0.02, 15.5, 15], [0.5, 11, 10], [0.9, 7, 7.4], [1.08, 5, 5]], lower: [[-0.08, 6, 7], [0.2, 7, 6.4], [0.7, 4.8, 4.6], [1.04, 4.8, 4.6]], heelRows: [[-0.12, 5, 5], [0.4, 4.2, 4.2], [1, 4.4, 4.2]] };

/** Toes with claws. Embers still glow between them. */
function paw(g: G, [x, y]: Point, far: boolean): void {
  at(g, [x, y], y < -14 ? 0.5 : 0, () => { sprite(g, `hound-paw-${far}`, [-14, -16, 28, 8], (s) => {
    const m = turnedAway(CHARRED, far);
    part(s, form([[-9, -1], [-8, -9], [2, -12], [13, -8], [19, -2, true], [14, 1], [-5, 1.6]]), m, { drop: 0, size: 0.4 });
    for (const q of [6, 12]) brushed(s, [[q - 1, -8], [q + 1, -4], [q, 0]], css('#ff7a24', far ? 0.5 : 0.95), 2.2);
    for (const q of [5, 11, 17]) part(s, form([[q - 1, -3], [q + 3, -3], [q + 7, 2.4, true], [q, 1]]), turnedAway(M.BONE, far), { drop: 1, size: 0.16 });
  }); });
}
function leg(g: G, from: Point, toes: Point, plan: LegPlan, far: boolean): void {
  const l = bent(from, [toes[0] - 3, toes[1] - 7], plan);
  paw(g, toes, far);
  beastLeg(g, l, plan, ASH, far);
  // Its feet are burnt black up to the heel.
  g.save(); g.globalCompositeOperation = 'source-atop';
  brushed(g, [between(l.knee, l.heel, 0.5), l.heel, l.toes, [l.toes[0], l.toes[1] + 8]], ink(CHARRED.low, far ? 0.5 : 0.75), 11, 0.35);
  g.restore();
  for (let i = 0; i < 5; i++) { const p = between(l.from, l.knee, 0.1 + i * 0.16); brushed(g, [[p[0] - 7 + i, p[1] - 4], [p[0] - 3 + i, p[1] + 4], [p[0] - 5, p[1] + 13]], ink(ASH.hi, far ? 0.16 : 0.5), 2, 0.7); }
}

function trunk(g: G, p: Dog): void {
  const mid = middleOf(p);
  const tilt = angle(p.hip, p.chest);
  const from = (o: Point, x: number, y: number): Point => plus(o, turned([x, y], tilt));
  const { hip, chest } = p;
  const outline: Corner[] = [from(chest, 24, -14), from(chest, 2, -24), from(mid, 2, -19), from(hip, 8, -18), from(hip, -14, -15), from(hip, -25, -2), from(hip, -18, 16), from(hip, 10, 14), from(mid, -4, 9), from(mid, 14, 19), from(chest, -6, 35), from(chest, 16, 29), from(chest, 31, 6)];
  const ribs = [0, 1, 2, 3, 4].map((k): Point[] => [from(chest, -6 - k * 11.5, -12 + k), from(chest, -16 - k * 11.5, 6), from(chest, -8 - k * 10, 27 - k * 3)]);
  part(g, form(outline), ASH, { drop: 0, size: 1.2, turn: 0.2 + tilt, grain: 1, paint: () => {
    // The coat lies back in short strokes, lighter along the back.
    for (let i = 0; i < 60; i++) { const k = luck(i * 3); const o = k < 0.5 ? between(hip, mid, k * 2) : between(mid, chest, k * 2 - 1); const y = -20 + luck(i * 7) * 46; const a = from(o, 8, y); brushed(g, [a, from(o, 0, y + 1.4), from(o, -10, y + 4)], ink(y < -8 ? ASH.hi : i % 2 === 0 ? ASH.low : ASH.deep, 0.5), 2.6, 0.7); }
    brushed(g, [from(hip, 10, 16), from(mid, -2, 14), from(mid, 16, 22)], ink(ASH.deep, 0.8), 15, 0.6);
    if (p.fire < 0.05) return;
    // It burns inside, behind its ribs.
    const heart = from(chest, -30, 7);
    g.save(); g.globalCompositeOperation = 'screen'; halo(g, ...heart, 46, FIRE.glow, clamp(p.fire)); g.restore();
  } });
  for (const [i, rib] of ribs.entries()) {
    if (p.fire > 0.05) { const gap = rib.map(([x, y]): Point => [x + 5.4, y]); g.save(); g.globalAlpha *= clamp(p.fire); brushed(g, gap, '#5a0e16', 9, 0.5); brushed(g, gap, '#ff5a14', 6.4, 0.5); brushed(g, gap, '#ffe08a', 3, 0.5); g.restore(); }
    brushed(g, rib, ink(ASH.low), 4.4, 0.4); brushed(g, rib.map(([x, y]): Point => [x - 0.8, y - 0.4]), ink(ASH.hi, 0.9 - i * 0.1), 1.8, 0.4);
  }
}

// ---------- Its head ----------

/** Long and narrow, and burnt from the nose upwards. In the space of a worn skull, which is 49 lower. */
const FACE: Face = {
  skull: [[-20, -46], [-20, -62], [-4, -75], [14, -74], [32, -65], [50, -61], [70, -57], [80, -50], [79, -42], [66, -39], [48, -41], [30, -39], [14, -38], [-6, -37]],
  teeth: [[28, -41, 2.6, 8], [35, -41, 2.8, 9], [42, -41, 2.6, 8], [51, -41, 2.6, 9], [66, -42, 4.4, 22, 4]],
  seams: [[[[0, -74], [4, -67], [-1, -61], [3, -56]], 1.1]],
  paint: [[[[62, -62], [72, -50], [66, -38]], '#2b1c26', 9], [[[78, -58], [80, -48], [78, -38]], '#1c1019', 13], [[[52, -62], [60, -55], [56, -46]], '#5d4650', 4]],
  nose: [[70, -55], [78, -52], [78, -46], [71, -48]],
};
function jaw(s: G): void {
  for (const [x, l] of [[26, 7], [34, 8], [43, 15]] as const) tooth(s, [x, 2], Math.PI - 0.15, l, 2.4);
  part(s, form([[-9, -5], [8, 1], [30, 2], [50, 0], [52, 7], [30, 12], [6, 11], [-9, 5]]), M.BONE, { drop: 2, size: 0.45, turn: 0.1, paint: () => { brushed(s, [[38, 4], [50, 4], [58, 4]], ink('#2b1c26', 0.9), 12, 0.5); } });
}
function head(g: G, p: Dog, lag: Point, now: Pick<Moment, 'wave'>): void {
  const sway = now.wave(1) * 2;
  at(g, p.head, p.turn, () => {
    at(g, [-4, 50], 0, () => {
      ear(g, 'hound-ear-far', [6, -66], [-46, -116], 12, 5, turnedAway(ASH, true), turnedAway(M.LINING, true), [lag[0] * 0.5, lag[1] * 0.5 + sway]);
      ear(g, 'hound-ear', [-6, -62], [-72, -102], 14, 5, ASH, M.HIDE, [lag[0] * 0.7, lag[1] * 0.7 + sway]);
      if (p.fire > 0.1) halo(g, 34, -36, 30 + p.gape, FIRE.glow, clamp(p.gape / 9) * 0.85 * p.fire);
      at(g, [4, -40], p.gape * 0.05, () => { sprite(g, 'hound-jaw', [-14, -18, 60, 16], jaw); });
      sprite(g, 'hound-skull', [-40, -100, 110, 20], (s) => { skull(s, FACE); cracks(s, [[[-14, -62], [-6, -56], [-13, -50], [-6, -44]], [[-6, -56], [2, -58]]], LAMPS.fire, 1.6); });
      if (p.fire > 0.1) { g.save(); g.globalAlpha *= clamp(p.fire); halo(g, 22, -50, 24, FIRE.glow, 0.95); shine(g, form([[13, -54, true], [22, -54], [31, -48, true], [22, -45], [15, -47]]), '#ffb43c', FIRE.glow, 7); g.fillStyle = '#fffbe0'; g.fill(oval(23, -50, 4.2, 2.6, 0.2).path); g.restore(); }
    });
  });
}

/** Its skull alone, over the door of its lodge. */
export function houndHead(g: G, place: Point, size: number, now: Pick<Moment, 'wave'>): void {
  at(g, place, 0, () => { head(g, { ...houndPose('idle', 0, 0), head: [0, 0], turn: 0.06, gape: 6 + now.wave(0.5), fire: 1 }, [0, 0], now); }, size);
}

// ---------- Its fire ----------

type Lick = readonly [root: Point, turn: number, long: number, wide: number];
/** A mane that burns from its head to its tail. Speed lays it flat. */
function mane(p: Dog, now: Moment): Lick[] {
  const mid = middleOf(p);
  const flat = now.action === 'walk' ? 0.95 : 0.55;
  const tilt = angle(p.hip, p.chest);
  const nape: Point = between(p.chest, p.head, 0.72);
  return Array.from({ length: 11 }, (_, i): Lick => {
    const k = i / 10;
    const o = k < 0.36 ? between(p.hip, mid, k / 0.36) : k < 0.7 ? between(mid, p.chest, (k - 0.36) / 0.34) : between(p.chest, nape, (k - 0.7) / 0.3);
    return [plus(o, [0, -15 + (k > 0.7 ? 4 : 0)]), -Math.PI / 2 - flat + tilt * 0.5 - luck(i * 7) * 0.35, (34 + 36 * k) * nth([0.7, 1.25, 0.9, 1.5], i % 4) * p.fire, (17 + 9 * k) * p.fire ** 0.5];
  });
}
const AREA = [230, 250, 220, 40] as const;
const ENDS = [-120, -120, 130, 6] as const;

export const ashHound = (tribe: Tribe): Character => ({
  build: BUILD, poseAt: () => { throw new Error('An Ash Hound has joints of its own'); }, jointsAt, fires: [],
  tips: (j) => [plus(j.neck, turned([54, 6], j.head))],
  chains: {
    tail: { count: 8, long: 98, stiff: 120, drag: 9, weight: 120, wind: 0.5, curl: 0.05, bend: 0.3, at: (j) => plus(j.nearLeg.from, turned([-12, -7], j.lean)), turn: (j) => Math.PI - 0.34 + j.lean },
    cloth: { count: 6, long: 54, stiff: 70, drag: 7, weight: 130, wind: 1.3, bend: 0.5, at: (j) => plus(j.chest, turned([42, -12], j.lean)), turn: () => Math.PI + 0.1 },
    ears: { count: 3, long: 40, stiff: 180, drag: 10, weight: 60, wind: 0.5, bend: 0.3, at: (j) => j.neck, turn: (j) => j.head - 2.5 },
  },
  draw: (g, now) => {
    const { action, phase, lines } = now;
    const falling = action === 'fall';
    const gone = falling ? ease((phase - 0.46) / 0.54) : 0;
    const pose = poseOf(action, phase);
    const p = { ...pose, fire: pose.fire * (1 - gone) };
    const tail = lines['tail'] ?? [p.hip];
    const ears = lines['ears'] ?? [p.head];
    const end = last(ears);
    const rest = plus(p.head, turned([40, 0], p.turn - 2.5));
    const lag = turned([end[0] - rest[0], end[1] - rest[1]], -p.turn);
    const tip = last(tail);
    const along = angle(nth(tail, tail.length - 3), tip);
    light.color = '#ffb060';
    if (p.fire > 0.1) {
      halo(g, ...middleOf(p), 110, FIRE.glow, 0.3 * p.fire);
      licks(g, [...mane(p, now), ...[[0, 44], [-0.5, 28], [0.5, 26]].map(([turn = 0, long = 0]): Lick => [tip, along + turn, long * p.fire, 15 * p.fire])], now);
    }
    onStage(g, (body) => {
      part(body, ribbon(tail, [10, 12, 11, 10, 9, 8, 6, 3]), ASH, { drop: 0, size: 0.5, origin: nth(tail, 0), turn: 2, paint: () => { brushed(body, tail.slice(4), ink(CHARRED.deep, 0.9), 14, 0.4); } });
      const wag = angle(nth(tail, 2), nth(tail, 5));
      furry(body, curve(tail, 4).slice(4, -2), (_, i) => wag + (i % 2 === 1 ? 0.6 : -0.6), ASH, { long: 7, wide: 2.4 });
      leg(body, plus(p.hip, [6, 2]), p.farHind, HIND, true);
      leg(body, plus(p.chest, [6, 8]), p.farFront, FRONT, true);
      trunk(body, p);
      leg(body, plus(p.hip, [-5, -1]), p.nearHind, HIND, false);
      leg(body, plus(p.chest, [-3, 6]), p.nearFront, FRONT, false);
      // A long neck, shaggy from ear to shoulder.
      const neck: Point[] = [plus(p.chest, [2, 0]), plus(between(p.chest, p.head, 0.55), [2, 5]), plus(p.head, turned([-10, 3], p.turn))];
      part(body, ribbon(neck, [45, 32, 26]), ASH, { drop: 3, size: 0.9, turn: 2.4, grain: 1, paint: () => { for (let i = 0; i < 26; i++) { const o = between(nth(neck, 0), nth(neck, 2), luck(i * 3)); const y = (luck(i * 5) - 0.5) * 38; brushed(body, [[o[0] + 5, o[1] + y], [o[0], o[1] + y + 5], [o[0] - 7, o[1] + y + 11]], ink(i % 3 === 0 ? ASH.hi : i % 3 === 1 ? ASH.low : CHARRED.base, 0.7), 3, 0.7); } } });
      // A collar in the colours of its tribe, with a tooth.
      const c = plus(p.chest, [18, -14]); const slant = angle(p.chest, p.head) + Math.PI / 2;
      streamer(body, lines['cloth'] ?? [], 14, tribe);
      at(body, c, slant, () => { part(body, ribbon([[-21, -1], [0, 3], [21, -1]], [10, 11, 10]), TRIBE[tribe].cloth, { drop: 3, size: 0.4, paint: () => { for (let i = -3; i < 4; i++) brushed(body, [[i * 6 - 3, 5], [i * 6, -1], [i * 6 + 3, 5]], ink(TRIBE[tribe].mark), 1.8, 0.2); } }); tooth(body, [16, 6], 0, 13, 3.4); });
      head(body, p, [lag[0] * 0.6, lag[1] * 0.6], now);
      body.globalCompositeOperation = 'source-atop';
      if (p.fire > 0.1) halo(body, p.chest[0], p.chest[1] - 34, 90, '#ff6a24', 0.24 * p.fire);
      body.globalCompositeOperation = 'source-over';
      dissolve(body, gone, ENDS, '#ff6a1c');
    }, AREA);
    if (falling) flakes(g, gone, ENDS, SOOT);
    // Ash blows off behind it as it runs.
    if (action === 'walk') for (let i = 0; i < 12; i++) { const [t, n] = now.cycle(2, i / 12); const [x, y] = [p.hip[0] - 14 - t * 92, p.hip[1] + 20 - luck(i * 3 + n) * 52 - t * 12]; const r = 2 + luck(i * 5) * 3; at(g, [x, y], t * 5 + i, () => { g.fillStyle = css(nth(SOOT, i % 4), 0.9 * (1 - t)); inside(g, form([[-r, 0], [0, -r * 0.7], [r, 0], [0, r * 0.7]]), () => { g.fillRect(-9, -9, 18, 18); }); }); }
    if (action !== 'attack') return;
    const t = (phase - STRIKE + 0.02) / 0.26;
    if (t > 0 && t < 1) burst(g, [176, -108], clamp(lerp(0.05, 1, t)), 0.55);
    rake(g, t, [182, -104], 0.72, 0.25, ['#3a0a12', '#ff4a14', '#ffb43c', '#fffbe6']);
  },
});
