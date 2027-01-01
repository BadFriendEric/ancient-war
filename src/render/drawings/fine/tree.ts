// The Spirit Tree, the heart of a village. Its crown is there from the start, asleep, and each quarter wakes in the
// colours of its element. It stands on 0,0, about 680 high and 860 wide. Repeats every two seconds.
import type { ElementType } from '../../../sim';
import type { Tribe } from '../drawFigure';
import { blob, BONE, both, Brush, CLOTHS, curve, cycle, DARK, disc, luck, mix, OLD_BONE, type Point, poly, TAU, tube, wave } from './brush';
import { TRIBE_CLOTH, tribeSign } from './lodges';
import { boulder } from './parts';

const { earth: EARTH } = CLOTHS;
type Asleep = 'asleep';
type Tuft = readonly [x: number, y: number, r: number];
/** How many buds are open on each bough, from 0 to 4. In between while one opens. */
export type Grown = Readonly<Record<ElementType, number>>;
export const SLEEPING: Grown = { fire: 0, water: 0, earth: 0, air: 0 };

/** From light to dark. Dusky violet means asleep, so nobody takes it for the green of Earth. */
const LEAVES: Record<ElementType | Asleep, readonly [string, string, string, string]> = {
  asleep: ['#c3b7d6', '#9489b4', '#6f6494', '#453c69'],
  fire: ['#ffd06a', '#ff8a30', '#dc4a22', '#7c2222'],
  water: ['#b8ecff', '#55b4f2', '#2b78cc', '#1a3f83'],
  earth: ['#d8ef86', '#9cc94a', '#648f3a', '#345335'],
  air: ['#ffffff', '#dcf7ee', '#a6dcd3', '#5f9ea2'],
};
/** Tufts of each quarter. The ones that wake first come first. */
const LOW: readonly Tuft[] = [[-318, -372, 78], [-232, -408, 74], [-386, -318, 56], [-262, -322, 62], [-168, -366, 58], [-338, -442, 54]];
const HIGH: readonly Tuft[] = [[-164, -560, 82], [-84, -600, 72], [-246, -512, 70], [-118, -478, 68], [-42, -520, 62], [-186, -630, 50]];
const mirror = (list: readonly Tuft[]) => list.map(([x, y, r]): Tuft => [-x, y - 6, r]);
/** From left to right: Earth, Water, Fire and Air, each above the place where it is gathered. */
const TUFTS: Record<ElementType, readonly Tuft[]> = { earth: LOW, water: HIGH, fire: mirror(HIGH), air: mirror(LOW) };
/** How many tufts are awake after 0 to 4 open buds. */
const AWAKE = [0, 2, 3, 5, 6];
/** The middle of each quarter, and the eyes. For light that comes from there. */
export const QUARTERS: Record<ElementType, Point> = { earth: [-284, -372], water: [-140, -550], fire: [140, -556], air: [284, -378] };
export const TREE_EYES: readonly [Point, Point] = [[-38, -209], [38, -209]];

/** One tuft of leaves, painted once and then only moved. */
const painted = new Map<string, HTMLCanvasElement>();
function tuftOf(kind: ElementType | Asleep, r: number, seed: number): HTMLCanvasElement {
  const key = `${kind} ${r} ${seed}`;
  const known = painted.get(key);
  if (known) return known;
  const half = Math.ceil(r * 1.5);
  const made = Object.assign(document.createElement('canvas'), { width: half * 2, height: half * 2 });
  painted.set(key, made);
  const g = made.getContext('2d');
  if (g === null) return made;
  g.translate(half, half);
  const brush = new Brush(g);
  const [light, main, mid, dark] = LEAVES[kind];
  const pick = (i: number) => luck(seed * 31 + i);
  const leaf = (x: number, y: number, size: number, turn: number, color: Parameters<Brush['light']>[1]) => { brush.at([x, y], turn, () => { brush.light(blob([[-size * 0.5, 0], [0, -size * 0.36], [size * 0.75, 0], [0, size * 0.36]], 7), color); }); };
  for (let i = 0; i < 20; i++) { const a = (i / 20) * TAU; const d = r * (0.86 + pick(i) * 0.16); leaf(Math.cos(a) * d, Math.sin(a) * d * 0.84, r * 0.4, a + 0.5, Math.sin(a) > 0.1 ? dark : mix(dark, mid, 0.6)); }
  const ring = (k: number, dx: number, dy: number) => blob(Array.from({ length: 10 }, (_, i): Point => { const a = (i / 10) * TAU; const d = r * k * (0.9 + pick(i + 40) * 0.2); return [dx * r + Math.cos(a) * d, dy * r + Math.sin(a) * d * 0.84]; }), 7);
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
  return made;
}

