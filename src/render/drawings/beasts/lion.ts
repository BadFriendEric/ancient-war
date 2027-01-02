// Your champion in Inked Beasts: a lion with a mane of spirit fire. Once it has awakened, its whole mane burns, and antlers of light
// carry the four elements.
import { blob, BONE, DARK, OLD_BONE, type Point, poly, tube } from '../fine/brush';
import { arc, blazingGround, blownTurn, clothOf, type Coat, FLAME_INK, floating, headed, heroLook, type HeroScene, lagOf, leg, light, lightAntlers, strongArm, throat, tongue, tooth, trunk } from './heroes';
import type { G } from './inkBrush';
import { type Action, drawAnimal } from './kit';
import { jointsOf, TAU, type WalkerJoints } from './motion';

const COATS: readonly [usual: Coat, awake: Coat] = [
  { fur: '#f2c069', mid: '#cf8f45', belly: '#fff0cf', paw: '#e0a550' },
  { fur: '#2f5cb4', mid: '#182d6e', belly: '#4f8fe0', paw: '#14245a' },
];
/** Far enough from each other that they are four cuts, and not a rainbow. */
const claws = ({ near: { from, end } }: WalkerJoints): Point[] => { const a = Math.atan2(end[1] - from[1], end[0] - from[0]); return [70, 40, 10, -20].map((r) => [end[0] + Math.cos(a) * r, end[1] + Math.sin(a) * r]); };

const FACE: Point = [16, -50];
/** A ring of tongues around the face. Those behind the head are long, and those below the chin short. All of them blow back. */
function fireMane(c: HeroScene, rx: number, ry: number, n: number, w: number, h: number, shift = 0): void {
  const { brush, time, tribe } = c;
  const [lx, ly] = lagOf(c, 0.9);
  // From both ends to the middle, so that the longest one is on top.
  const list = Array.from({ length: n }, (_, i) => (i + shift) / (n - 1 + shift)).sort((a, b) => Math.abs(b - 0.55) - Math.abs(a - 0.55));
  for (const q of list) {
    const a = 0.9 + q * (TAU - 1.75);
    const long = h * (0.62 + 0.5 * Math.exp(-(((q - 0.55) / 0.26) ** 2)));
    tongue(brush, [FACE[0] + Math.cos(a) * rx, FACE[1] + Math.sin(a) * ry], blownTurn(a, long, [lx - long * 0.26, ly]), w, long, time + q * 3.7, tribe);
  }
}
/** A ring of round locks of hair around the face. */
function locks({ brush }: HeroScene, rx: number, ry: number, n: number, from: number, long: number, color: string, to: string, [lx, ly]: Point): void {
  const roots = Array.from({ length: n }, (_, i): Point => { const a = from + (i / n) * TAU; return [FACE[0] + Math.cos(a) * rx, FACE[1] + Math.sin(a) * ry]; });
  const middle = (i: 0 | 1) => roots.reduce((sum, root) => sum + root[i] / n, 0);
  const [cx, cy] = [middle(0), middle(1)];
  const out = ([x, y]: Point, k: number, side = 0): Point => {
    const d = Math.hypot(x - cx, y - cy);
    const [ux, uy] = [(x - cx) / d, (y - cy) / d];
    return [x + ux * long * k - uy * side + lx * k, y + uy * long * k + ux * side + ly * k];
  };
  const points = roots.flatMap((p, i) => {
    const q = roots[(i + 1) % n] as Point;
    const w = Math.hypot(q[0] - p[0], q[1] - p[1]);
    const half: Point = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
    return [out(p, 0.06), out(half, 0.9, -w * 0.3), out(half, 0.98, w * 0.24)];
  });
  const ys = points.map(([, y]) => y);
  brush.fill(blob(points, 5.6), color, { to, axis: [0, Math.min(...ys), 0, Math.max(...ys)] });
}

