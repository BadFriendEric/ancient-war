// The four lodges at each level. The element takes over here too. About 300 wide, like today's.
import { blob, type Color, disc, mix, Pen, type Point, poly, tube } from './draw';
import { BONE, type Glow, HIDE, HOLLOW, PALETTES, ROCK, skull } from './drawFigure';
import { CHAR, EARTH, FIRE, fangedSkull } from './levelDancer';
import { type Look, pick } from './levels';
import { funnel, gust, type LevelledUnit, monolith, SHELL, wave, WIND_EDGE } from './levelUnits';

const { water: WATER, air: AIR } = PALETTES;

const lit = { glow: true };
const bright = { bright: true };
const TAU = Math.PI * 2;

type Sway = (k: number) => number;
type Lodge = (pen: Pen, level: Look, time: number, sway: Sway) => void;

interface Tent {
  w?: number;
  h?: number;
  ribs?: number;
  main?: Color;
  flap?: Color;
  glow?: Glow;
}

function tent(pen: Pen, { w = 1, h = 1, main = FIRE.main, flap = EARTH.main, ribs = 4, glow = FIRE.glow }: Tent): void {
  const p = (list: readonly Point[]) => list.map(([x, y]): Point => [x * w, y > 0 ? y : y * h]);
  pen.fill(blob(p([[-150, 8], [-136, -84], [-74, -168], [10, -196], [92, -160], [142, -80], [152, 8]]), 7), main);
  pen.fill(poly(p([[-112, -92], [-72, -112], [-58, -70], [-98, -52]])), mix(main, HIDE, 0.55));
  pen.fill(poly(p([[72, -128], [112, -98], [96, -64], [62, -88]])), mix(main, '#ffffff', 0.16));
  pen.fill(poly(p([[-150, 8], [-141, -62], [-96, -40], [-84, 8], [-104, -4], [-118, 8]])), flap);
  pen.fill(poly(p([[152, 8], [143, -62], [98, -40], [86, 8], [106, -4], [120, 8]])), flap);
  const all = [[-84, -216, -26], [92, -212, 26], [-128, -150, -20], [134, -146, 22]] as const;
  for (const [x, top, lean] of all.slice(0, ribs)) pen.fill(tube(p([[x, 10], [x * 1.12, top * 0.55], [x * 0.86, top * 0.95], [x * 0.55 - lean, top * 1.14]]), [19, 17, 13, 3]), BONE, bright);
  doorway(pen, 1, glow);
}

function doorway(pen: Pen, s: number, glow: Glow): void {
  const p = (list: readonly Point[]) => poly(list.map(([x, y]) => [x * s, y > 0 ? y : y * s]));
  pen.fill(p([[-50, 10], [-44, -66], [0, -88], [46, -66], [52, 10]]), HOLLOW, lit);
  pen.fill(p([[-32, 10], [-28, -48], [0, -64], [30, -48], [34, 10]]), glow[2], lit);
  pen.fill(p([[-18, 10], [-15, -32], [0, -42], [17, -32], [20, 10]]), glow[1], lit);
}

const ground = (pen: Pen, w: number) => { pen.fill(disc(0, 6, w, 24), '#1a1626', lit); };
const earsOn = (pen: Pen, sway: Sway, s = 1) => {
  pen.fill(poly([[-26, -44], [-30 + sway(0) * 0.4, -50 - 44 * s], [1, -50]]), FIRE.deep);
  pen.fill(poly([[-4, -50], [6 + sway(1) * 0.4, -56 - 46 * s], [23, -56]]), FIRE.main);
};
const head = (pen: Pen, at: Point, scale: number, paint: () => void) => { pen.at(at, 0, paint, scale); };

