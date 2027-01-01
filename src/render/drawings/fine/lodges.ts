// The lodges in version 2, at each level. The element takes over here too. The doorstep is at 0,0, and everything
// repeats every two seconds.
import type { SpecialType, UnitType } from '../../../sim';
import type { Tribe } from '../drawFigure';
import { type Look, pick } from '../levels';
import { type LevelledUnit, SHELL } from '../levelUnits';
import { blob, Brush, type Cloth, CLOTHS, type Color, curve, cycle, DARK, disc, type Glow, mix, type Point, poly, TAU, tube, wave, WOOD } from './brush';
import { bolt } from './figures';
import { beakedSkull, blades, boulder, broadSkull, cloud, ear, fangedSkull, fin, fireWheel, funnel, greatWave, hornedSkull, monolith, wideHorns } from './parts';

const { fire: FIRE, water: WATER, earth: EARTH, air: AIR } = CLOTHS;

type Sway = (k: number) => number;
type Lodge = (brush: Brush, level: Look, time: number, sway: Sway) => void;

export function doorway(brush: Brush, w: number, h: number, time: number, glow: Glow, edge: Color = mix(glow[2], DARK, 0.55)): void {
  const p = (k: number, up: number) => poly([[-w * k, 10], [-w * 0.88 * k, -h * 0.74 * up], [0, -h * up], [w * 0.92 * k, -h * 0.74 * up], [w * 1.04 * k, 10]]);
  brush.light(p(1, 1), DARK);
  brush.light(p(0.7, 0.78), glow[2], edge, [0, 10, 0, -h * 0.8]);
  brush.light(p(0.44, 0.56), glow[1], glow[2], [0, 10, 0, -h * 0.6]);
  // Light falls out of the door.
  brush.faint(0.5 + 0.08 * wave(time * 2), () => { brush.light(poly([[-w * 0.6, 10], [w * 0.62, 10], [w * 1.3, 25], [-w * 1.3, 25]]), glow[1], '#2a2430', [0, 8, 0, 26]); });
}

export const stitches = (brush: Brush, points: readonly Point[], color: Color, every = 2): void => {
  curve(points, 5).forEach(([x, y], i) => { if (i % every === 0) brush.stroke([[x - 4, y - 1], [x + 4, y + 1]], color, 2.6, 0.9); });
};

export function torch(brush: Brush, x: number, time: number, k: number, high = 62, w = 24, h = 40): void {
  brush.fill(tube([[x, 14], [x - 1, -high]], [9, 7]), WOOD, { size: 0.5 });
  brush.fill(tube([[x - 1, -high + 14], [x - 1, -high - 2]], [13, 19]), '#6b4028', { size: 0.5 });
  brush.fire(x - 1, -high + 2, w, h, time + k, 3, { light: 0.45 });
}

export interface Tent {
  /** Middle, side in the dark, side in the light. */
  hides: readonly [Color, Color, Color];
  /** What the hides turn into at the bottom. */
  low: readonly [Color, Color, Color];
  patch: Color;
  seams: readonly [Color, Color];
  hem: Cloth;
  /** The teeth on the hem. */
  teeth: readonly [Color, Color];
  awning: readonly [Color, Color];
  glow: Glow;
  size?: number;
  /** More details that can't leave the hides. */
  inside?: () => void;
}

