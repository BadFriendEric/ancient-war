// Three directions for the Spirit Tree. It stands on 0,0 and is about 430 high when fully grown. Repeats every two seconds.
import { blob, BONE, Brush, CLOTHS, curve, cycle, DARK, disc, furry, luck, mix, OLD_BONE, poly, TAU, tube } from '../../src/render/drawings/fine/brush.ts';
import { TRIBE_CLOTH, tribeSign } from '../../src/render/drawings/fine/lodges.ts';
import { boulder, STONE } from '../../src/render/drawings/fine/parts.ts';
import { ELEMENTS, motion } from './kit.js';

const { fire: FIRE, water: WATER, earth: EARTH } = CLOTHS;
const sway = (time, k) => (motion.calm ? 0 : Math.sin(time * Math.PI + k));
const both = (paint) => { paint(-1); paint(1); };

/** How much of a bough there is after 0 to 4 open buds. It looks the same whichever buds were chosen, so it can't tell the enemy. */
const GROWN = [0.3, 0.56, 0.74, 0.88, 1];
/** Where twigs leave it, and to which side. The first one comes with the second bud. */
const FORKS = [[0.4, 1], [0.58, -1], [0.72, 1]];
const spot = (line, q) => line[Math.min(line.length - 1, Math.round(q * (line.length - 1)))];
const start = (line, q) => line.slice(0, Math.max(3, Math.round(q * (line.length - 1)) + 1));
const taper = (line, w, to) => line.map((_, i) => w + (to - w) * (i / (line.length - 1)));

/** The lines of a bough: the long one, and its twigs. */
function linesOf(points, n, up) {
  const whole = curve(points, 10);
  const main = start(whole, GROWN[n]);
  const twigs = FORKS.slice(0, Math.max(0, n - 1)).map(([q, side]) => {
    const [a, b] = [spot(whole, q), spot(whole, q + 0.08)];
    const turn = Math.atan2(b[1] - a[1], b[0] - a[0]) + side * 0.95;
    const [dx, dy] = [Math.cos(turn), Math.sin(turn) - up];
    const long = 62 / Math.hypot(dx, dy);
    return curve([a, [a[0] + dx * long * 0.55, a[1] + dy * long * 0.45], [a[0] + dx * long, a[1] + dy * long - 8]], 5);
  });
  return { main, twigs };
}

// ---------- What each element does to a bough ----------

/** A tuft of leaves with light from the left. */
function tuft(brush, x, y, r, { light, main, dark }, sweep = [0, 0.4]) {
  const ring = Array.from({ length: 9 }, (_, i) => { const a = (i / 9) * TAU; const d = r * (0.86 + 0.22 * luck(i + Math.round(r))); return [x + Math.cos(a) * d, y + Math.sin(a) * d * 0.8]; });
  brush.fill(furry(ring, r * 0.27, sweep), main, { to: dark, axis: [x, y - r, x, y + r], size: Math.min(1, r / 30), inside: () => { brush.light(furry(ring.map(([a, b]) => [x - r * 0.24 + (a - x) * 0.52, y - r * 0.32 + (b - y) * 0.46]), r * 0.2, sweep), light); } });
}