const melee: Lodge = (pen, level, time, sway) => {
  ground(pen, pick(level, 150, 178, 190));
  if (level === 1) {
    tent(pen, { w: 0.86, h: 0.82, ribs: 2 });
    head(pen, [-20, -52], 1.35, () => { earsOn(pen, sway, 0.8); fangedSkull(pen, 0, true); });
    return;
  }
  if (level === 2) {
    // The roof has caught fire.
    ([[-60, -158], [4, -186], [66, -160]] as const).forEach(([x, y], i) => { pen.flame([x, y + 18], 78, i === 1 ? 120 : 92, time + i * 0.33, FIRE.glow, 0); });
    tent(pen, { h: 1 });
    const cracks: Point[][] = [[[-112, -20], [-118, -60], [-96, -96]], [[112, -22], [116, -56], [98, -78]], [[-60, -140], [-40, -164]]];
    for (const p of cracks) pen.stroke(p, FIRE.glow[1], 7);
    head(pen, [-26, -70], 1.75, () => { pen.flame([-20, -36], 54, 62, time, FIRE.glow, -28); earsOn(pen, sway); fangedSkull(pen, 0, true); });
    return;
  }
  // Only burnt ribs are left, around a fire that never goes out, with the wheel above it.
  const [cx, cy, r] = [0, -196, 92] as const;
  const spin = (time * TAU) / 8;
  for (let i = 0; i < 8; i++) {
    const a = spin + (i / 8) * TAU;
    const at = (radius: number, o: number): Point => [cx + Math.cos(a + o) * radius, cy + Math.sin(a + o) * radius];
    pen.fill(blob([at(r - 14, -0.42), at(r + 9, -0.2), at(r + 15, 0.12), at(r + 44, 0.55), at(r + 1, 0.42), at(r - 15, 0.4)], 7), FIRE.glow[2], lit);
  }
  const ring = (wide: number, color: Color) => { pen.fill(tube(Array.from({ length: 25 }, (_, i): Point => [cx + Math.cos((i / 24) * TAU) * r, cy + Math.sin((i / 24) * TAU) * r]), new Array<number>(25).fill(wide)), color, lit); };
  ring(26, FIRE.glow[2]);
  ring(15, FIRE.glow[1]);
  ring(5, FIRE.glow[0]);
  pen.fill(blob([[-142, 8], [-132, -70], [-84, -132], [0, -152], [84, -132], [132, -70], [142, 8]], 7), CHAR);
  pen.flame([0, 12], 230, 236, time, FIRE.glow, 0);
  for (const [x, top, lean] of [[-128, -160, -20], [-80, -200, -22], [84, -200, 22], [132, -160, 22]] as const) {
    const p: Point[] = [[x, 10], [x * 1.16, top * 0.55], [x * 0.9, top * 0.95], [x * 0.55 - lean, top * 1.1]];
    pen.fill(tube(p, [30, 27, 20, 4]), CHAR);
    pen.fill(tube(p, [6, 7, 5, 1]), FIRE.glow[2], lit);
  }
  for (const [x, s] of [[-150, 1], [-108, 0.8], [112, 0.85], [152, 1]] as const) {
    pen.fill(poly([[x - 26 * s, 14], [x - 20 * s, -20 * s], [x + 4 * s, -34 * s], [x + 24 * s, -14 * s], [x + 28 * s, 14]]), ROCK);
    pen.fill(poly([[x - 20 * s, -20 * s], [x + 4 * s, -34 * s], [x + 24 * s, -14 * s], [x + 2 * s, -12 * s]]), EARTH.main);
  }
  head(pen, [-28, -54], 1.8, () => { earsOn(pen, sway, 0.8); fangedSkull(pen, 0, true); });
};

// The other three wear the same headwear as their units.
const bone = (pen: Pen, type: keyof typeof TENTS, eyes: string) => { skull({ pen, type, main: WATER, second: { ranged: FIRE, antiArmor: AIR, armored: WATER }[type], sway: () => 0, time: 0, angry: false }, eyes); };
const TENTS = {
  ranged: { main: AIR.main, flap: FIRE.main, glow: FIRE.glow },
  antiArmor: { main: WATER.main, flap: AIR.main, glow: WATER.glow },
  armored: { main: EARTH.main, flap: WATER.main, glow: WATER.glow },
};
const small = { w: 0.86, h: 0.82, ribs: 2 };

const plumes = (pen: Pen, sway: Sway, count: number) => {
  for (let i = 0; i < count; i++) pen.fill(tube([[-10, -56 + i * 7], [-40, -80 + i * 15 + sway(i)], [-70 + i * 6, -92 + i * 25 + sway(i + 1)]], [14, 16, 2]), i % 2 ? FIRE.main : AIR.main);
};
const pinwheel = (pen: Pen, at: Point, r: number, time: number, fires: number) => {
  for (let i = 0; i < 3; i++) pen.at(at, (time / 2 + i / 3) * TAU, () => {
    const s = (k: number) => blob([[4, -5], [r * 0.7 * k, -r * 0.62 * k], [r * 1.2 * k, 0], [r * 1.1 * k, r * 0.55 * k], [r * 0.72 * k, -r * 0.08]]);
    pen.fill(s(1.14), i < fires ? '#a5380f' : WIND_EDGE, lit);
    pen.fill(s(1), i < fires ? FIRE.glow[1] : AIR.glow[1], lit);
  });
};

