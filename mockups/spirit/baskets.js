// The offering: a basket for each element in front of the great lodge, and the ring of a gatherer who learns.
import { at, blob, BONE, css, cut, disc, drawIcon, EDGE, fill, glow, inside, mix, motion, PAINT, poly, stroke, TAU, tube, wave } from './kit.js';

/** The open front of a basket, 60 wide and 44 high above 0,0. */
const BOWL = [[-29, -42], [29, -42], [26, -18], [17, 0], [-17, 0], [-26, -18]];
const LEVEL = { empty: -2, full: -42 };

/** What lies in it. Each element has its own shape, so nobody has to rely on colour. */
function heap(g, element, top, time, full) {
  const { light, main, mid } = PAINT[element];
  const body = poly([[-34, top], [34, top], [34, 6], [-34, 6]]);
  const bob = wave(time) * 1.2;
  if (element === 'fire') {
    const tongue = (x, w, h, color, k) => fill(g, blob([[x - w, top + 5], [x - w * 0.7, top - h * 0.4], [x + wave(time, k) * 2, top - h], [x + w * 0.8, top - h * 0.35], [x + w, top + 5]], 7), color);
    for (const [x, h, k] of [[-19, 13, 0], [-5, 19, 2], [10, 15, 4], [21, 11, 1]]) tongue(x, 9, h * (full ? 1.35 : 1), mid, k);
    fill(g, body, main);
    for (const [x, h, k] of [[-13, 9, 1], [3, 12, 3], [16, 8, 5]]) tongue(x, 6, h * (full ? 1.3 : 1), light, k);
  } else if (element === 'water') {
    const surface = Array.from({ length: 9 }, (_, i) => [-34 + i * 8.5, top + bob + (i % 2 ? -3 : 2)]);
    fill(g, blob([...surface, [36, 8], [-36, 8]], 6), main);
    stroke(g, surface.slice(1, 8), light, 3.4);
    for (const [x, y] of [[-12, 13], [9, 20]]) fill(g, disc(x, top + y, 3), light, 0.8);
    if (full) for (const [x, y, r] of [[-15, -7, 5], [0, -12, 7], [15, -6, 5]]) { fill(g, blob([[x, top + y - r * 1.7], [x + r, top + y], [x, top + y + r], [x - r, top + y]], 6), main); fill(g, disc(x - r * 0.3, top + y, r * 0.35), light); }
  } else if (element === 'earth') {
    fill(g, body, mid);
    for (const [x, w, h, turn] of [[-20, 8, 13, -0.3], [-6, 9, 20, -0.08], [9, 9, 16, 0.14], [21, 7, 11, 0.4]]) at(g, x, top + 4, full ? 1.25 : 1, () => {
      fill(g, poly([[-w, 4], [-w, -h * 0.6], [0, -h], [w, -h * 0.55], [w, 4]]), main);
      fill(g, poly([[-w, 4], [-w, -h * 0.6], [0, -h], [-1, 4]]), light);
    }, turn);
  } else {
    fill(g, body, mid);
    // Clouds, with a curl of wind on top once it is full.
    const puffs = [[-22, 3, 9], [-8, 0, 11], [8, 1, 10], [22, 3, 9]];
    for (const [x, y, r] of puffs) fill(g, disc(x, top + y + 2, r), main);
    for (const [x, y, r] of puffs) fill(g, disc(x - 1.5, top + y - 1, r * 0.66), light);
    if (full) for (const [x, r, k] of [[-10, 10, 0], [10, 12, 2]]) stroke(g, Array.from({ length: 13 }, (_, i) => { const a = -2.8 + i * 0.44 + wave(time, k) * 0.15; const s = r * (1 - i / 17); return [x + Math.cos(a) * s, top - 12 + Math.sin(a) * s]; }), light, 4.6);
  }
}

/** `share` is how much of the offering is there, from 0 to 1. Scale 0.6 is the size in the game. */
export function drawBasket(g, element, share, time) {
  const full = share >= 1;
  const { glow: lit, main, deep } = PAINT[element];
  fill(g, disc(0, 2, 30, 7), '#1a1626', 0.5);
  if (full) glow(g, 0, -34, 52, lit[1], 0.62 + 0.14 * wave(time));
  const bowl = blob(BOWL, 9);
  cut(g, bowl, '#21141c', 8);
  const top = LEVEL.empty + (LEVEL.full - LEVEL.empty) * Math.min(1, share);
  if (share > 0) {
    // It may rise over the rim, but never leaves the basket below.
    const room = poly([[-46, -90], [46, -90], [29, -42], [26, -18], [17, 1], [-17, 1], [-26, -18], [-29, -42]]);
    inside(g, room, () => { heap(g, element, top, time, full); });
  }
  // Ribs of bone and two bands of reed. The level shows between them.
  for (const x of [-1, 0, 1]) {
    const rib = [[x * 27, -41], [x * 22, -18], [x * 14, 0]];
    stroke(g, rib, EDGE, 7.5);
    stroke(g, rib, x === 1 ? '#c9a476' : BONE, 4);
  }
  stroke(g, [[-24, -3], [0, 1], [24, -3]].map(([x, y]) => [x * 0.72, y]), EDGE, 9);
  stroke(g, [[-24, -3], [0, 1], [24, -3]].map(([x, y]) => [x * 0.72, y]), '#a5693f', 5.5);
  // The rim stands in front of the heap, and has the colour of its element.
  const rim = [[-30, -42], [-14, -37], [0, -36], [14, -37], [30, -42]];
  stroke(g, rim, EDGE, 11);
  stroke(g, rim, full ? lit[1] : main, 7);
  stroke(g, rim.slice(0, 3), full ? lit[0] : PAINT[element].light, 2.4, 0.9);
  for (const [x, y] of [[-15, -37], [0, -36], [15, -37]]) stroke(g, [[x - 1.5, y - 3], [x + 1.5, y + 3]], deep, 2.4);
}

