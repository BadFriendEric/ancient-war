// What makes a village look lived in. Nothing of it does anything, and nobody should take it for a part of the game:
// it is small or stands at the edge, has dull colours, never glows, and has no sign on it. Fire always means the
// element, so nothing burns. Everything stands on 0,0, in game pixels.
import { TREE } from '../../map';
import { FURNITURE, type Furniture, WAYS } from '../../villagePlan';
import { blob, BONE, Brush, curve, cycle, disc, luck, mix, type Point, poly, TAU, tube } from './brush';
import { TRIBE_CLOTH } from './lodges';
import { boulder } from './parts';

type G = CanvasRenderingContext2D;
const TIMBER = { light: '#b98d62', main: '#96693f', dark: '#5f4030' };
const HIDES = ['#c9a779', '#b58d68', '#a9805f'] as const;
const hide = (k: number): string => HIDES[k % HIDES.length] ?? HIDES[0];
const BLUE = TRIBE_CLOTH[0];
const shade = (brush: Brush, w: number, h: number, y = 2) => { brush.faint(0.35, () => { brush.light(disc(2, y, w, h), '#1f2a22'); }); };

const THINGS: Record<Furniture, (brush: Brush, kind: number) => void> = {
  /** Where people sleep. Without light or a sign, unlike a lodge. */
  hut(brush, kind) {
    const color = hide(kind);
    shade(brush, 31, 9);
    for (const x of [-4, 3]) brush.stroke([[x * 0.5, -38], [x * 1.8, -50]], TIMBER.dark, 2.4);
    brush.fill(blob([[-28, 3], [-22, -18], [-6, -40], [6, -40], [22, -18], [28, 3]], 7), color, {
      to: mix(color, '#4a3040', 0.5), axis: [-10, -40, 12, 4], size: 0.4,
      inside: () => { brush.stroke([[-12, -38], [-18, 4]], '#6e4c3a', 1.4, 0.6); brush.stroke([[9, -38], [18, 4]], '#6e4c3a', 1.4, 0.6); brush.stroke([[-30, -5], [0, -2], [30, -5]], BLUE.mid, 3.4, 0.75); },
    });
    brush.light(blob([[-7, 4], [-6, -11], [0, -18], [6, -11], [7, 4]], 7), '#3a2833');
    brush.fill(poly([[1, -18], [8, -10], [9, 4], [5, 3]]), mix(color, '#ffffff', 0.15), { size: 0.2 });
  },
  logs(brush) {
    shade(brush, 20, 6);
    for (const [x, y] of [[-11, -4], [0, -4], [11, -4], [-5.5, -12], [5.5, -12], [0, -20]] as const) { brush.fill(disc(x, y, 5.6), TIMBER.dark, { size: 0.2 }); brush.light(disc(x, y, 4.2), '#d0a877'); brush.light(disc(x, y, 1.7), '#a87e55'); }
  },
  rack(brush) {
    shade(brush, 25, 6);
    for (const x of [-25, -19, 19, 25]) brush.fill(tube([[x, 3], [x, -30]], [3.4, 2.8]), TIMBER.main, { to: TIMBER.dark, axis: [0, -30, 0, 3], size: 0.25 });
    brush.stroke([[-25, -28], [25, -28]], TIMBER.main, 3.2);
    for (const [x, w, k] of [[-13, 12, 0], [3, 13, 2], [16, 8, 1]] as const) brush.fill(blob([[x - w / 2, -28], [x + w / 2, -28], [x + w * 0.46 + 1, -12], [x + 1, -6], [x - w * 0.46 + 1, -13]], 7), hide(k), { to: mix(hide(k), '#5a3c40', 0.4), axis: [0, -28, 0, -6], size: 0.3 });
  },
  pots(brush) {
    shade(brush, 17, 5);
    for (const [x, y, s, color] of [[-8, 0, 1, '#a4674a'], [7, 2, 0.8, '#8c7a66'], [0, 5, 0.62, '#b98358']] as const) {
      brush.fill(blob([[x - 4 * s, y - 17 * s], [x + 4 * s, y - 17 * s], [x + 9 * s, y - 8 * s], [x + 5 * s, y], [x - 5 * s, y], [x - 9 * s, y - 8 * s]], 7), color, { size: 0.3 });
      brush.light(disc(x, y - 17 * s, 4.6 * s, 1.8 * s), '#4a3030');
      brush.stroke([[x - 7 * s, y - 9 * s], [x, y - 7 * s], [x + 7 * s, y - 9 * s]], '#e0c49a', 1.3, 0.8);
    }
  },
  /** Logs to sit on, around cold ashes. */
  seats(brush) {
    brush.light(disc(0, 0, 11, 5), '#8a7f74');
    brush.light(disc(0, 0, 7, 3), '#5b5050');
    for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU; brush.fill(disc(Math.cos(a) * 11, Math.sin(a) * 5, 2.8, 2.3), '#a7a294', { size: 0.15 }); }
    for (const [x, y, turn] of [[-25, 1, 1.25], [25, 1, -1.25], [0, 15, 0]] as const) brush.at([x, y], turn, () => { brush.fill(tube([[-11, 0], [11, 0]], [8, 8]), TIMBER.main, { to: TIMBER.dark, axis: [0, -4, 0, 4], size: 0.25 }); brush.light(disc(11, 0, 2.6, 3.8), '#d0a877'); });
  },
  garden(brush) {
    brush.faint(0.8, () => { brush.light(blob([[-34, 0], [-28, -15], [28, -15], [34, 0], [26, 12], [-26, 12]], 8), '#86643f'); });
    for (const y of [-9, 0, 9]) for (let i = 0; i < 6; i++) { const x = -25 + i * 10 + (y === 0 ? 3 : 0); brush.stroke([[x - 3, y - 4], [x, y]], '#6f9a48', 2.2); brush.stroke([[x + 3, y - 5], [x, y]], '#8ab057', 2.2); if ((i + y) % 3 === 0) brush.fill(disc(x, y - 1, 3), '#d08a4a', { size: 0.15 }); }
  },
  boat(brush) {
    brush.at([0, 0], -0.5, () => {
      shade(brush, 33, 8, 5);
      brush.fill(blob([[-36, -8], [-22, 2], [22, 2], [36, -8], [26, 9], [-26, 9]], 7), '#9a6842', { to: '#54382e', axis: [0, -6, 0, 9], size: 0.35 });
      brush.light(blob([[-31, -6], [0, -1], [31, -6], [18, 3], [-18, 3]], 7), '#4a3030');
      for (const x of [-10, 10]) brush.stroke([[x, -2], [x, 3]], '#c79a6a', 3);
      brush.stroke([[-18, -12], [24, 2]], '#c9a06c', 2.4);
    });
  },
  fence(brush) {
    for (let i = 0; i < 5; i++) { const x = (i - 2) * 13; const h = 17 + (i % 2) * 3; brush.fill(poly([[x - 3, 2], [x - 3, -h + 4], [x, -h], [x + 3, -h + 4], [x + 3, 2]]), '#b68a5c', { to: '#6b4a36', axis: [0, -h, 0, 2], size: 0.2 }); }
    brush.stroke([[-32, -8], [32, -8]], '#8a6040', 2.6);
  },
  mat(brush) {
    brush.light(blob([[-17, 0], [-10, -7], [17, -6], [12, 6]], 9), '#9c6a58');
    brush.stroke([[-11, -3], [13, -2]], '#d9b98a', 1.6);
    brush.stroke([[-13, 1], [11, 2]], '#5f8ea6', 1.6);
  },
  stones(brush) { boulder(brush, [-6, -3], 7); boulder(brush, [5, -1], 5, { moss: false }); },
};

