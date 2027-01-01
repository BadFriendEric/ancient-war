// What makes a village look lived in, and nothing of it does anything. So that nobody takes it for a part of the game:
// it is at most half as high as a gatherer or stands at the edge, has dull colours, never glows, and has no sign on it.
import { blob, BONE, Brush, curve, disc, mix, poly, TAU, tube } from '../../src/render/drawings/fine/brush.ts';
import { TRIBE_CLOTH } from '../../src/render/drawings/fine/lodges.ts';
import { boulder } from '../../src/render/drawings/fine/parts.ts';
import { motion } from './kit.js';

const WOOD = { light: '#b98d62', main: '#96693f', dark: '#5f4030' };
const HIDE = ['#c9a779', '#b58d68', '#a9805f'];
const BLUE = TRIBE_CLOTH[0];
const shade = (brush, w, h = w * 0.3, y = 2) => { brush.faint(0.35, () => { brush.light(disc(2, y, w, h), '#1f2a22'); }); };
const pole = (brush, x, y, h, w = 4) => { brush.fill(tube([[x, y], [x, y - h]], [w, w * 0.8]), WOOD.main, { to: WOOD.dark, axis: [0, y - h, 0, y], size: 0.25 }); };

// Each stands on 0,0, in pixels of the game.
export const THINGS = {
  /** Where people sleep. No light in it and no sign on it, unlike a lodge. */
  hut(brush, k = 0) {
    shade(brush, 31, 9);
    for (const x of [-4, 3]) brush.stroke([[x * 0.5, -38], [x * 1.8, -50]], WOOD.dark, 2.4);
    brush.fill(blob([[-28, 3], [-22, -18], [-6, -40], [6, -40], [22, -18], [28, 3]], 7), HIDE[k % 3], { to: mix(HIDE[k % 3], '#4a3040', 0.5), axis: [-10, -40, 12, 4], size: 0.4, inside: () => { brush.stroke([[-12, -38], [-18, 4]], '#6e4c3a', 1.4, 0.6); brush.stroke([[9, -38], [18, 4]], '#6e4c3a', 1.4, 0.6); brush.stroke([[-30, -5], [0, -2], [30, -5]], BLUE.mid, 3.4, 0.75); } });
    brush.light(blob([[-7, 4], [-6, -11], [0, -18], [6, -11], [7, 4]], 7), '#3a2833');
    brush.fill(poly([[1, -18], [8, -10], [9, 4], [5, 3]]), mix(HIDE[k % 3], '#ffffff', 0.15), { size: 0.2 });
  },
  logs(brush) {
    shade(brush, 20, 6);
    for (const [x, y] of [[-11, -4], [0, -4], [11, -4], [-5.5, -12], [5.5, -12], [0, -20]]) { brush.fill(disc(x, y, 5.6), WOOD.dark, { size: 0.2 }); brush.light(disc(x, y, 4.2), '#d0a877'); brush.light(disc(x, y, 1.7), '#a87e55'); }
  },
  rack(brush, time) {
    shade(brush, 25, 6);
    for (const x of [-22, 22]) { pole(brush, x - 3, 3, 33, 3.4); pole(brush, x + 3, 3, 33, 3.4); }
    brush.stroke([[-25, -28], [25, -28]], WOOD.main, 3.2);
    for (const [x, w, k] of [[-13, 12, 0], [3, 13, 2], [16, 8, 1]]) { const s = motion.calm ? 0 : Math.sin(time * Math.PI * 0.5 + x) * 1.4; brush.fill(blob([[x - w / 2, -28], [x + w / 2, -28], [x + w * 0.46 + s, -12], [x + s, -6], [x - w * 0.46 + s, -13]], 7), HIDE[k], { to: mix(HIDE[k], '#5a3c40', 0.4), axis: [0, -28, 0, -6], size: 0.3 }); }
  },
  pots(brush) {
    shade(brush, 17, 5);
    for (const [x, y, s, color] of [[-8, 0, 1, '#a4674a'], [7, 2, 0.8, '#8c7a66'], [0, 5, 0.62, '#b98358']]) { brush.fill(blob([[x - 4 * s, y - 17 * s], [x + 4 * s, y - 17 * s], [x + 9 * s, y - 8 * s], [x + 5 * s, y], [x - 5 * s, y], [x - 9 * s, y - 8 * s]], 7), color, { size: 0.3 }); brush.light(disc(x, y - 17 * s, 4.6 * s, 1.8 * s), '#4a3030'); brush.stroke([[x - 7 * s, y - 9 * s], [x, y - 7 * s], [x + 7 * s, y - 9 * s]], '#e0c49a', 1.3, 0.8); }
  },
  /** Logs to sit on, around cold ashes. It doesn't burn, because fire means the element. */
  seats(brush) {
    brush.light(disc(0, 0, 11, 5), '#8a7f74'); brush.light(disc(0, 0, 7, 3), '#5b5050');
    for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU; brush.fill(disc(Math.cos(a) * 11, Math.sin(a) * 5, 2.8, 2.3), '#a7a294', { size: 0.15 }); }
    for (const [x, y, t] of [[-25, 1, 1.25], [25, 1, -1.25], [0, 15, 0]]) brush.at([x, y], t, () => { brush.fill(tube([[-11, 0], [11, 0]], [8, 8]), WOOD.main, { to: WOOD.dark, axis: [0, -4, 0, 4], size: 0.25 }); brush.light(disc(11, 0, 2.6, 3.8), '#d0a877'); });
  },
  garden(brush) {
    brush.faint(0.8, () => { brush.light(blob([[-34, 0], [-28, -15], [28, -15], [34, 0], [26, 12], [-26, 12]], 8), '#86643f'); });
    for (const y of [-9, 0, 9]) for (let i = 0; i < 6; i++) { const x = -25 + i * 10 + (y ? 0 : 3); brush.stroke([[x - 3, y - 4], [x, y]], '#6f9a48', 2.2); brush.stroke([[x + 3, y - 5], [x, y]], '#8ab057', 2.2); if ((i + y) % 3 === 0) brush.fill(disc(x, y - 1, 3), '#d08a4a', { size: 0.15 }); }
  },
  boat(brush) {
    brush.at([0, 0], -0.5, () => { shade(brush, 33, 8, 5); brush.fill(blob([[-36, -8], [-22, 2], [22, 2], [36, -8], [26, 9], [-26, 9]], 7), '#9a6842', { to: '#54382e', axis: [0, -6, 0, 9], size: 0.35 }); brush.light(blob([[-31, -6], [0, -1], [31, -6], [18, 3], [-18, 3]], 7), '#4a3030'); for (const x of [-10, 10]) brush.stroke([[x, -2], [x, 3]], '#c79a6a', 3); brush.stroke([[-18, -12], [24, 2]], '#c9a06c', 2.4); });
  },
  fence(brush, n = 5) {
    for (let i = 0; i < n; i++) { const x = (i - (n - 1) / 2) * 13; const h = 17 + (i % 2) * 3; brush.fill(poly([[x - 3, 2], [x - 3, -h + 4], [x, -h], [x + 3, -h + 4], [x + 3, 2]]), '#b68a5c', { to: '#6b4a36', axis: [0, -h, 0, 2], size: 0.2 }); }
    brush.stroke([[-(n * 6.5), -8], [n * 6.5, -8]], '#8a6040', 2.6);
  },
  mat(brush) {
    brush.light(blob([[-17, 0], [-10, -7], [17, -6], [12, 6]], 9), '#9c6a58'); brush.stroke([[-11, -3], [13, -2]], '#d9b98a', 1.6); brush.stroke([[-13, 1], [11, 2]], '#5f8ea6', 1.6);
  },
  stones(brush) { boulder(brush, [-6, -3], 7); boulder(brush, [5, -1], 5, { moss: false }); },
};