/** Hides of different colours, sewn together and stretched over ribs. */
export function tent(brush: Brush, time: number, { hides, low, patch, seams, hem, teeth, awning, glow, size = 1, inside }: Tent): void {
  const p = (list: readonly Point[]) => list.map(([x, y]): Point => [x * size, y > 0 ? y : y * size]);
  for (const [x, lean] of [[-74, -24], [82, 24]] as const) brush.horn(p([[x, -80], [x * 1.05, -150], [x * 0.62 - lean, -206]]), [15, 13, 2.5], { rings: 0, dark: '#b8926a' });
  brush.halo(4, -168 * size, 46, 0.5, glow[1]);
  brush.fill(blob(p([[-134, 10], [-122, -64], [-74, -132], [-16, -162], [28, -164], [84, -128], [124, -62], [136, 10]]), 8), hides[0], {
    to: low[0], axis: [50, -160 * size, -40, 10],
    inside: () => {
      brush.light(blob(p([[-140, 14], [-128, -66], [-72, -140], [-56, -100], [-76, -40], [-82, 14]]), 8), hides[1], low[1], [-60, -140 * size, -110, 10]);
      brush.light(blob(p([[72, -142], [130, -66], [142, 14], [92, 14], [84, -50], [60, -104]]), 8), hides[2], low[2], [80, -140 * size, 110, 10]);
      brush.light(poly(p([[-40, -140], [-8, -152], [2, -118], [-32, -108]])), patch);
      stitches(brush, p([[-66, -134], [-54, -100], [-76, -40], [-82, 10]]), seams[0]);
      stitches(brush, p([[66, -136], [58, -104], [84, -50], [92, 10]]), seams[1]);
      for (const line of [[[-40, -140], [-8, -152]], [[-32, -108], [2, -118]]] as Point[][]) stitches(brush, p(line), seams[1]);
      inside?.();
      // A painted hem.
      brush.light(poly([[-190, 14], [-190, -22], [190, -22], [190, 14]]), hem.main, hem.dark, [0, -22, 0, 12]);
      for (let i = 0; i < 18; i++) brush.light(poly([[-190 + i * 22, 12], [-179 + i * 22, -14], [-168 + i * 22, 12]]), teeth[i % 2 ? 0 : 1]);
      brush.stroke([[-190, -22], [190, -22]], hem.light, 3);
    },
  });
  // The hole for the smoke, and ribs in front.
  brush.light(blob(p([[-20, -160], [6, -172], [32, -162], [6, -150]]), 7), mix(low[0], DARK, 0.4));
  brush.light(disc(6 * size, -160 * size, 15, 5), glow[1]);
  for (const [x, lean] of [[-126, -20], [130, 20]] as const) {
    brush.horn(p([[x, 12], [x * 1.08, -72], [x * 0.88, -132], [x * 0.6 - lean, -172]]), [18, 17, 12, 2.5], { rings: 0 });
    for (const y of [-20, -28]) brush.fill(tube([[x * 1.05 * size - 9, y], [x * 1.05 * size + 9, y - 2]], [6, 6]), '#8a5638', { size: 0.3 });
  }
  doorway(brush, 45, 80, time, glow);
  // An awning over the door.
  brush.fill(blob([[-68, -46], [-48, -84], [0, -100], [50, -84], [72, -44], [52, -58], [34, -48], [14, -62], [-4, -50], [-24, -62], [-42, -48], [-54, -60]], 9), awning[0], { to: awning[1], axis: [0, -96, 0, -46] });
}

const worn = (brush: Brush, at: Point, scale: number, paint: () => void) => { brush.at(at, 0, paint, scale); };
const cracked = (brush: Brush, glow: Glow) => { for (const p of [[[-112, -26], [-118, -64], [-94, -100]], [[-118, -64], [-134, -80]], [[112, -28], [116, -62], [98, -86]], [[-58, -140], [-40, -172]], [[44, -166], [56, -132], [44, -116]]] as Point[][]) brush.crack(p, 8, glow); };

// ---------- Ember Dancer ----------

const RED: Tent = { hides: ['#ee5a34', '#b5341f', '#ff8a4a'], low: ['#9a2a22', '#7c1f22', '#d5462a'], patch: '#c98a55', seams: ['#ffd9a0', '#7c1f22'], hem: EARTH, teeth: ['#fdf3dc', FIRE.main], awning: ['#c63a24', '#8a2527'], glow: FIRE.glow };
const fireEars = (brush: Brush, sway: Sway, colors: readonly [Color, Color, Color, Color]) => {
  ear(brush, [-17, -48], [-34 + sway(0) * 0.4, -92], 12, colors[0], colors[2], -2);
  ear(brush, [8, -58], [4 + sway(1) * 0.4, -106], 14, colors[1], colors[3], 2);
};
const EARS = ['#a42c22', FIRE.main, '#5c1a26', '#6e1c26'] as const;

