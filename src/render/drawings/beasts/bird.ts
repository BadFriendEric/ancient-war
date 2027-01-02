// The Wind Slinger of Inked Beasts: a wading bird that throws a blade of wind and fire. Its arms are its wings.
import { between, blob, BONE, type Brush, CLOTHS, curve, disc, OLD_BONE, type Point, poly, tube } from '../fine/brush';
import { blown, headShape, hoodFace } from './fox';
import { type G, INK, InkBrush, inked, type Mark, marks, opened, socket } from './inkBrush';
import { type Action, drawAnimal, lagOf, late, type Look, ringed, type Scene, shaded } from './kit';
import { ease, jointsOf, type Limb, STRIKE, TAU, THROWN, type WalkerJoints } from './motion';

const { fire: FIRE, air: AIR } = CLOTHS;
const [RED, GOLD, TEAL] = ['#e4482a', '#ffb43c', '#4fb9bd'];
const LEG = '#f0903c';
const COAT = { fur: AIR.main, mid: AIR.mid, belly: '#f6fffb' };

/** The colour of a feather, and of its tip if that is different. */
type Feather = readonly [color: string, tip?: string];
interface BirdLook extends Look<BirdScene> {
  coat?: typeof COAT;
  /** In turns, for wings and tail. */
  plumes?: readonly [Feather, Feather];
  /** Where the feathers on its head end, and whether each one is hot. */
  crest?: readonly (readonly [x: number, y: number, isHot: boolean])[];
  /** Whether light burns in its skull. */
  lit?: boolean;
  blade: number;
  backHead?: (c: BirdScene) => void;
  onHead?: (c: BirdScene) => void;
}
interface BirdScene extends Scene, WalkerJoints {
  pose: WalkerJoints['pose'];
  look: BirdLook;
  coat: typeof COAT;
}

// ---------- Levels ----------

interface Streamer { root: number; long: number; color: string; to: string }
/** A moon of bone behind the head that catches the wind. Ribbons and shells hang from it and blow back. */
function crescent(c: BirdScene, [x, y]: Point, r: number, ribbons: readonly Streamer[]): void {
  const { brush, time } = c;
  const [dx, dy] = late(c);
  const at = (a: number, k = 1): Point => [x + dx * 0.4 + Math.cos(a) * r * k, y + dy * 0.4 + Math.sin(a) * r * k];
  const line = Array.from({ length: 15 }, (_, i) => -0.95 - (i / 14) * (TAU - 1.24));
  ribbons.forEach(({ root, long, color, to }, n) => {
    const [x0, y0] = at(line[root] ?? 0, 1.04);
    const point = (k: number): Point => [x0 - long * k + dx * 1.4 * k, y0 + long * 0.16 * k + Math.sin(time * TAU + n * 1.4 - k * 4.4) * 15 * k + dy * k];
    brush.fill(tube(curve([0, 0.33, 0.66, 1].map(point), 4), [9, 10, 11, 13, 14, 15, 16, 16, 15, 13, 9, 5, 1]), color, { to, axis: [...point(0), ...point(1)], size: 0.5 });
  });
  brush.fill(tube(line.map((a) => at(a)), line.map((_, i) => r * (0.05 + 0.34 * Math.max(0, Math.sin((i / 14) * Math.PI)) ** 0.9))), BONE, {
    to: OLD_BONE, axis: [x - r, y - r, x, y + r], size: 0.8, shade: 0.3,
    inside: () => { const inner = line.slice(3, 12); brush.light(tube(inner.map((a) => at(a, 1.02)), inner.map(() => r * 0.07)), TEAL); },
  });
  for (const i of [3, 5, 7, 9]) brush.fill(disc(...at(line[i] ?? 0, 0.98), r * 0.1), i % 4 === 1 ? RED : GOLD, { size: 0.3 });
}

