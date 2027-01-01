// One symbol for each power and each gift. 100 x 100 units around 0,0. What stands behind it tells the kind: a golden ring
// for a Devotion, a stone with three spots for a Command, a torn hide for a wild card, and a plain coin for a gift.
import { losesTo } from '../../src/sim/index.ts';
import { at, blob, BONE, both, cut, disc, drawIcon, EDGE, fill, glow, inside, PAINT, poly, stroke, TAU, tube, } from './kit.js';

// ---------- Plates ----------
const PLATES = {
  devotion(g, { deep, mid }) {
    fill(g, disc(0, 0, 49), EDGE);
    fill(g, disc(0, 0, 46), '#a86a14');
    fill(g, disc(0, -0.8, 45), '#f0c04a');
    fill(g, disc(0, 0, 39.5), EDGE);
    fill(g, disc(0, 0, 37.5), deep);
    fill(g, disc(-4, -7, 27), mid, 0.4);
  },
  command(g, { deep, mid }) {
    const six = (r) => Array.from({ length: 6 }, (_, i) => { const a = (i / 6) * TAU + TAU / 12; return [Math.cos(a) * r, Math.sin(a) * r]; });
    g.lineWidth = 7;
    cut(g, poly(six(46)), '#8a8796', 7);
    stroke(g, [six(45)[3], six(45)[4], six(45)[5]], '#c4c1cc', 3.4);
    fill(g, poly(six(39)), EDGE);
    fill(g, poly(six(37)), deep);
    fill(g, disc(-3, -8, 25), mid, 0.4);
  },
  wild(g, { deep, mid, main }) {
    const edge = Array.from({ length: 22 }, (_, i) => { const a = (i / 22) * TAU; const r = i % 2 ? 41 : 48.5 - (i % 3) * 1.5; return [Math.cos(a) * r, Math.sin(a) * r]; });
    cut(g, poly(edge), main, 4);
    fill(g, disc(0, 0, 38), deep);
    fill(g, disc(-4, -7, 26), mid, 0.4);
  },
  gift(g, { deep, main }) {
    fill(g, disc(0, 0, 49), EDGE);
    fill(g, disc(0, 0, 45.5), main);
    fill(g, disc(0, 0, 39), deep);
  },
};
/** The three spots on the rim of a Command. */
const spots = (g, color) => { for (const [x, y] of [[-38, 22], [0, 44], [38, 22]]) cut(g, disc(x, y, 6), color, 4); };

