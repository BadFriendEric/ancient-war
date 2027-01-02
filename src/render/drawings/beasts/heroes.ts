// What both champions of Inked Beasts share: limbs with golden rings, spirit fire in the light of their tribe, and the four
// elements that they carry. Once they have awakened, light shines through their skin. The blue tribe is soft, and the red one jagged.
import { between, blob, BONE, type Brush, CLOTHS, DARK, disc, OLD_BONE, type Point, poly, tube } from '../fine/brush';
import { TRIBE_CLOTH } from '../fine/lodges';
import type { Tribe } from '../drawFigure';
import { type InkBrush, LINES } from './inkBrush';
import { blaze, crystal, drawOrb, type Look, type Scene, shaded } from './kit';
import { ease, jointsOf, type Limb, TAU, type Walker, type WalkerJoints } from './motion';

export const GOLD = ['#fff6cf', '#ffc34a', '#e07a1c'] as const;
/** The line around spirit fire, for each tribe. */
export const FLAME_INK = ['#173a78', '#6b1424'] as const;
/** Fire, water, earth and air, as they streak through the air: [dark, light]. */
const STREAKS = [['#ff7a1f', '#ffe08a'], ['#2f86dc', '#a8f0ff'], ['#6fb83a', '#e2ff9a'], ['#9fe0d8', '#ffffff']] as const;
const AWAKE_SIZE = 1.07;

export interface Coat { fur: string; mid: string; belly: string; paw: string }
export interface HeroScene extends Scene, WalkerJoints {
  pose: WalkerJoints['pose'];
  tribe: Tribe;
  awake: boolean;
  coat: Coat;
}
export const clothOf = ({ tribe }: HeroScene) => TRIBE_CLOTH[tribe];
/** What a champion looks like around its body: light behind it, and a streak of each element behind its blow. */
export const heroLook = (animal: Walker, awake: boolean, edge: (joints: WalkerJoints) => readonly Point[]): Look<HeroScene> => ({
  size: awake ? AWAKE_SIZE : 1,
  behind: (c) => { if (awake) c.brush.halo(c.hip[0], c.hip[1] - 60, 230, 0.5, clothOf(c).halo); },
  front: (c) => { streaks(c, animal, edge, awake ? 21 : 16); },
});

/** Four streaks, one of each element, along the way of four points. */
function streaks({ brush, phase, action }: HeroScene, animal: Walker, edge: (joints: WalkerJoints) => readonly Point[], w: number): void {
  const from = 0.36;
  if (brush.outer || action !== 'attack' || phase < from || phase > 0.66) return;
  const power = Math.min(ease((phase - from) / 0.07), 1 - ease((phase - 0.52) / 0.14));
  if (power < 0.22) return;
  const N = 14;
  const edges = Array.from({ length: N }, (_, i) => edge(jointsOf(animal, 'attack', Math.max(from, phase - (i / (N - 1)) * 0.12))));
  STREAKS.forEach((colors, j) => {
    const way = edges.map((points) => points[j] as Point);
    colors.forEach((color, k) => { brush.light(tube(way, way.map((_, i) => Math.max(0.5, w * power * (k === 1 ? 0.45 : 1) * (1 - i / (N - 1)) ** 0.7))), color); });
  });
}

/** How far something on its head hangs behind. */
export function lagOf({ head, sway }: HeroScene, k = 1, i = 0): Point { const [x, y] = head(1); return [(x * 0.8 + sway(i) * 0.7) * k, (y * 0.7 + sway(i + 1) * 0.5) * k]; }
/** Everything inside belongs to the head, with its chin near 0,0. */
export function headed({ brush, lean, pose, b }: HeroScene, neck: Point, paint: () => void): void { brush.at(neck, lean * 0.45 + pose.head, paint, b.head); }

// ---------- Fire and elements ----------

function inkLine({ g }: Brush, path: Path2D, width: number, color: string): void { g.lineWidth = width; g.strokeStyle = color; g.stroke(path); }

