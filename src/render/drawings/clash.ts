// The champion of the clash, up close and cut into parts that are put together on screen, and the
// place where they meet. Light that moves is not in here: `effects/clash` draws it every frame.
// Parts are in the units of the champion, with the point they turn around at 0,0.
import type { PlayerId } from '../../sim';
import { angleOf, CROSSED, solve } from '../effects/clash/champion';
import type { Extent, Piece } from '../bake';
import { blob, type Color, disc, LAND_LOOK, lerp, type Limb, mix, Pen, type Point, poly, tube } from './draw';
import { BONE, FOUR, HIDE, HOLLOW, PALETTES, TRIBES, WOOD } from './drawFigure';

/** Everything that a style draws for the clash. `effects/clash` needs the names of all parts. */
export interface ClashDrawings {
  champion: (player: PlayerId) => readonly Piece[];
  /** The four elements, and soft light. */
  lights: readonly Piece[];
  place: readonly Piece[];
  /** Where the jaw turns, in the space of the head. */
  jaw: Point;
  /** Where the four elements circle, along the staff. */
  orbit: number;
  /** Where the antlers are on the head, and what burns at their tips, in the space of the antlers. */
  antlers: { x: number; y: number; scale: number };
  tips: readonly (readonly [element: (typeof FOUR)[number], x: number, y: number])[];
  /** Whether its fire, eyes and cape are pictures too. Otherwise they are flat shapes that change every frame. */
  isPainted: boolean;
}

type Rgb = readonly [number, number, number];
export const FUR = { cloth: '#3a2142', deep: '#1c1228', skin: '#241832', fur: '#2a1a38' };
const lit = { glow: true };
const bright = { bright: true };
const TAU = Math.PI * 2;
/** The arms and legs are drawn as they are in the lock, so that their light is right for most of the time. */
const REST = solve(CROSSED);

/** Many steps along a soft line. */
export function curve(points: readonly Point[], steps = 8): Point[] {
  const out: Point[] = [];
  const at = (i: number) => points[Math.min(points.length - 1, Math.max(0, i))] as Point;
  for (let i = 0; i < points.length - 1; i++) {
    const [p, a, b, q] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    for (let k = i === 0 ? 0 : 1; k <= steps; k++) {
      const t = k / steps;
      const on = (d: 0 | 1) => 0.5 * (2 * a[d] + (b[d] - p[d]) * t + (2 * p[d] - 5 * a[d] + 4 * b[d] - q[d]) * t * t + (3 * a[d] - p[d] - 3 * b[d] + q[d]) * t * t * t);
      out.push([on(0), on(1)]);
    }
  }
  return out;
}

/** A tube with many more steps, so that it stays round up close. */
function fine(points: readonly Point[], widths: readonly number[], steps = 3): Path2D {
  const wide = curve(points, steps).map((_, i) => {
    const [from, k] = [Math.floor(i / steps), (i % steps) / steps];
    return lerp(widths[from] ?? 0, widths[from + 1] ?? widths[from] ?? 0, k);
  });
  return tube(curve(points, steps), wide);
}

/** War paint along a line: smooth, or jagged with teeth. */
function mark(pen: Pen, player: PlayerId, points: readonly Point[], width: number): void {
  const [, warm, deep] = TRIBES[player];
  if (player === 0) {
    pen.stroke(curve(points), deep, width);
    pen.stroke(curve(points), warm, width * 0.5);
    return;
  }
  const jag = curve(points, 3).map(([x, y], i): Point => [x, y + (i % 2 ? 1 : -1) * width * 0.75]);
  pen.stroke(jag, deep, width * 0.8);
  pen.stroke(jag, warm, width * 0.35);
}
function spots(pen: Pen, player: PlayerId, points: readonly Point[], r: number): void {
  for (const [x, y] of points) pen.fill(player === 0 ? disc(x, y, r) : poly([[x - r, y - r], [x + r, y - r], [x, y + r * 1.8]]), TRIBES[player][1], lit);
}
const row = (n: number, [ax, ay]: Point, [bx, by]: Point): Point[] => Array.from({ length: n }, (_, i): Point => [lerp(ax, bx, i / (n - 1)), lerp(ay, by, i / (n - 1))]);
function teeth(pen: Pen, points: readonly Point[], size: number, up = 1): void {
  points.forEach(([x, y], i) => { pen.fill(poly([[x - size * 0.5, y], [x + size * 0.5, y], [x - size * 0.05, y + up * size * (i % 3 === 1 ? 2 : 1.25)]]), BONE, bright); });
}

