// The Moss Ram: one giant ram with moss for a fleece, stones on its back, and fire in them. It fights nobody but walls.
import type { Gift } from '../../../../sim';
import { reach } from '../../draw';
import type { Tribe } from '../../drawFigure';
import { between, blob, BONE, Brush, CLOTHS, type Color, curve, DARK, disc, mix, OLD_BONE, type Point, poly, TAU, tube } from '../brush';
import { boulder, monolith } from '../parts';
import { lily, spiral } from './flora';
import { bump, keyed, keys, lerp, luck, type Play, shaded, smooth, span, STRIKE } from './motion';
import { WEARING } from '../wearing';
import { pennant, TRIBE } from './parts';

const { fire: FIRE, earth: EARTH } = CLOTHS;
/** `push` is how it walks through an army. */
export type RamMove = 'idle' | 'walk' | 'push' | 'attack' | 'cheer' | 'fall';
const LEG = { main: '#6b4a3a', dark: '#3a2630', hoof: '#241a24' };
const faded = (far: boolean, color: Color) => shaded(far, color, '#180f22', 0.42);

export interface Ram { at: Point; pitch: number; head: Point; turn: number; nearFront: Point; farFront: Point; nearHind: Point; farHind: Point; stone: number }
const STAND: Ram = { at: [-14, -104], pitch: 0, head: [150, -126], turn: 0.1, nearFront: [48, 0], farFront: [66, 0], nearHind: [-82, 0], farHind: [-62, 0], stone: 0 };
const MOVES = {
  // It rises on its hind legs, hangs there for a moment, and comes down with everything it has.
  attack: keys(STAND, [
    [0, {}],
    [0.14, { at: [-26, -94], head: [122, -98], turn: 0.3 }],
    [0.33, { at: [-44, -132], pitch: -0.78, head: [58, -238], turn: -0.3, nearFront: [58, -128], farFront: [80, -144] }],
    [0.39, { at: [-38, -136], pitch: -0.82, head: [66, -246], turn: -0.18, nearFront: [62, -130], farFront: [84, -148] }],
    [STRIKE, { at: [24, -98], pitch: 0.12, head: [170, -84], turn: 0.62, nearFront: [92, -4], farFront: [108, 0], nearHind: [-66, 0], farHind: [-46, 0] }, 'fast'],
    [0.56, { at: [8, -104], pitch: -0.05, head: [156, -122], turn: 0.06, nearFront: [78, 0], farFront: [94, 0], nearHind: [-70, 0], farHind: [-50, 0] }],
    [0.76, { at: [-8, -102], head: [148, -116], turn: 0.18 }],
    [1, {}],
  ]),
  // Its knees give way. Then it turns to stone, and flowers grow on it.
  fall: keys(STAND, [
    [0, {}],
    [0.14, { at: [-20, -108], pitch: -0.1, head: [134, -158], turn: -0.5 }],
    [0.32, { at: [-4, -76], pitch: 0.2, head: [140, -66], turn: 0.5, nearFront: [26, -2], farFront: [48, 0] }, 'fast'],
    [0.5, { at: [-6, -50], pitch: 0.03, head: [138, -46], turn: 0.34, nearFront: [70, -4], farFront: [86, -2], nearHind: [-96, -2], farHind: [-74, 0] }, 'fast'],
    [0.74, { at: [-6, -48], pitch: 0.02, head: [138, -44], turn: 0.34, nearFront: [70, -4], farFront: [86, -2], nearHind: [-96, -2], farHind: [-74, 0], stone: 1 }],
    [1, { at: [-6, -48], pitch: 0.02, head: [138, -44], turn: 0.34, nearFront: [70, -4], farFront: [86, -2], nearHind: [-96, -2], farHind: [-74, 0], stone: 1 }],
  ]),
  // Tosses its horns, and stamps.
  cheer: keys(STAND, [
    [0, { head: [146, -128], turn: 0.02 }],
    [0.5, { at: [-20, -110], pitch: -0.2, head: [118, -190], turn: -0.42, nearFront: [52, -30], farFront: [70, -14] }],
    [1, { head: [146, -128], turn: 0.02 }],
  ]),
};
/** Locks of its fleece: where, how large, and how light. From the belly up, so that each covers the one below. */
const LOCKS = [
  [-74, 30, 23, 0.1], [-40, 36, 25, 0], [-4, 38, 25, 0], [32, 36, 26, 0.05], [66, 26, 25, 0.1],
  [-94, 2, 25, 0.3], [-60, 8, 27, 0.25], [-22, 12, 28, 0.2], [16, 10, 29, 0.25], [54, 2, 31, 0.3], [86, -8, 25, 0.35],
  [-90, -28, 24, 0.65], [-58, -26, 28, 0.55], [-20, -24, 30, 0.5], [22, -28, 32, 0.55], [64, -34, 31, 0.6],
  [-68, -50, 22, 0.9], [-34, -54, 26, 0.85], [4, -60, 29, 0.9], [44, -66, 30, 1], [76, -58, 24, 0.95],
] as const;