// ---------- Parts ----------
/** One of your units, from the front: about 44 wide, with the headwear of its element. */
function fighter(g, element, x, y, scale) {
  const { light, main, mid, glow: lit } = PAINT[element];
  at(g, x, y, scale, () => {
    if (element === 'fire') both((side) => { cut(g, poly([[side * 5, -15], [side * 20, -33], [side * 20, -6]]), mid); fill(g, poly([[side * 11, -15], [side * 18, -26], [side * 17, -9]]), light); });
    if (element === 'earth') both((side) => { cut(g, tube([[side * 13, -8], [side * 29, -11], [side * 32, -27]], [13, 10, 1]), BONE); });
    if (element === 'water') cut(g, poly([[-6, -14], [0, -42], [6, -14]]), BONE);
    if (element === 'air') for (const [tx, ty] of [[-22, -28], [-7, -38], [11, -35]]) cut(g, tube([[tx * 0.3, -12], [tx * 0.75, ty * 0.72], [tx, ty]], [7, 10, 2]), light);
    const hood = blob([[-19, 13], [-21, -8], [-9, -20], [9, -20], [21, -8], [19, 13], [0, 21]], 7);
    cut(g, hood, main);
    inside(g, hood, () => { fill(g, poly([[8, -24], [26, -24], [26, 24], [6, 24], [15, 0]]), mid); });
    fill(g, blob([[-13, 11], [-14, -3], [0, -11], [14, -3], [13, 11], [0, 17]], 7), EDGE);
    both((side) => { fill(g, poly([[side * 2.6, 4], [side * 11, -2.6], [side * 10, 5], [side * 5, 7.4]]), element === 'air' ? '#ffb02c' : lit[1]); });
    if (element === 'air') { cut(g, poly([[-5, 5], [5, 5], [0, 21]]), BONE, 4); }
  });
}
/** A gatherer: round ears, round eyes and no bone. */
function gatherer(g, x, y, scale) {
  at(g, x, y, scale, () => {
    both((side) => { cut(g, disc(side * 14, -16, 8.6), '#c9853a'); fill(g, disc(side * 14, -16, 4.2), '#7c4a22'); });
    const hood = blob([[-19, 13], [-21, -6], [-10, -19], [10, -19], [21, -6], [19, 13], [0, 21]], 7);
    cut(g, hood, '#e2a04a');
    inside(g, hood, () => { fill(g, poly([[8, -24], [26, -24], [26, 24], [6, 24], [15, 0]]), '#b3712e'); });
    fill(g, blob([[-14, 10], [-14, -4], [0, -11], [14, -4], [14, 10], [0, 16]], 7), EDGE);
    both((side) => { fill(g, disc(side * 6, 2.4, 4, 5), '#ffe9a8'); fill(g, disc(side * 6 + 1, 1, 1.7, 2.2), '#ffffff'); });
  });
}
function tent(g, x, y, scale, left, right, door) {
  at(g, x, y, scale, () => {
    both((side) => { stroke(g, [[side * -8, -34], [side * 5, -14]], EDGE, 9); stroke(g, [[side * -8, -34], [side * 5, -14]], BONE, 4); });
    const hide = blob([[0, -25], [9, -12], [21, 10], [34, 28], [0, 31], [-34, 28], [-21, 10], [-9, -12]], 9);
    cut(g, hide, left);
    inside(g, hide, () => { fill(g, poly([[0, -40], [50, -40], [50, 40], [0, 40]]), right); });
    cut(g, blob([[0, -2], [9, 10], [13, 30], [-13, 30], [-9, 10]], 9), door, 4);
  });
}
const PLUS = (x, y, r, w = 0.36) => poly([[-w, -1], [w, -1], [w, -w], [1, -w], [1, w], [w, w], [w, 1], [-w, 1], [-w, w], [-1, w], [-1, -w], [-w, -w]].map(([a, b]) => [x + a * r, y + b * r]));
const heart = (x, y, r) => blob([[0, -0.45], [0.55, -0.95], [1.05, -0.4], [0.62, 0.4], [0, 1], [-0.62, 0.4], [-1.05, -0.4], [-0.55, -0.95]].map(([a, b]) => [x + a * r, y + b * r]), 7);
function flame(g, x, y, w, h, [light, warm, deep] = ['#fff0b0', '#ffb02c', '#ff5410'], lean = 0) {
  const tongue = (k, dy) => blob([[x - w * k, y + dy], [x - w * 1.05 * k, y - h * 0.34 * k], [x - w * 0.42 * k, y - h * 0.6 * k], [x + lean * k, y - h * k], [x + w * 0.5 * k, y - h * 0.58 * k], [x + w * 1.05 * k, y - h * 0.3 * k], [x + w * k, y + dy]], 7);
  cut(g, tongue(1, 0), deep);
  fill(g, tongue(0.66, 0), warm);
  fill(g, tongue(0.34, 0), light);
}
const bolt = (x, y, s) => poly([[3, -22], [-9, 3], [-1, 3], [-6, 24], [10, -4], [2, -4], [9, -22]].map(([a, b]) => [x + a * s, y + b * s]));
/** An arrow head that points up, like a rank. */
const rank = (x, y, w, h = w * 0.9) => poly([[x - w, y], [x, y - h], [x + w, y], [x + w, y + h * 0.75], [x, y - h * 0.25], [x - w, y + h * 0.75]]);

// ---------- Gifts, which also show on lodges and units ----------
const GIFTS = {
  /** Kindle: the wound of a claw that keeps burning. */
  fire(g) {
    flame(g, 0, 31, 25, 70, undefined, 4);
    for (const x of [-15, 0, 15]) cut(g, tube([[x + 9, -5 - Math.abs(x) * 0.1], [x + 2, 10], [x - 8, 26]], [1, 8, 1]), EDGE, 2);
  },
  /** Wellspring: a drop that heals. */
  water(g) {
    cut(g, blob([[0, -37], [15, -12], [26, 8], [15, 28], [0, 33], [-15, 28], [-26, 8], [-15, -12]], 7), '#3f9df0', 6);
    fill(g, blob([[-3, -24], [-14, -2], [-19, 11], [-13, 20], [-13, 8], [-4, -12]], 7), '#c6f1ff');
    cut(g, PLUS(2, 9, 16), '#ffffff', 4);
  },
  /** Stone Skin: an arrow breaks on a shield of stone. */
  earth(g) {
    const slab = poly([[-9, -32], [22, -34], [34, -18], [31, 14], [13, 33], [-9, 22], [-14, -8]]);
    cut(g, slab, '#8d8a98', 6);
    inside(g, slab, () => { fill(g, poly([[-20, -40], [40, -40], [22, -21], [-4, -18], [-4, 20], [-20, 20]]), '#c4c1cc'); fill(g, poly([[-16, -36], [40, -36], [36, -23], [20, -27], [8, -20], [-4, -28]]), '#8dbb42'); });
    // The head of the arrow is crushed.
    cut(g, poly([[-42, -8], [-27, -8], [-27, -20], [-16, -11], [-20, -2], [-13, 5], [-27, 18], [-27, 6], [-42, 6]]), '#ff6a4a', 5.5);
    for (const [x, y] of [[-12, -27], [-15, 27]]) { stroke(g, [[x, y], [x - 9, y + Math.sign(y) * 7]], '#ffd27a', 4.5); }
  },
  /** Twin Blades: one throw that reaches two. */
  air(g) {
    const arm = (side) => tube([[-31, 0], [-12, 0], [2, side * 13], [16, side * 18]], [11, 11, 10, 9]);
    both((side) => { const p = arm(side); g.lineWidth = 6; g.strokeStyle = EDGE; g.lineJoin = 'round'; g.stroke(p); });
    both((side) => { cut(g, poly([[12, side * 18 - 14], [36, side * 18], [12, side * 18 + 14]]), '#ffffff', 6); });
    both((side) => { fill(g, arm(side), '#ffffff'); });
    both((side) => { fill(g, poly([[14, side * 18 + 1], [33, side * 18], [14, side * 18 + 11]]), '#7cc2bd'); });
  },
};