// ---------- Head ----------

const FORKS: readonly (readonly [readonly Point[], readonly number[]])[] = [
  [[[44, -90], [66, -96], [80, -122]], [13, 10, 2]],
  [[[40, -108], [58, -112], [66, -134]], [10, 8, 2]],
  [[[24, -68], [44, -68], [58, -78]], [10, 7, 2]],
  [[[13, -58], [34, -76], [47, -94], [38, -120], [54, -146]], [17, 17, 14, 11, 3]],
];
/** The antlers grow from here, and are mirrored around it. */
const BETWEEN = 4;
const flip = (side: number) => ([x, y]: Point): Point => [BETWEEN + side * x, y];

function antlers(pen: Pen, player: PlayerId): void {
  const [, warm] = TRIBES[player];
  for (const side of [-1, 1]) {
    const to = flip(side);
    for (const [points, widths] of FORKS) pen.fill(fine(points.map(to), widths), BONE, bright);
    // Grooves, and a wrapped cord.
    pen.stroke(([[24, -68], [38, -82], [42, -96], [37, -112]] as Point[]).map(to), '#cdb594', 1.6);
    pen.stroke(([[21, -61], [33, -72], [39, -80]] as Point[]).map(to), '#cdb594', 1.4);
    for (const k of [0, 1, 2]) pen.stroke(([[24 + k * 5, -75 - k * 5], [36 + k * 5, -68 - k * 6]] as Point[]).map(to), k === 1 ? warm : HIDE, 3.4);
    // Something of each tribe hangs from it.
    const [x, y] = to([62, -92]);
    pen.stroke([[x, y], [x + 1, y + 20]], HIDE, 1.6);
    pen.fill(player === 0 ? disc(x + 1, y + 23, 5) : poly([[x - 4, y + 18], [x + 6, y + 18], [x + 1, y + 34]]), warm, bright);
  }
}
/** Light in the grooves, once the champion has awakened. */
function antlerLight(pen: Pen, player: PlayerId): void {
  const [hot, warm, deep] = TRIBES[player];
  for (const side of [-1, 1]) {
    const to = flip(side);
    for (const [width, color] of [[7, deep], [3.4, hot]] as const) pen.stroke(curve(([[22, -65], [38, -82], [43, -97], [39, -114], [46, -132]] as Point[]).map(to)), color, width);
    pen.stroke(curve(([[46, -90], [62, -95], [73, -108]] as Point[]).map(to)), warm, 3);
  }
}

function mane(pen: Pen): void {
  for (let i = 0; i < 9; i++) {
    const a = 1.75 + i * 0.3;
    const long = 54 + (i % 3) * 11;
    pen.fill(tube([[-4, -30], [-4 + Math.cos(a) * 34, -26 + Math.sin(a) * 30], [-6 + Math.cos(a) * long, -20 + Math.sin(a) * long]], [30, 24, 1]), i % 2 ? FUR.cloth : FUR.fur);
  }
}
/** The open mouth, at its widest. */
const throat = (pen: Pen, player: PlayerId) => { pen.fill(blob([[-6, -30], [20, -30], [48, -18], [52, 10], [26, 24], [0, 0]], 7), mix(TRIBES[player][2], HOLLOW, 0.55), lit); };

