// The Ember Dancer of Inked Beasts: a fox with a burning tail, which it whips over its head.
import { between, blob, BONE, CLOTHS, DARK, disc, type Glow, OLD_BONE, type Point, tube } from '../fine/brush';
import { ear } from '../fine/parts';
import { eye, type G, jawTooth, type InkBrush, marks, opened, socket, tufted } from './inkBrush';
import { type Action, blaze, boned, type Colors, drawAnimal, glowLine, lagOf, late, type Look, type Scene, shaded, toothString } from './kit';
import { clamp, ease, jointsOf, type Limb, secondsOf, TAU, type WalkerJoints } from './motion';

const { fire: FIRE } = CLOTHS;
const GOLD = '#ffb43c';
const COAT = { fur: FIRE.main, mid: FIRE.mid, ear: '#b5341f', paw: '#5c1a26', belly: '#ffd9a0' };

interface FoxLook extends Look<FoxScene> {
  coat?: Partial<typeof COAT>;
  skull?: Colors;
  /** How large the flame on its tail is. */
  flame?: number;
  /** At level 3 it is a coal: its tail is fire, light shines through cracks, and flames are its ears. */
  burning?: boolean;
  backHead?: (c: FoxScene) => void;
  onHead?: (c: FoxScene) => void;
  onBody?: (c: FoxScene) => void;
}
interface FoxScene extends Scene, WalkerJoints {
  pose: WalkerJoints['pose'];
  look: FoxLook;
  coat: typeof COAT;
}

// ---------- Levels ----------

/** Long curved fangs of bone behind the head, each tied with cloth. From the one that is furthest back: [turn, length]. */
function fangs(c: FoxScene, [x, y]: Point, list: readonly (readonly [turn: number, long: number])[], w: number, k: number): void {
  const { brush } = c;
  list.forEach(([a, long], i) => {
    const [dx, dy] = late(c, k, i % 3);
    const at = (q: number, off: number): Point => [x + Math.cos(a + off) * long * q + dx * q, y + Math.sin(a + off) * long * q + dy * q];
    boned(brush, [at(0, 0), at(0.35, -0.12), at(0.7, -0.06), at(1, 0.14)], [w, w, w * 0.7, 2]);
    brush.fill(tube([at(0.34, -0.12), at(0.5, -0.1)], [w * 1.16, w * 1.06]), GOLD, { size: 0.35 });
  });
}

const LEVELS: readonly [FoxLook, FoxLook, FoxLook] = [
  {},
  {
    size: 1.05, flame: 1.25,
    backHead: (c) => { fangs(c, [-14, -44], [[3.02, 78], [-2.74, 90], [-2.2, 84]], 17, 1); },
    onBody: ({ brush }) => { toothString(brush, [[-26, -46], [-12, -34], [4, -30], [18, -34], [30, -44]], 11); },
  },
  {
    size: 1.16, flame: 1.3, burning: true, skull: ['#4a3544', '#241523'],
    coat: { fur: '#43283a', mid: '#25121f', ear: '#43283a', paw: '#ff8a2a', belly: '#ffb43c' },
    behind({ brush, hip, tail: [a, p, q, z], legs, time, sway }) {
      brush.halo(hip[0], hip[1] - 50, 150, 0.22, '#ff8a2a');
      // A second tail follows the first one.
      const end: Point = [z[0] - 42, z[1] + 50];
      fireTail(brush, tailLine([a, [p[0] - 4, p[1] + 16], [q[0] - 34, q[1] + 30], end], sway), 0.72);
      blaze(brush, end[0], end[1] + 8, 38, 58, time + 0.5);
      for (const { end: [x, y] } of legs) blaze(brush, x - 10, y + 6, 24, 40, time + x * 0.01, -16);
    },
    backHead(c) {
      const { brush, time } = c;
      fangs(c, [-10, -38], [[2.62, 92], [2.98, 110], [-2.94, 126], [-2.58, 134], [-2.2, 128]], 24, 1.2);
      const [dx] = late(c);
      blaze(brush, -22, -50, 35.2, 76.8, time, -34 + dx);
      blaze(brush, 12, -62, 33.6, 73.6, time + 0.4, -12 + dx);
    },
    onHead({ brush }) {
      glowLine(brush, [[-14, -60], [-2, -66], [2, -76], [14, -72]], 5, FIRE.glow);
      glowLine(brush, [[34, -44], [44, -50], [54, -46]], 4, FIRE.glow);
      glowLine(brush, [[-22, -42], [-30, -28], [-22, -14], [-30, 0]], 6, FIRE.glow);
    },
    onBody({ brush }) {
      glowLine(brush, [[-28, -50], [-12, -38], [-24, -22], [-10, -8]], 7, FIRE.glow);
      glowLine(brush, [[28, -44], [18, -34], [30, -22]], 6, FIRE.glow);
      toothString(brush, [[-32, -46], [-18, -28], [2, -20], [22, -26], [36, -42]], 15);
    },
  },
];