const melee: Lodge = (brush, level, time, sway) => {
  brush.ground(pick(level, 156, 178, 190));
  if (level === 1) {
    tent(brush, time, RED);
    torch(brush, -92, time, 0);
    torch(brush, 96, time, 0.4);
    worn(brush, [-18, -58], 1.42, () => { fireEars(brush, sway, EARS); fangedSkull(brush, { lit: FIRE.glow[1] }); });
    return;
  }
  if (level === 2) {
    // The roof has caught fire.
    ([[-66, -146, 76, 96], [70, -148, 76, 92], [4, -168, 88, 132]] as const).forEach(([x, y, w, h], i) => { brush.fire(x, y, w, h, time + i * 0.33, 0, { light: 0.3 }); });
    tent(brush, time, { ...RED, size: 1.13, inside: () => { cracked(brush, FIRE.glow); } });
    torch(brush, -108, time, 0, 76, 34, 58);
    torch(brush, 112, time, 0.4, 76, 34, 58);
    worn(brush, [-24, -70], 1.72, () => { brush.fire(-18, -40, 48, 66, time, -26, { light: 0.2, sparks: 2 }); fireEars(brush, sway, EARS); fangedSkull(brush, { lit: FIRE.glow[1], marks: FIRE.glow }); });
    return;
  }
  // Only burnt ribs are left, around a fire that never goes out, with the wheel above it.
  fireWheel(brush, [0, -196], 92, (time * TAU) / 8, time);
  const CHAR = '#3a1420';
  brush.fill(blob([[-142, 8], [-132, -70], [-84, -132], [0, -152], [84, -132], [132, -70], [142, 8]], 7), '#54202c', { to: '#250c16', axis: [0, -150, 0, 8] });
  brush.fire(0, 2, 164, 196, time, 0, { light: 0.2, sparks: 6 });
  for (const [x, top, lean] of [[-128, -160, -20], [-80, -200, -22], [84, -200, 22], [132, -160, 22]] as const) {
    const p: Point[] = [[x, 10], [x * 1.16, top * 0.55], [x * 0.9, top * 0.95], [x * 0.55 - lean, top * 1.1]];
    brush.fill(tube(p, [30, 27, 20, 3]), CHAR);
    brush.crack(curve(p, 3), 6, FIRE.glow);
  }
  for (const [x, r] of [[-152, 28], [-110, 21], [114, 22], [154, 28]] as const) boulder(brush, [x, 6], r, { dark: 0.2, crack: FIRE.glow });
  worn(brush, [-28, -54], 1.78, () => { fireEars(brush, sway, [CHAR, '#54202c', FIRE.glow[2], FIRE.glow[1]]); fangedSkull(brush, { lit: FIRE.glow[1], marks: FIRE.glow }); });
};

// ---------- Wind Slinger ----------

const PALE: Tent = { hides: ['#d8f3eb', '#8fcdc8', '#f6fffb'], low: ['#7fb9b9', '#4f8d94', '#a4d8d2'], patch: '#f0a45c', seams: ['#e4482a', '#3f7f86'], hem: FIRE, teeth: ['#fdf3dc', '#ffb35c'], awning: ['#e4602f', '#a3331f'], glow: FIRE.glow };
/** A pole with a pinwheel, and a streamer that shows where the wind blows. */
function windPole(brush: Brush, x: number, high: number, r: number, time: number, sway: Sway, k: number): void {
  brush.fill(tube([[x, 14], [x, -high]], [9, 7]), WOOD, { size: 0.5 });
  const p: Point[] = [[x, -high + 22], [x + 18, -high + 26 + sway(k)], [x + 36, -high + 20 + sway(k + 1.2)], [x + 54, -high + 26 + sway(k + 2.4) * 1.4]];
  brush.fill(tube(p, [10, 12, 10, 2]), k % 2 ? FIRE.light : FIRE.main, { size: 0.4 });
  blades(brush, [x, -high], r, (time / 2) * TAU + k, k % 2);
}
const plumes = (brush: Brush, sway: Sway, s: number, count: number) => {
  ([[-28, -106, 0], [-54, -94, 1], [-68, -72, 0], [-68, -48, 1], [-58, -24, 0]] as const).slice(0, count).forEach(([x, y, hot], i) => { brush.feather([-8, -56 + i * 6], [x * s + sway(i) * 0.5, y * s + sway(i + 1) * 0.5], 18, hot ? FIRE.main : AIR.light, hot ? FIRE.dark : AIR.mid, hot ? undefined : FIRE.light); });
};
/** Feathers along the edge of the awning. */
const fringe = (brush: Brush, sway: Sway) => { [-58, -40, -20, 0, 21, 42, 60].forEach((x, i) => { brush.feather([x, -58 - (1 - Math.abs(x) / 60) * 6], [x * 1.05 + sway(i) * 0.5, -34 - (1 - Math.abs(x) / 60) * 8], 13, i % 2 ? AIR.light : FIRE.light, i % 2 ? AIR.mid : FIRE.mid); }); };