/** The jaw turns around this point of the head. */
const JAW: Point = [-4, -14];
function jaw(pen: Pen, player: PlayerId): void {
  teeth(pen, row(7, [16, 5], [62, 5]), 8, -1);
  pen.fill(blob([[-6, -10], [6, -4], [30, 5], [58, 3], [68, 0], [64, 11], [40, 17], [12, 14], [-6, 6]], 7), BONE, bright);
  mark(pen, player, [[14, 8], [32, 12], [50, 9]], 3.6);
}
function skull(pen: Pen): void {
  teeth(pen, row(7, [20, -24], [68, -14]), 9);
  pen.fill(blob([[-24, -30], [-22, -58], [-4, -76], [24, -74], [44, -58], [62, -40], [80, -28], [77, -15], [56, -16], [34, -22], [12, -20], [2, -10], [-10, -12]], 8), BONE, bright);
  pen.fill(blob([[6, -44], [22, -50], [38, -40], [30, -31], [14, -32]], 6), HOLLOW, lit);
  pen.fill(blob([[45, -48], [54, -42], [50, -37], [44, -40]], 6), HOLLOW, lit);
}
/** What lies over the eyes: the heavy brow, the nose, cracks and paint. */
function brow(pen: Pen, player: PlayerId): void {
  pen.fill(poly([[0, -52], [22, -57], [44, -42], [38, -39], [20, -48], [4, -46]]), '#fffaf0', bright);
  pen.fill(blob([[64, -30], [74, -26], [70, -21], [63, -24]], 6), HOLLOW, lit);
  for (const crack of [[[-14, -60], [-6, -52], [-9, -44], [-1, -36], [-4, -26]], [[32, -28], [42, -29], [48, -24], [58, -25]]] as Point[][]) {
    pen.stroke(crack, '#6a4a48', 3);
    pen.stroke(crack, TRIBES[player][1], 1.8);
  }
  if (player === 0) {
    mark(pen, 0, [[-15, -42], [-10, -64], [8, -71], [24, -66]], 5);
    spots(pen, 0, [[46, -53], [54, -46], [61, -39]], 2.6);
  } else {
    mark(pen, 1, [[-16, -48], [-6, -66], [10, -70], [26, -66]], 5);
    spots(pen, 1, [[46, -54], [55, -47], [63, -40]], 3);
  }
}

// ---------- Body ----------

const DARK = '#120a18';
const far = (color: Color, isFar: boolean, k: number): Color => (isFar ? mix(color, DARK, k) : color);
const boneOf = (isFar: boolean): Color => (isFar ? mix(BONE, '#33203a', 0.35) : BONE);
const halfway = ([ax, ay]: Point, [bx, by]: Point, k: number): Point => [lerp(ax, bx, k), lerp(ay, by, k)];
const minus = ([ax, ay]: Point, [bx, by]: Point): Point => [ax - bx, ay - by];