/** The square around the tree, the ways that lead there, and what stands around. Painted on top of the land, once. */
export function paintVillage(g: G): void {
  const brush = new Brush(g);
  const ground = (grow: number, color: string, square = color) => {
    for (const way of WAYS) { const line = curve(way); brush.light(tube(line, line.map((_, i) => 21 + grow + Math.sin(i * 1.3) * 2)), color); }
    brush.light(blob(Array.from({ length: 16 }, (_, i): Point => { const a = (i / 16) * TAU; const d = 1 + (luck(i) - 0.5) * 0.09; return [TREE.x + Math.cos(a) * (132 + grow / 2) * d, TREE.y + 26 + Math.sin(a) * (66 + grow / 2) * d]; }), 7), square);
  };
  brush.faint(0.4, () => { ground(9, '#7d6a44'); });
  ground(0, '#c9a874', '#cdae7c');
  brush.faint(0.5, () => { ground(-11, '#dcc291'); });
  // Flat stones in half a circle, as in front of something sacred.
  for (let i = 0; i < 15; i++) { const a = (i / 14) * Math.PI; brush.fill(disc(TREE.x + Math.cos(a) * 112, TREE.y + 32 + Math.sin(a) * 50, 9 + luck(i) * 3, 4.6), '#aaa593', { size: 0.25 }); }
  for (const { what, x, y, size, kind } of [...FURNITURE].sort((a, b) => a.y - b.y)) brush.at([x, y], 0, () => { THINGS[what](brush, kind); }, size);
}