const ranged: Lodge = (pen, level, time, sway) => {
  ground(pen, pick(level, 150, 178, 178));
  if (level === 1) {
    tent(pen, { ...TENTS.ranged, ...small });
    head(pen, [-24, -50], 1.3, () => { plumes(pen, sway, 2); bone(pen, 'ranged', FIRE.glow[1]); });
    return;
  }
  if (level === 2) {
    // Wind blows out of the roof, and pulls at the hides.
    ([[-70, -150, -1], [-30, -190, -1], [44, -186, 1], [84, -150, 1]] as const).forEach(([x, y, d], i) => { gust(pen, [[x * 0.6, y + 40], [x, y - 10], [x + d * 40, y - 40 + sway(i)], [x + d * 96, y - 34 + sway(i + 1) * 2]], 26); });
    tent(pen, TENTS.ranged);
    pinwheel(pen, [4, -212], 44, time, 1);
    head(pen, [-26, -70], 1.75, () => { plumes(pen, sway, 4); bone(pen, 'ranged', FIRE.glow[1]); });
    return;
  }
  // The hides are gone. A whirlwind lives between the ribs, and carries the blades.
  pen.fill(blob([[-118, 8], [-108, -40], [-60, -66], [0, -74], [60, -66], [108, -40], [118, 8]], 7), SHELL.ranged);
  funnel(pen, 262, 44, 150, time, 10, 34);
  [0, 1, 2, 3].forEach((i) => { const a = (time / 4 + i / 4) * TAU; pinwheel(pen, [Math.cos(a) * 138, -206 + Math.sin(a) * 34], 27, time * 2, i % 2); });
  for (const [x, top, lean] of [[-128, -178, 34], [-84, -120, 20], [88, -120, -20], [132, -178, -34]] as const) {
    const p: Point[] = [[x * 0.8, 10], [x * 1.12, top * 0.5], [x * 1.12, top], [x * 1.12 - lean * 1.3, top * 1.3]];
    pen.fill(tube(p, [22, 20, 14, 3]), BONE, bright);
  }
  head(pen, [-32, -62], 1.8, () => { [0, 1, 2].forEach((i) => { gust(pen, [[-6, -56 + i * 10], [-34, -78 + i * 18 + sway(i)], [-66, -80 + i * 26], [-92, -104 + i * 38 + sway(i + 2)]], 20); }); bone(pen, 'ranged', FIRE.glow[1]); });
};

const fall = (pen: Pen, points: readonly [Point, Point, Point, Point], width: number, time: number) => {
  pen.fill(tube(points, points.map((_, i) => width * (0.6 + i * 0.16))), WATER.glow[2], lit);
  pen.fill(tube(points, points.map((_, i) => width * (0.3 + i * 0.08))), WATER.glow[1], lit);
  const [x, y] = points[3];
  for (let i = 0; i < 4; i++) { const t = (time + i / 4) % 1; pen.fill(disc(x + (i - 1.5) * width * 0.5, y - Math.sin(t * Math.PI) * 16, 7 * (1 - t * 0.5)), i % 2 ? AIR.glow[0] : WATER.glow[1], lit); }
};

const fin = (pen: Pen, sway: Sway, watery: boolean) => {
  pen.fill(blob([[-20, -26], [-50, -58 + sway(0)], [-28, -70], [-26, -104 + sway(1)], [0, -82], [12, -60]], 9), watery ? WATER.glow[2] : AIR.main, watery ? lit : {});
  if (watery) pen.fill(blob([[-16, -34], [-36, -60 + sway(0)], [-20, -68], [-18, -90 + sway(1)], [0, -74], [8, -60]], 9), WATER.glow[1], lit);
};