function crackle(pen: Pen, player: PlayerId, points: readonly Point[]): void {
  pen.stroke(points, TRIBES[player][1], 4);
  pen.stroke(points, TRIBES[player][0], 1.6);
}
function upperArm(pen: Pen, player: PlayerId, end: Point, isFar: boolean): void {
  pen.fill(tube([[0, 0], end], [25, 23]), far(FUR.skin, isFar, 0.4));
  pen.at(halfway([0, 0], end, 0.62), angleOf([0, 0], end), () => { mark(pen, player, [[0, -11], [1.5, 0], [0, 11]], 3); });
}
function armCrack(pen: Pen, player: PlayerId, end: Point): void {
  const on = (k: number, off: number): Point => [end[0] * k + off, end[1] * k + off * 0.6];
  crackle(pen, player, [on(0.15, -4), on(0.35, 4), on(0.55, -3), on(0.9, 3)]);
}
function forearm(pen: Pen, player: PlayerId, end: Point, isFar: boolean): void {
  const on = (k: number) => halfway([0, 0], end, k);
  const [, warm, deep] = TRIBES[player];
  pen.fill(tube([[0, 0], end], [23, 15]), far(FUR.skin, isFar, 0.4));
  // A bracer of bone with the marks of the tribe.
  pen.fill(tube([on(0.2), on(0.55), on(0.84)], [24, 24, 19]), boneOf(isFar), bright);
  pen.at(on(0.52), angleOf([0, 0], end), () => {
    if (player === 0) {
      pen.stroke(curve([[-5, -11], [-2, 0], [-5, 11]]), deep, 3.4);
      pen.fill(disc(5, 0, 3.6), warm, lit);
    } else {
      pen.stroke([[-4, -11], [2, -5], [-4, 0], [2, 5], [-4, 11]], deep, 3);
      for (const x of [-8, 0, 8]) pen.fill(poly([[x - 4, -10], [x + 4, -10], [x, -20]]), BONE, bright);
    }
  });
}
function hand(pen: Pen, isFar: boolean): void {
  const color: Rgb = isFar ? mix(FUR.skin, DARK, 0.3) : mix(FUR.skin, '#ffffff', 0.08);
  pen.fill(blob([[-11, -10], [9, -11], [12, 3], [6, 11], [-10, 10]], 6), color);
  for (const i of [0, 1, 2, 3]) pen.fill(disc(-8 + i * 5.8, 5, 3.8, 6.4), mix(color, '#ffffff', 0.1));
}
function shoulder(pen: Pen, player: PlayerId, isFar: boolean): void {
  const bone = boneOf(isFar);
  const [, , deep] = TRIBES[player];
  if (player === 0) {
    // Round shells, one over the other.
    for (const [x, y, r] of [[8, 14, 15], [1, 4, 19], [-4, -6, 21]] as const) {
      pen.fill(disc(x, y, r, r * 0.76), bone, bright);
      pen.stroke(curve([[x - r * 0.6, y + r * 0.1], [x, y + r * 0.4], [x + r * 0.6, y + r * 0.1]]), deep, 2.2);
    }
    return;
  }
  for (const [x, y, tx, ty] of [[-16, 4, -46, -16], [-6, -5, -26, -42], [7, -4, 6, -38]] as const) pen.fill(poly([[x - 9, y + 6], [tx, ty], [x + 10, y]]), bone, bright);
  pen.fill(poly([[-26, 8], [-16, -13], [10, -15], [21, 6], [10, 22], [2, 9], [-8, 23]]), bone, bright);
  pen.stroke([[-16, 2], [-8, -6], [-2, 3], [6, -7], [13, 2]], deep, 2.6);
}
const thigh = (pen: Pen, end: Point, isFar: boolean) => { pen.fill(tube([[0, 0], end], [30, 24]), mix(FUR.deep, DARK, isFar ? 0.55 : 0.2)); };
const thighCrack = (pen: Pen, player: PlayerId, [x, y]: Point) => { crackle(pen, player, [[x * 0.3, y * 0.3], [x * 0.5 + 6, y * 0.5], [x * 0.7 - 3, y * 0.7], [x + 2, y - 4]]); };
function shin(pen: Pen, player: PlayerId, end: Point, isFar: boolean): void {
  pen.fill(tube([[0, 0], end], [24, 15]), mix(FUR.deep, DARK, isFar ? 0.55 : 0.2));
  pen.fill(tube([[0, 0], halfway([0, 0], end, 0.5), halfway([0, 0], end, 0.85)], [20, 21, 17]), isFar ? HIDE : BONE, isFar ? {} : bright);
  if (!isFar) mark(pen, player, [[-7, 14], [8, 13]], 3);
}
const foot = (pen: Pen) => { pen.fill(blob([[-11, 7], [-12, -8], [4, -9], [22, 0], [23, 7]]), HIDE); };

function body(pen: Pen, player: PlayerId): void {
  pen.fill(blob([[-20, 4], [-23, -26], [-42, -62], [-24, -84], [24, -84], [42, -62], [24, -26], [20, 4]], 7), FUR.deep);
  for (const crack of [[[-14, -64], [-6, -52], [-10, -40], [2, -28], [-2, -10]], [[20, -58], [12, -46], [16, -34]]] as Point[][]) pen.stroke(crack, TRIBES[player][1], 3);
}
/** The skirt has a strip for each element. */
const strip = (pen: Pen, i: number) => { pen.fill(poly([[-7, -2], [7, -2], [9, 36], [1, 50 + (i % 2) * 7], [-8, 36]]), mix(PALETTES[FOUR[i] ?? 'fire'].main, FUR.deep, 0.25)); };
function mantle(pen: Pen, player: PlayerId): void {
  pen.fill(tube([[-23, -3], [0, 1], [23, -3]], [13, 14, 13]), HIDE);
  pen.fill(disc(4, -1, 9), '#f2c14a', bright);
  pen.fill(tube([[-26, -70], [0, -40], [20, -8]], [8, 8, 8]), HIDE);
  pen.fill(poly([[-46, -46], [-50, -74], [-26, -94], [26, -94], [47, -74], [44, -48], [34, -61], [26, -42], [13, -58], [2, -36], [-9, -56], [-22, -38], [-30, -56]]), FUR.fur);
  mark(pen, player, [[-36, -68], [-12, -61], [12, -61], [36, -68]], 4.4);
}

