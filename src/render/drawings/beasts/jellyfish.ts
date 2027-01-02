// The Tide Spear of Inked Beasts: a jellyfish mage that wears its bell like a wide hat. It gathers a ball of water, and throws it.
import { between, blob, BONE, type Brush, CLOTHS, curve, DARK, disc, OLD_BONE, type Point, tube } from '../fine/brush';
import { type G, type InkBrush, socket } from './inkBrush';
import { type Action, type Colors, drawAnimal, drawOrb, lagOf, litEye, type Look, ringed, type Scene, shaded } from './kit';
import { ease, type JellyJoints, jellyJoints, type Limb, STRIKE, TAU } from './motion';
import { hoodFace } from './fox';

const { water: WATER } = CLOTHS;
const [BLUE, DEEP, FOAM, CORAL] = ['#3f9be8', '#2560b8', '#a8f0ff', '#ff9478'];

interface Sea { bell: readonly [bright: string, shaded: string, inner: string]; arm: string; frill: Colors; robe: Colors }
interface JellyLook extends Look<JellyScene> {
  sea: Sea;
  /** How large the ball of water is when it leaves. */
  orb: number;
  onBell?: (c: JellyScene) => void;
  onHead?: (c: JellyScene) => void;
}
interface JellyScene extends Scene, JellyJoints {
  pose: JellyJoints['pose'];
  look: JellyLook;
}

// ---------- Levels ----------

function coral(brush: InkBrush, at: Point, turn: number, k: number): void {
  brush.at(at, turn, () => {
    const branch = (points: readonly Point[], w: readonly number[]) => { brush.fill(tube(points, w), CORAL, { to: '#ffc2a0', axis: [0, 0, 0, -44], size: 0.35 }); };
    branch([[3, -18], [15, -28], [16, -42]], [8, 8, 7]);
    branch([[-2, -12], [-14, -20], [-16, -32]], [8, 8, 7]);
    branch([[0, 4], [1, -24], [-2, -50]], [11, 10, 8]);
  }, k);
}
/** A pearl in an open shell. */
function pearl(brush: InkBrush, time: number): void {
  const ribs = Array.from({ length: 7 }, (_, i): Point => { const a = -Math.PI + 0.25 + (i / 6) * (Math.PI - 0.5); return [Math.cos(a) * 44, 4 + Math.sin(a) * 54]; });
  brush.fill(blob([[-26, 10], ...ribs, [26, 10]], 7), '#ffd2e4', { to: '#e58ab8', axis: [0, -50, 0, 10], size: 0.7, inside: () => { for (const rib of ribs) brush.stroke([[0, 12], rib], '#d06a9c', 4, 0.6); } });
  brush.halo(0, -8, 48, 0.6 + 0.15 * Math.sin(time * TAU), '#ffffff');
  brush.fill(disc(0, -8, 18), '#fdf6ff', { to: '#c9b8ea', axis: [0, -26, 0, 10], size: 0.5 });
  brush.light(disc(-6, -14, 5.5), '#ffffff');
  brush.fill(blob([[-42, 16], [42, 16], [28, 2], [-28, 2]], 6), '#f7a8cc', { to: '#d06a9c', axis: [0, 2, 0, 18], size: 0.5 });
}
const CROWN: Point = [-10, -184];
/** Lights in the bell that twinkle. */
const stars = (list: readonly (readonly [x: number, y: number, r: number])[]) => ({ brush, time }: JellyScene) => {
  list.forEach(([x, y, r], i) => {
    const s = r * (0.85 + 0.25 * Math.sin(time * TAU + i * 2));
    brush.halo(x, y, s * 3, 0.8, '#c8f8ff');
    brush.light(disc(x, y, s), i % 2 === 1 ? '#ffe2ff' : '#e8ffff');
  });
};
const WAVES = ['#49aef2', '#d6f8ff', '#1f5cb8'] as const;
const LARGE = ringed([[-44, 92, 21], [-10, 62, 18]], WAVES, 0.25);

