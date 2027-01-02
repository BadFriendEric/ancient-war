// The enemy's champion in Inked Beasts: a crocodile with a comb of spikes, whose jaws snap shut when its blow lands. Once it has
// awakened, its back burns, and antlers of light carry the four elements.
import { blob, BONE, DARK, disc, OLD_BONE, type Point, poly, tube } from '../fine/brush';
import { blazingGround, blownTurn, clothOf, type Coat, floating, headed, heroLook, type HeroScene, lagOf, leg, light, lightAntlers, strongArm, throat, tongue, tooth, trunk } from './heroes';
import type { G, InkBrush } from './inkBrush';
import { type Action, drawAnimal } from './kit';
import { jointsOf, placed, soft, type WalkerJoints } from './motion';

const COATS: readonly [usual: Coat, awake: Coat] = [
  { fur: '#a04a3c', mid: '#642c30', belly: '#f0c48e', paw: '#4a2028' },
  { fur: '#5c1f26', mid: '#2e0f18', belly: '#a63c2e', paw: '#200a12' },
];
/** Where its head sits on the body. */
const neckOf = ({ local, b }: Pick<WalkerJoints, 'local' | 'b'>): Point => local(10, -b.torso * 0.9);
/** Along the upper jaw, for the streaks of its bite. */
function snout(joints: WalkerJoints): Point[] {
  const at = placed(neckOf(joints), joints.lean * 0.45 + joints.pose.head, joints.b.head);
  return ([[40, -108], [84, -96], [122, -92], [146, -66]] as const).map(([x, y]) => at(x, y));
}
function spike(brush: InkBrush, at: Point, turn: number, w: number, long: number, color: string, to: string): void {
  brush.at(at, turn + Math.PI / 2, () => { brush.fill(poly([[-w, 5], [-w * 0.5, -long * 0.5], [w * 0.2, -long], [w * 0.5, -long * 0.45], [w, 5]]), color, { to, axis: [0, -long, 0, 5], size: 0.45 }); });
}

/** It opens its jaws wide, and they snap shut when the blow lands. */
const biteOf = ({ action, phase }: HeroScene): number => (action !== 'attack' ? 0.16 : soft([[0, 0.16], [0.14, 0.2], [0.34, 1], [0.42, 1.05], [0.465, 0], [0.6, 0], [0.72, 0.4], [0.9, 0.16], [1, 0.16]], phase));
const HINGE: Point = [-10, -34];
const turned = (points: readonly Point[], turn: number): Point[] => { const at = placed(HINGE, turn); return points.map(([x, y]) => at(x - HINGE[0], y - HINGE[1])); };
function skull(c: HeroScene): void {
  const { brush, tribe, awake, pose: { angry }, time } = c;
  const cloth = clothOf(c);
  const k = biteOf(c);
  const [down, up] = [k * 0.42, -k * 0.3];
  if (k > 0.05) throat(c, [...turned([[-8, -40], [40, -34], [104, -38]], up), ...turned([[104, -16], [40, -16], [-6, -24]], down)], c.action === 'attack' ? k * 1.6 : 0, 6.4, 64, [0.72, 0.46, 0.22]);
  for (const at of turned([[34, -20], [62, -20], [90, -20], [114, -20]], down)) brush.at(at, down + Math.PI, () => { tooth(brush, 0, 0, 6, 19); });
  brush.fill(blob(turned([[-20, -36], [4, -26], [60, -20], [112, -22], [126, -14], [112, 0], [62, 6], [14, 6], [-16, -8]], down), 5.8), BONE, { to: OLD_BONE, axis: [0, -30, 0, 10], size: 0.7 });
  brush.at(HINGE, up, () => { brush.at([-HINGE[0], -HINGE[1]], 0, () => {
    for (const [x, long] of [[30, 17], [52, 23], [76, 18], [98, 26], [118, 18]] as const) tooth(brush, x, -36, 6.5, long);
    brush.fill(blob([[-34, -46], [-36, -74], [-20, -96], [2, -106], [22, -98], [34, -80], [62, -68], [94, -66], [112, -76], [130, -68], [134, -48], [118, -36], [88, -35], [60, -32], [26, -34], [-12, -32]], 5.8), BONE, {
      to: OLD_BONE, axis: [10, -100, 0, -28], shade: 0.32,
      inside: () => {
        // War paint like the teeth of a saw.
        brush.light(poly([[-42, -100], [-28, -74], [-14, -90], [0, -72], [14, -92], [22, -76], [30, -112]]), cloth.main);
        for (const x of [52, 72, 92]) brush.light(poly([[x - 4, -76], [x + 7, -58], [x, -52], [x + 6, -36], [x - 7, -52], [x + 1, -60]]), cloth.main);
      },
    });
    brush.fill(blob([[-14, -80], [4, -92], [30, -82], [40, -66], [26, -70], [6, -76]], 6), BONE, { to: OLD_BONE, size: 0.4 });
    light(c, [13, -66], 12, 0.7);
    brush.light(disc(121, -60, 5, 4.4), DARK);
    if (!awake || brush.outer) return;
    brush.crack([[30, -90], [44, -66], [60, -60], [74, -46], [96, -54]], 6, cloth.glow);
    tongue(brush, [0, -74], -2.6, 13, 44 + angry * 16, time, tribe);
  }); });
}