/** Half the length of the staff. */
const STAFF = 88;
function staff(pen: Pen, player: PlayerId): void {
  const [, warm] = TRIBES[player];
  pen.fill(tube([[-STAFF * 0.95, 0], [0, 0], [STAFF, 0]], [8, 9.5, 10]), WOOD);
  for (const x of [-0.6, 0.45, 0.62]) for (const k of [0, 1, 2]) pen.stroke([[STAFF * x + k * 5 - 2, -5], [STAFF * x + k * 5 + 2, 5]], k === 1 ? warm : HIDE, 3.4);
  pen.at([STAFF, 0], 0, () => {
    pen.fill(blob([[-8, -7], [8, -34], [44, -46], [28, -26], [20, 0], [28, 26], [44, 46], [8, 34], [-8, 7]]), BONE, bright);
    pen.stroke(curve([[8, -26], [6, 0], [8, 26]]), warm, 3);
  });
}

/** Its own shape for each element, 10 units large, so that nobody has to rely on colour. */
function element(pen: Pen, name: (typeof FOUR)[number]): void {
  const [hot, warm, deep] = PALETTES[name].glow;
  if (name === 'fire') pen.flame([0, 10], 20, 30, 0.2, [hot, warm, deep], 0);
  else if (name === 'water') {
    pen.fill(blob([[0, -17], [10, 1], [0, 10], [-10, 1]], 5), deep, lit);
    pen.fill(blob([[0, -10], [6, 1], [0, 6.5], [-6, 1]], 5), warm, lit);
    pen.fill(disc(-2, 0, 2.2), hot, lit);
  } else if (name === 'earth') {
    pen.fill(poly([[-10, 3], [-6, -8], [4, -10], [10, 0], [4, 10], [-6, 9]]), '#77765f', bright);
    pen.stroke([[-6, 3], [0, -1], [2, 4], [6, -4]], warm, 3.5);
  } else {
    for (const [k, color] of [[1, deep], [0.62, hot]] as const) {
      const spiral = Array.from({ length: 17 }, (_, i): Point => [Math.cos(i * 0.55) * 0.75 * i, Math.sin(i * 0.55) * 0.75 * i]);
      pen.stroke(spiral, color, 5 * k);
    }
  }
}

// ---------- The parts ----------

/** Sharp enough for the closest the camera gets to all of a champion. */
const SHARP = 1.7;
/** Heads are drawn larger, and in the middle of the picture. */
const HEAD_SHARP = 2.1;
const EYES_SHARP = 6;

function around(points: readonly Point[], pad: number): Extent {
  const [xs, ys] = [points.map(([x]) => x), points.map(([, y]) => y)];
  return { left: pad - Math.min(...xs), right: pad + Math.max(...xs), up: pad - Math.min(...ys), down: pad + Math.max(...ys) };
}
const box = (left: number, up: number, right: number, down: number): Extent => ({ left, up, right, down });