const ranged: Lodge = (brush, level, time, sway) => {
  brush.ground(pick(level, 156, 178, 172));
  if (level === 1) {
    tent(brush, time, PALE);
    fringe(brush, sway);
    windPole(brush, -96, 84, 21, time, sway, 0);
    windPole(brush, 100, 78, 21, time, sway, 1);
    worn(brush, [-22, -58], 1.3, () => { plumes(brush, sway, 0.9, 4); beakedSkull(brush, { lit: FIRE.glow[1] }); });
    return;
  }
  if (level === 2) {
    // Wind blows out of the roof, and pulls at the hides.
    ([[-70, -150, -1], [-30, -192, -1], [44, -190, 1], [84, -150, 1]] as const).forEach(([x, y, d], i) => { brush.gust([[x * 0.6, y + 40], [x, y - 10], [x + d * 40, y - 42 + sway(i)], [x + d * 98, y - 36 + sway(i + 1) * 2]], 27); });
    tent(brush, time, { ...PALE, size: 1.13, inside: () => { for (let i = 0; i < 3; i++) brush.gust([[-150, -40 - i * 42], [-60, -56 - i * 42 + sway(i)], [40, -40 - i * 42 - sway(i + 1)], [150, -58 - i * 42]], 11); } });
    fringe(brush, sway);
    windPole(brush, -116, 104, 27, time, sway, 0);
    windPole(brush, 118, 96, 27, time, sway, 1);
    blades(brush, [6, -222], 44, (time / 2) * TAU, 1);
    worn(brush, [-28, -72], 1.56, () => { plumes(brush, sway, 1.1, 5); beakedSkull(brush, { lit: FIRE.glow[1], marks: FIRE.glow }); });
    return;
  }
  // The hides are gone. A whirlwind lives between the ribs, and carries the blades.
  brush.fill(blob([[-122, 8], [-110, -40], [-60, -66], [0, -74], [60, -66], [110, -40], [122, 8]], 7), '#3a6a76', { to: SHELL.ranged, axis: [0, -70, 0, 8] });
  for (const [x, top, lean] of [[-84, -120, 20], [88, -120, -20]] as const) brush.horn([[x * 0.8, 6], [x * 1.12, top * 0.5], [x * 1.12, top], [x * 1.12 - lean * 1.3, top * 1.3]], [20, 18, 12, 2.5], { rings: 1, dark: '#a9835c' });
  funnel(brush, 262, 44, 146, time, 9, 32);
  [0, 1, 2, 3].forEach((i) => { const a = (time / 4 + i / 4) * TAU; blades(brush, [Math.cos(a) * 134, -206 + Math.sin(a) * 34], 28, time * TAU, i % 2); });
  for (const [x, top, lean] of [[-128, -178, 34], [132, -178, -34]] as const) brush.horn([[x * 0.86, 12], [x * 1.12, top * 0.5], [x * 1.12, top], [x * 1.12 - lean * 1.3, top * 1.3]], [24, 21, 14, 2.5], { rings: 2 });
  worn(brush, [-34, -56], 1.62, () => { [0, 1, 2].forEach((i) => { brush.gust([[-6, -56 + i * 10], [-34, -78 + i * 18 + sway(i)], [-66, -80 + i * 26], [-92, -104 + i * 38 + sway(i + 2)]], 21); }); beakedSkull(brush, { lit: FIRE.glow[1], marks: FIRE.glow }); });
};

