/* global document */
// The Spirit Tree as the heart of the village. Its crown is there from the start, asleep, and each quarter wakes in the
// colours of its element. It stands on 0,0, about 680 high and 860 wide. Repeats every two seconds.
import { blob, Brush, CLOTHS, curve, cycle, disc, luck, mix, TAU, tube } from '../../src/render/drawings/fine/brush.ts';
import { boulder } from '../../src/render/drawings/fine/parts.ts';
import { motion } from './kit.js';
import { skullFace } from './tree.js';

const { earth: EARTH } = CLOTHS;
const sway = (time, k) => (motion.calm ? 0 : Math.sin(time * Math.PI + k));
const both = (paint) => { paint(-1); paint(1); };

/** From light to dark. Dusky violet means asleep, so nobody takes it for the green of Earth. */
const LEAVES = {
  asleep: ['#c3b7d6', '#9489b4', '#6f6494', '#453c69'],
  fire: ['#ffd06a', '#ff8a30', '#dc4a22', '#7c2222'],
  water: ['#b8ecff', '#55b4f2', '#2b78cc', '#1a3f83'],
  earth: ['#d8ef86', '#9cc94a', '#648f3a', '#345335'],
  air: ['#ffffff', '#dcf7ee', '#a6dcd3', '#5f9ea2'],
};
/** Tufts of each quarter, x and y and size. The ones that wake first come first. */
const LEFT = {
  low: [[-318, -372, 78], [-232, -408, 74], [-386, -318, 56], [-262, -322, 62], [-168, -366, 58], [-338, -442, 54]],
  high: [[-164, -560, 82], [-84, -600, 72], [-246, -512, 70], [-118, -478, 68], [-42, -520, 62], [-186, -630, 50]],
};
const mirror = (list) => list.map(([x, y, r]) => [-x, y - 6, r]);
const TUFTS = { earth: LEFT.low, water: LEFT.high, fire: mirror(LEFT.high), air: mirror(LEFT.low) };
const AWAKE = [0, 2, 3, 5, 6];

/** One tuft of leaves, painted once and then only moved. */
const baked = new Map();
function tuftOf(kind, r, seed) {
  const key = `${kind} ${r} ${seed}`;
  let made = baked.get(key);
  if (made) return made;
  const half = Math.ceil(r * 1.5);
  made = Object.assign(document.createElement('canvas'), { width: half * 2, height: half * 2 });
  const g = made.getContext('2d');
  g.translate(half, half);
  const brush = new Brush(g);
  const [light, main, mid, dark] = LEAVES[kind];
  const pick = (i) => luck(seed * 31 + i);
  const leaf = (x, y, size, turn, color) => { brush.at([x, y], turn, () => { brush.light(blob([[-size * 0.5, 0], [0, -size * 0.36], [size * 0.75, 0], [0, size * 0.36]], 7), color); }); };
  for (let i = 0; i < 20; i++) { const a = (i / 20) * TAU; const d = r * (0.86 + pick(i) * 0.16); leaf(Math.cos(a) * d, Math.sin(a) * d * 0.84, r * 0.4, a + 0.5, Math.sin(a) > 0.1 ? dark : mix(dark, mid, 0.6)); }
  const ring = (k, dx, dy) => blob(Array.from({ length: 10 }, (_, i) => { const a = (i / 10) * TAU; const d = r * k * (0.9 + pick(i + 40) * 0.2); return [dx * r + Math.cos(a) * d, dy * r + Math.sin(a) * d * 0.84]; }), 7);
  brush.light(ring(0.9, 0, 0), dark);
  brush.light(ring(0.76, -0.06, -0.12), mid);
  // Leaves in the light at the top left, and fewer towards the dark side.
  for (let i = 0; i < 46; i++) {
    const a = pick(i + 60) * TAU;
    const d = Math.sqrt(pick(i + 120)) * r * 0.84;
    const [x, y] = [Math.cos(a) * d, Math.sin(a) * d * 0.82];
    const lit = (-x * 0.5 - y) / r + (pick(i + 180) - 0.5) * 0.5;
    leaf(x, y, r * (0.24 + pick(i + 240) * 0.1), a * 0.3 + 0.5, lit > 0.5 ? light : lit > 0.08 ? main : lit > -0.35 ? mid : mix(mid, dark, 0.6));
  }
  baked.set(key, made);
  return made;
}

