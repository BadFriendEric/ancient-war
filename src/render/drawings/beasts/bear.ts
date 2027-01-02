// The Stone Bearer of Inked Beasts: a bear under moss and stones, which pounds the ground with both paws.
import { between, blob, BONE, CLOTHS, DARK, disc, OLD_BONE, type Point, tube } from '../fine/brush';
import { eye, type G, type InkBrush, jawTooth, marks, opened, socket, type Tuft, tufted } from './inkBrush';
import { type Action, boned, type Colors, crystal, drawAnimal, flower, glowLine, lagOf, litEye, type Look, type Scene, shaded } from './kit';
import { ease, jointsOf, type Limb, STRIKE, TAU, type WalkerJoints } from './motion';

const { earth: EARTH } = CLOTHS;
const [ROCK, LOW, TOP, MOSS, SPROUT, UNDER] = ['#b3aa93', '#7b7468', '#d8cfb4', '#7fae3e', '#b6dd5c', '#5f8a3a'];
const COAT = { fur: '#b8ae96', mid: '#8d8472', belly: '#d9cfb2' };

interface BearLook extends Look<BearScene> {
  coat?: typeof COAT;
  moss?: Colors;
  onBack?: (c: BearScene) => void;
  onBody?: (c: BearScene) => void;
  backHead?: (c: BearScene) => void;
  onHead?: (c: BearScene) => void;
}
interface BearScene extends Scene, WalkerJoints {
  pose: WalkerJoints['pose'];
  look: BearLook;
  coat: typeof COAT;
  moss: Colors;
}

// ---------- Levels ----------

/** A broad leaf of the jungle with a few cuts. */
function broad(brush: InkBrush, at: Point, turn: number, long: number, color: string, to: string): void {
  brush.at(at, turn, () => {
    brush.fill(blob([[0, -4], [long * 0.28, -long * 0.25], [long * 0.44, -long * 0.17], [long * 0.58, -long * 0.25], [long * 0.72, -long * 0.13], [long, 0], [long * 0.72, long * 0.13], [long * 0.58, long * 0.25], [long * 0.44, long * 0.17], [long * 0.28, long * 0.25], [0, 4]], 7.4), color, {
      to, axis: [long, 0, 0, 0], size: 0.6, inside: () => { brush.stroke([[6, 0], [long * 0.84, 0]], to, 5, 0.9); },
    });
  });
}
type Grown = readonly (readonly [x: number, y: number, turn: number, width: number, long: number])[];
const crystals = (list: Grown) => ({ brush }: BearScene) => { for (const [x, y, turn, w, long] of list) crystal(brush, [x, y], turn, w, long); };