// ---------- Tide Spear ----------

const BLUE: Tent = { hides: ['#3f98e6', '#1f5fae', '#7fc8f8'], low: ['#1a4c92', '#16356e', '#3a86d0'], patch: '#bfe9de', seams: ['#d6fff5', '#14295a'], hem: AIR, teeth: ['#ffffff', '#2f86dc'], awning: ['#2467b6', '#163c7c'], glow: WATER.glow };
/** Rows of scales on the hides. */
const scales = (brush: Brush, rows = 4) => { for (let y = 0; y < rows; y++) for (let x = -4; x < 5; x++) brush.stroke(curve([[x * 30 + (y % 2) * 15 - 15, -44 - y * 26], [x * 30 + (y % 2) * 15, -30 - y * 26], [x * 30 + (y % 2) * 15 + 15, -44 - y * 26]], 4), '#a8ecff', 2.4, 0.32); };
/** A lamp of water on a pole of bone. */
function waterLamp(brush: Brush, x: number, high: number, r: number, time: number): void {
  brush.horn([[x, 14], [x + 3, -high * 0.5], [x, -high]], [9, 8, 6], { rings: 3 });
  brush.halo(x, -high - r, r * 2.6, 0.7, WATER.halo);
  brush.light(disc(x, -high - r + 2, r * 1.08), '#175fc4');
  brush.light(disc(x, -high - r + 2, r * 0.92), WATER.glow[2]);
  brush.light(disc(x, -high - r + 5 + wave(time, x) * 1.5, r * 0.8, r * 0.62), WATER.glow[1]);
  brush.light(disc(x - r * 0.34, -high - r * 1.36, r * 0.24), '#ffffff');
  for (let i = 0; i < 2; i++) { const up = cycle(time / 2, i / 2); brush.light(disc(x + (i ? 1 : -1) * r * 0.3, -high - r * 0.4 - up * r * 1.2, r * 0.13 * (1 - up)), '#ffffff'); }
}
function falls(brush: Brush, points: readonly [Point, Point, Point, Point], width: number, time: number): void {
  brush.stream(points, points.map((_, i) => width * (0.6 + i * 0.16)), time, 4);
  const [x, y] = points[3];
  brush.foam(Array.from({ length: 5 }, (_, i) => { const t = cycle(time, i / 5); return [x + (i - 2) * width * 0.42, y - Math.sin(t * Math.PI) * 14, 8 * (1 - t * 0.5)] as const; }));
}
function pool(brush: Brush, w: number, time: number): void {
  brush.light(disc(0, 8, w, 25), '#175fc4');
  brush.light(disc(0, 8, w * 0.94, 20), WATER.glow[2]);
  for (let i = 0; i < 2; i++) { const grow = cycle(time / 2, i / 2); const { g } = brush; g.lineWidth = 4 * (1 - grow) + 0.5; g.strokeStyle = WATER.glow[1]; g.stroke(disc(0, 8, w * (0.4 + grow * 0.5), 18 * (0.4 + grow * 0.5))); }
}

