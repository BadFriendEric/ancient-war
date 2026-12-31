// The pieces of the units' tricks, drawn around 0,0.
import { blob, disc, mix, Pen, type Point, poly, tube } from './draw';
import { BONE, crest, PALETTES, ROCK, skull } from './drawFigure';
import { funnel, gust, monolith, WIND_EDGE } from './levelUnits';
import type { Paint, Picture } from './sparks';

const { fire: FIRE, water: WATER, earth: EARTH, air: AIR } = PALETTES;
const lit = { glow: true };
const bright = { bright: true };
const TAU = Math.PI * 2;
/** Pictures of each trick that moves. */
export const TRICK_FRAMES = 6;

type Film = (t: number) => Paint;

/** Flames that cling to whoever was hit. Stands on 0,45. */
const kindle: Film = (t) => (g) => {
  const pen = new Pen(g);
  // Around its feet and on its back, so that the face stays visible.
  pen.flame([-25, 42], 23, 44, t, FIRE.glow, -8);
  pen.flame([26, 42], 21, 38, t + 0.4, FIRE.glow, 6);
  pen.flame([2, 46], 20, 24, t + 0.6, FIRE.glow, 0);
  pen.flame([0, -34], 27, 40, t + 0.7, FIRE.glow, -8);
  for (const [x, y, k] of [[-30, -4, 0], [16, -46, 0.35], [31, 2, 0.7]] as const) {
    const p = (t + k) % 1;
    pen.fill(disc(x, y - p * 16, 4 * (1 - p)), FIRE.glow[1], lit);
  }
};

/** The dancer's skull, all on fire. */
const blazeSkull: Paint = (g) => {
  const pen = new Pen(g);
  pen.flame([-4, 46], 96, 128, 0.2, FIRE.glow, -10);
  pen.at([-26, 56], 0, () => {
    const wear = { pen, type: 'melee' as const, main: FIRE, second: EARTH, sway: () => 0, time: 0.3, angry: true };
    crest(wear);
    pen.fill(blob([[-6, -20], [10, -8], [40, 0], [48, -10], [30, -16], [8, -28]], 8), BONE, bright);
    skull(wear, FIRE.glow[0]);
  }, 1.15);
};

/** Tongues of fire running outwards along the ground, already lying flat. */
const blazeRing: Paint = (g) => {
  const pen = new Pen(g);
  const tongues = (r: number, long: number, color: string) => {
    const points: Point[] = [];
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * TAU;
      points.push([Math.cos(a) * r, Math.sin(a) * r * 0.4], [Math.cos(a + 0.26) * (r + long), Math.sin(a + 0.26) * (r + long) * 0.4]);
    }
    for (let i = 14; i >= 0; i--) { const a = (i / 14) * TAU; points.push([Math.cos(a) * r * 0.72, Math.sin(a) * r * 0.29]); }
    pen.fill(poly(points), color, lit);
  };
  tongues(66, 26, FIRE.glow[2]);
  tongues(62, 15, FIRE.glow[1]);
};

/** The mark of one of the twin blades: a crescent that is thin at both ends. */
const cut = (fiery: boolean): Paint => (g) => {
  const pen = new Pen(g);
  const moon = (k: number) => blob([[-44, 12], [-20, -10 * k], [8, -15 * k], [44, 8], [10, -3], [-18, 1]]);
  pen.fill(moon(1.5), fiery ? FIRE.glow[2] : WIND_EDGE, lit);
  pen.fill(moon(1.05), fiery ? FIRE.glow[0] : AIR.glow[0], lit);
};

/** Stands on 0,84. */
const twister: Film = (t) => (g) => {
  const pen = new Pen(g);
  g.translate(0, 84);
  funnel(pen, 140, 14, 62, t, 7, 24);
  for (const k of [0, 0.5]) { const a = (t + k) * TAU; pen.fill(poly([[Math.cos(a) * 58 - 6, -96 + Math.sin(a) * 14], [Math.cos(a) * 58 + 5, -102 + Math.sin(a) * 14], [Math.cos(a) * 58 + 2, -90 + Math.sin(a) * 14]]), FIRE.glow[1], lit); }
};

/** Three slabs that slam together in front of its body, facing right. */
const slab: Paint = (g) => {
  const pen = new Pen(g);
  pen.fill(poly([[-16, -44], [10, -50], [20, -16], [-10, -12]]), mix(ROCK, '#ffffff', 0.22));
  pen.fill(poly([[-10, -13], [21, -17], [26, 16], [-6, 18]]), mix(ROCK, '#ffffff', 0.08));
  pen.fill(poly([[-8, 17], [24, 15], [14, 46], [-14, 44]]), ROCK);
  pen.fill(poly([[-16, -44], [10, -50], [14, -37], [2, -40], [-8, -34]]), EARTH.main);
  pen.stroke([[18, -36], [28, -8], [28, 12], [17, 40]], '#ffffff', 5);
};