/** One tongue of spirit fire that points away from the body. Yours is a soft flame, and the enemy's is torn. */
export function tongue(brush: InkBrush, at: Point, turn: number, w: number, h: number, time: number, tribe: Tribe): void {
  if (brush.outer) return;
  const [hot, warm, deep] = TRIBE_CLOTH[tribe].glow;
  const a = time * TAU;
  const high = h * (1 + 0.09 * Math.sin(a));
  const point = (q: number, side: number): Point => [side * w + Math.sin(a - q * 4) * w * 0.14 * q, -high * q];
  const torn = [[0, -0.46], [0.34, -0.62], [0.3, -0.32], [0.68, -0.4], [0.58, -0.1], [1, 0.1], [0.54, 0.22], [0.64, 0.46], [0.3, 0.36], [0.3, 0.62], [0, 0.46]] as const;
  const shape = (k: number) => tribe === 0
    ? tube([0, 0.2, 0.45, 0.72, 1].map((q) => point(q * k, 0)), [0.8, 1.08, 0.86, 0.44, 0].map((v) => Math.max(0.8, w * k * v)))
    : poly(torn.map(([q, side]) => point(q * k, side * k)));
  brush.at(at, turn + Math.PI / 2, () => {
    inkLine(brush, shape(1), 6.5, FLAME_INK[tribe]);
    brush.light(shape(1), deep);
    brush.light(shape(0.68), warm);
    brush.light(shape(0.36), hot);
  });
}
/** A turn of a flame that is blown by the lag of its root. */
export const blownTurn = (turn: number, far: number, [x, y]: Point): number => Math.atan2(Math.sin(turn) * far + y, Math.cos(turn) * far + x);

/** One element as a thing of its own, so that you know it by its shape as well: fire, water, earth or air. */
function element(brush: InkBrush, i: number, [x, y]: Point, r: number, time: number): void {
  if (i === 0) {
    brush.fill(disc(x, y, r * 0.8), '#b5341f', { size: 0.3 });
    blaze(brush, x, y + r * 0.9, r * 1.7, r * 3, time, -r * 0.4);
  } else if (i === 1) {
    brush.fill(disc(x, y, r * 1.1), '#163f86', { size: 0.3 });
    if (!brush.outer) brush.at([x, y], 0, () => { drawOrb(brush, r, time); });
  } else if (i === 2) {
    brush.halo(x, y, r * 2.4, 0.5, CLOTHS.earth.halo);
    for (const [turn, k] of [[-0.7, 0.75], [0.7, 0.75], [0, 1.15]] as const) crystal(brush, [x, y + r * 0.7], turn, r * 0.5, r * 2 * k);
  } else {
    brush.halo(x, y, r * 2.4, 0.6, CLOTHS.air.halo);
    const arm = (k: number, j: number) => { const a = time * TAU + (j / 3) * TAU; return tube([0, 0.5, 1, 1.5].map((q): Point => [x + Math.cos(a + q) * r * (0.1 + q * 0.95), y + Math.sin(a + q) * r * (0.1 + q * 0.95)]), [0.7, 0.9, 0.7, 0.05].map((v) => Math.max(0.5, v * r * k))); };
    for (const j of [0, 1, 2]) brush.fill(arm(1, j), '#8fd8d0', { size: 0.3 });
    for (const j of [0, 1, 2]) brush.light(arm(0.5, j), '#ffffff');
  }
}
/** Before it awakens, the elements float above its head. */
export function floating(c: HeroScene): void {
  const [lx, ly] = lagOf(c, 1.3);
  for (let i = 0; i < 4; i++) {
    const a = -2.62 + i * 0.72;
    const r = 146 + 5 * Math.sin((c.time + i * 0.25) * TAU) + c.pose.angry * 10;
    element(c.brush, i, [12 + Math.cos(a) * r + lx, -52 + Math.sin(a) * r * 0.94 + ly], 17, c.time + i * 0.25);
  }
}
type Beam = readonly [Point, Point, Point] | readonly [Point, Point, Point, Point];
const BEAMS: readonly (readonly [element: number, beam: Beam])[] = [
  [1, [[-10, -96], [-40, -124], [-58, -158], [-44, -190]]],
  [0, [[-46, -134], [-78, -140], [-98, -164]]],
  [2, [[38, -98], [66, -122], [86, -152], [76, -186]]],
  [3, [[74, -132], [104, -134], [124, -156]]],
];
/** Once it has awakened, antlers of pure light carry them. Those of the enemy have corners. */
export function lightAntlers(c: HeroScene): void {
  const { brush, tribe } = c;
  const { glow: [hot, warm], halo } = clothOf(c);
  const [lx, ly] = lagOf(c, 0.7);
  const lines = BEAMS.map(([, beam]) => beam.map(([x, high], i): Point => [x + (lx * i) / 3 + (tribe === 1 && i % 2 === 1 ? 10 * Math.sign(x) : 0), -90 + (high + 90) * 0.78 + (ly * i) / 3]));
  for (const line of lines) { const [x, y] = line[2] as Point; brush.halo(x, y, 62, 0.5, halo); }
  const beam = (line: readonly Point[], k: number) => tube(line, [27, 24, 19, 11].map((w) => w * k));
  for (const line of lines) {
    inkLine(brush, beam(line, 1), brush.outer ? LINES.outer : LINES.ember, FLAME_INK[tribe]);
    brush.light(beam(line, 1), warm);
  }
  for (const line of lines) brush.light(beam(line, 0.66), hot);
  BEAMS.forEach(([kind], i) => { const [x, y] = lines[i]?.at(-1) as Point; element(brush, kind, [x, y - 6], 21 + c.pose.angry * 5, c.time + i * 0.25); });
}
/** Low fire on the ground around the feet of someone who has awakened. */
export function blazingGround({ brush, time, tribe, legs, awake }: HeroScene, isNear: boolean): void {
  if (!awake) return;
  const places = isNear ? [[0, -24, 0.3], [1, 26, 0.7]] as const : [[0, 4, 0], [1, -6, 0.5]] as const;
  for (const [i, x, k] of places) tongue(brush, [legs[i].end[0] + x, 6], -Math.PI / 2 - 0.3, 17, isNear ? 24 : 44, time + k, tribe);
}