const antiArmor: Lodge = (brush, level, time, sway) => {
  brush.ground(pick(level, 156, 186, 200));
  if (level === 1) {
    tent(brush, time, { ...BLUE, inside: () => { scales(brush); } });
    waterLamp(brush, -92, 58, 13, time);
    waterLamp(brush, 98, 56, 13, time + 0.7);
    worn(brush, [-14, -58], 1.32, () => { fin(brush, sway, 0.9, false); hornedSkull(brush, { lit: WATER.glow[1] }); });
    return;
  }
  if (level === 2) {
    // A spring has broken through the roof.
    pool(brush, 192, time);
    tent(brush, time, { ...BLUE, size: 1.13, inside: () => { scales(brush, 6); cracked(brush, WATER.glow); } });
    falls(brush, [[-30, -196], [-78, -172], [-118, -96], [-128, 6]], 36, time);
    falls(brush, [[34, -198], [82, -170], [122, -94], [132, 6]], 36, time + 0.5);
    const s = (k: number) => Math.sin(time * TAU + k) * 6;
    brush.light(blob([[-54, -182], [-30, -224 + s(0)], [2, -250 + s(1)], [34, -224 + s(2)], [56, -182], [0, -170]]), '#175fc4');
    brush.light(blob([[-42, -186], [-24, -216 + s(0)], [2, -238 + s(1)], [28, -216 + s(2)], [44, -186], [0, -176]]), WATER.glow[2]);
    brush.light(blob([[-22, -190], [-10, -212 + s(0)], [4, -224 + s(1)], [16, -210 + s(2)], [26, -190], [0, -184]]), WATER.glow[1]);
    brush.foam([[-22, -222 + s(0), 8], [2, -240 + s(1), 10], [26, -222 + s(2), 8]]);
    waterLamp(brush, -94, 50, 15, time);
    waterLamp(brush, 100, 48, 15, time + 0.7);
    worn(brush, [-22, -70], 1.6, () => { fin(brush, sway, 1.1, true); hornedSkull(brush, { lit: WATER.glow[1], marks: WATER.glow }); });
    return;
  }
  // A great wave stands over it and never breaks.
  pool(brush, 206, time);
  brush.at([-34, 4], 0, () => { greatWave(brush, 1.42, time); });
  for (const [x, top, lean] of [[-86, -150, -22], [-34, -190, -10], [128, -150, 26]] as const) brush.horn([[x, 10], [x * 1.12, top * 0.55], [x * 0.86 + 6, top * 0.95], [x * 0.55 - lean, top * 1.14]], [21, 18, 13, 2.5]);
  brush.fill(blob([[-78, 12], [-68, -72], [0, -114], [78, -78], [96, 12]], 7), '#1f4a86', { to: SHELL.antiArmor, axis: [0, -110, 0, 12], inside: () => { scales(brush); brush.crack([[56, -80], [66, -48], [54, -30], [72, -4]], 6, WATER.glow); } });
  doorway(brush, 47, 80, time, WATER.glow);
  brush.foam([[-150, 16, 9], [-120, 20, 11], [-88, 22, 9], [92, 22, 10], [122, 20, 12], [152, 15, 9]].map(([x = 0, y = 0, r = 0], i) => [x, y + wave(time * 2, i) * 2, r]));
  worn(brush, [-22, -74], 1.62, () => { fin(brush, sway, 1.2, true); hornedSkull(brush, { lit: WATER.glow[1], marks: WATER.glow }); });
};

// ---------- Stone Bearer ----------

const GREEN: Tent = { hides: ['#8ab546', '#577d36', '#b5da68'], low: ['#4b6c34', '#36502d', '#74993e'], patch: '#c9974f', seams: ['#eaf5b8', '#2b4029'], hem: WATER, teeth: ['#fdf3dc', '#7bdcf5'], awning: ['#5f8636', '#36502d'], glow: WATER.glow };
/** Stones piled up, with a light in a hollow. */
function cairn(brush: Brush, x: number, s: number, time: number): void {
  boulder(brush, [x, 2], 19 * s, { moss: false });
  boulder(brush, [x + 1, -19 * s], 14 * s, { moss: false, tint: '#b7c2c9' });
  brush.halo(x, -39 * s, 26 * s, 0.6 + 0.12 * wave(time, x), WATER.halo);
  brush.light(disc(x, -38 * s, 8 * s, 9 * s), WATER.glow[2]);
  brush.light(disc(x, -38 * s, 5 * s, 6 * s), WATER.glow[0]);
  boulder(brush, [x - 1, -51 * s], 11 * s);
}
const mossy = (brush: Brush) => { brush.light(blob([[-90, -120], [-40, -180], [40, -184], [96, -124], [70, -112], [54, -132], [30, -116], [8, -138], [-16, -120], [-38, -134], [-58, -106]], 7), EARTH.light, EARTH.main, [0, -170, 0, -110]); };