// ---------- The tail ----------

const SPAN = 0.17;
/** A flame is one shape that begins at the tip of the tail, and follows the way it came while it rises. */
function flame({ brush, phase, action, time, look }: FoxScene, w: number, h: number): void {
  if (brush.outer) return;
  const N = 15;
  const wind = action === 'walk' ? 26 : 6;
  const seconds = secondsOf('fox', action, look.size);
  // Only the blow itself draws a long ribbon. On the way back the flame stays small.
  const span = SPAN * (action === 'walk' ? 0.8 : 0.3 + 0.7 * Math.min(ease((phase - 0.3) / 0.1), 1 - ease((phase - 0.64) / 0.12)));
  const way = Array.from({ length: N }, (_, i): Point => { const q = i / (N - 1); const [x, y] = jointsOf('fox', action, phase - (q * span) / seconds).tail[3]; return [x - wind * q, y - h * q]; });
  const where = (q: number): Point => { const k = clamp(q) * (N - 1); const i = Math.min(N - 2, Math.floor(k)); return between(way[i] as Point, way[i + 1] as Point, k - i); };
  const [x, y] = where(0);
  brush.halo(x, y - h * 0.25, h * 0.95, 0.3, '#ff9a2a');
  const shape = (wide: number, reach: number, side = 0, k = 0) => {
    const qs = Array.from({ length: 11 }, (_, i) => i / 10);
    const points = qs.map((q): Point => { const [px, py] = where(q * reach); const curl = Math.sin(time * TAU + k - q * 4) * w * 0.13 * q; return [px + curl + side * w * (1 - q * 0.4), py + curl * 0.3]; });
    return tube(points, qs.map((q) => Math.max(0.5, w * wide * (q < 0.18 ? 0.8 + q * 1.3 : 1.034 * (1 - ((q - 0.18) / 0.82) ** 1.25)))));
  };
  const [hot, warm, deep] = FIRE.glow;
  const outside = [shape(0.5, 0.66 + 0.06 * Math.sin(time * TAU * 2), -0.32, 2), shape(0.46, 0.6 + 0.06 * Math.sin(time * TAU * 2 + 2), 0.32, 4), shape(1, 1)];
  for (const path of outside) brush.ember(path, deep);
  for (const path of outside) brush.light(path, deep);
  brush.light(shape(0.64, 0.74, 0, 0.5), warm);
  brush.light(shape(0.34, 0.44, 0, 1), hot);
  for (const i of [0, 1]) {
    const up = (time + i / 2) % 1;
    const [px, py] = where(1);
    const r = w * 0.11 * (1 - up);
    brush.light(disc(px + (i === 1 ? 1 : -1) * w * 0.3 - up * wind * 0.5, py - h * up * 0.5 + 6, r, r * 1.3), warm);
  }
}
const tailLine = ([a, p, q, z]: WalkerJoints['tail'], sway: Scene['sway']): Point[] => Array.from({ length: 9 }, (_, i): Point => {
  const t = i / 8;
  const u = 1 - t;
  const one = (d: 0 | 1) => u ** 3 * a[d] + 3 * u * u * t * p[d] + 3 * u * t * t * q[d] + t ** 3 * z[d];
  return [one(0) + sway(i * 0.6) * t * 0.5, one(1)];
});
const THICK = [14, 22, 32, 41, 46, 46, 41, 32, 18];
function fireTail(brush: InkBrush, points: readonly Point[], size: number): void {
  const widths = (k: number) => THICK.map((w) => w * size * k);
  brush.ember(tube(points, widths(1)), FIRE.glow[2]);
  brush.light(tube(points, widths(0.62)), FIRE.glow[1]);
  brush.light(tube(points.slice(0, 7), widths(0.25)), FIRE.glow[0]);
}
function tail(c: FoxScene): void {
  const { brush, tail: [root, , , tip], coat, look } = c;
  const points = tailLine(c.tail, c.sway);
  if (look.burning === true) fireTail(brush, points, 1);
  else brush.fill(tube(points, THICK), coat.fur, { to: coat.mid, axis: [...tip, ...root], size: 0.9, inside: () => { brush.light(tube(points.slice(6), [54, 56, 50]), '#ffae4a'); brush.stroke(points.slice(1, 6), FIRE.light, 5, 0.6); } });
  const k = look.flame ?? 1;
  flame(c, 46 * k, 68 * k);
}