/** A shield of small stones and leaves, for whoever stands near a Living Wall. */
const guard: Paint = (g) => {
  const pen = new Pen(g);
  pen.fill(tube([[-6, -38], [14, -22], [19, 0], [14, 22], [-6, 38]], [3, 9, 11, 9, 3]), EARTH.glow[2], lit);
  pen.fill(tube([[-3, -32], [13, -19], [17, 0], [13, 19], [-3, 32]], [1, 4, 5, 4, 1]), EARTH.glow[0], lit);
  for (const [x, y, r] of [[2, -31, 0.5], [18, -12, 0], [18, 13, -0.2], [2, 31, -0.6]] as const) pen.at([x, y], r, () => { pen.fill(blob([[-8, 0], [0, -6], [9, 0], [0, 6]]), EARTH.glow[1], lit); });
};

/** A small standing stone at the edge of a Living Wall. Stands on 0,22. */
const menhir: Paint = (g) => { monolith(new Pen(g), [0, 22], 22, 42, 2, { crack: EARTH.glow[1] }); };

/** A whirlpool, already lying flat. */
const whirl: Film = (t) => (g) => {
  const pen = new Pen(g);
  pen.fill(disc(0, 0, 58, 21), WATER.glow[2], lit);
  for (let arm = 0; arm < 3; arm++) {
    const points = Array.from({ length: 9 }, (_, i): Point => {
      const a = (arm / 3) * TAU + i * 0.42 + (t * TAU) / 3;
      const r = 54 * (1 - i / 9.5);
      return [Math.cos(a) * r, Math.sin(a) * r * 0.36];
    });
    pen.fill(tube(points, points.map((_, i) => 8 * Math.sin(((i + 1) / 10) * Math.PI))), arm ? WATER.glow[1] : AIR.glow[0], lit);
  }
  pen.fill(disc(0, 1, 13, 5), WATER.deep, lit);
};

/** Arms of water reach up, close, and pull down. Stands on 0,46. */
const grasp: Film = (t) => (g) => {
  const pen = new Pen(g);
  const rise = Math.sin(Math.min(1, t * 1.5) * Math.PI * 0.5) * (t > 0.62 ? 1 - (t - 0.62) / 0.42 : 1);
  const close = Math.min(1, t * 1.6);
  for (const [side, tall] of [[-1, 78], [1, 66]] as const) {
    const top = 46 - tall * rise;
    const wrist: Point = [side * (34 - close * 20), top];
    const points: Point[] = [[side * 34, 46], [side * (42 - close * 6), 46 - tall * rise * 0.55], wrist, [side * (18 - close * 26), top + 12 * rise]];
    pen.fill(tube(points, [20, 16, 11, 3]), WATER.glow[2], lit);
    pen.fill(tube(points, [10, 8, 5, 1]), WATER.glow[1], lit);
    // Fingers.
    for (const k of [0, 1]) pen.fill(tube([wrist, [wrist[0] - side * 12, top - 6 + k * 14], [wrist[0] - side * 22, top + 3 + k * 16]], [8, 6, 1]), WATER.glow[k ? 1 : 2], lit);
  }
};

/** A low wave that runs along the road to the right. Stands on 0,34. */
const breaker: Film = (t) => (g) => {
  const pen = new Pen(g);
  const w = (k: number) => Math.sin(t * TAU + k) * 3;
  g.translate(0, 34);
  pen.fill(blob([[-74, 4], [-52, -20 + w(0)], [-22, -50 + w(1)], [14, -66 + w(2)], [44, -52], [50, -32 + w(3)], [28, -40], [14, -28], [24, -6], [52, 4]], 7), WATER.glow[2], lit);
  pen.fill(blob([[-54, 2], [-36, -20 + w(0)], [-12, -42 + w(1)], [16, -55 + w(2)], [2, -34], [4, -12], [24, 2]], 7), WATER.glow[1], lit);
  for (const [x, y, r] of [[-20, -52, 6], [-2, -62, 8], [16, -67, 9], [34, -60, 8], [48, -47, 7], [51, -33, 5]] as const) pen.fill(disc(x, y + w(x), r), AIR.glow[0], lit);
  gust(pen, [[-88, -6], [-62, -14], [-34, -10]], 7);
};

const film = (name: string, width: number, height: number, paint: Film) => Array.from({ length: TRICK_FRAMES }, (_, i): Picture => ({ name: `${name}${i}`, width, height, paint: paint(i / TRICK_FRAMES) }));
export const TRICK_PICTURES: readonly Picture[] = [
  ...film('kindle', 96, 164, kindle),
  { name: 'blaze-skull', width: 170, height: 200, paint: blazeSkull },
  { name: 'blaze-ring', width: 190, height: 84, paint: blazeRing },
  { name: 'cut', width: 100, height: 50, paint: cut(false) },
  { name: 'cut-fire', width: 100, height: 50, paint: cut(true) },
  ...film('twister', 170, 200, twister),
  { name: 'slab', width: 70, height: 110, paint: slab },
  { name: 'guard', width: 60, height: 90, paint: guard },
  { name: 'menhir', width: 34, height: 54, paint: menhir },
  ...film('whirl', 124, 50, whirl),
  ...film('grasp', 110, 110, grasp),
  ...film('breaker', 190, 116, breaker),
];