const LEVELS: readonly [JellyLook, JellyLook, JellyLook] = [
  { size: 0.95, orb: 27, sea: { bell: ['#8fdcf6', '#3f93e0', '#b9f0fb'], arm: '#7fc4f4', frill: ['#f2a9d8', '#ffe2f2'], robe: [BLUE, DEEP] } },
  {
    size: 0.9975, orb: 31, sea: { bell: ['#6fb6f8', '#2f62d0', '#a8e4ff'], arm: '#6fb0f4', frill: ['#dba0ee', '#f6dcff'], robe: [BLUE, DEEP] },
    ...ringed([[-14, 56, 15]], WAVES, 0.25),
    onBell: stars([[-40, -22, 6], [-14, -44, 7], [24, -46, 6], [46, -20, 5]]),
    onHead({ brush }) {
      brush.at(CROWN, -0.1, () => {
        coral(brush, [-26, 8], -0.5, 0.9);
        coral(brush, [26, 8], 0.45, 0.9);
        coral(brush, [0, 2], 0, 1.15);
        for (const x of [-30, -12, 8, 28]) brush.fill(disc(x, 8 + Math.abs(x) * 0.12, 6), BONE, { size: 0.25 });
      }, 0.92);
    },
  },
  {
    size: 1.064, orb: 37, sea: { bell: ['#7a6cf0', '#2b2590', '#a4b4ff'], arm: '#5f7cf0', frill: ['#ff9be0', '#ffe0f6'], robe: ['#3d3cb4', '#221c70'] },
    behind: (c) => { c.brush.halo(c.hip[0], c.hip[1] - 30, 180, 0.3, WATER.halo); LARGE.behind(c); },
    front: LARGE.front,
    onBell: stars([[-50, -18, 7], [-36, -42, 8], [-8, -60, 7], [20, -40, 9], [44, -44, 6], [54, -18, 7]]),
    onHead({ brush, time, pose }) {
      litEye(brush, 22, -88 - pose.angry * 3.5, WATER.glow, WATER.halo);
      brush.at(CROWN, -0.1, () => {
        for (const [x, y, turn, k] of [[-52, 26, -0.95, 1.15], [52, 26, 0.95, 1.1], [-34, 8, -0.5, 1.45], [36, 8, 0.5, 1.4]] as const) coral(brush, [x, y], turn, k);
        pearl(brush, time);
      }, 0.92);
    },
  },
];

// ---------- Water ----------

/** How large the ball of water of each level is. */
export const orbOf = (level: 1 | 2 | 3): number => (LEVELS[level - 1] as JellyLook).orb;
function ball({ brush, orb: [x, y], pose, time, phase, action, look }: JellyScene): void {
  if (brush.outer) return;
  const r = look.orb * pose.charge;
  const isAttack = action === 'attack';
  // Water is pulled in from all sides while the ball grows.
  if (isAttack && phase > 0.12 && phase < 0.42) for (let i = 0; i < 5; i++) {
    const p = ((phase - 0.12) * 8 + i / 5) % 1;
    const a = (i / 5) * TAU + p * 1.6;
    const far = (1 - p) * 62 + r * 0.6;
    const at = (k: number): Point => [x + Math.cos(a - k) * (far + k * 20), y + Math.sin(a - k) * (far + k * 20)];
    brush.light(tube([at(0.5), at(0.25), at(0)], [0.5, 4.5 * p + 1, 6 * p + 2]), i % 2 === 1 ? '#62c8ff' : '#c6f6ff');
  }
  brush.at([x, y], 0, () => { drawOrb(brush, r, time); });
  // Drops fly off where it left.
  const p = (phase - STRIKE - 0.005) / 0.13;
  if (isAttack && p > 0 && p < 1) for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU; const far = 14 + 40 * ease(p); brush.light(disc(x + Math.cos(a) * far * 0.6, y + Math.sin(a) * far, 7 * (1 - p)), i % 2 === 1 ? '#c6f6ff' : '#4aa8f0'); }
}

// ---------- Arms ----------