/** A crack without fire. */
const COLD = [DARK, DARK, DARK] as const;
/** Seen from the side: a forehead like a hammer, and a horn that rolls around its cheek. */
function ramSkull(brush: Brush, heat: number, stone = 0): void {
  const horn = (dx: number, dy: number, far: boolean, from = -1.3) => { const roll = spiral([-16 + dx, 2 + dy], 54, 1.3, from, -1, 16); brush.horn(roll, roll.map((_, i) => 34 - i * 1.8), { color: faded(far, mix('#f0dcb4', '#b4b3a6', stone)), dark: faded(far, mix('#a87c52', '#55565c', stone)), rings: 9 }); };
  horn(18, -24, true, -0.45);
  brush.fill(blob([[-34, 16], [-38, -24], [-14, -50], [22, -50], [48, -30], [60, 2], [66, 34], [56, 48], [36, 46], [18, 24], [-8, 26]], 7), mix(BONE, '#b4b3a6', stone), {
    to: mix(OLD_BONE, '#66676b', stone), axis: [10, -50, 10, 46], shade: 0.34,
    inside: () => {
      // A plate of stone where it hits.
      brush.light(blob([[16, -60], [40, -44], [60, -12], [80, 0], [80, -60]], 7), '#97968a');
      for (const p of [[[22, -44], [34, -28], [30, -16], [44, -4]], [[34, -28], [48, -24]]] as Point[][]) brush.crack(p, 6, stone > 0.6 ? COLD : FIRE.glow);
      brush.stroke([[36, 18], [48, 30], [46, 42]], '#a87c52', 2.4, 0.8);
    },
  });
  brush.light(blob([[58, 24], [63, 28], [60, 34], [55, 30]], 6), DARK);
  brush.light(blob([[10, -16], [28, -18], [34, -6], [22, 2], [10, -4]], 7), DARK);
  brush.halo(23, -8, 26, (0.5 + heat * 0.4) * (1 - stone), FIRE.halo);
  brush.light(poly([[13, -14], [33, -8], [22, -2]]), mix(FIRE.glow[1], DARK, stone));
  brush.fill(poly([[2, -20], [22, -28], [42, -10], [36, -6], [20, -18]]), mix(BONE, '#b4b3a6', stone), { shade: 0.2, size: 0.5 });
  horn(0, 0, false);
  // Fire has found its way into the horn.
  if (stone < 1) brush.faint(1 - stone, () => { for (const a of [-2, -2.9, -3.7]) { const at = (r: number, o: number): Point => [-16 + Math.cos(a + o) * r, 2 + Math.sin(a + o) * r]; brush.crack([at(58, 0), at(50, 0.1), at(46, -0.04), at(37, 0.06)], 4.6, FIRE.glow); } });
}

/** Where everything is, at a moment `t` of a movement. */
export function ramPose(move: RamMove, t: number, time: number, play: Play = keyed): Ram {
  const slow = Math.sin(time * Math.PI);
  let p: Ram = { ...STAND, at: [-14, -104 + slow * 2], head: [150, -126 + slow * 4], turn: 0.1 + slow * 0.05 };
  if (move === 'walk' || move === 'push') {
    const push = move === 'push';
    const wide = push ? 27 : 32;
    const step = (at: number, k: number): Point => { const a = (t + k) % 1; return a < 0.6 ? [at + lerp(wide, -wide, a / 0.6), 0] : [at + lerp(-wide, wide, smooth((a - 0.6) / 0.4)), -24 * Math.sin(((a - 0.6) / 0.4) * Math.PI)]; };
    const beat = Math.sin(t * TAU * 2);
    // Its heavy head nods with every step. While it pushes, the head is a plough.
    p = { ...STAND, at: [push ? 0 : -14, -102 - Math.abs(beat) * 5], pitch: (push ? 0.1 : 0) + beat * 0.02, head: push ? [156, -78 + beat * 4] : [152 + beat * 4, -122 + beat * 8], turn: push ? 0.62 + beat * 0.05 : 0.2 + beat * 0.07, nearFront: step(52, 0), farFront: step(68, 0.5), nearHind: step(-76, 0.25), farHind: step(-58, 0.75) };
  }
  if (move === 'attack' || move === 'fall' || move === 'cheer') p = play(MOVES[move], t);
  return p;
}