const LEVELS: readonly [BearLook, BearLook, BearLook] = [
  {},
  {
    size: 1.05,
    onBack: crystals([[-70, -44, -1.15, 14, 50], [-58, -80, -0.8, 17, 66], [-28, -104, -0.35, 18, 74]]),
    onBody: ({ brush }) => { glowLine(brush, [[14, -26], [26, -16], [20, -4]], 5, EARTH.glow); },
    backHead({ brush }) { for (const [x, y, a, long] of [[-18, -56, -2.85, 58], [-12, -66, -2.35, 66], [4, -72, -1.85, 64]] as const) broad(brush, [x, y], a, long, '#8fd048', '#4a8a38'); },
    onHead({ brush }) { flower(brush, -16, -66, 10); flower(brush, 4, -80, 9); },
  },
  {
    size: 1.18, coat: { fur: '#7f7c80', mid: '#56525f', belly: '#948e90' }, moss: ['#4d9440', '#a8e052'],
    behind: ({ brush, hip: [x, y] }) => { brush.halo(x - 20, y - 70, 180, 0.34, EARTH.halo); },
    onBack: crystals([[-66, -20, -1.5, 16, 66], [-70, -50, -1.15, 20, 92], [-10, -108, 0.06, 22, 104], [-58, -82, -0.8, 23, 116], [-34, -100, -0.38, 27, 138]]),
    onBody({ brush }) {
      glowLine(brush, [[6, -32], [20, -22], [14, -8], [28, 4]], 7, EARTH.glow);
      glowLine(brush, [[20, -22], [38, -26]], 6, EARTH.glow);
    },
    backHead({ brush }) {
      for (const [x, y, a, long, isDark] of [[-22, -34, 2.9, 86, true], [-22, -46, -2.95, 104, false], [-18, -56, -2.5, 116, true], [-8, -64, -2.08, 120, false], [6, -70, -1.66, 108, true], [18, -72, -1.26, 84, false]] as const) broad(brush, [x, y], a, long, isDark ? '#6fb344' : '#a4dc54', isDark ? '#3c7a3c' : '#54943c');
    },
    onHead({ brush, pose }) {
      litEye(brush, 21, -52 - pose.angry * 3.5, EARTH.glow, EARTH.halo);
      for (const [x, y, r] of [[-26, -50, 10], [-14, -68, 12], [6, -82, 13], [26, -80, 10]] as const) flower(brush, x, y, r);
      for (const s of [0, 1]) boned(brush, [[40 + s * 22, -30], [52 + s * 22, -16], [66 + s * 20, -18], [72 + s * 20, -36]], [12, 13, 10, 3]);
    },
  },
];

// ---------- Stones ----------

/** A large, soft block of stone with one bright side. `moss` lies on top like a cap. */
function rock(brush: InkBrush, place: Point, w: number, h: number, turn = 0, { far = false, moss = 0 } = {}): void {
  brush.at(place, turn, () => {
    const at = (list: readonly Point[]) => list.map(([a, b]): Point => [a * w, b * h]);
    brush.fill(blob(at([[-0.98, 0.34], [-0.9, -0.5], [-0.36, -0.98], [0.44, -0.94], [0.95, -0.42], [0.98, 0.4], [0.5, 0.95], [-0.5, 0.97]]), 7.2), shaded(far, ROCK), {
      to: shaded(far, LOW), axis: [-w * 0.3, -h, w * 0.3, h], size: Math.min(1.2, Math.max(w, h) / 30),
      inside: () => {
        brush.light(blob(at([[-0.92, -0.2], [-0.8, -0.6], [-0.3, -0.98], [0.4, -0.95], [0.18, -0.5], [-0.42, -0.36]]), 7), shaded(far, TOP));
        if (moss === 0) return;
        const low = moss * 2 - 1;
        brush.light(blob(at([[-1.2, -1.2], [1.2, -1.2], [1.1, low - 0.1], [0.72, low + 0.22], [0.42, low - 0.12], [0.08, low + 0.34], [-0.28, low - 0.06], [-0.6, low + 0.26], [-1.1, low]]), 5.4), shaded(far, MOSS));
        brush.light(blob(at([[-1.1, -1.2], [0.9, -1.2], [0.5, low - 0.42], [0, low - 0.24], [-0.5, low - 0.4], [-1, low - 0.3]]), 5.4), shaded(far, SPROUT));
      },
    });
  });
}
/** Stones that jump where the blow lands. */
function quake({ brush, action, phase, near, far }: BearScene): void {
  const p = (phase - STRIKE - 0.01) / 0.24;
  if (action !== 'attack' || p <= 0 || p >= 1) return;
  const x = (near.end[0] + far.end[0]) / 2;
  const size = 1 - p ** 2;
  for (const [vx, vy, r] of [[-74, 62, 8], [-38, 96, 10], [26, 104, 9], [66, 70, 11], [98, 40, 7]] as const) rock(brush, [x + vx * (0.3 + p * 0.8), -4 - vy * 2.8 * p * (1 - p)], r * size + 1, r * size * 0.9 + 1, p * 3);
  brush.faint(1 - p, () => { for (const s of [-1, 1]) for (const k of [0.6, 1]) brush.light(disc(x + s * (30 + 62 * ease(p)) * k, -7, 17 * (1 - p * 0.4) * (1.4 - k * 0.5), 11 * (1 - p * 0.4)), '#f4e6c0'); });
}