const CROWN = {
  fire(brush, x, y, r, time, k) {
    brush.fire(x, y + r * 0.7, r * 1.55, r * 2.5, motion.calm ? 0.3 : time + k * 0.37, sway(time, k) * 5, { light: 0.34, sparks: motion.calm ? 0 : 2 });
  },
  water(brush, x, y, r, time, k) {
    tuft(brush, x, y, r, { light: '#9fe0ff', main: WATER.main, dark: WATER.dark }, [0, 0.9]);
    // It hangs like a willow, and drips.
    const count = r > 18 ? 5 : 2;
    for (let i = 0; i < count; i++) {
      const dx = count === 1 ? 0 : (i / (count - 1) - 0.5) * r * 1.7;
      const long = r * (1.15 + 0.75 * luck(i + k * 3));
      const s = sway(time, i + k) * 4;
      brush.light(tube([[x + dx, y + r * 0.2], [x + dx * 1.1 + s * 0.4, y + long * 0.6], [x + dx * 1.12 + s, y + r * 0.2 + long]], [r * 0.3, r * 0.26, 1.5]), i % 2 ? '#62d4ff' : '#2f86dc');
      brush.light(tube([[x + dx - 1, y + r * 0.3], [x + dx * 1.1 + s * 0.4 - 1, y + long * 0.55]], [r * 0.09, r * 0.07]), '#d9f8ff');
      if (i % 2 === 0) { const fall = motion.calm ? 0.25 : cycle(time / 2, luck(i + k)); const d = 4.6 * (1 - fall * 0.5); brush.light(disc(x + dx * 1.12 + s, y + r * 0.3 + long + fall * 46, d * 0.8, d * 1.25), '#c6f1ff'); }
    }
  },
  earth(brush, x, y, r) {
    boulder(brush, [x + r * 0.34, y + r * 0.34], r * 0.8, { dark: 0.12, moss: false });
    boulder(brush, [x - r * 0.42, y + r * 0.24], r * 0.72, { moss: false });
    tuft(brush, x, y - r * 0.28, r * 0.96, { light: '#c6ea70', main: EARTH.main, dark: EARTH.dark });
  },
  air(brush, x, y, r, time, k) {
    // Everything streams away to one side.
    const s = sway(time, k) * 6;
    [[-0.7, 0.5, 1.9, 1], [-0.6, -0.7, 2, 1], [-0.2, 0.95, 1.7, 0], [-0.1, -1.15, 1.8, 0], [-0.5, 0, 2.5, 0]].forEach(([dx, dy, long, deep], i) => {
      const from = [x + dx * r, y + dy * r * 0.62];
      brush.feather(from, [from[0] + long * r, y + dy * r * 1.05 - r * 0.32 + s * (0.5 + i * 0.16)], r * 0.58, deep ? '#bff0e4' : '#ffffff', deep ? '#7cc9c2' : '#bfeee2');
    });
    if (r > 18) brush.gust([[x - r, y - r * 0.9], [x + r * 0.4, y - r * 1.35 + s], [x + r * 1.5, y - r * 0.85 - s], [x + r * 2.5, y - r * 1.3 + s]], r * 0.34);
  },
};

/** Living wood of each element. */
const BARK = {
  fire: { color: '#4d2026', to: '#2b1019' },
  water: { color: '#3f7fc4', to: '#1d3f7a' },
  earth: { color: STONE.main, to: STONE.dark },
  air: { color: '#f4fbf2', to: '#93c4bd' },
};
function wood(brush, line, w, to, element) {
  const { color, to: dark } = BARK[element];
  const [a, b] = [line[0], line.at(-1)];
  brush.fill(tube(line, taper(line, w, to)), color, { to: dark, axis: [...b, ...a], size: Math.min(1, w / 26) });
  const inner = start(line, 0.92);
  if (element === 'fire') brush.crack(inner.filter((_, i) => i % 3 === 0).map(([x, y], i) => [x + (i % 2 ? 3 : -3), y]), Math.max(3, w * 0.2), FIRE.glow);
  if (element === 'water') brush.stroke(inner.map(([x, y]) => [x - w * 0.14, y - 1]), '#8fe0ff', Math.max(2, w * 0.13), 0.9);
  if (element === 'air') for (let i = 3; i < line.length - 2; i += 4) { const [x, y] = line[i]; brush.stroke([[x - w * 0.2, y], [x + w * 0.16, y + 1]], '#5a8f8d', Math.max(1.6, w * 0.08), 0.8); }
  if (element === 'earth') for (let i = 2; i < line.length - 1; i += 4) { const [x, y] = line[i]; const r = (w + (to - w) * (i / line.length)) * 0.62; boulder(brush, [x, y], r, { dark: (i % 3) * 0.08 }); }
}
const tipSize = (n) => [15, 27, 33, 37, 41][n];

function bough(brush, element, points, n, time, { width = 26, up = 0.35, bone = false } = {}) {
  const k = ELEMENTS.indexOf(element);
  const { main, twigs } = linesOf(points, n, up);
  const w = width * (0.66 + n * 0.085);
  const crown = CROWN[element];
  const ends = [...twigs.map((line, i) => [line.at(-1), 24 + (i === 0 ? 4 : 0)]), [main.at(-1), tipSize(n)]];
  const paint = (line, from, to) => {
    if (!bone) { wood(brush, line, from, to, element); return; }
    const few = line.filter((_, i) => i % 3 === 0 || i === line.length - 1);
    brush.horn(few, taper(few, from, to), { rings: from > 14 ? 4 : 0 });
  };
  for (const line of twigs) paint(line, w * 0.52, bone ? 2.5 : w * 0.26);
  paint(main, w, bone ? 3 : w * 0.36);
  ends.forEach(([[x, y], r], i) => { crown(brush, x, y - (bone ? r * 0.2 : 0), bone ? r * 0.84 : r, time, k + i * 1.7); });
}