// ---------- Powers ----------
const ICONS = {
  /** Two at once from one lodge. */
  twinBirth(g, e) {
    tent(g, 0, -11, 0.72, '#a5693f', '#7b452b', '#ffb02c');
    fighter(g, e, -16, 15, 0.74);
    fighter(g, e, 16, 15, 0.74);
  },
  /** What beats you breaks on your shield, and the heart is health. */
  unbowed(g, e) {
    const { light, main, mid } = PAINT[e];
    const shield = blob([[-25, -14], [0, -20], [25, -14], [23, 12], [0, 35], [-23, 12]], 9);
    at(g, -6, 6, 0.94, () => {
      cut(g, shield, main, 6);
      inside(g, shield, () => { fill(g, poly([[0, -30], [40, -30], [40, 40], [0, 40]]), mid); });
      stroke(g, [[-21, -11], [0, -16], [21, -11]], light, 3.4);
      cut(g, heart(0, 7, 12.5), '#ff4f5e', 4.5);
      fill(g, disc(-5, 1, 3, 2.4), '#ffffff', 0.9);
    });
    const foe = losesTo(e);
    for (const side of [-1, 1]) at(g, 13 + side * 8, -19 - side * 1, 1.3, () => {
      g.beginPath();
      const [a, b] = side < 0 ? [-30, 0] : [0, 30];
      const jag = [[0, -20], [3.4, -9], [-3.4, -2], [3.4, 6], [0, 20]];
      const half = side < 0 ? [[a, -20], ...jag, [a, 20]] : [...jag, [b, 20], [b, -20]];
      g.clip(poly(half));
      drawIcon(g, foe);
    }, side * 0.3);
  },
  /** Your unit carries the gift of its own element. */
  trueNature(g, e) {
    const { glow: lit } = PAINT[e];
    glow(g, -4, -3, 40, lit[1], 0.75);
    fighter(g, e, -6, 4, 1.05);
    at(g, 20, 20, 0.36, () => { PLATES.gift(g, PAINT[e]); at(g, 0, 0, 0.94, () => { GIFTS[e](g); }); });
  },
  eruption(g) {
    flame(g, 0, 12, 17, 50);
    for (const [x, y, r] of [[-25, -19, 5], [26, -23, 6], [-17, -31, 3.6], [19, -6, 3.6]]) { cut(g, poly([[x - r, y + r * 0.6], [x - r * 0.3, y - r], [x + r, y - r * 0.4], [x + r * 0.6, y + r]]), '#8a6a58', 4); }
    cut(g, poly([[-37, 25], [-24, 10], [-13, 14], [-7, 5], [-3, 16], [4, 7], [10, 15], [23, 9], [37, 25]]), '#6d4a3c', 5);
    stroke(g, [[-17, 23], [-9, 16], [-3, 21], [6, 14], [16, 22]], '#ffb02c', 3.6);
  },
  sacredSprings(g) {
    for (const side of [-1, 1]) {
      const jet = [[side * 3, 14], [side * 8, -18], [side * 22, -22], [side * 28, 6]];
      stroke(g, jet.length ? curveOf(jet) : jet, EDGE, 14);
      stroke(g, curveOf(jet), '#3f9df0', 9);
      stroke(g, curveOf(jet), '#c6f1ff', 3);
    }
    cut(g, disc(0, 17, 35, 10), '#2467b6', 5);
    fill(g, disc(0, 15.5, 29, 6), '#6fc8fa');
    cut(g, PLUS(0, -10, 16), '#ffffff', 5);
  },
  /** A herd with its heads down. */
  stampede(g) {
    for (const [x, y, w] of [[-31, -14, 15], [-33, 0, 18], [-29, 13, 14]]) { stroke(g, [[x - 5, y], [x + w, y]], EDGE, 8); stroke(g, [[x - 5, y], [x + w, y]], '#e2f79a', 4); }
    at(g, 7, -2, 1, () => {
      cut(g, blob([[-20, -18], [2, -25], [20, -13], [29, 7], [26, 19], [13, 20], [-2, 12], [-20, 12]], 7), '#8a5638', 5.5);
      fill(g, blob([[-18, -15], [2, -21], [14, -13], [0, -8], [-18, -4]], 7), '#8dbb42');
      cut(g, tube([[2, -12], [14, -27], [33, -21], [35, -6]], [13, 12, 8, 1]), BONE, 5);
      fill(g, poly([[11, 0], [20, 3], [12, 6]]), '#b4e84e');
      fill(g, disc(23, 13, 2.6, 2), EDGE);
    });
    for (const [x, y, r] of [[-24, 22, 6], [-12, 24, 7.5], [3, 24, 6]]) cut(g, disc(x, y, r, r * 0.8), '#d8c39a', 3.6);
  },
  skysWrath(g) {
    for (const [x, y, s] of [[-19, 7, 0.8], [19, 7, 0.8], [0, 9, 1]]) cut(g, bolt(x, y, s), '#e6fbff', 5.5);
    const puffs = [[-20, -18, 13], [-4, -25, 16], [14, -22, 14], [25, -15, 10], [-1, -14, 15]];
    for (const [x, y, r] of puffs) fill(g, disc(x, y, r + 3), EDGE);
    for (const [x, y, r] of puffs) fill(g, disc(x, y, r), '#7f95b4');
    for (const [x, y, r] of puffs.slice(0, 3)) fill(g, disc(x - 2, y - 3, r * 0.66), '#b9cbe0');
  },
  /** The ring of a gatherer fills fast. */
  earlyWisdom(g) {
    gatherer(g, -7, 9, 1.02);
    for (const y of [-2, -18]) cut(g, rank(23, y, 11), '#b4e84e', 5);
  },
  sixthSoul(g) {
    gatherer(g, 0, -4, 1.04);
    cut(g, disc(23, -21, 11.5), '#5f9c2c', 5);
    fill(g, PLUS(23, -21, 8, 0.32), '#ffffff');
    for (let i = 0; i < 6; i++) cut(g, disc(-25 + i * 10, 27 - (i === 0 || i === 5 ? 3 : 0), i === 5 ? 5 : 3.4), i === 5 ? '#b4e84e' : '#e2a04a', 3);
  },
  /** One lodge turns into another. */
  reforge(g) {
    tent(g, 0, 2, 0.68, '#ff6a24', '#3f9df0', '#fff0b0');
    for (const turn of [0, Math.PI]) at(g, 0, 0, 1, () => {
      const arc = Array.from({ length: 10 }, (_, i) => { const a = -2.75 + i * 0.235; return [Math.cos(a) * 31, Math.sin(a) * 31]; });
      stroke(g, arc, EDGE, 11); 
      cut(g, poly([[11, -40], [29, -23], [8, -18]]), '#f0d9ff', 5);
      stroke(g, arc, '#f0d9ff', 5.6);
    }, turn);
  },
};
function curveOf([a, b, c, d]) {
  return Array.from({ length: 15 }, (_, i) => { const t = i / 14; const s = 1 - t; return [0, 1].map((k) => s * s * s * a[k] + 3 * s * s * t * b[k] + 3 * s * t * t * c[k] + t * t * t * d[k]); });
}