/** At a moment `t` of its movement, from 0 to 1. */
export function drawRam(g: CanvasRenderingContext2D, move: RamMove, t: number, time: number, tribe: Tribe, gift: Gift | null = null): void {
  const brush = new Brush(g);
  const p = ramPose(move, t, time);
  const on = (x: number, y: number): Point => [p.at[0] + x * Math.cos(p.pitch) - y * Math.sin(p.pitch), p.at[1] + x * Math.sin(p.pitch) + y * Math.cos(p.pitch)];
  const rocky = (color: Color, dark = 0) => mix(color, mix('#a09f92', '#4c4e55', dark), p.stone);
  const sway = (k: number) => Math.sin(time * TAU + k) * 1.6 * (1 - p.stone);
  const gone = move === 'fall' ? span(t, 0.88, 1) : 0;

  const leg = (x: number, y: number, foot: Point, hind: boolean, far: boolean) => {
    const from = on(x, y);
    const limb = reach(from, [foot[0], foot[1] - 12], 46, hind ? 1 : -1);
    brush.fill(tube([limb.from, limb.joint, limb.end], [hind ? 50 : 44, 29, 22]), faded(far, rocky(LEG.main, 0.3)), { to: faded(far, rocky(LEG.dark, 0.7)), axis: [...limb.from, ...limb.end], size: 0.7 });
    // Shaggy above the hoof.
    brush.fill(tube([between(limb.joint, limb.end, 0.62), limb.end], [29, 33]), faded(far, rocky(EARTH.mid, 0.3)), { to: faded(far, rocky(EARTH.dark, 0.7)), axis: [...limb.joint, ...limb.end], size: 0.5 });
    const [a, b] = limb.end;
    brush.fill(blob([[a - 17, b + 12], [a - 13, b - 1], [a + 12, b - 2], [a + 20, b + 12]], 9), faded(far, rocky(LEG.hoof, 0.8)), { size: 0.5 });
    if (p.stone < 0.5) brush.stroke([[a + 4, b + 2], [a + 7, b + 11]], faded(far, FIRE.glow[2]), 3.4);
  };
  const worn = gift === null || move === 'fall' ? {} : WEARING[gift];
  const nod = (x: number, y: number): Point => [p.head[0] + 1.14 * (x * Math.cos(p.turn) - y * Math.sin(p.turn)), p.head[1] + 1.14 * (x * Math.sin(p.turn) + y * Math.cos(p.turn))];
  const places = { time, size: gift === 'embers' ? 1.3 : 1.15, lean: p.pitch, tips: [nod(-18, -52), nod(40, -40)], waist: on(-4, 2), round: 122, back: on(-26, -66), feet: [p.farHind, p.farFront, p.nearHind, p.nearFront] };
  worn.behind?.(brush, places);
  brush.faint(1 - gone, () => {
    leg(-58, 20, p.farHind, true, true);
    leg(60, 22, p.farFront, false, true);
    brush.fill(blob([on(-104, -26), on(-60, -64), on(20, -84), on(84, -70), on(104, -20), on(86, 36), on(10, 52), on(-76, 44), on(-112, 10)], 7), rocky(EARTH.deep, 0.8), { size: 0.8 });
    // Embers glow deep down in its fleece.
    if (p.stone < 0.9) brush.faint(1 - p.stone, () => { brush.halo(...on(0, 6), 92, 0.5, FIRE.halo); for (const [x, y] of [[-78, 14], [-40, 20], [-2, 24], [36, 22], [72, 12], [-38, -12], [2, -8], [42, -14]] as const) brush.light(disc(...on(x, y), 9, 7), FIRE.glow[2]); });
    const lock = ([x, y, r, light]: readonly [number, number, number, number], i: number) => {
      const [a, b] = on(x, y + sway(i));
      const color = mix(mix(EARTH.deep, EARTH.mid, Math.min(1, 0.3 + light * 1.2)), '#b9dd62', Math.max(0, light - 0.4) * 1.25);
      brush.at([a, b], p.pitch + (i % 3) * 0.3 - 0.3, () => {
        brush.fill(blob([[-r, 0], [-r * 0.66, -r * 0.8], [0, -r], [r * 0.76, -r * 0.7], [r, 0], [r * 0.7, r * 0.76], [0, r * 1.06], [-r * 0.8, r * 0.7]], 6), rocky(color, 1 - light), { to: rocky(mix(color, EARTH.deep, 0.5), 1), axis: [0, -r, 0, r], size: 0.55 });
        brush.stroke(spiral([0, 2], r * 0.62, 1.25, 0.6, i % 2 ? 1 : -1, 12), rocky(mix(color, EARTH.deep, 0.62), 1), 3.6, 0.75);
      });
    };
    LOCKS.slice(0, 11).forEach((one, i) => { lock(one, i); });
    leg(-70, 24, p.nearHind, true, false);
    leg(44, 26, p.nearFront, false, false);
    // Stones have grown on its back, as on a hill. There is fire in them.
    for (const [x, y, w, h, lean] of [[-76, -36, 30, 46, -12], [36, -50, 30, 58, -2], [72, -50, 36, 64, 10]] as const) brush.at(on(x, y), p.pitch, () => { monolith(brush, [0, 0], w, h, lean, { crack: p.stone < 0.6 ? FIRE.glow : null, dark: 0.1 }); });
    LOCKS.slice(11).forEach((one, i) => { lock(one, i + 11); });
    if (p.stone < 0.9) brush.faint(1 - p.stone, () => { for (const [x, y] of [[-76, -8], [-40, -6], [40, -6], [74, -12], [-58, 24], [30, 24]] as const) { const [a, b] = on(x, y); brush.halo(a, b, 20, 0.55, FIRE.halo); brush.crack(curve([[a - 11, b - 4], [a - 3, b + 4], [a + 4, b - 2], [a + 12, b + 4]], 3), 6, FIRE.glow); } });
    // The ends of the locks hang over its legs.
    for (const [x, y, r] of [[-72, 22, 20], [44, 26, 21], [-46, 30, 17], [68, 20, 17]] as const) lock([x, y, r, 0.35], x + 90);
    boulder(brush, on(-44, -74), 9, { moss: true });
    // A blanket in the colours of its tribe, tied on with a rope.
    const [pale, main, dark] = TRIBE[tribe];
    const rag: Point[] = tribe === 0 ? [on(-28, 20), on(-12, 27), on(6, 27), on(22, 18)] : [on(-30, 26), on(-20, 12), on(-10, 30), on(0, 13), on(10, 30), on(24, 16)];
    brush.faint(1 - p.stone * 0.7, () => {
      brush.fill(blob([on(-22, -78), on(-2, -92), on(20, -88), on(26, -40), ...[...rag].reverse(), on(-32, -36)], tribe === 0 ? 7 : 14), main, {
        to: dark, axis: [...on(0, -90), ...on(0, 30)], size: 0.7,
        inside: () => { brush.stroke([on(-36, 2), on(-4, 9), on(32, 0)], pale, 6); brush.stroke(curve([on(-14, -52), on(-4, -62), on(8, -52), on(-4, -40), on(-14, -52)]), pale, 5); },
      });
    });
    pennant(brush, on(-26, -80), p.pitch + 0.05, 62 * (1 - p.stone * 0.6), tribe, time);
    // A thick neck, and a beard that swings.
    const neck = on(84, -24);
    brush.fill(tube([on(58, -18), neck, [p.head[0] - 22, p.head[1] + 4]], [84, 66, 46]), rocky(EARTH.mid, 0.3), { to: rocky(EARTH.deep, 0.8), axis: [...on(80, -66), ...on(80, 30)], size: 0.8 });
    for (const [k, r, y] of [[0, 23, 18], [0.34, 17, 12], [0, 25, -18], [0.42, 18, -14], [0.2, 21, 0]] as const) { const a: Point = [lerp(neck[0], p.head[0] - 26, k), lerp(neck[1], p.head[1], k) + y]; brush.fill(disc(a[0], a[1], r), rocky(y < 0 ? EARTH.main : EARTH.mid, 0.5), { to: rocky(EARTH.dark, 1), axis: [a[0], a[1] - r, a[0], a[1] + r], size: 0.5 }); brush.stroke(spiral(a, r * 0.6, 1.2, 1, 1, 10), rocky(EARTH.deep, 1), 3.4, 0.6); }
    brush.at(p.head, p.turn, () => {
      for (const [x, long] of [[16, 34], [28, 42], [40, 30]] as const) brush.fill(tube([[x, 34], [x - 2 + sway(x) * 2, 34 + long * 0.6], [x - 8 + sway(x + 1) * 3, 34 + long]], [18, 13, 2]), rocky(x === 28 ? EARTH.light : EARTH.main, 0.4), { to: rocky(EARTH.dark, 0.9), axis: [x, 34, x, 72], size: 0.4 });
      ramSkull(brush, move === 'attack' ? bump(t, 0.16, 0.6) : 0, p.stone);
    }, 1.14);
  });
  worn.front?.(brush, places);
  // Snorts hot air.
  if ((move === 'walk' || move === 'idle')) for (const k of [0, 0.16]) { const q = (time * 0.5 + k) % 1; if (q < 0.5) brush.faint(0.5 - q, () => { brush.light(disc(p.head[0] + 76 + q * 50, p.head[1] + 40 + q * 14, 6 + q * 20, 5 + q * 12), '#fff3df'); }); }
  if (move === 'fall') {
    brush.faint(1 - gone, () => { ([[-66, -92, 0.62], [-4, -106, 0.8], [52, -104, 0.7], [-100, -58, 0.5]] as const).forEach(([x, y, size], i) => { const k = span(t, 0.7 + luck(i) * 0.05, 0.86); if (k > 0) lily(brush, [x, y], size * smooth(k), smooth(k)); }); });
  }
}