/** A pole with a line of small flags, which goes up to the right behind the tree. Repeats every two seconds. */
export function drawFlags(g: G, time: number): void {
  const brush = new Brush(g);
  brush.stroke([[0, 0], [0, -46]], '#7a5540', 4);
  const line = curve([[0, -44], [57, -16], [114, -28]], 8);
  brush.stroke(line, '#5f4636', 1.6);
  for (let i = 2; i < line.length - 1; i += 2) {
    const [x, y] = line[i] ?? [0, 0];
    const s = Math.sin(time * Math.PI + i) * 1.6;
    brush.light(poly([[x - 4, y], [x + 4, y], [x + s, y + 9]]), [BLUE.mid, '#e3cfa6', '#a86a58'][(i / 2) % 3] ?? BLUE.mid);
  }
}

// ---------- Creatures, all looking to the right ----------

/** A leaf-ear: a round hopper with ears like leaves. `up` is how high it jumps. */
export function drawLeafEar(g: G, up: number, blinks: boolean): void {
  const brush = new Brush(g);
  const color = '#c9b090';
  shade(brush, 7 - up * 0.2, 2.4);
  brush.at([0, -up], 0, () => {
    brush.light(disc(-7, -5, 2.6), '#efe3cf');
    brush.fill(blob([[-7, -1], [-6, -9], [1, -11], [7, -7], [6, -1]], 7), color, { size: 0.25 });
    for (const [x, turn] of [[2, -0.5], [5, 0.05]] as const) brush.at([x, -11], turn, () => { brush.light(blob([[-1.6, 1], [-2.4, -6], [0, -11], [2.4, -6], [1.6, 1]], 7), mix(color, '#55733f', 0.55)); });
    brush.fill(disc(5, -9, 4.4, 4), mix(color, '#ffffff', 0.14), { size: 0.2 });
    brush.light(disc(6.4, -9.6, 0.95, blinks ? 0.3 : 1.15), '#231a20');
  });
}

/** A moss goat: woolly and slow, with moss on its back. `phase` is one meal: down to the grass, and up again. */
export function drawMossGoat(g: G, phase: number): void {
  const brush = new Brush(g);
  const eats = Math.max(0, Math.sin(phase * TAU)) ** 0.5;
  shade(brush, 14, 4);
  for (const x of [-7, -3, 5, 8]) brush.stroke([[x, -7], [x, 0]], '#6a5148', 2.4);
  brush.fill(blob([[-12, -7], [-11, -16], [-2, -19], [8, -17], [11, -9], [4, -4], [-7, -4]], 6), '#d9ccb6', { to: '#a8957f', axis: [0, -19, 0, -4], size: 0.35 });
  brush.light(blob([[-11, -14], [-5, -20], [4, -20], [7, -16], [1, -14], [-4, -15]], 7), '#7f9f56');
  const [x, y] = [13, -15 + eats * 10 + Math.sin(phase * TAU * 12) * 0.5 * eats];
  brush.fill(disc(x, y, 4.4, 4), '#8a7264', { size: 0.2 });
  brush.stroke(curve([[x - 1, y - 3], [x - 4, y - 7], [x - 7, y - 5]]), BONE, 2);
  brush.light(disc(x + 1.4, y - 0.6, 0.9), '#231a20');
}

/** `phase` is one beat of its wings. */
export function drawButterfly(g: G, phase: number): void {
  const brush = new Brush(g);
  const open = 0.35 + 0.65 * Math.abs(Math.cos(phase * Math.PI));
  for (const side of [-1, 1]) brush.light(blob([[0, 0], [side * 5 * open, -5], [side * 5.6 * open, 0], [side * 3 * open, 4]], 7), '#e8d3a0');
  brush.stroke([[0, -3], [0, 3]], '#3a3040', 1.2);
}

/** Far above, with only a small shadow on the land. `phase` is one beat of its wings. */
export function drawBird(g: G, phase: number): void {
  const brush = new Brush(g);
  brush.faint(0.2, () => { brush.light(disc(16, 92, 7, 2.4), '#1f2a22'); });
  const flap = Math.sin(phase * TAU) * 6;
  brush.stroke(curve([[-11, -flap], [-4, -2], [0, 0], [4, -2], [11, -flap]]), '#5f5a78', 3);
  brush.light(disc(1, 0, 4.6, 2.2), '#756f8e');
}

/** A whole jump out of the water, from left to right. Then the rings spread. */
export function drawFish(g: G, phase: number): void {
  const brush = new Brush(g);
  const jump = phase * 2;
  if (jump < 1) {
    brush.at([-13 + jump * 26, -Math.sin(jump * Math.PI) * 22], (jump - 0.5) * 2.4, () => { brush.fill(blob([[-8, 0], [0, -4], [8, 0], [0, 4]], 7), '#8fb4c9', { size: 0.2 }); brush.light(poly([[-7, 0], [-13, -4], [-12, 4]]), '#6c93ad'); });
    return;
  }
  const wide = cycle(jump);
  brush.faint(1 - wide, () => { g.strokeStyle = '#d9f4ff'; g.lineWidth = 1.6; g.stroke(disc(13, 0, 4 + wide * 15, 1.6 + wide * 5)); });
}