/** An arm without bones. It gets thin at its end and always moves a little. */
function tentacle({ brush, time }: JellyScene, points: readonly Point[], [w0, w1]: readonly [number, number], isFar: boolean, [color, to]: Colors, k: number): void {
  const n = points.length - 1;
  const moved = points.map(([x, y], i): Point => { const s = Math.sin(time * TAU + k - i * 1.1) * 4 * (i / n); return [x + s, y + s * 0.3]; });
  brush.fill(tube(moved, moved.map((_, i) => w0 + (w1 - w0) * (i / n) ** 0.8)), shaded(isFar, color), { to: shaded(isFar, to), axis: [...points[0] as Point, ...points[n] as Point], size: 0.6 });
}
/** An arm that holds the ball: it bends up, and its tip curls below it. */
function holding(c: JellyScene, { from, joint, end }: Limb, isFar: boolean): void {
  const out = isFar ? 1 : -1;
  const push = c.pose.push * 14;
  tentacle(c, [from, between(from, joint, 0.7), between(joint, end, 0.35), between(joint, end, 0.8), end, [end[0] + out * 12 + push, end[1] - 9], [end[0] + out * 7 + push, end[1] - 21]], [20, 6], isFar, [c.look.sea.arm, FOAM], isFar ? 1 : 0);
}
/** One that hangs below the body and drifts behind: where it begins and ends, its turn to move, and whether it is a soft frill. */
type Hanging = readonly [x: number, low: number, turn: number, width: number, isFrill: boolean];
function hanging(c: JellyScene, list: readonly Hanging[], isFar: boolean): void {
  const { local, time, lean, hip: [, y0], look: { sea } } = c;
  const [lx] = lagOf(c);
  for (const [x, low, i, w, isFrill] of list) {
    const [fx, fy] = local(x, -6);
    const drift = -lean * 60 + lx * 0.5;
    const s = (k: number) => Math.sin(time * TAU + i * 1.3 - k * 1.5) * 10 * k;
    tentacle(c, [[fx, fy], [fx + drift * 0.3 + s(0.4), y0 + (low - y0) * 0.35], [fx * 0.9 + drift * 0.7 + s(0.8), y0 + (low - y0) * 0.7], [fx + drift + s(1.1), low]], [w, 4], isFar, isFrill ? sea.frill : [sea.arm, FOAM], i);
  }
}

// ---------- The skull of a fish from the deep ----------

const WAR_BLUE = '#2f86dc';
function plate(brush: InkBrush, points: readonly Point[], inside: () => void): void { brush.fill(blob(points, 5.6), BONE, { to: OLD_BONE, axis: [10, -84, 4, -18], shade: 0.32, inside }); }
const warPaint = (brush: Brush, points: readonly Point[], w: number) => { brush.light(tube(points, points.map((_, i) => (i === 0 || i === points.length - 1 ? w * 0.4 : w))), WAR_BLUE); };
/** Teeth along a jaw. `up` turns them around. */
function teeth(brush: InkBrush, list: readonly (readonly [x: number, y: number, w: number, long: number])[], up: boolean): void {
  for (const [x, y, w, long] of list) { const low = y + long * (up ? -1 : 1); brush.fill(blob([[x - w, y], [x + w, y], [x + w * 0.3, low], [x - w * 0.2, low]], 6.4), '#fffaf0', { size: 0.25 }); }
}
/** A fish of the deep: its lower jaw is the largest part, with long teeth. */
export function fishSkull(brush: InkBrush, gape: number): void {
  brush.light(blob([[14, -44], [56, -58], [84, -52], [84, -30 + gape], [50, -20 + gape], [14, -26]], 5.8), DARK);
  teeth(brush, [[38, -46, 4, 11], [54, -50, 4, 12]], false);
  teeth(brush, [[46, -24 + gape, 5, 17], [62, -26 + gape, 5.5, 24], [80, -32 + gape, 5.5, 30]], true);
  plate(brush, [[-22, -48], [-19, -66], [-2, -82], [24, -86], [46, -76], [62, -62], [64, -52], [48, -47], [28, -42], [12, -28], [-8, -24], [-20, -32]], () => {
    // The plates over the gills, behind the eye.
    for (const [x, w] of [[-3, 4.5], [-13, 3.5]] as const) brush.stroke([[x + 4, -76], [x - 3, -62], [x - 4, -48], [x + 3, -32]], '#b98a5c', w, 0.85);
    warPaint(brush, [[38, -86], [44, -68], [40, -52]], 9);
  });
  plate(brush, [[-6, -34], [16, -32], [42, -26 + gape], [66, -28 + gape], [84, -42 + gape], [95, -38 + gape], [88, -18 + gape], [58, -5 + gape], [22, -7], [0, -18]], () => { warPaint(brush, [[56, -32 + gape], [60, -20 + gape], [56, -2 + gape]], 7); });
  socket(brush, [21, -61], 12.5);
  brush.light(disc(54, -61, 2.8, 2.2), DARK);
}