/** What only this element does. Most of it is small, so that the crown stays calm. */
const ALIVE: Record<ElementType, (brush: Brush, x: number, y: number, r: number, time: number, i: number) => void> = {
  fire(brush, x, y, r, time, i) {
    if (i % 2 === 0) brush.fire(x - r * 0.1, y - r * 0.42, r * 0.56, r * 1.02, time + i * 0.3, wave(time, i) * 4, { light: 0.16, sparks: 2 });
    else brush.halo(x, y, r * 1.2, 0.2, '#ffb02c');
  },
  water(brush, x, y, r, time, i) {
    for (let k = 0; k < 4; k++) {
      const dx = (k / 3 - 0.5) * r * 1.3;
      const long = r * (0.85 + luck(i * 5 + k) * 0.75);
      const s = wave(time, i + k) * 4;
      const top = y + r * 0.42;
      brush.light(tube([[x + dx, top], [x + dx + s * 0.4, top + long * 0.5], [x + dx + s, top + long]], [r * 0.17, r * 0.15, 1.5]), k % 2 ? '#8fdcff' : '#3f9ae6');
      const fall = cycle(time / 2, luck(i * 3 + k));
      if (k % 2) brush.light(disc(x + dx + s, top + long + 6 + fall * 50, 4 * (1 - fall * 0.5), 6.4 * (1 - fall * 0.5)), '#c6f1ff');
    }
  },
  earth(brush, x, y, r, _time, i) {
    if (i % 2 === 0) boulder(brush, [x + r * 0.1, y + r * 0.62], r * 0.42);
    for (const [dx, dy] of [[-0.45, -0.3], [0.2, -0.5], [0.42, 0.02]] as const) { brush.light(disc(x + dx * r, y + dy * r, r * 0.1), '#fff2b0'); brush.light(disc(x + dx * r, y + dy * r, r * 0.045), '#e0a23c'); }
  },
  air(brush, x, y, r, time, i) {
    const s = wave(time, i) * 6;
    for (const [dy, long] of [[-0.35, 1.5], [0.12, 1.75], [0.5, 1.4]] as const) brush.feather([x + r * 0.2, y + dy * r], [x + long * r, y + dy * r * 1.3 - r * 0.2 + s], r * 0.34, '#ffffff', '#a6e0d6');
    if (i % 3 === 0) brush.gust([[x - r * 0.8, y - r * 0.7], [x + r * 0.4, y - r * 1.1 + s], [x + r * 1.4, y - r * 0.7 - s], [x + r * 2.1, y - r * 1.05 + s]], r * 0.17);
  },
};
function crown(brush: Brush, element: ElementType, open: number, time: number): void {
  const n = Math.min(4, Math.max(0, open));
  const [low, high] = [AWAKE[Math.floor(n)] ?? 0, AWAKE[Math.ceil(n)] ?? 0];
  const paint = ([x, y, r]: Tuft, i: number) => {
    const draw = (kind: ElementType | Asleep, size: number, dx: number) => {
      const made = tuftOf(kind, r, i + element.length * 7);
      const half = (made.width / 2) * size;
      brush.g.drawImage(made, x + dx - half, y - half, half * 2, half * 2);
    };
    // While a bud opens, the new tufts grow over the sleeping ones.
    const waking = i >= low && i < high ? n % 1 : 0;
    const awake = i < low || waking > 0;
    const size = awake ? (0.98 + n * 0.04) * (waking > 0 ? 0.3 + 0.7 * waking : 1) : 0.8;
    const dx = wave(time, i * 1.3 + x / 200) * 2.4;
    if (waking > 0) draw('asleep', 0.8, 0);
    draw(awake ? element : 'asleep', size, dx);
    if (awake) ALIVE[element](brush, x + dx, y, r * size, time, i);
  };
  // The ones that wake first are in front.
  TUFTS[element].map((tuft, i) => [tuft, i] as const).reverse().forEach(([tuft, i]) => { paint(tuft, i); });
}