/** All parts of one champion. Names are used by `effects/clash/ClashChampion.ts`. */
function championPieces(player: PlayerId): Piece[] {
  const look = { ...LAND_LOOK, deepen: 0.2, shade: 0.52, shadow: '#241a4e', shadeShift: [4, -3.4], light: TRIBES[player][1], rim: 0.95, rimShift: [-1.5, 1.1] } as const;
  const piece = (name: string, extent: Extent, paint: (pen: Pen) => void, scale = SHARP): Piece => ({ name, extent, scale, paint: (g) => { paint(new Pen(g, look)); } });
  const limbs = (side: string, arm: Limb, leg: Limb): Piece[] => {
    const isFar = side === 'far';
    const [upper, fore, over, under] = [minus(arm.joint, arm.from), minus(arm.end, arm.joint), minus(leg.joint, leg.from), minus(leg.end, leg.joint)];
    return [
      piece(`${side}-upper`, around([[0, 0], upper], 15), (pen) => { upperArm(pen, player, upper, isFar); }),
      piece(`${side}-upper-light`, around([[0, 0], upper], 15), (pen) => { armCrack(pen, player, upper); }),
      piece(`${side}-fore`, around([[0, 0], fore], 24), (pen) => { forearm(pen, player, fore, isFar); }),
      piece(`${side}-hand`, box(16, 16, 16, 16), (pen) => { hand(pen, isFar); }),
      piece(`${side}-shoulder`, box(48, 44, 26, 28), (pen) => { shoulder(pen, player, isFar); }),
      piece(`${side}-thigh`, around([[0, 0], over], 17), (pen) => { thigh(pen, over, isFar); }),
      piece(`${side}-thigh-light`, around([[0, 0], over], 12), (pen) => { thighCrack(pen, player, over); }),
      piece(`${side}-shin`, around([[0, 0], under], 14), (pen) => { shin(pen, player, under, isFar); }),
    ];
  };
  return [
    ...limbs('near', REST.nearArm, REST.nearLeg),
    ...limbs('far', REST.farArm, REST.farLeg),
    piece('foot', box(14, 12, 25, 9), foot),
    piece('body', box(46, 88, 46, 8), (pen) => { body(pen, player); }),
    ...FOUR.map((_, i) => piece(`strip${i}`, box(10, 4, 11, 60), (pen) => { strip(pen, i); })),
    piece('mantle', box(54, 98, 52, 12), (pen) => { mantle(pen, player); }),
    piece('staff', box(90, 50, 136, 50), (pen) => { staff(pen, player); }),
    piece('antlers', box(82, 150, 90, -50), (pen) => { antlers(pen, player); }, HEAD_SHARP),
    piece('antlers-light', box(76, 138, 84, -58), (pen) => { antlerLight(pen, player); }, HEAD_SHARP),
    piece('mane', box(90, 98, 24, 62), mane, HEAD_SHARP),
    piece('throat', box(10, 34, 56, 28), (pen) => { throat(pen, player); }, HEAD_SHARP),
    piece('jaw', box(10, 16, 72, 20), (pen) => { jaw(pen, player); }, HEAD_SHARP),
    piece('skull', box(28, 80, 84, 6), skull, HEAD_SHARP),
    piece('brow', box(22, 78, 78, -18), (pen) => { brow(pen, player); }, HEAD_SHARP),
    // The same head for the strips of the first second, where only the eyes fit.
    piece('close', box(76, 57, 84, -22), (pen) => { mane(pen); throat(pen, player); skull(pen); }, EYES_SHARP),
    piece('close-brow', box(22, 57, 78, -22), (pen) => { brow(pen, player); }, EYES_SHARP),
  ];
}

/** How the arms and legs lie in their pictures. */
export const RESTING = REST;

const ELEMENT_PIECES: readonly Piece[] = [
  ...FOUR.map((name): Piece => ({ name, extent: box(14, 24, 14, 14), scale: 2.5, paint: (g) => { element(new Pen(g, LAND_LOOK), name); } })),
  // Soft light, to be tinted.
  {
    name: 'glow',
    extent: box(64, 64, 64, 64),
    scale: 1,
    paint: (g) => {
      const light = g.createRadialGradient(0, 0, 0, 0, 0, 64);
      light.addColorStop(0, '#ffffff');
      light.addColorStop(0.5, '#ffffff66');
      light.addColorStop(1, '#ffffff00');
      g.fillStyle = light;
      g.fillRect(-64, -64, 128, 128);
    },
  },
];

// ---------- The place ----------

const [WIDTH, MIDDLE] = [1280, 640];
/** Room beside the picture, for when it shakes. */
const SPARE = 40;
export const MOON = { x: MIDDLE, y: 176, r: 214 };
/** The same numbers every time, from 0 to 1. */
export const scatter = (i: number): number => ((Math.sin(i * 127.1) * 43758.5453) % 1) * 0.5 + 0.5;