/** What only this element does. Most of it is small, so that the crown stays calm. */
const ALIVE = {
  fire(brush, x, y, r, time, i) {
    if (i % 2 === 0) brush.fire(x - r * 0.1, y - r * 0.42, r * 0.56, r * 1.02, motion.calm ? 0.3 : time + i * 0.3, sway(time, i) * 4, { light: 0.16, sparks: motion.calm ? 0 : 2 });
    else brush.halo(x, y, r * 1.2, 0.2, '#ffb02c');
  },
  water(brush, x, y, r, time, i) {
    for (let k = 0; k < 4; k++) {
      const dx = (k / 3 - 0.5) * r * 1.3;
      const long = r * (0.85 + luck(i * 5 + k) * 0.75);
      const s = sway(time, i + k) * 4;
      const top = y + r * 0.42;
      brush.light(tube([[x + dx, top], [x + dx + s * 0.4, top + long * 0.5], [x + dx + s, top + long]], [r * 0.17, r * 0.15, 1.5]), k % 2 ? '#8fdcff' : '#3f9ae6');
      const fall = motion.calm ? 0.3 : cycle(time / 2, luck(i * 3 + k));
      if (k % 2) brush.light(disc(x + dx + s, top + long + 6 + fall * 50, 4 * (1 - fall * 0.5), 6.4 * (1 - fall * 0.5)), '#c6f1ff');
    }
  },
  earth(brush, x, y, r, time, i) {
    if (i % 2 === 0) boulder(brush, [x + r * 0.1, y + r * 0.62], r * 0.42);
    for (const [dx, dy] of [[-0.45, -0.3], [0.2, -0.5], [0.42, 0.02]]) { brush.light(disc(x + dx * r, y + dy * r, r * 0.1), '#fff2b0'); brush.light(disc(x + dx * r, y + dy * r, r * 0.045), '#e0a23c'); }
  },
  air(brush, x, y, r, time, i) {
    const s = sway(time, i) * 6;
    for (const [dy, long] of [[-0.35, 1.5], [0.12, 1.75], [0.5, 1.4]]) brush.feather([x + r * 0.2, y + dy * r], [x + long * r, y + dy * r * 1.3 - r * 0.2 + s], r * 0.34, '#ffffff', '#a6e0d6');
    if (i % 3 === 0) brush.gust([[x - r * 0.8, y - r * 0.7], [x + r * 0.4, y - r * 1.1 + s], [x + r * 1.4, y - r * 0.7 - s], [x + r * 2.1, y - r * 1.05 + s]], r * 0.17);
  },
};
function crown(brush, element, n, time) {
  const list = TUFTS[element];
  const paint = (i) => {
    const [x, y, r] = list[i];
    // While a bud opens, `n` lies between two numbers, and the new tufts grow over the sleeping ones.
    const low = AWAKE[Math.floor(n)];
    const waking = i >= low && i < AWAKE[Math.ceil(n)] ? n % 1 : 0;
    if (waking > 0 && waking < 1) { const old = tuftOf('asleep', r, i + element.length * 7); const h = (old.width / 2) * 0.8; brush.g.drawImage(old, x - h, y - h, h * 2, h * 2); }
    const awake = i < low || waking > 0;
    const size = awake ? (0.98 + n * 0.04) * (waking > 0 ? 0.3 + 0.7 * waking : 1) : 0.8;
    const made = tuftOf(awake ? element : 'asleep', r, i + element.length * 7);
    const half = (made.width / 2) * size;
    const dx = sway(time, i * 1.3 + x / 200) * 2.4;
    brush.g.drawImage(made, x - half + dx, y - half, half * 2, half * 2);
    if (awake) ALIVE[element](brush, x + dx, y, r * size, time, i);
  };
  // The ones that wake first are in front.
  for (let i = list.length - 1; i >= 0; i--) paint(i);
}

const WOOD = { light: '#b08062', main: '#855a48', dark: '#4b3038', deep: '#2f1d2a' };
/** Antlers of bone that carry the crown. */
const ANTLERS = [[[-44, -206], [-142, -262], [-226, -318], [-322, -350]], [[-30, -226], [-92, -344], [-132, -452], [-160, -548]]];