/** The wide face of a big cat: two eyes, a flat nose and round cheeks. */
function catSkull(c: HeroScene): void {
  const { brush, tribe, pose: { angry }, awake, time } = c;
  const cloth = clothOf(c);
  const k = angry * 24;
  const M = 25;
  throat(c, [[-6, -38], [54, -38], [54, -16 + k * 0.7], [42, k], [6, k], [-4, -16 + k * 0.7]], angry, 5.6, 52, [0.7, 0.44, 0.2]);
  brush.fill(blob([[-13, -32 + k * 0.5], [2, -15 + k], [M, -10 + k], [47, -15 + k], [60, -32 + k * 0.5], [58, -8 + k], [42, 9 + k], [7, 9 + k], [-10, -8 + k]], 5.6), BONE, { to: OLD_BONE, axis: [0, -30, 0, 10 + k], size: 0.7 });
  for (const x of [M - 11, M + 11]) brush.fill(blob([[x - 5, -11 + k], [x + 5, -11 + k], [x + 1, -25 + k]], 6), BONE, { size: 0.3 });
  for (const s of [-1, 1]) tooth(brush, M + s * 21, -30, 8.5, 40, -s * 2);
  brush.fill(blob([[-32, -62], [-30, -86], [-10, -106], [M, -110], [58, -106], [76, -86], [78, -62], [68, -46], [62, -28], [46, -21], [M, -25], [4, -21], [-13, -28], [-20, -46]], 5.7), BONE, {
    to: OLD_BONE, axis: [10, -108, 20, -20], shade: 0.3,
    inside: () => {
      arc(brush, [[-22, -96], [-4, -88], [8, -94], [6, -112]], 10, cloth.main);
      arc(brush, [[72, -96], [54, -88], [42, -94], [44, -112]], 10, cloth.main);
      for (const s of [-1, 1]) for (const y of [-48, -38]) brush.light(tube([[M + s * 54, y - 4], [M + s * 42, y], [M + s * 33, y + 1]], [3, 7, 2]), cloth.main);
      brush.light(blob([[M - 9, -86], [M, -104], [M + 9, -86], [M, -70]], 5.6), cloth.main);
    },
  });
  light(c, [M - 23, -65], 12.5, 0.7);
  light(c, [M + 24, -65], 12.5, -0.7);
  for (const s of [-1, 1]) brush.fill(blob([[M + s * 43, -93], [M + s * 26, -86], [M + s * 7, -72], [M + s * 9, -66], [M + s * 26, -75], [M + s * 42, -81]], 6), BONE, { to: OLD_BONE, axis: [0, -94, 0, -66], size: 0.4 });
  brush.light(poly([[M - 10, -48], [M + 10, -48], [M + 3, -37], [M - 3, -37]]), DARK);
  if (!awake || brush.outer) return;
  brush.crack([[M, -106], [M - 4, -94], [M + 4, -84], [M, -72]], 6, cloth.glow);
  // Fire streams out of both eyes.
  tongue(brush, [M - 34, -72], -2.5, 11, 34 + angry * 14, time, tribe);
  tongue(brush, [M + 35, -72], -0.64, 11, 28 + angry * 14, time + 0.4, tribe);
}
function ears(c: HeroScene): void {
  const { brush, awake, coat, pose: { angry } } = c;
  const { dark, glow } = clothOf(c);
  const [lx, ly] = lagOf(c, 0.3);
  const shape = (k: number) => blob([[-14 * k, 6], [-16 * k, -14 * k], [0, -29 * k], [13 * k, -14 * k], [13 * k, 6]], 6);
  for (const [x, turn] of [[-24, -0.5], [74, 0.5]] as const) brush.at([x + lx, -98 + ly], turn - angry * 0.25, () => { brush.fill(shape(1), awake ? dark : coat.fur, { size: 0.5 }); brush.light(shape(0.56), glow[awake ? 1 : 2]); });
}
function mane(c: HeroScene): void {
  const { awake } = c;
  const cloth = clothOf(c);
  const [lx, ly] = lagOf(c);
  const lag = (k: number): Point => [lx * k, ly * k];
  if (awake) {
    fireMane(c, 56, 52, 13, 42, 118);
    lightAntlers(c);
    fireMane(c, 48, 46, 11, 36, 72, 0.5);
    locks(c, 50, 50, 11, 0, 22, cloth.deep, FLAME_INK[c.tribe], lag(0.6));
  } else {
    fireMane(c, 60, 58, 12, 42, 66);
    floating(c);
    locks(c, 62, 61, 12, 0, 30, cloth.main, cloth.mid, lag(0.7));
    locks(c, 52, 52, 11, 0.3, 20, cloth.light, cloth.main, lag(0.4));
  }
}
function tail(c: HeroScene, w: number): void {
  const { brush, local, hip, sway, tribe, time, coat: { fur, mid }, awake } = c;
  const [x, y] = c.cape(1);
  const tip: Point = [hip[0] - 112 + x + sway(2), hip[1] - 66 + y * 0.5];
  const points: Point[] = [local(-w * 0.8, -6), local(-w * 1.9, 8), [hip[0] - 106 + x * 0.6, hip[1] - 18 + sway(1) + y * 0.4], tip];
  for (const [turn, k] of awake ? [[-2.3, 0.8], [-1.3, 0.8], [-1.8, 1.3]] as const : [[-1.75, 0.9]] as const) tongue(brush, [tip[0], tip[1] + 8], turn, 32 * k, 62 * k, time + k, tribe);
  brush.fill(tube(points, [19, 18, 16, 15]), fur, { to: mid, axis: [...tip, ...points[0] as Point], size: 0.6 });
}

function lion(c: HeroScene): void {
  const { brush, b, hip, lean, local, legs, action, phase } = c;
  const [h, w] = [b.torso, b.hips * 0.68];
  blazingGround(c, false);
  tail(c, w);
  strongArm(c, c.far, true);
  leg(c, legs[1], true);
  leg(c, legs[0], false);
  brush.at(hip, lean, () => { trunk(c, w, h); });
  // While it swings back, the paw is behind the mane, so that it never covers the face.
  const isBack = action === 'attack' && phase > 0.2 && phase < 0.425;
  if (isBack) strongArm(c, c.near, false);
  headed(c, local(2, -h * 0.92), () => { mane(c); ears(c); catSkull(c); });
  if (!isBack) strongArm(c, c.near, false);
  blazingGround(c, true);
}

/** One picture of a movement. `count` is how many it has. */
export function drawLion(g: G, awake: boolean, action: Action, phase: number, count: number): void {
  drawAnimal<WalkerJoints, HeroScene>(g, 'lion', heroLook('lion', awake, claws), jointsOf('lion', action, phase), count, { tribe: 0, awake, coat: COATS[awake ? 1 : 0] }, lion);
}