const LEVELS: readonly [BirdLook, BirdLook, BirdLook] = [
  { blade: 27 },
  {
    size: 1.05, blade: 32,
    ...ringed([[-12, 52, 13]], ['#d8f6f0', '#ffffff', '#7cc4bf'], 0.25),
    backHead: (c) => { crescent(c, [-16, -74], 42, [{ root: 7, long: 56, color: TEAL, to: '#dcfff8' }, { root: 9, long: 46, color: RED, to: GOLD }]); },
  },
  {
    size: 1.14, blade: 38, lit: true, crest: [],
    coat: { fur: '#3a8d9c', mid: '#235f74', belly: '#8feae2' },
    plumes: [['#2f8496', '#dcfff8'], ['#1f5c74', '#8feae2']],
    ...(() => {
      const { behind, front } = ringed([[-62, 92, 17], [-34, 72, 17], [-8, 46, 15]], ['#bff0e8', '#ffffff', '#4fa5ad'], 0.24);
      return { behind: (c: BirdScene) => { c.brush.halo(c.hip[0], c.hip[1] - 40, 170, 0.34, '#8ff0e4'); behind(c); }, front };
    })(),
    backHead: (c) => { crescent(c, [-12, -78], 72, [{ root: 4, long: 70, color: '#ffffff', to: TEAL }, { root: 6, long: 92, color: TEAL, to: '#dcfff8' }, { root: 8, long: 84, color: RED, to: GOLD }, { root: 10, long: 66, color: '#ffffff', to: TEAL }]); },
    onHead({ brush }) {
      brush.fill(tube([[-26, -50], [-12, -74], [20, -84], [36, -78]], [13, 15, 14, 10]), GOLD, { to: '#d9822e', axis: [0, -90, 0, -50], size: 0.5 });
      for (const [x, y] of [[-20, -61], [-5, -77], [14, -83]] as const) brush.fill(disc(x, y, 6), BONE, { size: 0.25 });
    },
  },
];

// ---------- Feathers ----------

/** One fat feather of a wing or tail. It has a clear tip and only one line. */
function plume(brush: InkBrush, [x, y]: Point, [tx, ty]: Point, w: number, color: Parameters<Brush['light']>[1], tip?: string): void {
  const long = Math.hypot(tx - x, ty - y);
  brush.at([x, y], Math.atan2(ty - y, tx - x), () => {
    brush.fill(blob([[0, -w * 0.25], [long * 0.45, -w * 0.5], [long * 0.86, -w * 0.4], [long, 0], [long * 0.86, w * 0.42], [long * 0.45, w * 0.48], [0, w * 0.25]], 5.8), color, {
      size: Math.min(0.7, w / 30),
      inside: () => {
        if (tip !== undefined) brush.light(blob([[long * 0.7, -w], [long * 0.78, 0], [long * 0.7, w], [long * 1.2, w], [long * 1.2, -w]], 6), tip);
        brush.stroke([[long * 0.12, 0], [long * 0.72, 0]], INK, 2, 0.3);
      },
    });
  });
}
const PLUMES: readonly [Feather, Feather] = [[AIR.light], [AIR.main, '#ff8a4a']];
const plumesOf = ({ look }: BirdScene, i: number): Feather => (look.plumes ?? PLUMES)[i % 2] ?? PLUMES[0];
const CREST: NonNullable<BirdLook['crest']> = [[-36, -102, false], [-64, -76, true], [-62, -44, false]];

function tail(c: BirdScene, [x0, y0]: Point): void {
  const [dx, dy] = c.cape(1);
  ([[-58, 0], [-54, 18], [-38, 32]] as const).forEach(([x, y], i) => { plume(c.brush, [x0, y0], [x0 + x + dx * (0.9 - i * 0.1) + c.sway(i) * 0.7, y0 + y + dy * 0.8], 26, ...plumesOf(c, i)); });
}
function wing(c: BirdScene, { from, joint, end }: Limb, isFar: boolean): void {
  const { brush, b, coat } = c;
  const [lx, ly] = c.cape(0.8);
  [between(from, joint, 0.55), joint, between(joint, end, 0.5), between(joint, end, 0.95)].forEach(([x, y], i) => {
    const [color, tip] = plumesOf(c, i);
    plume(brush, [x, y - 4], [x - (22 + i * 5) + lx * 0.5, y + (50 - i * 3) + ly * 0.4], 27, shaded(isFar, color), tip);
  });
  brush.fill(tube([from, joint, end], [b.limb * 1.7, b.limb * 1.6, b.limb * 1.3]), shaded(isFar, coat.mid), { size: 0.6 });
}

// ---------- The blade ----------