/** Little flags of cloth between two points. */
export function flags(brush, from, to, time) {
  const line = curve([from, [(from[0] + to[0]) / 2, Math.max(from[1], to[1]) + 12], to], 8);
  brush.stroke(line, '#5f4636', 1.6);
  for (let i = 2; i < line.length - 1; i += 2) { const [x, y] = line[i]; const s = motion.calm ? 0 : Math.sin(time * Math.PI + i) * 1.6; brush.light(poly([[x - 4, y], [x + 4, y], [x + s, y + 9]]), [BLUE.mid, '#e3cfa6', '#a86a58'][(i / 2) % 3]); }
}

// ---------- Creatures ----------

/** A leaf-ear: a round hopper with ears like leaves. About 15 high. `up` is how high it jumps. */
function leafEar(brush, up, side, color, time) {
  shade(brush, 7 - up * 0.2, 2.4);
  brush.at([0, -up], 0, () => {
    brush.light(disc(-7, -5, 2.6), '#efe3cf');
    brush.fill(blob([[-7, -1], [-6, -9], [1, -11], [7, -7], [6, -1]], 7), color, { size: 0.25 });
    for (const [x, t] of [[2, -0.5], [5, 0.05]]) brush.at([x, -11], t, () => { brush.light(blob([[-1.6, 1], [-2.4, -6], [0, -11], [2.4, -6], [1.6, 1]], 7), mix(color, '#55733f', 0.55)); });
    brush.fill(disc(5, -9, 4.4, 4), mix(color, '#ffffff', 0.14), { size: 0.2 });
    const blink = !motion.calm && (time * 0.37) % 1 > 0.95;
    brush.light(disc(6.4, -9.6, 0.95, blink ? 0.3 : 1.15), '#231a20');
  }, [side, 1]);
}
/** A moss goat: woolly and slow, with moss growing on its back. About 22 high. */
function mossGoat(brush, time, side, k) {
  const still = motion.calm;
  const eats = still ? 1 : Math.max(0, Math.sin(time * 0.5 + k)) ** 0.5;
  shade(brush, 14, 4);
  brush.at([0, 0], 0, () => {
    for (const x of [-7, -3, 5, 8]) brush.stroke([[x, -7], [x, 0]], '#6a5148', 2.4);
    brush.fill(blob([[-12, -7], [-11, -16], [-2, -19], [8, -17], [11, -9], [4, -4], [-7, -4]], 6), '#d9ccb6', { to: '#a8957f', axis: [0, -19, 0, -4], size: 0.35 });
    brush.light(blob([[-11, -14], [-5, -20], [4, -20], [7, -16], [1, -14], [-4, -15]], 7), '#7f9f56');
    const [hx, hy] = [13, -15 + eats * 10 + (still ? 0 : Math.sin(time * 7) * 0.5 * eats)];
    brush.fill(disc(hx, hy, 4.4, 4), '#8a7264', { size: 0.2 });
    brush.stroke(curve([[hx - 1, hy - 3], [hx - 4, hy - 7], [hx - 7, hy - 5]]), BONE, 2);
    brush.light(disc(hx + 1.4, hy - 0.6, 0.9), '#231a20');
  }, [side, 1]);
}
/** Birds cross far above, with only a small shadow. */
function bird(brush, x, y, time, k) {
  brush.faint(0.2, () => { brush.light(disc(x + 16, y + 92, 7, 2.4), '#1f2a22'); });
  const flap = Math.sin(time * 11 + k) * 6;
  brush.stroke(curve([[x - 11, y - flap], [x - 4, y - 2], [x, y], [x + 4, y - 2], [x + 11, y - flap]]), '#5f5a78', 3);
  brush.light(disc(x + 1, y, 4.6, 2.2), '#756f8e');
}
function butterfly(brush, x, y, time, color) {
  const open = motion.calm ? 0.8 : 0.35 + 0.65 * Math.abs(Math.sin(time * 8));
  for (const side of [-1, 1]) brush.light(blob([[x, y], [x + side * 5 * open, y - 5], [x + side * 5.6 * open, y], [x + side * 3 * open, y + 4]], 7), color);
  brush.stroke([[x, y - 3], [x, y + 3]], '#3a3040', 1.2);
}