const armored: Lodge = (brush, level, time) => {
  brush.ground(pick(level, 156, 186, 204));
  if (level === 1) {
    tent(brush, time, { ...GREEN, inside: () => { mossy(brush); } });
    cairn(brush, -96, 1, time);
    cairn(brush, 102, 0.94, time);
    worn(brush, [-14, -56], 1.14, () => { wideHorns(brush, 0.7, WATER); broadSkull(brush, { lit: WATER.glow[1] }); });
    return;
  }
  if (level === 2) {
    // Slabs lean against the hides.
    monolith(brush, [-116, -20], 62, 184, 26, { dark: 0.16 });
    monolith(brush, [118, -20], 62, 176, -26, { dark: 0.24 });
    tent(brush, time, { ...GREEN, size: 1.08, inside: () => { mossy(brush); } });
    monolith(brush, [-142, 12], 62, 118, 22, { crack: WATER.glow });
    monolith(brush, [146, 12], 62, 110, -22, { dark: 0.06, crack: WATER.glow });
    cairn(brush, -96, 1.06, time);
    cairn(brush, 100, 1, time);
    worn(brush, [-16, -76], 1.5, () => { wideHorns(brush, 1, WATER); broadSkull(brush, { lit: WATER.glow[1], marks: WATER.glow }); });
    return;
  }
  // The lodge is inside a mountain now.
  monolith(brush, [-62, -40], 98, 262, -22, { dark: 0.3 });
  monolith(brush, [78, -40], 98, 236, 26, { dark: 0.34 });
  monolith(brush, [6, -30], 118, 310, 4, { dark: 0.16 });
  for (const [x, y, s] of [[24, -334, 1.2], [-16, -308, 0.85], [116, -268, 1], [-82, -294, 0.9]] as const) tree(brush, [x, y], s);
  monolith(brush, [-124, 0], 86, 190, -18, { dark: 0.16, crack: EARTH.glow });
  monolith(brush, [130, 0], 86, 176, 18, { dark: 0.2, crack: EARTH.glow });
  falls(brush, [[40, -262], [58, -190], [86, -110], [100, 6]], 30, time);
  brush.fill(blob([[-100, 12], [-92, -92], [-20, -148], [56, -116], [80, -40], [84, 12]], 6), '#6d6f68', { to: '#34363f', axis: [0, -140, 0, 12], inside: () => { brush.light(blob([[-110, -70], [-90, -110], [-20, -166], [60, -130], [84, -70], [56, -84], [40, -104], [10, -96], [-20, -122], [-50, -92], [-76, -88]], 7), EARTH.light, EARTH.mid, [0, -150, 0, -80]); } });
  doorway(brush, 50, 84, time, WATER.glow);
  for (const [x, h, dark] of [[-162, 74, 0.06], [-108, 48, 0], [154, 66, 0.08]] as const) monolith(brush, [x, 16], 48, h, x < 0 ? 8 : -8, { dark, crack: x === -108 ? null : EARTH.glow });
  worn(brush, [-17, -84], 1.56, () => { wideHorns(brush, 1.22, WATER); broadSkull(brush, { lit: WATER.glow[1], marks: EARTH.glow }); });
};

/** A small pine. */
export function tree(brush: Brush, at: Point, s: number, dark = 0): void {
  brush.at(at, 0, () => {
    brush.light(tube([[0, 4], [0, -8]], [5, 4]), '#5a3a2c');
    [[16, -5, '#2f6a3f'], [13, -17, '#418046'], [8, -29, '#5a9a4c']].forEach(([r, y, color]) => { const [w, h] = [Number(r), Number(y)]; brush.fill(poly([[-w, h], [-w * 0.4, h - 3], [0, h - 17], [w * 0.4, h - 3], [w, h], [0, h + 3]]), mix(String(color), '#141030', dark), { size: 0.4 }); });
  }, s);
}

const LODGES: Record<LevelledUnit, Lodge> = { melee, ranged, antiArmor, armored };