// ---------- The whole animal ----------

/** The bell sits on its head like a hat. It breathes, and gets wider when the arms go up. */
function hat(c: JellyScene): void {
  const { brush, time, pose, look: { sea: { bell: [bright, dark, inner] }, onBell } } = c;
  const wide = 1.04 - (Math.sin(time * TAU) * 0.5 + 0.5 - pose.push * 0.3) * 0.08 + pose.raise * 0.04;
  const p = (x: number, y: number): Point => [x * wide, y * (2 - wide)];
  brush.fill(blob([p(-66, 4), p(-76, -14), p(-62, -50), p(-32, -74), p(2, -80), p(36, -72), p(62, -48), p(74, -14), p(64, 4), p(44, 12), p(26, 2), p(6, 11), p(-16, 2), p(-36, 12), p(-52, 3)], 5.4), bright, {
    to: dark, axis: [0, -80, 0, 10], size: 1.2,
    inside: () => {
      brush.light(blob([p(-44, -22), p(-32, -52), p(2, -66), p(36, -50), p(46, -22), p(0, -12)], 5.6), inner);
      for (const x of [-46, -20, 16, 46]) brush.stroke(curve([p(x * 0.45, -72), p(x * 0.95, -40), p(x * 1.15, -2)]), '#ffffff', 4, 0.5);
      for (const x of [-56, -34, -10, 14, 38, 60]) brush.light(disc(...p(x, -6), 5), '#ffffff');
    },
  });
  onBell?.(c);
}
function head(c: JellyScene): void {
  const { brush, pose: { angry }, look: { sea, onHead } } = c;
  const [lx, ly] = lagOf(c);
  // Long arms hang from the back of the hat, like hair.
  ([[-44, -96, -104, -46, 14], [-38, -90, -96, 0, 20], [-34, -84, -70, 30, 14]] as const).forEach(([x, y, tx, ty, w], i) => {
    tentacle(c, [[x, y], [(x + tx) / 2 - 12 + lx * 0.5, (y + ty) / 2 - 16 + ly * 0.3], [tx + lx, ty + ly * 0.8]], [w, 4], false, i === 1 ? sea.frill : [sea.arm, FOAM], i);
  });
  const [robe, dark] = sea.robe;
  brush.fill(blob([[-20, 30], [-34, 8], [-46, -22], [-44, -64], [-24, -98], [10, -108], [40, -88], [46, -44], [38, -4], [24, 26], [2, 36]], 5.6), robe, { to: dark, axis: [14, -100, -24, 30], size: 1.1 });
  hoodFace(brush, WATER, angry);
  brush.at([0, -23], 0, () => { fishSkull(brush, angry * 8); }, 1.06);
  brush.at([0, -111], -0.13, () => { hat(c); });
  onHead?.(c);
}
function jellyfish(c: JellyScene): void {
  const { brush, lean, pose, neck, near, far } = c;
  brush.halo(neck[0], neck[1] - 90, 130, 0.2 + pose.angry * 0.16, WATER.halo);
  hanging(c, [[-34, -18, 0, 10, false], [34, -22, 1, 10, false], [-8, -8, 2, 20, true], [18, -12, 3, 20, true]], true);
  holding(c, far, true);
  hanging(c, [[-22, -10, 4, 13, false], [26, -14, 5, 13, false], [3, -4, 6, 26, true]], false);
  brush.at(neck, lean * 0.6 + pose.head, () => { head(c); });
  ball(c);
  holding(c, near, false);
}

/** One picture of a movement. `count` is how many it has. */
export function drawJellyfish(g: G, level: 1 | 2 | 3, action: Action, phase: number, count: number): void {
  const look = LEVELS[level - 1] as JellyLook;
  drawAnimal<JellyJoints, JellyScene>(g, 'jellyfish', look, jellyJoints(action, phase), count, { look }, jellyfish);
}
export const jellySize = (level: 1 | 2 | 3): number => (LEVELS[level - 1] as JellyLook).size ?? 1;