// ---------- Head ----------

/** Claws and teeth. */
export function tooth(brush: InkBrush, x: number, y: number, w: number, long: number, lean = 0): void {
  brush.fill(blob([[x - w, y], [x + w, y], [x + w * 0.5 + lean * 0.6, y + long * 0.6], [x + lean, y + long], [x - w * 0.7 + lean * 0.5, y + long * 0.6]], 5.5), BONE, { size: 0.35 });
}
/** The light of the tribe in an eye. It squints when it roars. */
export function light(c: HeroScene, [x, y]: Point, r: number, turn: number): void {
  const { brush, tribe, pose: { angry } } = c;
  const { glow: [hot, warm, deep], halo } = clothOf(c);
  brush.light(disc(x + 1, y - 1, r * 1.5, r * 1.42), '#cfa474');
  brush.light(disc(x, y, r * 1.24, r * 1.18), DARK);
  brush.halo(x, y, r * 3, 0.75, halo);
  brush.at([x, y], turn * (0.5 + angry), () => {
    const t = r * (1.05 - angry * 0.3);
    if (tribe === 1) {
      const shape = (k: number) => poly([[-r * k, -t * 0.75 * k], [r * 1.1 * k, t * 0.1 * k], [r * 0.4 * k, t * 0.95 * k], [-r * 0.8 * k, t * 0.5 * k]]);
      brush.light(shape(1), deep);
      brush.light(shape(0.72), warm);
      brush.light(shape(0.36), hot);
      return;
    }
    brush.light(disc(0, 0, r, t), deep);
    brush.light(disc(0, 0, r * 0.76, t * 0.76), warm);
    brush.light(disc(r * 0.1, -t * 0.1, r * 0.42, t * 0.42), hot);
  });
}
/** What you see between the jaws. `tension` is how round it is, and `sizes` how large the light inside is. */
export function throat(c: HeroScene, points: readonly Point[], power: number, tension: number, far: number, sizes: readonly [number, number, number]): void {
  const { brush } = c;
  const { glow, halo } = clothOf(c);
  brush.fill(blob(points, tension), DARK, { shade: 0 });
  if (power < 0.05 || brush.outer) return;
  const middle = (i: 0 | 1) => points.reduce((sum, point) => sum + point[i] / points.length, 0);
  const [x, y] = [middle(0), middle(1)];
  const small = (k: number) => blob(points.map(([px, py]): Point => [x + (px - x) * k, y + (py - y) * k]), tension);
  brush.faint(Math.min(1, power), () => {
    brush.halo(x, y, far, 0.8, halo);
    brush.light(small(sizes[0]), glow[2]);
    brush.light(small(sizes[1]), glow[1]);
    brush.light(small(sizes[2]), glow[0]);
  });
}