// ---------- Head, body and limbs ----------

/** Short and broad, with a black nose. */
export function bearSkull(brush: InkBrush, gape: number): void {
  const at = opened(gape, 48);
  const one = (x: number, y: number) => at([[x, y]])[0] as Point;
  jawTooth(brush, one(36, -32), 6.5, 13);
  jawTooth(brush, one(56, -32), 8, 20);
  brush.fill(blob(at([[-26, -40], [-23, -65], [2, -83], [30, -79], [46, -66], [64, -62], [76, -50], [74, -35], [60, -28], [40, -30], [18, -30], [-6, -32]]), 5.6), BONE, {
    to: OLD_BONE, axis: [10, -80, 0, -26], shade: 0.32,
    inside: () => { marks(brush, [[at([[-4, -86], [2, -74], [0, -64]]), 8, MOSS], [at([[13, -88], [18, -76], [16, -69]]), 8, MOSS], [at([[49, -74], [53, -60], [48, -44]]), 9, MOSS]]); },
  });
  socket(brush, one(21, -52), 12);
  const [x, y] = one(70, -52);
  brush.light(blob([[x - 9, y - 5], [x + 5, y - 8], [x + 6, y + 4], [x - 3, y + 6]]), DARK);
}
function arm({ brush, b, coat }: BearScene, { from, joint, end }: Limb, isFar: boolean): void {
  const w = b.limb;
  const r = b.hand * 1.08;
  const turn = Math.atan2(end[1] - joint[1], end[0] - joint[0]);
  const fur = shaded(isFar, coat.mid);
  brush.fill(tube([from, between(from, joint, 0.6), joint, between(joint, end, 0.6)], [w * 2, w * 1.9, w * 1.5, w * 1.3]), fur, { size: 0.8 });
  rock(brush, between(joint, end, 0.38), 25, 21, turn, { far: isFar });
  rock(brush, [from[0], from[1] - 2], 27, 24, -0.2, { far: isFar, moss: 0.6 });
  brush.at(end, turn - Math.PI / 2, () => {
    for (const x of [-0.6, 0, 0.6]) brush.fill(blob([[r * x - 7, r * 0.5], [r * x + 7, r * 0.5], [r * x + 5, r * 1.1], [r * x, r * 1.3], [r * x - 5, r * 1.1]], 5.4), BONE, { size: 0.35 });
    brush.fill(blob([[-r, -r * 0.4], [-r * 0.4, -r * 0.9], [r * 0.4, -r * 0.9], [r, -r * 0.4], [r, r * 0.6], [0, r], [-r, r * 0.6]], 5.6), fur, { size: 0.8 });
  });
}
function leg({ brush, b, coat }: BearScene, { from, joint, end: [x, y] }: Limb, isFar: boolean): void {
  brush.fill(tube([from, [joint[0], Math.min(joint[1], -20)], [x, y - 6]], [b.limb * 2.1, b.limb * 1.9, b.limb * 1.5]), shaded(isFar, coat.mid), { size: 0.8 });
  rock(brush, [x + 4, y - 3], 25, 14, 0, { far: isFar });
}
/** A coat of moss over the shoulders. */
const SHOULDERS: readonly Tuft[] = [[-60, -40], [-72, -66, -6, 2], [-50, -102], [-12, -114], [30, -100], [54, -64], [44, -46, 2, 9], [26, -60], [10, -42, 1, 10], [-8, -58], [-24, -38, -1, 10], [-42, -54]];
function body(c: BearScene): void {
  const { brush, coat, moss: [moss, sprout], sway, look } = c;
  look.onBack?.(c);
  brush.fill(tufted([[-26, 16], [-52, 4, -7, 8], [-66, -26, -9, 7], [-70, -62, -8, 2], [-52, -98], [-14, -112], [28, -98], [52, -60], [52, -14], [30, 15]]), coat.fur, { to: coat.mid, axis: [0, -100, 10, 16], size: 1.3, inside: () => { brush.light(tufted([[8, 16], [4, -12], [18, -42], [44, -44], [60, -16], [46, 12]]), coat.belly); } });
  brush.fill(tufted(SHOULDERS), moss, { to: UNDER, axis: [0, -110, 0, -40], size: 0.7, inside: () => { brush.light(blob([[-60, -80], [-44, -108], [-10, -120], [30, -106], [6, -94], [-30, -90]], 5.4), sprout); } });
  // Stones down the back, and two flowers between them.
  for (const [x, y, w, h, turn] of [[-62, -22, 20, 17, -1.3], [-66, -54, 23, 20, -1.1], [-50, -86, 27, 23, -0.6], [-16, -106, 29, 22, -0.1]] as const) rock(brush, [x, y], w, h, turn, { moss: y < -50 ? 0.5 : 0 });
  for (const [x, y, k] of [[-42, -106, 0], [-4, -126, 2]] as const) {
    const top = x + sway(k) * 0.6;
    brush.fill(tube([[x, y], [top, y - 15]], [5, 4]), MOSS, { size: 0.3 });
    for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU; brush.fill(disc(top + Math.cos(a) * 7, y - 18 + Math.sin(a) * 7, 5.5), '#fff6dc', { size: 0.25 }); }
    brush.light(disc(top, y - 18, 4.5), '#ffc84a');
  }
  look.onBody?.(c);
}
function head(c: BearScene): void {
  const { brush, pose: { angry }, moss: [moss], look } = c;
  look.backHead?.(c);
  for (const [x, y, i] of [[-22, -70, 0], [18, -84, 1]] as const) { const [lx, ly] = lagOf(c, i); rock(brush, [x + lx * 0.15, y + ly * 0.15], 16, 15, i === 1 ? 0.3 : -0.3); }
  brush.fill(tufted([[-14, 14], [-34, 4, -11, 6], [-46, -22, -12, 2], [-40, -52, -9, -4], [-18, -74], [12, -80], [38, -62], [44, -32], [36, -2], [12, 15]]), moss, { to: UNDER, axis: [8, -70, -24, 10] });
  const gape = angry * 4;
  brush.light(blob([[-17, -4], [-15, -30], [6, -40], [28, -34], [33, -12 + gape], [14, 6 + gape]], 5.6), DARK);
  eye(brush, EARTH, [1, -15], 9, angry, 0.3);
  eye(brush, EARTH, [22, -15], 9, angry, -0.3);
  bearSkull(brush, angry * 8);
  look.onHead?.(c);
}

function bear(c: BearScene): void {
  const { brush, hip, lean, pose, local, legs, near, far, b } = c;
  arm(c, far, true);
  leg(c, legs[1], true);
  leg(c, legs[0], false);
  brush.at(hip, lean, () => { body(c); });
  brush.at(local(26, -44), lean * 0.45 + pose.head, () => { head(c); }, 1.16 * b.head);
  quake(c);
  arm(c, near, false);
}

/** One picture of a movement. `count` is how many it has. */
export function drawBear(g: G, level: 1 | 2 | 3, action: Action, phase: number, count: number): void {
  const look = LEVELS[level - 1] as BearLook;
  drawAnimal<WalkerJoints, BearScene>(g, 'bear', look, jointsOf('bear', action, phase), count, { look, coat: look.coat ?? COAT, moss: look.moss ?? [MOSS, SPROUT] }, bear);
}
export const bearSize = (level: 1 | 2 | 3): number => (LEVELS[level - 1] as BearLook).size ?? 1;