function sky(g: CanvasRenderingContext2D): void {
  const paint = g.createLinearGradient(0, -700, 0, 400);
  for (const [k, color] of [[0, '#07040f'], [0.45, '#160b2c'], [0.78, '#46204c'], [1, '#8a3a4a']] as const) paint.addColorStop(k, color);
  g.fillStyle = paint;
  g.fillRect(-SPARE, -200, WIDTH + SPARE * 2, 800);
  g.fillStyle = '#ffe9d8';
  for (let i = 0; i < 150; i++) {
    g.globalAlpha = 0.25 + scatter(i) * 0.6;
    g.fill(disc(scatter(i * 3) * (WIDTH + 800) - 400, scatter(i * 5) * 880 - 680, 0.8 + scatter(i + 7) * 1.7));
  }
  g.globalAlpha = 1;
}
function moon(g: CanvasRenderingContext2D): void {
  const { r } = MOON;
  g.fillStyle = '#ef8450';
  g.fill(disc(0, 0, r));
  g.clip(disc(0, 0, r));
  g.fillStyle = '#d05a3c';
  g.fill(disc(16, 20, r * 0.96));
  g.fillStyle = '#b8472f';
  for (const [x, y, w] of [[-120, -70, 46], [80, -120, 34], [130, 30, 52], [-60, 90, 40], [-150, 60, 22], [10, -30, 24], [60, 130, 30]] as const) g.fill(disc(x, y, w, w * 0.86));
  g.fillStyle = '#d9694a';
  for (const [x, y, w] of [[-116, -64, 38], [84, -115, 27], [135, 36, 43], [-56, 95, 32]] as const) g.fill(disc(x, y, w, w * 0.86));
}
function hills(g: CanvasRenderingContext2D): void {
  g.fillStyle = '#3b1a42';
  g.fill(poly([[-500, 330], [-320, 300], [-180, 338], [0, 286], [90, 318], [210, 300], [330, 346], [520, 360], [760, 360], [930, 340], [1040, 296], [1130, 322], [1270, 280], [1420, 330], [1600, 300], [1780, 330], [1780, 600], [-500, 600]]));
  g.fillStyle = '#2a1233';
  // Ribs of beasts that died here long ago.
  for (const [x, s] of [[20, 1], [1262, -1]] as const) {
    for (let i = 0; i < 5; i++) {
      const high = Math.abs(i - 2);
      g.fill(tube([[x + s * i * 34, 392], [x + s * (i * 34 - 26), 330 - i * 4], [x + s * (i * 34 - 6), 268 + high * 14], [x + s * (i * 34 + 36), 246 + high * 16]], [13, 11, 8, 2]));
    }
  }
  for (const [x, h] of [[240, 74], [276, 48], [1010, 58], [1044, 84]] as const) g.fill(poly([[x - 12, 396], [x - 9, 396 - h], [x + 4, 390 - h], [x + 13, 396]]));
}
function floor(g: CanvasRenderingContext2D): void {
  g.fillStyle = '#190c20';
  g.fill(poly([[-500, 396], [-200, 388], [60, 394], [300, 389], [520, 393], [760, 393], [980, 389], [1220, 394], [1480, 388], [1780, 396], [1780, 1000], [-500, 1000]]));
  g.fillStyle = '#2a1530';
  for (let i = 0; i < 70; i++) g.fill(disc(scatter(i * 11) * 2200 - 460, 402 + scatter(i * 13) * 300, 14 + scatter(i) * 50, 2 + scatter(i) * 5));
}

const wide = (up: number, down: number) => box(SPARE, up, WIDTH + SPARE, down);
const PLACE_PIECES: readonly Piece[] = [
  { name: 'sky', extent: wide(160, 520), scale: 0.75, paint: sky },
  { name: 'hills', extent: wide(-236, 470), scale: 1, paint: hills },
  { name: 'floor', extent: wide(-384, 760), scale: 0.75, paint: floor },
  { name: 'moon', extent: box(MOON.r + 2, MOON.r + 2, MOON.r + 2, MOON.r + 2), scale: 1.25, paint: moon },
];

/** Cracks around 0,0, each a line from the middle outwards. */
export const CRACKS: readonly (readonly Point[])[] = Array.from({ length: 9 }, (_, i) => {
  const a = (i / 9) * TAU + scatter(i) * 0.4;
  return Array.from({ length: 6 }, (__, n): Point => {
    const [out, turn] = [n * 38 * (0.75 + scatter(i * 7 + n) * 0.6), a + (scatter(i * 5 + n * 3) - 0.5) * 0.5];
    return [Math.cos(turn) * out, Math.sin(turn) * out];
  });
});

/** The clash in every style that has none of its own. */
export const USUAL_CLASH: ClashDrawings = {
  champion: championPieces,
  lights: ELEMENT_PIECES,
  place: PLACE_PIECES,
  jaw: JAW,
  orbit: STAFF + 40,
  // A little larger than the rest of the head.
  antlers: { x: -2, y: 4, scale: 1.1 },
  tips: [['earth', -76, -128], ['fire', -50, -153], ['air', 58, -154], ['water', 84, -128]],
  isPainted: false,
};