/** An old skull, painted for its tribe and hung with cloth. */
function skull(brush: Brush, tribe: Tribe, time: number): void {
  const c = TRIBE_CLOTH[tribe];
  brush.fill(blob([[-62, -164], [-34, -196], [0, -188], [34, -196], [62, -164], [56, -122], [34, -84], [28, -22], [0, -8], [-28, -22], [-34, -84], [-56, -122]], 7), BONE, {
    to: OLD_BONE, axis: [0, -196, 0, -10], shade: 0.36,
    inside: () => {
      brush.light(blob([[-14, -200], [14, -200], [14, -110], [9, -30], [-9, -30], [-14, -110]], 7), '#fffaf0');
      both((side) => { brush.stroke([[side * 34, -84], [side * 20, -62], [side * 24, -20]], '#a87c52', 3, 0.7); });
    },
  });
  both((side) => {
    brush.light(blob([[side * 54, -148], [side * 32, -158], [side * 13, -134], [side * 24, -112], [side * 48, -120]], 7), DARK);
    eye(brush, side * 33, -135, 14, tribe, time);
    brush.light(blob([[side * 4, -48], [side * 16, -42], [side * 10, -22], [side * 3, -24]], 6), DARK);
    if (tribe === 1) brush.fang(side * 27, -46, 9, 54, side * -0.5);
  });
  brush.stroke(tribe === 0 ? curve([[-22, -182], [0, -166], [22, -182]]) : [[-26, -186], [-10, -166], [0, -180], [10, -166], [26, -186]], c.main, 7);
  both((side) => {
    const s = wave(time, side) * 4;
    brush.fill(poly([[side * 62, -150], [side * 84, -150], [side * 86 + s, -74], [side * 72 + s, -60], [side * 60 + s, -74]]), c.main, { to: c.dark, axis: [0, -150, 0, -64], size: 0.6 });
    brush.fill(tube([[side * 48, -156], [side * 90, -154]], [15, 14]), c.light, { size: 0.5 });
  });
  brush.light(disc(0, -94, 19), c.deep);
  tribeSign(brush, [0, -94], 13.5, tribe);
}
/** Yours are round, and the enemy's are sharp. */
function eye(brush: Brush, x: number, y: number, w: number, tribe: Tribe, time: number): void {
  const [hot, warm, deep] = TRIBE_CLOTH[tribe].glow;
  const side = Math.sign(x);
  brush.halo(x, y, w * 2.1, 0.5 + 0.1 * wave(time), deep);
  for (const [k, color] of [[1, deep], [0.72, warm], [0.36, hot]] as const) {
    brush.light(tribe === 0 ? blob([[x - w * k, y], [x, y - w * 0.62 * k], [x + w * k, y], [x, y + w * 0.5 * k]], 6) : poly([[x - side * w * k, y + w * 0.35 * k], [x + side * w * k, y - w * 0.75 * k], [x + side * w * 0.7 * k, y + w * 0.35 * k]]), color);
  }
}

const TREE_WOOD = { light: '#b08062', main: '#855a48', dark: '#4b3038', deep: '#2f1d2a' };
/** Antlers of bone that carry the crown, on the left. */
const LOW_ANTLER = [[-44, -206], [-142, -262], [-226, -318], [-322, -350]] as const;
const HIGH_ANTLER = [[-30, -226], [-92, -344], [-132, -452], [-160, -548]] as const;