/** Where a spike or flame grows, which way it points, and how long it is. */
type Row = readonly (readonly [x: number, y: number, turn: number, long: number])[];
const COMB: Row = [[24, -92, -1.2, 0.7], [2, -102, -1.6, 0.95], [-22, -94, -2.05, 1.1], [-38, -70, -2.5, 1.05], [-42, -38, -2.95, 0.9]];
function head(c: HeroScene): void {
  const { brush, tribe, awake, time, coat: { fur, mid } } = c;
  const { main, dark } = clothOf(c);
  const lag = lagOf(c);
  for (const [x, y, turn, k] of COMB) tongue(brush, [x, y + 6], blownTurn(turn, 70, lag), awake ? 42 : 34, (awake ? 108 : 64) * k, time + k * 4, tribe);
  if (awake) lightAntlers(c);
  for (const [x, y, turn, k] of COMB) spike(brush, [x, y], turn, 15, 40 * k, awake ? dark : main, dark);
  brush.fill(blob([[-20, 22], [-44, -4], [-46, -46], [-28, -82], [4, -96], [34, -72], [38, -14], [22, 20]], 5.8), fur, { to: mid, axis: [0, -90, -20, 14] });
  if (!awake) floating(c);
  skull(c);
}
/** A heavy tail with spikes, and fire at its tip. */
function tail(c: HeroScene, w: number): void {
  const { brush, local, hip: [x], sway, tribe, awake, time, coat: { fur, mid } } = c;
  const { main, dark } = clothOf(c);
  const [dx, dy] = c.cape(1);
  const [second, third, fourth, tip]: [Point, Point, Point, Point] = [[x - 76, -26], [x - 128 + dx * 0.3, -20 + sway(0) * 0.5], [x - 176 + dx * 0.6, -36 + sway(1) + dy * 0.3], [x - 196 + dx * 0.8, -76 + sway(2) * 1.6 + dy * 0.5]];
  [second, third, fourth].forEach(([sx, sy], i) => {
    const turn = [-2, -1.9, -2.3][i] ?? 0;
    if (awake) tongue(brush, [sx, sy - 12], turn, 30, 62, time + (i + 1) * 0.3, tribe);
    spike(brush, [sx, sy - 15], turn + 0.2, 12, 30, main, dark);
  });
  tongue(brush, tip, -1.9, awake ? 34 : 24, awake ? 66 : 42, time, tribe);
  brush.fill(tube([local(-w * 0.6, -10), second, third, fourth, tip], [58, 50, 38, 25, 9]), fur, { to: mid, axis: [0, -90, 0, 0] });
}
function body(c: HeroScene, w: number, h: number): void {
  const { brush, tribe, awake, time } = c;
  const { main, dark } = clothOf(c);
  const [cx, cy] = c.cape(0.5);
  const back: Row = [[-w * 1.05, -h * 0.12, -3, 0.8], [-w * 1.26, -h * 0.44, -2.75, 1], [-w * 1.28, -h * 0.76, -2.4, 1.15]];
  for (const [x, y, turn, k] of back) tongue(brush, [x + 8, y], blownTurn(turn, 60, [cx * 0.4, cy * 0.4]), 40, (awake ? 104 : 62) * k, time + k * 3, tribe);
  for (const [x, y, turn, k] of back) spike(brush, [x, y], turn, 17, 44 * k, main, dark);
  trunk(c, w, h);
  // Plates across the belly.
  for (const q of [0.2, 0.38, 0.56]) brush.stroke([[w * 0.06, -h * q], [w * 0.6, -h * q + 5], [w * 1.1, -h * q - 2]], '#33182c', 4, 0.5);
}

function crocodile(c: HeroScene): void {
  const { brush, b, hip, lean, local, legs } = c;
  const [h, w] = [b.torso, b.hips * 0.72];
  blazingGround(c, false);
  tail(c, w);
  strongArm(c, c.far, true);
  leg(c, legs[1], true);
  leg(c, legs[0], false);
  brush.at(hip, lean, () => { body(c, w, h); });
  headed(c, neckOf(c), () => { head(c); });
  // A necklace of beads.
  ([[-16, 0.8], [4, 0.68], [26, 0.66], [46, 0.74]] as const).forEach(([x, high], i) => { brush.fill(disc(...local(x, -h * high), 10), i % 2 === 1 ? clothOf(c).light : BONE, { size: 0.3 }); });
  strongArm(c, c.near, false);
  blazingGround(c, true);
}

/** One picture of a movement. `count` is how many it has. */
export function drawCrocodile(g: G, awake: boolean, action: Action, phase: number, count: number): void {
  drawAnimal<WalkerJoints, HeroScene>(g, 'crocodile', heroLook('crocodile', awake, snout), jointsOf('crocodile', action, phase), count, { tribe: 1, awake, coat: COATS[awake ? 1 : 0] }, crocodile);
}