// ---------- Head, body and limbs ----------

/** Long and narrow, with two fat teeth. */
export function foxSkull(brush: InkBrush, gape: number, [bright, old]: Colors = [BONE, OLD_BONE], lit: Glow | null = null): void {
  const at = opened(gape, 48);
  const one = (x: number, y: number) => at([[x, y]])[0] as Point;
  jawTooth(brush, one(34, -32), 6, 15);
  jawTooth(brush, one(66, -33), 7.5, 21);
  brush.fill(blob(at([[-22, -40], [-18, -62], [4, -77], [28, -74], [46, -62], [70, -59], [84, -47], [76, -32], [48, -30], [20, -30], [-4, -32]]), 5.6), bright, {
    to: old, axis: [10, -74, 0, -26], shade: 0.32,
    inside: () => { marks(brush, [[at([[48, -72], [52, -56], [47, -40]]), 10, '#e4482a'], [at([[63, -70], [66, -56], [62, -42]]), 7, '#e4482a']], lit); },
  });
  socket(brush, one(20, -52), 12.5, lit);
  const [x, y] = one(78, -51);
  brush.light(blob([[x - 7, y - 3], [x + 4, y - 6], [x + 5, y + 4], [x - 2, y + 5]]), DARK);
}
/** Blown back while it runs, but never stretched far. */
export function blown(root: Point, [x, y]: Point, [dx, dy]: Point): Point {
  const long = Math.hypot(x - root[0], y - root[1]);
  const [nx, ny] = [x + dx - root[0], y + dy - root[1]];
  const now = Math.hypot(nx, ny) || 1;
  const k = (long * clamp(now / long, 0.86, 1.14)) / now;
  return [Math.min(root[0] + nx * k, root[0] + Math.max(6, x - root[0])), root[1] + ny * k];
}
/** The dark face below a skull, where the eyes of the animal glow. The fox and the bird have the same. */
export function hoodFace(brush: InkBrush, light: Parameters<typeof eye>[1], angry: number): void {
  const gape = angry * 4;
  brush.light(blob([[-17, -4], [-15, -30], [6, -40], [28, -34], [31, -12 + gape], [14, 5 + gape]], 5.6), DARK);
  eye(brush, light, [1, -15], 9, angry, 0.3);
  eye(brush, light, [21, -15], 9, angry, -0.3);
}
/** Their round heads too. */
export const headShape = (): Path2D => tufted([[-16, 9], [-32, 0, -14, 5], [-41, -24, -14, 1], [-37, -48, -10, -5], [-18, -67], [8, -72], [32, -58], [37, -30], [32, -4], [10, 12]]);