/** Hops from place to place, and sits for a while at each. */
function hopper(places, time, offset, stay = 5) {
  const n = places.length;
  if (motion.calm) return { at: places[offset % n], up: 0, side: 1 };
  const all = time / stay + offset;
  const i = Math.floor(all) % n;
  const [a, b] = [places[i], places[(i + 1) % n]];
  const go = Math.max(0, (all % 1) - 0.62) / 0.38;
  const hops = Math.max(2, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 17));
  const done = Math.min(1, (Math.floor(go * hops) + Math.min(1, ((go * hops) % 1) * 1.35)) / hops);
  return { at: [a[0] + (b[0] - a[0]) * done, a[1] + (b[1] - a[1]) * done], up: go > 0 ? Math.sin(Math.min(1, ((go * hops) % 1) * 1.35) * Math.PI) * 7 : 0, side: b[0] >= a[0] ? 1 : -1 };
}

/** Everything that moves by itself. `ways` are places where nothing is ever tapped. */
export function creatures(g, time, { hoppers, goats, flowers, leap }) {
  const brush = new Brush(g);
  goats.forEach(([x, y, side], i) => { brush.at([x, y], 0, () => { mossGoat(brush, time, side, i * 2.1); }); });
  hoppers.forEach((places, i) => { const { at, up, side } = hopper(places, time, i * 1.7 | 0); brush.at(at, 0, () => { leafEar(brush, up, side, ['#b08a66', '#8f7a72', '#c9b090'][i % 3], time + i); }); });
  flowers.forEach(([x, y], i) => { const t = motion.calm ? i : time * 0.6 + i * 2; butterfly(brush, x + Math.sin(t) * 24, y + Math.sin(t * 1.7) * 9, time + i, i % 2 ? '#e8d3a0' : '#c9b4d8'); });
  if (motion.calm) return;
  // Three birds, every 26 seconds.
  const fly = (time % 26) / 9;
  if (fly < 1) for (const [dx, dy] of [[0, 0], [-26, 13], [-32, -12]]) bird(brush, -40 + fly * 900 + dx, 470 - fly * 260 + Math.sin(fly * 6 + dx) * 9 + dy, time, dx);
  // A fish jumps, every 11 seconds.
  const jump = ((time + 4) % 11) / 0.9;
  if (jump < 1) {
    const [x, y] = leap;
    brush.at([x - 13 + jump * 26, y - Math.sin(jump * Math.PI) * 22], (jump - 0.5) * 2.4, () => { brush.fill(blob([[-8, 0], [0, -4], [8, 0], [0, 4]], 7), '#8fb4c9', { size: 0.2 }); brush.light(poly([[-7, 0], [-13, -4], [-12, 4]]), '#6c93ad'); });
  } else if (jump < 2) brush.faint(1 - (jump - 1), () => { brush.g.strokeStyle = '#d9f4ff'; brush.g.lineWidth = 1.6; brush.g.stroke(disc(leap[0] + 13, leap[1], 4 + (jump - 1) * 15, 1.6 + (jump - 1) * 5)); });
}