const COMMANDS = { eruption: 'fire', sacredSprings: 'water', stampede: 'earth', skysWrath: 'air' };
const WILD = ['earlyWisdom', 'sixthSoul', 'reforge'];
export const kindOf = (id) => (id in GIFT_OF ? 'gift' : id in COMMANDS ? 'command' : WILD.includes(id) ? 'wild' : 'devotion');
const GIFT_OF = { kindle: 'fire', wellspring: 'water', stoneSkin: 'earth', twinBlades: 'air' };
export const giftOf = (element) => Object.keys(GIFT_OF).find((id) => GIFT_OF[id] === element);

/** `lit` is how much it lights up because it just did something, from 0 to 1. */
export function drawSymbol(g, id, element = 'fire', lit = 0) {
  const kind = kindOf(id);
  const own = GIFT_OF[id] ?? COMMANDS[id] ?? element;
  const paint = kind === 'wild' ? PAINT.wild : PAINT[own];
  if (lit > 0) glow(g, 0, 0, 84, PAINT.gold.main, 0.85 * lit);
  PLATES[kind](g, paint);
  if (kind === 'command') spots(g, paint.main);
  const inner = { devotion: 0.92, command: 0.9, wild: 0.93, gift: 1 }[kind];
  at(g, 0, kind === 'command' ? -2 : 0, inner, () => { (GIFT_OF[id] ? GIFTS[own] : ICONS[id])(g, own); });
}