/** `grown` counts the open buds of each bough, from 0 to 4, for the player `tribe`. */
export function drawGreatTree(g, grown, tribe, time) {
  const brush = new Brush(g);
  brush.light(disc(0, 14, 190, 34), '#1a1626');
  brush.faint(0.55, () => { brush.light(disc(0, 22, 250, 40), '#2a2238'); });
  // Leaves behind everything, so that the crown has depth.
  for (const [x, y, r, i] of [[0, -470, 78, 1], [-104, -420, 64, 2], [108, -424, 64, 3], [0, -372, 60, 4], [0, -585, 58, 5]]) { const made = tuftOf('asleep', r, i); brush.g.drawImage(made, x - made.width / 2, y - made.height / 2); }
  brush.faint(0.3, () => { brush.light(blob([[-300, -330], [0, -540], [300, -330], [0, -300]], 6), '#241a3a'); });
  // Roots that hold on to the ground.
  both((side) => {
    for (const [points, widths] of [
      [[[36, -70], [104, -22], [176, 6], [236, 26]], [70, 48, 26, 4]],
      [[[28, -46], [72, 4], [106, 32], [150, 44]], [56, 40, 22, 4]],
    ]) brush.fill(tube(points.map(([x, y]) => [side * x, y]), widths), WOOD.main, { to: WOOD.dark, axis: [0, -70, 0, 40] });
  });
  // Two trunks that have grown together around the skull, and up along the antlers.
  brush.fill(blob([[-112, 30], [-82, -40], [-92, -130], [-116, -226], [-96, -300], [-58, -344], [-44, -272], [0, -250], [44, -272], [58, -344], [96, -300], [116, -226], [92, -130], [82, -40], [112, 30], [0, 42]], 7), WOOD.main, {
    to: WOOD.dark, axis: [-30, -330, 30, 40],
    inside: () => {
      for (const [x, k] of [[-88, 1], [-64, 2], [-38, 3], [40, 4], [66, 5], [90, 6]]) {
        const line = curve([[x * 1.1, -330], [x * 1.16, -220], [x * 0.9, -110], [x * 1.05, -20], [x * 1.4, 40]]);
        brush.stroke(line.map(([a, b]) => [a + Math.sin(k + b / 30) * 3, b]), WOOD.deep, 6, 0.55);
        brush.stroke(line.map(([a, b]) => [a - 6 + Math.sin(k + b / 30) * 3, b]), WOOD.light, 3, 0.55);
      }
      brush.light(blob([[-130, 46], [-100, 4], [-50, 20], [0, 6], [50, 20], [100, 2], [130, 46]], 7), EARTH.mid, EARTH.deep, [0, 0, 0, 40]);
    },
  });
  both((side) => {
    for (const [i, points] of ANTLERS.entries()) {
      const line = points.map(([x, y]) => [x * -side, y]);
      brush.horn(line, i ? [50, 38, 26, 10] : [46, 36, 24, 9], { rings: 4 });
      const [, a, b] = line;
      // Tines, which also show between the leaves.
      brush.horn([a, [a[0] + side * (i ? 46 : 20), a[1] - 36], [a[0] + side * (i ? 62 : 26), a[1] - 92]], [24, 15, 2], { rings: 1 });
      brush.horn([b, [b[0] - side * 26, b[1] - 34], [b[0] - side * 20, b[1] - 80]], [18, 11, 2], { rings: 0 });
    }
    // Young wood winds around the antlers.
    brush.fill(tube([[side * 92, -236], [side * 130, -262], [side * 128, -300], [side * 176, -306]], [30, 24, 16, 3]), WOOD.main, { to: WOOD.light, axis: [side * 90, 0, side * 180, 0], size: 0.7 });
  });
  for (const element of ['water', 'fire', 'earth', 'air']) crown(brush, element, grown[element], time);
  brush.at([0, -52], 0, () => { brush.faint(0.5, () => { brush.light(disc(4, -104, 86, 116), '#1a1020'); }); skullFace(brush, tribe, time); }, 1.16);
  // Moss and roots grow over the chin.
  brush.fill(blob([[-104, 34], [-84, 8], [-52, 2], [-34, -26], [-12, -34], [14, -28], [30, -36], [48, -6], [80, 6], [104, 34], [0, 46]], 7), EARTH.main, { to: EARTH.dark, axis: [0, -36, 0, 42], size: 0.7 });
  for (const [x, y, r] of [[-58, 14, 12], [50, 8, 14], [-8, -12, 13], [22, 20, 11]]) brush.light(disc(x, y, r, r * 0.6), EARTH.light);
  for (const side of [-1, 1]) boulder(brush, [side * 142, 30], 24, { tint: tribe ? '#c0705a' : '#8fd0ec' });
  // A few leaves come loose.
  if (!motion.calm) for (let i = 0; i < 3; i++) { const fall = cycle(time / 8, i / 3 + 0.1); const e = Object.keys(LEAVES)[(i % 4) + 1]; const [light] = LEAVES[grown[e] > 0 ? e : 'asleep']; brush.faint(Math.sin(fall * Math.PI), () => { brush.at([(luck(i + 3) - 0.5) * 520 + Math.sin(fall * 9) * 26 + fall * 60, -330 + fall * 330], fall * 7, () => { brush.light(blob([[-9, 0], [0, -5], [11, 0], [0, 5]]), light); }); }); }
}