// ---------- Whose tree it is ----------

/** Cloth around the trunk in the colour of the player, with their sign on it. */
function sash(brush, y, half, tribe, size = 1) {
  const c = TRIBE_CLOTH[tribe];
  for (const [x, long] of [[-half * 0.5, 40], [half * 0.5, 40]]) brush.fill(poly([[x - 11, y], [x + 11, y], [x + 12, y + long * size], [x, y + (long + 12) * size], [x - 12, y + long * size]]), c.mid, { to: c.dark, axis: [0, y, 0, y + 50], size: 0.5 });
  const band = [[-half - 3, y - 6], [0, y + 6], [half + 3, y - 6]];
  brush.fill(tube(band, [22, 25, 22]), c.main, { to: c.dark, axis: [0, y - 12, 0, y + 16], size: 0.6 });
  brush.stroke(band.map(([x, b]) => [x, b - 7]), c.light, 3.4);
  brush.light(disc(0, y + 7, 21 * size), c.deep);
  tribeSign(brush, [0, y + 7], 15 * size, tribe);
}
/** Yours stands among round stones, and the enemy's among thorns. */
function foot(brush, tribe, wide) {
  both((side) => {
    if (tribe === 0) { boulder(brush, [side * wide, 2], 17, { tint: '#8fd0ec' }); boulder(brush, [side * (wide + 25), 9], 10, { tint: '#8fd0ec', moss: false }); return; }
    for (const [x, h, lean] of [[wide - 10, 52, 16], [wide + 10, 38, 22], [wide + 26, 24, 20]]) brush.horn([[side * x, 12], [side * (x + lean * 0.4), 10 - h * 0.6], [side * (x + lean), 10 - h]], [15, 10, 1.5], { rings: 0, color: '#c04a3a', dark: '#451420' });
  });
}
const shine = (brush, x, y, w, tribe, time) => {
  const [hot, warm, deep] = TRIBE_CLOTH[tribe].glow;
  brush.halo(x, y, w * 2.1, 0.5 + 0.1 * sway(time, 0), deep);
  const eye = (k) => (tribe === 0 ? blob([[x - w * k, y], [x, y - w * 0.62 * k], [x + w * k, y], [x, y + w * 0.5 * k]], 6) : poly([[x - Math.sign(x) * w * k, y + w * 0.35 * k], [x + Math.sign(x) * w * k, y - w * 0.75 * k], [x + Math.sign(x) * w * 0.7 * k, y + w * 0.35 * k]]));
  brush.light(eye(1), deep); brush.light(eye(0.72), warm); brush.light(eye(0.36), hot);
};

// ---------- A: the Elder ----------

const OLD_WOOD = { light: '#a9744c', main: '#85553a', dark: '#4a2d2c', deep: '#2b1a22' };
const A = {
  earth: [[-26, -128], [-92, -158], [-146, -196], [-204, -186]],
  air: [[28, -132], [88, -178], [140, -226], [206, -232]],
  water: [[-18, -158], [-52, -226], [-88, -284], [-112, -344]],
  fire: [[14, -160], [30, -232], [44, -306], [72, -366]],
};
function elder(brush, grown, tribe, time, size) {
  const { light, main, dark, deep } = OLD_WOOD;
  brush.at([0, 0], 0, () => {
    brush.ground(120, 24, 10);
    for (const e of ['earth', 'air', 'water', 'fire']) bough(brush, e, A[e], grown[e], time, { width: 32 });
    // Roots, then a trunk that is also an old face.
    both((side) => { brush.fill(tube([[side * 24, -40], [side * 62, -6], [side * 112, 12]], [40, 26, 5]), main, { to: dark, axis: [0, -40, 0, 14] }); });
    const body = blob([[-70, 14], [-48, -44], [-52, -104], [-40, -150], [-22, -184], [0, -166], [20, -188], [42, -150], [52, -104], [48, -44], [70, 14], [0, 20]], 7);
    brush.fill(body, main, {
      to: dark, axis: [-20, -180, 20, 14],
      inside: () => {
        for (const [x, bend] of [[-40, -8], [-24, 4], [26, -4], [42, 8]]) { brush.stroke([[x * 0.6, -190], [x, -130], [x + bend, -60], [x * 1.5, 20]], deep, 4, 0.55); brush.stroke([[x * 0.6 - 4, -190], [x - 4, -130], [x + bend - 4, -60]], light, 2.4, 0.6); }
        brush.light(blob([[-80, 20], [-52, -14], [-18, 4], [14, -8], [50, -20], [82, 20]], 7), EARTH.mid, EARTH.deep, [0, -14, 0, 20]);
      },
    });
    both((side) => {
      brush.light(blob([[side * 44, -126], [side * 24, -136], [side * 7, -116], [side * 22, -100], [side * 42, -106]], 7), DARK);
      shine(brush, side * 25, -117, 13, tribe, time);
      brush.fill(tube([[side * 52, -142], [side * 28, -146], [side * 4, -126]], [8, 17, 10]), light, { size: 0.6 });
    });
    brush.fill(blob([[-11, -124], [11, -124], [15, -84], [0, -74], [-15, -84]], 7), light, { to: main, axis: [0, -124, 0, -76], size: 0.6 });
    sash(brush, -50, 50, tribe);
    foot(brush, tribe, 92);
  }, size);
}