/** Three curved wings around a bone. The first one holds fire. */
function blade(brush: InkBrush, at: Point, r: number, turn: number): void {
  brush.halo(...at, r * 1.6, 0.3, '#ffb35c');
  const shape = (k: number) => tube([[0, 0], [r * 0.5, -r * 0.34], [r * 0.95, -r * 0.16], [r * 1.16, r * 0.34]], [r * 0.34 * k, r * 0.56 * k, r * 0.46 * k, r * 0.06 * k]);
  const each = (paint: (isHot: boolean) => void) => { for (const i of [0, 1, 2]) brush.at(at, turn + (i / 3) * TAU, () => { paint(i === 0); }); };
  each((isHot) => { brush.fill(shape(1), isHot ? '#ff7a1f' : '#9fe6da', { size: 0.5 }); });
  each((isHot) => { brush.light(shape(0.5), isHot ? FIRE.glow[1] : '#f2fffc'); });
  brush.fill(disc(...at, r * 0.27), BONE, { size: 0.35 });
}
/** The one that flies, around 0,0. */
export function drawBlade(g: G, level: 1 | 2 | 3): void {
  const brush = new InkBrush(g);
  inked(brush, () => { blade(brush, [0, 0], (LEVELS[level - 1] as BirdLook).blade, 0); });
}
export const bladeOf = (level: 1 | 2 | 3): number => (LEVELS[level - 1] as BirdLook).blade;
/** It is out of the hand from the blow until it has flown back. */
function held({ brush, near, action, phase, look }: BirdScene): void {
  const isAttack = action === 'attack';
  const [leaves, returns] = THROWN;
  if (isAttack && phase > leaves + 0.006 && phase < returns) return;
  const back = (phase - returns) / (1 - returns);
  const spin = isAttack ? (phase < 0.5 ? TAU * 2 * (phase / STRIKE) ** 2.2 : TAU * (1 - (1 - back) ** 2)) : phase * TAU * (action === 'idle' ? 1 : 2);
  const push = isAttack && phase >= returns ? Math.sin(back * Math.PI) * 5 : 0;
  blade(brush, [near.end[0] - 3 - push, near.end[1] - 6], look.blade, spin);
}
/** The wind that follows the blade while it swings over the head. */
function swish({ brush, phase, action }: BirdScene): void {
  const [from, until] = [0.31, 0.62];
  if (brush.outer || action !== 'attack' || phase <= from || phase >= until) return;
  const power = Math.min(ease((phase - from) / 0.05), 1 - ease((phase - STRIKE - 0.05) / (until - STRIKE - 0.05)));
  if (power <= 0.02) return;
  const N = 16;
  const path = Array.from({ length: N }, (_, i): Point => {
    const { near: { from: [x, y], end } } = jointsOf('bird', action, Math.max(0, phase - (i / (N - 1)) * Math.min(0.17, phase - from)));
    const a = Math.atan2(end[1] - y, end[0] - x);
    return [end[0] + Math.cos(a) * 24, end[1] + Math.sin(a) * 24];
  });
  for (const [w, color, far] of [[43.2, '#5fa9b0', 1], [33.6, '#a8e4dd', 0.92], [19.2, '#ffffff', 0.7]] as const)
    brush.light(tube(path, path.map((_, i) => Math.max(0.5, w * power * Math.max(0, 1 - i / (N - 1) / far) ** 0.8 * Math.min(1, 0.5 + i / 3)))), color);
}

// ---------- Head, body and limbs ----------