// ---------- Body and limbs ----------

/** War paint of your tribe: a soft arc. */
export const arc = (brush: Brush, line: readonly Point[], w: number, color: string): void => { brush.light(tube(line, line.map((_, i) => (i === 0 || i === line.length - 1 ? w * 0.4 : w))), color); };

/** Broad shoulders with a light chest, and a belt with the mark of the tribe. */
export function trunk(c: HeroScene, w: number, h: number): void {
  const { brush, tribe, coat: { fur, mid, belly }, awake } = c;
  const cloth = clothOf(c);
  brush.fill(blob([[-w * 0.9, 14], [-w * 1.1, -h * 0.3], [-w * 1.5, -h * 0.84], [0, -h * 1.08], [w * 1.5, -h * 0.84], [w * 1.16, -h * 0.34], [w * 0.95, 12], [0, 20]], 5.8), fur, {
    to: mid, axis: [0, -h, 0, 14], size: 1.2,
    inside: () => {
      brush.light(blob([[2, 24], [-6, -h * 0.4], [0, -h], [w * 1.6, -h * 0.84], [w * 1.5, 0]], 5.8), belly);
      if (awake) return;
      // Stripes of its tribe over the flank.
      for (const y of [-h * 0.52, -h * 0.32]) {
        if (tribe === 0) arc(brush, [[-w * 1.5, y - 6], [-w * 0.9, y], [-w * 0.4, y - 2]], 8, cloth.main);
        else brush.light(poly([[-w * 1.6, y - 9], [-w * 0.4, y - 2], [-w * 1.5, y + 6]]), cloth.main);
      }
    },
  });
  const s = c.sway(1);
  brush.fill(tribe === 0 ? blob([[-16, 4], [26, 4], [24 + s, 34], [5 + s, 44], [-14 + s, 34]], 6) : poly([[-18, 2], [26, 2], [28 + s, 46], [14 + s, 32], [5 + s, 52], [-5 + s, 32], [-18 + s, 44]]), cloth.main, { to: cloth.dark, axis: [0, 0, 0, 50], size: 0.6 });
  brush.fill(tube([[-w, 1], [0, 10], [w * 1.02, 0]], [17, 17, 17]), GOLD[1], { to: GOLD[2], size: 0.5 });
  brush.fill(disc(6, 9, 13), cloth.light, { size: 0.4 });
  brush.light(disc(6, 9, 7), cloth.deep);
  if (!awake || brush.outer) return;
  brush.crack([[-w, -h * 0.66], [-w * 0.66, -h * 0.5], [-w * 0.84, -h * 0.34], [-w * 0.5, -h * 0.16]], 8, cloth.glow);
  brush.crack([[w * 0.2, -h * 0.5], [w * 0.5, -h * 0.34], [w * 0.28, -h * 0.18]], 8, cloth.glow);
  // A heart of light.
  brush.halo(w * 0.5, -h * 0.44, 44, 0.8, cloth.halo);
}
export function leg({ brush, b, coat: { mid, paw }, tribe }: HeroScene, { from, joint, end: [x, y] }: Limb, isFar: boolean): void {
  const [w, f] = [b.limb, b.foot];
  const hock: Point = [x - f * 0.5, y - f * 1.05];
  brush.fill(tube([joint, hock], [w * 1.35, w * 1.05]), shaded(isFar, mid), { size: 0.5 });
  brush.fill(tube([from, between(from, joint, 0.5), joint], [w * 2.3, w * 2.1, w * 1.4]), shaded(isFar, mid), { size: 0.7 });
  brush.fill(tube([hock, [x - f * 0.05, y - 2]], [w * 1.1, w * 1.1]), shaded(isFar, paw), { size: 0.4 });
  brush.fill(blob([[x - f * 0.45, y + f * 0.35], [x - f * 0.45, y - f * 0.3], [x + f * 0.2, y - f * 0.48], [x + f * 0.8, y - f * 0.1], [x + f * 0.82, y + f * 0.35]]), shaded(isFar, paw), { size: 0.5 });
  for (const k of [0.25, 0.6]) tooth(brush, x + f * k, y + f * 0.05, 4, f * 0.4 * (tribe === 1 ? 1.15 : 1), 4);
  brush.fill(tube([[hock[0] - 2, hock[1] + 1], [hock[0] + 7, hock[1] + 4]], [w * 1.5, w * 1.5]), GOLD[1], { to: GOLD[2], size: 0.4 });
}
/** Plates of bone on the shoulder. Once it has awakened, they burn. */
function shoulder(c: HeroScene, [x, y]: Point, isFar: boolean): void {
  const { brush, tribe, awake, b, time } = c;
  const r = b.limb * 1.34;
  if (awake) for (const [turn, k] of [[-2.5, 0.8], [-1.9, 1]] as const) tongue(brush, [x + Math.cos(turn) * r * 0.5, y - r * 0.3], turn - 0.15, r * 0.8, r * 2 * k, time + k, tribe);
  for (const [dy, k] of [[r * 0.72, 1], [r * 0.3, 1.1], [-r * 0.16, 1.06]] as const) {
    const at = y + dy;
    const plate = tribe === 0
      ? blob([[x - r * 1.06 * k, at + r * 0.1], [x - r * 0.8 * k, at - r * 0.5], [x, at - r * 0.8], [x + r * 0.8 * k, at - r * 0.5], [x + r * 1.06 * k, at + r * 0.1], [x + r * 0.5, at + r * 0.44], [x, at + r * 0.52], [x - r * 0.5, at + r * 0.44]], 6)
      : poly([[x - r * 1.25 * k, at + r * 0.34], [x - r * 0.95 * k, at - r * 0.4], [x - r * 1.1 * k, at - r * 1.2], [x - r * 0.2, at - r * 0.84], [x + r * 0.5, at - r * 0.9], [x + r * k, at + r * 0.34], [x, at + r * 0.5]]);
    brush.fill(plate, shaded(isFar, BONE), { to: shaded(isFar, OLD_BONE), axis: [x, y - r, x, y + r], size: 0.6 });
  }
  brush.light(tribe === 0 ? disc(x, y - r * 0.36, r * 0.2) : poly([[x - r * 0.3, y - r * 0.5], [x + r * 0.34, y - r * 0.34], [x - r * 0.04, y + r * 0.1]]), clothOf(c).main);
}
function arm(c: HeroScene, { from, joint, end }: Limb, isFar: boolean): void {
  const { brush, b, coat: { fur, mid, paw }, tribe } = c;
  const w = b.limb;
  const r = b.hand * 1.05;
  const turn = Math.atan2(end[1] - joint[1], end[0] - joint[0]);
  brush.fill(tube([from, between(from, joint, 0.55), joint, end], [w * 2, w * 1.85, w * 1.5, w * 1.2]), shaded(isFar, fur), { to: shaded(isFar, mid), size: 0.9 });
  brush.fill(tube([between(joint, end, 0.56), between(joint, end, 0.76)], [w * 1.7, w * 1.6]), GOLD[1], { to: GOLD[2], size: 0.5 });
  brush.light(tube([between(joint, end, 0.63), between(joint, end, 0.69)], [w * 1.2, w * 1.2]), clothOf(c).main);
  brush.at(end, turn - Math.PI / 2, () => {
    for (const x of [-0.75, -0.25, 0.25, 0.75]) tooth(brush, r * x, r * 0.5, 4.4, r * (tribe === 1 ? 1.35 : 1.1));
    brush.fill(blob([[-r, -r * 0.4], [-r * 0.4, -r * 0.95], [r * 0.4, -r * 0.95], [r, -r * 0.4], [r, r * 0.55], [r * 0.4, r * 0.98], [-r * 0.4, r * 0.98], [-r, r * 0.55]], 6), shaded(isFar, paw), { size: 0.7 });
  });
}
/** An arm with its shoulder. Once it has awakened, fire streams from it. */
export function strongArm(c: HeroScene, limb: Limb, isFar: boolean): void {
  const { brush, awake, tribe, time } = c;
  const { from, joint, end } = limb;
  if (awake) {
    const turn = Math.atan2(joint[1] - end[1], joint[0] - end[0]);
    for (const k of [0.25, 0.6]) tongue(brush, between(end, joint, k), turn - 0.5, 20, 46, time + k, tribe);
  }
  arm(c, limb, isFar);
  if (awake && !brush.outer) { const [x, y] = between(joint, end, 0.5); brush.crack([between(joint, end, 0.1), [x + 5, y], between(joint, end, 0.7)], 6, clothOf(c).glow); }
  shoulder(c, from, isFar);
}