export function drawFineLodge(g: CanvasRenderingContext2D, type: Exclude<UnitType, SpecialType>, level: Look, time: number): void {
  const brush = new Brush(g);
  const sway: Sway = (k) => Math.sin(time * Math.PI + k) * 4;
  if (type !== 'stormcaller') { LODGES[type](brush, level, time, sway); return; }
  // A Wind Slinger's lodge under a thundercloud of its own.
  brush.ground(166);
  tent(brush, time, { ...PALE, hides: ['#a9bfd4', '#66809c', '#d3e3ee'], low: ['#566f8c', '#3a4f6c', '#7f9ab4'], patch: '#ffb35c', awning: ['#3f5674', '#26364e'], teeth: ['#ffe08a', '#e4482a'], hem: { ...FIRE, main: '#33435f', dark: '#222c44', light: '#ffb02c' } });
  fringe(brush, sway);
  windPole(brush, -98, 86, 21, time, sway, 0);
  windPole(brush, 102, 80, 21, time, sway, 1);
  const beat = Math.floor(time * 4);
  if (beat % 4 < 2) bolt(brush, [-92, -232], [-128, -110], 9, beat);
  if (beat % 4 > 1) bolt(brush, [96, -232], [126, -112], 9, beat + 3);
  if (beat % 8 === 1) bolt(brush, [6, -228], [4, -168], 8, beat);
  worn(brush, [-22, -58], 1.3, () => { plumes(brush, sway, 0.9, 4); beakedSkull(brush, { lit: FIRE.glow[1], marks: FIRE.glow }); });
  cloud(brush, [0, -270], 2.1, time, 0.5);
}

// ---------- What both players have ----------

/** The colours of each player's own hides: yours are blue, the enemy's red. */
export const TRIBE_CLOTH: Record<Tribe, Cloth> = {
  0: { light: '#8fd0ec', main: '#4f97bd', mid: '#3a7a9e', dark: '#285674', deep: '#173548', glow: ['#f1fbff', '#7fd2ff', '#2b7fe0'], halo: '#7fd2ff' },
  1: { light: '#ec8068', main: '#c04a3a', mid: '#9a3534', dark: '#6e2430', deep: '#451420', glow: ['#fff1df', '#ff7a55', '#df2a2c'], halo: '#ff7a55' },
};
/** Yours is round and the enemy's is jagged, like the rings on the road. */
export function tribeSign(brush: Brush, [x, y]: Point, r: number, tribe: Tribe): void {
  const { light, deep } = TRIBE_CLOTH[tribe];
  if (tribe === 0) {
    brush.light(disc(x, y, r), light);
    brush.light(disc(x, y, r * 0.62), deep);
    brush.light(disc(x, y, r * 0.34), '#f1fbff');
    return;
  }
  const star = (k: number) => poly(Array.from({ length: 8 }, (_, i): Point => { const a = (i / 8) * TAU; const d = r * k * (i % 2 ? 0.52 : 1.36); return [x + Math.sin(a) * d, y - Math.cos(a) * d]; }));
  brush.light(star(1), '#ffb08a');
  brush.light(star(0.52), deep);
}

/** A banner on a pole that shows whose something is. It hangs from `high` above 0. */
export function banner(brush: Brush, x: number, high: number, w: number, long: number, tribe: Tribe, sway: Sway, k = 0): void {
  const c = TRIBE_CLOTH[tribe];
  brush.fill(tube([[x, 12], [x, -high - 14]], [9, 7]), WOOD, { size: 0.5 });
  brush.fill(tube([[x - w * 0.62, -high], [x + w * 0.62, -high]], [6, 6]), WOOD, { size: 0.4 });
  const s = sway(k);
  brush.fill(poly([[x - w * 0.5, -high + 2], [x + w * 0.5, -high + 2], [x + w * 0.46 + s, -high + long * 0.8], [x + s, -high + long], [x - w * 0.46 + s, -high + long * 0.8]]), c.main, {
    to: c.dark, axis: [0, -high, 0, -high + long], size: 0.6,
    inside: () => { brush.stroke([[x - w, -high + 8], [x + w, -high + 8]], c.light, 4); brush.stroke([[x - w * 0.5 + s, -high + long * 0.72], [x + s, -high + long * 0.92], [x + w * 0.5 + s, -high + long * 0.72]], c.light, 4); },
  });
  tribeSign(brush, [x + s * 0.5, -high + long * 0.45], w * 0.25, tribe);
}