/** Drawn like any other symbol, for under a basket. */
export function drawElement(g, element, x, y, scale) {
  at(g, x, y, scale, () => { drawIcon(g, element); });
}

/**
 * On the ground. It fills along the front first, where the feet never hide it: half way is the
 * whole front. Call it with `part` "back" before the gatherer and "front" after.
 */
export function drawFeetRing(g, parts, time, part) {
  const list = Object.entries(parts);
  const share = list.reduce((all, [, n]) => all + n, 0);
  const [rx, ry] = [27, 11];
  const seed = seedOf(parts);
  const full = seed !== null;
  const arc = (from, to, color, width, alpha = 1) => {
    if (to <= from) return;
    g.beginPath();
    // Left, along the front to the right, and around the back.
    g.ellipse(0, 0, rx, ry, 0, Math.PI - from * TAU, Math.PI - to * TAU, true);
    g.lineCap = 'butt';
    g.lineWidth = width;
    g.strokeStyle = css(color, alpha);
    g.stroke();
  };
  const [low, high] = part === 'front' ? [0, 0.5] : [0.5, 1];
  if (part === 'back') {
    fill(g, disc(0, 0, rx, ry), '#14161c', 0.3);
    if (full) glow(g, 0, 0, 46, PAINT[seed[0]].glow[1], 0.5 + 0.12 * wave(time));
  }
  arc(low, high, EDGE, 9, 0.9);
  arc(low, high, '#5d5a68', 4.6);
  // A part for each element, in the colour it came from, with a dark line between them.
  let from = 0;
  for (const [element, n] of list) {
    const to = from + n;
    const { glow: lit, main } = PAINT[element];
    arc(Math.max(low, from), Math.min(high, to), full ? mix(main, lit[1], 0.55) : main, 5.6);
    arc(Math.max(low, from), Math.min(high, to), lit[0], 1.6, 0.85);
    if (from > 0 && from > low && from < high) arc(from - 0.007, from + 0.007, EDGE, 6);
    from = to;
  }
  if (part === 'front') {
    // A notch at the right end of the front: from here on, it gathers faster.
    cut(g, disc(rx, 0, 3.6), share >= 0.5 ? '#fff8e0' : '#8d8a98', 3);
  }
}

/** A full ring is a seed of its largest part. About half Fire and half Air make a storm seed. */
export function seedOf(parts) {
  const list = Object.entries(parts).sort(([, a], [, b]) => b - a);
  if (list.reduce((all, [, n]) => all + n, 0) < 0.999) return null;
  return (parts.fire ?? 0) >= 0.4 && (parts.air ?? 0) >= 0.4 ? ['fire', 'air'] : [list[0][0]];
}

/** What it carries once it has learned everything. Floats over its head. */
export function drawSeedOf(g, [element, other = element], time) {
  const { glow: lit, main, mid } = PAINT[element];
  const y = wave(time) * 2.4;
  glow(g, 0, y, 30, lit[1], 0.6);
  cut(g, blob([[0, -13 + y], [8, -3 + y], [7, 7 + y], [0, 12 + y], [-7, 7 + y], [-8, -3 + y]], 6), mid, 4.5);
  fill(g, blob([[-0.6, -10 + y], [4, -2 + y], [2.6, 5 + y], [-2, 8 + y], [-5.4, 3 + y], [-4.6, -3 + y]], 6), main);
  if (other !== element) { g.save(); g.beginPath(); g.rect(0, -40, 40, 80); g.clip(); fill(g, blob([[0, -11 + y], [6.4, -3 + y], [5.6, 6 + y], [0, 10 + y], [-3, 4 + y]], 6), PAINT[other].main); g.restore(); }
  fill(g, disc(-1.6, -1 + y, 2, 3.4), lit[0]);
  const leaf = tube([[0, -12 + y], [3, -18 + y], [9, -20 + y]], [3, 5, 1]);
  cut(g, leaf, '#b4e84e', 3.6);
}
export const isCalm = () => motion.calm;