function head(c: FoxScene): void {
  const { brush, coat, pose: { angry }, look } = c;
  look.backHead?.(c);
  if (look.burning !== true) {
    // Large soft ears that lie back when it is angry.
    const back = angry * 12;
    const [dx] = c.head(1);
    const one = (root: Point, tip: Point, w: number, color: string, bend: number, i: number) => {
      const [lx, ly] = lagOf(c, i);
      ear(brush, root, blown(root, tip, [lx * 0.6 - back, ly * 0.5 + back * 0.5]), w, color, '#5c1a26', bend + dx * 0.15);
    };
    one([-17, -48], [-46, -102], 25, coat.ear, -3, 0);
    one([8, -58], [6, -116], 26, coat.fur, 2, 1);
  }
  brush.fill(headShape(), coat.fur, { to: coat.mid, axis: [8, -64, -24, 8] });
  hoodFace(brush, FIRE, angry);
  brush.at([2, -4], 0, () => { foxSkull(brush, angry * 8, look.skull, look.burning === true ? FIRE.glow : null); }, 0.97);
  look.onHead?.(c);
}
function body(c: FoxScene): void {
  const { brush, coat, b } = c;
  const h = b.torso;
  const w = b.hips * 0.62;
  brush.fill(tufted([[-w * 0.7, 12], [-w * 1.12, -2, -9, 7], [-w * 1.2, -h * 0.4, -10, 5], [-w * 0.85, -h * 0.86], [0, -h * 1.06], [w * 0.8, -h * 0.86], [w * 1.12, -h * 0.35], [w, 4], [w * 0.3, 14]]), coat.fur, { to: coat.mid, axis: [0, -h, 0, 12] });
  brush.light(tufted([[0, 8], [-4, -h * 0.4], [6, -h * 0.84], [w * 0.8, -h * 0.6], [w * 0.92, -h * 0.25], [w * 0.7, 4]]), coat.belly);
  c.look.onBody?.(c);
  brush.fill(tube([[-w * 0.85, -h * 0.84], [0, -h * 0.72], [w * 0.88, -h * 0.86]], [12.8, 16, 12.8]), CLOTHS.earth.light, { size: 0.5 });
}
/** It walks on its toes: below the knee, the leg bends once more. */
function leg({ brush, b, coat, look }: FoxScene, { from, joint, end: [x, y] }: Limb, isFar: boolean): void {
  const [w, f] = [b.limb, b.foot];
  const hock: Point = [x - f * 0.55, y - f * 0.95];
  const [fur, paw] = [shaded(isFar, coat.mid), shaded(isFar, coat.paw)];
  brush.fill(tube([joint, hock], [w * 1.15, w * 0.95]), fur, { size: 0.5 });
  brush.fill(tube([from, between(from, joint, 0.5), joint], [w * 2, w * 1.95, w * 1.25]), fur, { size: 0.6 });
  brush.fill(tube([hock, [x - f * 0.1, y]], [w * 1.05, w * 1.05]), paw, { size: 0.4 });
  brush.fill(blob([[x - f * 0.42, y + f * 0.35], [x - f * 0.42, y - f * 0.25], [x + f * 0.2, y - f * 0.42], [x + f * 0.72, y - f * 0.1], [x + f * 0.74, y + f * 0.35]]), paw, { size: 0.5 });
  if (look.burning === true) brush.crack([between(from, joint, 0.3), joint, hock], 4, FIRE.glow);
}
function arm({ brush, b, coat, look }: FoxScene, { from, joint, end }: Limb, isFar: boolean): void {
  const [w, r] = [b.limb, b.hand];
  const [x, y] = end;
  brush.fill(tube([from, joint, end], [w * 1.5, w * 1.35, w * 1.05]), shaded(isFar, coat.mid), { size: 0.6 });
  if (look.burning === true) brush.crack([between(from, joint, 0.4), joint, between(joint, end, 0.7)], 4, FIRE.glow);
  for (const k of [-6, 0, 6]) brush.fill(blob([[x + k, y + 2], [x + k + 6, y + 2], [x + 4 + k * 1.083, y + r + 6]], 6), BONE, { size: 0.25 });
  brush.fill(disc(x, y, r * 1.05), shaded(isFar, coat.paw), { size: 0.5 });
}

function fox(c: FoxScene): void {
  const { brush, b, hip, lean, pose, local, legs, near, far } = c;
  tail(c);
  arm(c, far, true);
  leg(c, legs[1], true);
  leg(c, legs[0], false);
  brush.at(hip, lean, () => { body(c); });
  brush.at(local(b.shoulders * 0.05, -b.torso * 0.95), lean * 0.45 + pose.head, () => { head(c); }, b.head);
  arm(c, near, false);
}

/** One picture of a movement. `count` is how many it has. */
export function drawFox(g: G, level: 1 | 2 | 3, action: Action, phase: number, count: number): void {
  const look = LEVELS[level - 1] as FoxLook;
  drawAnimal<WalkerJoints, FoxScene>(g, 'fox', look, jointsOf('fox', action, phase), count, { look, coat: { ...COAT, ...look.coat } }, fox);
}
export const foxSize = (level: 1 | 2 | 3): number => (LEVELS[level - 1] as FoxLook).size ?? 1;