/** The whole tree, as far as it has grown, for the player `tribe`. */
export function drawFineTree(g: CanvasRenderingContext2D, grown: Grown, tribe: Tribe, time: number): void {
  const brush = new Brush(g);
  brush.light(disc(0, 14, 190, 34), '#1a1626');
  brush.faint(0.55, () => { brush.light(disc(0, 22, 250, 40), '#2a2238'); });
  // Leaves behind everything, so that the crown has depth.
  for (const [x, y, r, i] of [[0, -470, 78, 1], [-104, -420, 64, 2], [108, -424, 64, 3], [0, -372, 60, 4], [0, -585, 58, 5]] as const) { const made = tuftOf('asleep', r, i); g.drawImage(made, x - made.width / 2, y - made.height / 2); }
  brush.faint(0.3, () => { brush.light(blob([[-300, -330], [0, -540], [300, -330], [0, -300]], 6), '#241a3a'); });
  // Roots that hold on to the ground.
  both((side) => {
    const root = (points: readonly Point[], widths: readonly number[]) => { brush.fill(tube(points.map(([x, y]): Point => [side * x, y]), widths), TREE_WOOD.main, { to: TREE_WOOD.dark, axis: [0, -70, 0, 40] }); };
    root([[36, -70], [104, -22], [176, 6], [236, 26]], [70, 48, 26, 4]);
    root([[28, -46], [72, 4], [106, 32], [150, 44]], [56, 40, 22, 4]);
  });
  // Two trunks that have grown together around the skull, and up along the antlers.
  brush.fill(blob([[-112, 30], [-82, -40], [-92, -130], [-116, -226], [-96, -300], [-58, -344], [-44, -272], [0, -250], [44, -272], [58, -344], [96, -300], [116, -226], [92, -130], [82, -40], [112, 30], [0, 42]], 7), TREE_WOOD.main, {
    to: TREE_WOOD.dark, axis: [-30, -330, 30, 40],
    inside: () => {
      for (const [x, k] of [[-88, 1], [-64, 2], [-38, 3], [40, 4], [66, 5], [90, 6]] as const) {
        const line = curve([[x * 1.1, -330], [x * 1.16, -220], [x * 0.9, -110], [x * 1.05, -20], [x * 1.4, 40]]);
        brush.stroke(line.map(([a, b]): Point => [a + Math.sin(k + b / 30) * 3, b]), TREE_WOOD.deep, 6, 0.55);
        brush.stroke(line.map(([a, b]): Point => [a - 6 + Math.sin(k + b / 30) * 3, b]), TREE_WOOD.light, 3, 0.55);
      }
      brush.light(blob([[-130, 46], [-100, 4], [-50, 20], [0, 6], [50, 20], [100, 2], [130, 46]], 7), EARTH.mid, EARTH.deep, [0, 0, 0, 40]);
    },
  });
  both((side) => {
    const antler = (points: typeof LOW_ANTLER | typeof HIGH_ANTLER, widths: readonly number[], [dx, far]: Point) => {
      const line = points.map(([x, y]): Point => [x * -side, y]);
      brush.horn(line, widths, { rings: 4 });
      const [[ax, ay], [bx, by]] = [[points[1][0] * -side, points[1][1]], [points[2][0] * -side, points[2][1]]] as const;
      // Tines, which also show between the leaves.
      brush.horn([[ax, ay], [ax + side * dx, ay - 36], [ax + side * far, ay - 92]], [24, 15, 2], { rings: 1 });
      brush.horn([[bx, by], [bx - side * 26, by - 34], [bx - side * 20, by - 80]], [18, 11, 2], { rings: 0 });
    };
    antler(LOW_ANTLER, [46, 36, 24, 9], [20, 26]);
    antler(HIGH_ANTLER, [50, 38, 26, 10], [46, 62]);
    // Young wood winds around the antlers.
    brush.fill(tube([[side * 92, -236], [side * 130, -262], [side * 128, -300], [side * 176, -306]], [30, 24, 16, 3]), TREE_WOOD.main, { to: TREE_WOOD.light, axis: [side * 90, 0, side * 180, 0], size: 0.7 });
  });
  for (const element of ['water', 'fire', 'earth', 'air'] as const) crown(brush, element, grown[element], time);
  brush.at([0, -52], 0, () => { brush.faint(0.5, () => { brush.light(disc(4, -104, 86, 116), '#1a1020'); }); skull(brush, tribe, time); }, 1.16);
  // Moss and roots grow over the chin.
  brush.fill(blob([[-104, 34], [-84, 8], [-52, 2], [-34, -26], [-12, -34], [14, -28], [30, -36], [48, -6], [80, 6], [104, 34], [0, 46]], 7), EARTH.main, { to: EARTH.dark, axis: [0, -36, 0, 42], size: 0.7 });
  for (const [x, y, r] of [[-58, 14, 12], [50, 8, 14], [-8, -12, 13], [22, 20, 11]] as const) brush.light(disc(x, y, r, r * 0.6), EARTH.light);
  both((side) => { boulder(brush, [side * 142, 30], 24, { tint: tribe === 0 ? '#8fd0ec' : '#c0705a' }); });
}

/** One eye while someone evolves inside. It covers the one that is part of the tree. */
export function drawTreeEye(g: CanvasRenderingContext2D, element: ElementType): void {
  const brush = new Brush(g);
  const { glow: [hot, warm, deep], halo } = CLOTHS[element];
  brush.halo(0, 0, 62, 0.75, halo);
  brush.light(disc(0, 0, 23, 20), deep);
  brush.light(disc(0, 0, 17, 15), warm);
  brush.light(disc(0, 0, 9, 8.4), hot);
  brush.light(disc(-5, -6, 3.4), '#ffffff');
}
/** Leaves that wake in the quarter of an element while it is at work inside the tree. Painted around `QUARTERS`. */
export function drawTreeLight(g: CanvasRenderingContext2D, element: ElementType): void {
  const brush = new Brush(g);
  const [x, y] = QUARTERS[element];
  brush.halo(0, 0, 190, 0.3, CLOTHS[element].halo);
  brush.at([-x, -y], 0, () => { TUFTS[element].slice(0, 3).map((tuft, i) => [tuft, i] as const).reverse().forEach(([[tx, ty, r], i]) => { const made = tuftOf(element, r, i + element.length * 7); g.drawImage(made, tx - made.width / 2, ty - made.height / 2); ALIVE[element](brush, tx, ty, r, 0.4, i); }); });
}
/** A leaf that came loose. */
export function drawTreeLeaf(g: CanvasRenderingContext2D): void {
  new Brush(g).light(blob([[-9, 0], [0, -5], [11, 0], [0, 5]]), LEAVES.asleep[0]);
}