const antiArmor: Lodge = (pen, level, time, sway) => {
  ground(pen, pick(level, 150, 186, 200));
  if (level === 1) {
    tent(pen, { ...TENTS.antiArmor, ...small });
    head(pen, [-20, -50], 1.3, () => { fin(pen, sway, false); bone(pen, 'antiArmor', WATER.glow[1]); });
    return;
  }
  if (level === 2) {
    // A spring has broken through the roof.
    pen.fill(disc(0, 8, 192, 24), WATER.glow[2], lit);
    pen.fill(disc(0, 8, 168, 15), WATER.glow[1], lit);
    tent(pen, TENTS.antiArmor);
    fall(pen, [[-34, -196], [-78, -168], [-112, -96], [-122, 4]], 34, time);
    fall(pen, [[34, -198], [82, -166], [116, -94], [126, 4]], 34, time + 0.5);
    pen.fill(blob([[-52, -186], [-30, -222 + sway(0)], [2, -244 + sway(1)], [34, -222 + sway(2)], [54, -186], [0, -174]]), WATER.glow[2], lit);
    pen.fill(blob([[-32, -192], [-14, -214 + sway(0)], [4, -226 + sway(1)], [22, -212 + sway(2)], [34, -192], [0, -186]]), WATER.glow[0], lit);
    head(pen, [-26, -70], 1.75, () => { fin(pen, sway, true); bone(pen, 'antiArmor', WATER.glow[1]); });
    return;
  }
  // A great wave stands over it and never breaks.
  pen.fill(disc(0, 8, 204, 26), WATER.glow[2], lit);
  pen.at([-34, 4], 0, () => { wave(pen, 1.42, time / 2); });
  for (const [x, top, lean] of [[-86, -150, -22], [-34, -190, -10], [128, -150, 26]] as const) pen.fill(tube([[x, 10], [x * 1.12, top * 0.55], [x * 0.86 + 6, top * 0.95], [x * 0.55 - lean, top * 1.14]], [20, 18, 13, 3]), BONE, bright);
  pen.fill(blob([[-74, 12], [-64, -72], [0, -112], [74, -78], [92, 12]], 7), SHELL.antiArmor);
  doorway(pen, 1.05, WATER.glow);
  pen.fill(tube([[-150, 14], [-60, 20], [60, 20], [160, 12]], [6, 16, 16, 6]), AIR.glow[0], lit);
  head(pen, [-24, -78], 1.75, () => { fin(pen, sway, true); bone(pen, 'antiArmor', WATER.glow[1]); });
};

const horns = (pen: Pen, s: number) => {
  for (const side of [-1, 1]) {
    const at = (x: number, y: number): Point => [4 + side * (20 + x * s), -56 + y * s];
    pen.fill(tube([at(0, 0), at(38, -4), at(58, -26), at(46, -52)], [24 * s, 21 * s, 14 * s, 3]), BONE, bright);
    pen.fill(tube([at(16, -3), at(27, -5)], [23 * s, 22 * s]), WATER.main);
  }
};

const armored: Lodge = (pen, level, time) => {
  ground(pen, pick(level, 150, 186, 204));
  if (level === 1) {
    tent(pen, { ...TENTS.armored, ...small });
    head(pen, [-6, -52], 1.2, () => { horns(pen, 0.62); bone(pen, 'armored', WATER.glow[1]); });
    return;
  }
  if (level === 2) {
    // Slabs lean against the hides.
    monolith(pen, [-116, -20], 60, 176, 26, { dark: 0.2 });
    monolith(pen, [118, -20], 60, 170, -26, { dark: 0.3 });
    tent(pen, { ...TENTS.armored, ribs: 2 });
    monolith(pen, [-138, 12], 62, 116, 22, { crack: WATER.glow[1] });
    monolith(pen, [140, 12], 62, 108, -22, { dark: 0.1, crack: WATER.glow[1] });
    monolith(pen, [-90, 14], 44, 62, 8, { dark: 0.1 });
    monolith(pen, [94, 14], 44, 56, -8);
    head(pen, [-6, -78], 1.6, () => { horns(pen, 1); bone(pen, 'armored', WATER.glow[1]); });
    return;
  }
  // The lodge is inside a mountain now.
  monolith(pen, [-62, -40], 96, 262, -22, { dark: 0.4 });
  monolith(pen, [74, -40], 96, 236, 26, { dark: 0.45 });
  monolith(pen, [6, -30], 116, 310, 4, { dark: 0.28 });
  monolith(pen, [-122, 0], 84, 190, -18, { dark: 0.25, crack: EARTH.glow[1] });
  monolith(pen, [128, 0], 84, 176, 18, { dark: 0.3, crack: EARTH.glow[1] });
  fall(pen, [[40, -258], [56, -190], [84, -110], [98, 4]], 28, time);
  pen.fill(blob([[-100, 12], [-92, -92], [-20, -148], [56, -116], [86, -40], [92, 12]], 6), mix(ROCK, '#2a2c26', 0.3));
  doorway(pen, 1.1, WATER.glow);
  for (const [x, h, dark] of [[-160, 74, 0.1], [-104, 48, 0], [152, 66, 0.12]] as const) monolith(pen, [x, 16], 48, h, x < 0 ? 8 : -8, { dark, crack: x === -104 ? null : EARTH.glow[1] });
  head(pen, [-6, -86], 1.7, () => { horns(pen, 1.25); bone(pen, 'armored', WATER.glow[1]); });
};

const LODGES: Record<LevelledUnit, Lodge> = { melee, ranged, antiArmor, armored };

/** The doorstep is at 0,0. Everything repeats every two seconds. */
export function drawLevelLodge(g: CanvasRenderingContext2D, type: LevelledUnit, level: Look, time: number): void {
  LODGES[type](new Pen(g), level, time, (k) => Math.sin(time * Math.PI + k) * 4);
}