// ---------- B: antlers ----------

const B = {
  earth: [[-34, -150], [-104, -158], [-166, -208], [-172, -296]],
  air: [[34, -150], [104, -158], [162, -206], [176, -288]],
  water: [[-22, -172], [-62, -226], [-78, -302], [-52, -376]],
  fire: [[22, -172], [62, -226], [78, -302], [52, -376]],
};
/** The skull of B. Its chin is at 0,-8 and it is about 190 high. */
export function skullFace(brush, tribe, time) {
  const bony = (path, top, low, inside) => { brush.fill(path, BONE, { to: OLD_BONE, axis: [0, top, 0, low], shade: 0.36, ...(inside ? { inside } : {}) }); };
  bony(blob([[-62, -164], [-34, -196], [0, -188], [34, -196], [62, -164], [56, -122], [34, -84], [28, -22], [0, -8], [-28, -22], [-34, -84], [-56, -122]], 7), -196, -10, () => {
    brush.light(blob([[-14, -200], [14, -200], [14, -110], [9, -30], [-9, -30], [-14, -110]], 7), '#fffaf0');
    brush.stroke([[-34, -84], [-20, -62], [-24, -20]], '#a87c52', 3, 0.7);
    brush.stroke([[34, -84], [20, -62], [24, -20]], '#a87c52', 3, 0.7);
  });
  both((side) => {
    brush.light(blob([[side * 54, -148], [side * 32, -158], [side * 13, -134], [side * 24, -112], [side * 48, -120]], 7), DARK);
    shine(brush, side * 33, -135, 14, tribe, time);
    brush.light(blob([[side * 4, -48], [side * 16, -42], [side * 10, -22], [side * 3, -24]], 6), DARK);
    if (tribe === 1) brush.fang(side * 27, -46, 9, 54, side * -0.5);
  });
  const c = TRIBE_CLOTH[tribe];
  // Painted for its tribe, and hung with cloth.
  brush.stroke(tribe === 0 ? curve([[-22, -182], [0, -166], [22, -182]]) : [[-26, -186], [-10, -166], [0, -180], [10, -166], [26, -186]], c.main, 7);
  both((side) => { const s = sway(time, side) * 4; brush.fill(poly([[side * 62, -150], [side * 84, -150], [side * 86 + s, -74], [side * 72 + s, -60], [side * 60 + s, -74]]), c.main, { to: c.dark, axis: [0, -150, 0, -64], size: 0.6 }); brush.fill(tube([[side * 48, -156], [side * 90, -154]], [15, 14]), c.light, { size: 0.5 }); });
  brush.light(disc(0, -94, 19), c.deep);
  tribeSign(brush, [0, -94], 13.5, tribe);
}
function antlers(brush, grown, tribe, time, size) {
  brush.at([0, 0], 0, () => {
    brush.ground(118, 24, 10);
    for (const e of ['earth', 'air', 'water', 'fire']) bough(brush, e, B[e], grown[e], time, { width: 32, up: 0.7, bone: true });
    // A mound that the skull has grown into.
    brush.fill(blob([[-118, 16], [-92, -18], [-58, -42], [0, -34], [58, -42], [92, -18], [118, 16], [0, 24]], 7), EARTH.mid, { to: EARTH.deep, axis: [0, -40, 0, 20] });
    both((side) => { brush.fill(tube([[side * 46, -50], [side * 82, -22], [side * 74, 14]], [18, 15, 6]), OLD_WOOD.main, { to: OLD_WOOD.dark, axis: [0, -50, 0, 14], size: 0.7 }); });
    skullFace(brush, tribe, time);
    foot(brush, tribe, 104);
  }, size);
}