/** A long beak that bends down. */
export function birdSkull(brush: InkBrush, gape: number, isLit = false): void {
  const at = opened(gape, 52);
  const lit = isLit ? FIRE.glow : null;
  brush.fill(blob([[14, -36], [52, -33 + gape], [84, -20 + gape * 1.2], [50, -18 + gape], [16, -24]], 5.6), '#d9762f', { to: '#a5401f', axis: [20, 0, 84, 0], size: 0.4 });
  const arc: Mark = [at([[-14, -50], [-3, -47], [8, -38]]), 7, '#3f9aa0'];
  brush.fill(blob(at([[-20, -42], [-17, -62], [4, -77], [30, -74], [54, -63], [82, -50], [102, -24], [91, -14], [66, -28], [34, -31], [-2, -34]]), 5.6), BONE, {
    to: OLD_BONE, axis: [10, -74, 0, -28], shade: 0.32,
    inside: () => {
      brush.light(poly(at([[44, -92], [53, -58], [43, -10], [140, 20], [140, -70]])), '#ffc45a', '#e2522a', [48, -50, 104, -20]);
      brush.light(tube(at([[47, -74], [55, -52], [45, -26]]), [9, 9, 9]), '#e4482a');
      marks(brush, [arc], lit);
    },
  });
  socket(brush, at([[21, -53]])[0] as Point, 12.5, lit);
}
function head(c: BirdScene): void {
  const { brush, coat, pose: { angry }, look } = c;
  look.backHead?.(c);
  (look.crest ?? CREST).forEach(([x, y, isHot], i) => {
    const root: Point = [-6, -58 + Math.min(i, 3) * 9];
    plume(brush, root, blown(root, [x, y], lagOf(c, i % 3)), 33, ...(isHot ? [FIRE.main, '#ffb45a'] as const : [AIR.light, AIR.mid] as const));
  });
  brush.fill(headShape(), coat.fur, { to: coat.mid, axis: [8, -64, -24, 8] });
  hoodFace(brush, FIRE, angry);
  brush.at([2, -4], 0, () => { birdSkull(brush, angry * 8, look.lit); }, 0.97);
  look.onHead?.(c);
}
function body({ brush, coat, b }: BirdScene): void {
  const h = b.torso;
  const w = b.hips * 0.62;
  brush.fill(blob([[-w * 1.1, -2], [-w * 1.15, -h * 0.45], [-w * 0.7, -h * 0.95], [w * 0.1, -h * 1.1], [w * 0.95, -h * 0.85], [w * 1.25, -h * 0.35], [w * 0.8, 8], [-w * 0.2, 13]], 5.4), coat.fur, { to: AIR.dark, axis: [0, -h, 0, 14] });
  // A few soft scallops for the feathers of its belly.
  for (const [y, n] of [[-h * 0.25, 3], [-h * 0.5, 3], [-h * 0.74, 2]] as const) for (let i = 0; i < n; i++) {
    const x = 7 + (i - (n - 1) / 2) * 17;
    brush.light(blob([[x - 8, y - 6], [x + 8, y - 6], [x + 6, y + 5], [x, y + 10], [x - 6, y + 5]], 5.6), '#f6fffb');
  }
  brush.fill(tube([[-w * 0.85, -h * 0.84], [0, -h * 0.72], [w * 0.88, -h * 0.86]], [12.8, 16, 12.8]), FIRE.main, { size: 0.5 });
}
function leg({ brush, b }: BirdScene, { from, joint, end }: Limb, isFar: boolean): void {
  const [w, f] = [b.limb, b.foot];
  const [x, y] = end;
  const color = shaded(isFar, LEG);
  brush.fill(tube([from, between(from, joint, 0.75)], [w * 2.1, w]), shaded(isFar, AIR.mid), { size: 0.5 });
  for (const [tx, ty] of [[0.95, 0.32], [0.55, 0.4], [-0.5, 0.34]] as const) brush.fill(tube([end, [x + tx * f, y + ty * f]], [7.5, 6]), color, { size: 0.3 });
  brush.fill(tube([between(from, joint, 0.6), joint, end], [w * 0.75, w * 0.85, w * 0.7]), color, { size: 0.4 });
}

function bird(c: BirdScene): void {
  const { brush, b, hip, lean, pose, local, legs, near, far, action, phase } = c;
  brush.at(hip, lean, () => { tail(c, [-12, -10]); });
  swish(c);
  wing(c, far, true);
  leg(c, legs[1], true);
  leg(c, legs[0], false);
  brush.at(hip, lean, () => { body(c); });
  // While it swings over the head, the blade is behind the skull, so that it never covers the face.
  const isOver = action === 'attack' && phase > 0.34 && phase < STRIKE;
  if (isOver) held(c);
  brush.at(local(b.shoulders * 0.05, -b.torso * 0.95), lean * 0.45 + pose.head, () => { head(c); }, b.head);
  if (!isOver) held(c);
  wing(c, near, false);
}

/** One picture of a movement. `count` is how many it has. */
export function drawBird(g: G, level: 1 | 2 | 3, action: Action, phase: number, count: number): void {
  const look = LEVELS[level - 1] as BirdLook;
  drawAnimal<WalkerJoints, BirdScene>(g, 'bird', look, jointsOf('bird', action, phase), count, { look, coat: look.coat ?? COAT }, bird);
}
export const birdSize = (level: 1 | 2 | 3): number => (LEVELS[level - 1] as BirdLook).size ?? 1;