// ---------- C: the braid ----------

const C = {
  earth: [[-36, -176], [-88, -196], [-142, -222], [-196, -206]],
  water: [[-14, -182], [-44, -244], [-78, -302], [-96, -362]],
  fire: [[14, -182], [30, -246], [46, -312], [74, -376]],
  air: [[36, -176], [88, -208], [138, -250], [206, -256]],
};
const SLEEPING = { color: '#8a6a58', to: '#4f3a3a' };
function braid(brush, grown, tribe, time, size) {
  brush.at([0, 0], 0, () => {
    brush.ground(112, 24, 10);
    for (const e of ['earth', 'air', 'water', 'fire']) bough(brush, e, C[e], grown[e], time, { width: 28 });
    // Each element has a root of its own. They twist around each other, and split into the boughs.
    const order = ['earth', 'water', 'fire', 'air'];
    const turnOf = (i, h) => i * (TAU / 4) + 2.4 + h * 4.6;
    const pieces = [];
    order.forEach((e, i) => {
      const top = C[e][0];
      const line = [];
      for (let j = 0; j <= 30; j++) {
        const h = j / 30;
        const low = Math.max(0, 1 - h / 0.2);
        const high = Math.max(0, (h - 0.84) / 0.16);
        const x = Math.sin(turnOf(i, h)) * 27 * (1 - low) * (1 - high) + (i - 1.5) * 54 * low * low + top[0] * high;
        line.push([x, 10 - h * 192, Math.cos(turnOf(i, h))]);
      }
      for (let j = 0; j < 30; j += 3) { const some = line.slice(j, j + 5); pieces.push({ e, deep: some[1][2], j, some }); }
    });
    pieces.sort((a, b) => a.deep - b.deep);
    for (const { e, deep, j, some } of pieces) {
      const awake = grown[e] > 0;
      const { color, to } = awake ? BARK[e] : SLEEPING;
      const dark = deep < 0 ? 0.42 : 0;
      const path = some.map(([x, y]) => [x, y]);
      const w = (j < 6 ? 27 : 29) * (awake ? 1.05 : 0.9);
      brush.light(tube(path, path.map(() => w + 5)), mix(to, DARK, 0.4));
      brush.light(tube(path, path.map(() => w)), mix(color, DARK, dark), mix(to, DARK, dark), [-16, 0, 20, 0]);
      if (deep < -0.2) continue;
      if (!awake) { brush.stroke(path.map(([x, y]) => [x - 5, y]), '#b08f78', 3, 0.8); continue; }
      if (e === 'fire') brush.crack(path.map(([x, y], i) => [x + (i % 2 ? 3 : -3), y]), 7, FIRE.glow);
      if (e === 'water') brush.stroke(path.map(([x, y]) => [x - 5, y]), '#9be6ff', 5);
      if (e === 'air') brush.stroke(path.map(([x, y]) => [x - 5, y]), '#ffffff', 5);
      if (e === 'earth') brush.stroke(path.map(([x, y]) => [x - 5, y]), EARTH.light, 9);
    }
    sash(brush, -62, 38, tribe, 1.1);
    foot(brush, tribe, 104);
  }, size);
}

export const TREES = { a: ['A: the Elder', elder], b: ['B: the Antlers', antlers], c: ['C: the Braid', braid] };
export const STAGES = {
  young: { fire: 0, water: 0, earth: 0, air: 0 },
  fireEarth: { fire: 3, water: 0, earth: 1, air: 0 },
  waterAir: { fire: 0, water: 2, earth: 0, air: 3 },
  grown: { fire: 4, water: 4, earth: 4, air: 4 },
};
/** `grown` counts the open buds of each bough, from 0 to 4. Scale 0.4 is the size in the game. */
export function drawTree(g, kind, grown, tribe, time) {
  const all = Object.values(grown).reduce((a, b) => a + b, 0);
  TREES[kind][1](new Brush(g), grown, tribe, time, 0.7 + 0.3 * Math.min(1, all / 9));
}
