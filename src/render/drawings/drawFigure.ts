// The characters: lean hunters under the hides of invented beasts. A unit's colours are shared out
// like its recipe, and the bone on its head shows what it is good at.
// Feet stand at 0,0 and everyone faces right. An ordinary unit is about 200 units tall.
import type { ElementType } from '../../sim';
import { blob, clamp, type Color, disc, type Limb, mix, Pen, type Point, poly, reach, tube } from './draw';
import { type Figure, GATHERING, type Pose } from './poses';

export type Glow = readonly [hot: string, warm: string, deep: string];

export interface Palette {
  main: string;
  soft: string;
  deep: string;
  glow: Glow;
}

export const PALETTES: Record<ElementType, Palette> = {
  fire: { main: '#e4482a', soft: '#ff9b35', deep: '#7c1f22', glow: ['#fff0b0', '#ffb02c', '#ff5410'] },
  water: { main: '#2f86dc', soft: '#7bdcf5', deep: '#1b3f86', glow: ['#e8feff', '#62d4ff', '#1f7ff0'] },
  earth: { main: '#719f3c', soft: '#bbdb62', deep: '#3a5230', glow: ['#f4ffc8', '#b4e84e', '#5f9c2c'] },
  air: { main: '#bfe9de', soft: '#f6fffa', deep: '#67a5a5', glow: ['#ffffff', '#d6fff5', '#86dccd'] },
};
export const FOUR = ['fire', 'air', 'earth', 'water'] as const;
export const GOLD: Glow = ['#ffffff', '#fff0b8', '#ffa928'];

/** The light of each tribe, in the eyes and throat of its champion: yours is blue, the enemy's red. */
export const TRIBES: readonly [Glow, Glow] = [['#f1fbff', '#7fd2ff', '#2b7fe0'], ['#fff1df', '#ff7a55', '#df2a2c']];
export type Tribe = 0 | 1;
/** The hide of the champion's beast. Dark, so that its bone and light stand out. */
const BEAST = { main: '#452650', soft: '#6d4376', deep: '#2a1838' };

export const WOOD = '#8f5a34';
export const BONE = '#f7ead0';
export const HIDE = '#9a6240';
export const ROCK = '#8d8c78';
const LEGS = '#4a3a4c';
const NIGHT = '#201028';
export const HOLLOW = '#0b0713';

export interface Build {
  /** The larger share of the recipe, then the smaller one. */
  main: ElementType;
  second: ElementType;
  eyes: Glow;
  leg: number;
  torso: number;
  shoulders: number;
  hips: number;
  limb: number;
  arm: number;
  hand: number;
  foot: number;
  scale: number;
}

const LEAN = { torso: 54, shoulders: 46, hips: 24, limb: 12, arm: 64, hand: 9, foot: 16, scale: 1 };
export const BUILDS: Record<Figure, Build> = {
  // Ember Dancer: 75 Fire, 25 Earth
  melee: { ...LEAN, main: 'fire', second: 'earth', eyes: PALETTES.fire.glow, leg: 66 },
  // Wind Slinger: 100 Air, 50 Fire
  ranged: { ...LEAN, main: 'air', second: 'fire', eyes: PALETTES.fire.glow, leg: 74, torso: 50, shoulders: 40, hips: 21, limb: 10, hand: 8 },
  // Stone Bearer: 125 Earth, 75 Water
  armored: { main: 'earth', second: 'water', eyes: PALETTES.water.glow, leg: 46, torso: 74, shoulders: 104, hips: 60, limb: 24, arm: 84, hand: 20, foot: 24, scale: 1 },
  // Tide Spear: 60 Water, 40 Air
  antiArmor: { ...LEAN, main: 'water', second: 'air', eyes: PALETTES.water.glow, leg: 70 },
  // All four
  champion: { main: 'fire', second: 'air', eyes: GOLD, leg: 78, torso: 64, shoulders: 64, hips: 32, limb: 15, arm: 74, hand: 11, foot: 18, scale: 1.06 },
  // Its element depends on where it works.
  gatherer: { main: 'fire', second: 'fire', eyes: GOLD, leg: 44, torso: 46, shoulders: 38, hips: 30, limb: 13, arm: 48, hand: 10, foot: 16, scale: 0.86 },
};

/** How far one repeat of the walk carries a unit, so that its feet do not slide. */
export function strideOf(type: Figure): number {
  const { leg, scale } = BUILDS[type];
  return leg * scale * 0.72 * 0.62 * 4;
}

interface Context {
  pen: Pen;
  type: Figure;
  b: Build;
  main: Palette;
  second: Palette;
  pose: Pose;
  /** Only matters for champions. */
  tribe: Tribe;
  chest: Point;
  near: Limb;
  far: Limb;
  /** Cloth and feathers, by how far along they are. Repeats every second. */
  sway: (k: number) => number;
}

export function drawFigure(g: CanvasRenderingContext2D, type: Figure, pose: Pose, element?: ElementType, tribe: Tribe = 0): void {
  const pen = new Pen(g);
  const b = element === undefined ? BUILDS[type] : { ...BUILDS[type], main: element, second: element, eyes: PALETTES[element].glow };
  const { lean } = pose;
  const hip: Point = [pose.x * b.leg * 0.9, -b.leg * pose.crouch - b.foot * 0.35];
  const local = (x: number, y: number): Point => [hip[0] + x * Math.cos(lean) - y * Math.sin(lean), hip[1] + x * Math.sin(lean) + y * Math.cos(lean)];
  const chest = local(0, -b.torso * 0.84);
  const arm = (side: number, [x, y]: Point, bend: number) =>
    reach(local(side * b.shoulders * 0.42, -b.torso * 0.84), [chest[0] + x * b.arm, chest[1] + y * b.arm], b.arm * 0.5, bend);
  const leg = (side: number, foot: number, lift: number) =>
    reach(local(side * b.hips * 0.26, -2), [hip[0] * 0.55 + foot * b.leg * 0.72, lift * b.leg - b.foot * 0.35], b.leg * 0.52, -1);
  const raised = pose.far[1] < -0.5;
  const c: Context = {
    pen,
    type,
    b,
    main: type === 'champion' ? { ...BEAST, glow: TRIBES[tribe] } : PALETTES[b.main],
    second: type === 'champion' ? { ...PALETTES.air, soft: TRIBES[tribe][1], glow: TRIBES[tribe] } : PALETTES[b.second],
    pose,
    tribe,
    chest,
    near: arm(-1, pose.near, pose.near[1] < -0.3 ? -1 : 1),
    far: arm(1, pose.far, raised === (type === 'armored') ? 1 : -1),
    sway: (k) => Math.sin(pose.time * Math.PI * 2 + k) * 4,
  };

  pen.at([0, 0], 0, () => {
    if (pose.action === 'attack' && type !== 'gatherer') smear(c);
    pen.at(hip, lean, () => {
      behind(c);
    });
    weapon(c, 'far');
    if (type !== 'armored') drawArm(c, c.far, true);
    drawLeg(c, leg(1, pose.feet[1], pose.lift[1]), true);
    drawLeg(c, leg(-1, pose.feet[0], pose.lift[0]), false);
    pen.at(hip, lean, () => {
      torso(c);
    });
    pen.at(local(b.shoulders * 0.05, -b.torso * 0.95), lean * 0.45 + pose.head, () => {
      if (type === 'champion') beastHead(c);
      else head(c);
    }, type === 'gatherer' ? 1.45 : 1.26);
    weapon(c, 'near');
    if (type === 'armored') drawArm(c, c.far, true);
    drawArm(c, c.near, false);
    if (type === 'gatherer' && pose.action === 'attack') harvest(c, local(-b.shoulders * 0.6, -b.torso * 1.1));
    if (type === 'antiArmor') pen.fill(disc(...c.far.end, b.hand * 0.95), c.main.deep);
  }, b.scale);
}

// ---------- Body ----------

/** What a gatherer digs up: it sprays from the ground, and flies into the basket. */
function harvest({ pen, main, near, pose }: Context, basket: Point): void {
  const { dig, fling, caught } = GATHERING;
  const spray = (pose.phase - dig + 0.02) / 0.24;
  if (spray > 0 && spray < 1) {
    for (let i = 0; i < 6; i++) {
      const [out, up] = [(i - 2) * 13, 34 + ((i * 17) % 23)];
      pen.fill(disc(78 + out * spray, -4 - up * 4 * spray * (1 - spray), 6.5 * (1 - spray * 0.7)), main.glow[i % 2 === 0 ? 1 : 0], { glow: true });
    }
  }
  const fly = (pose.phase - fling) / (caught - fling);
  if (fly < 0 || fly > 1) return;
  // From the tip of the scoop, in a small arc.
  const [x, y] = near.end;
  const tip: Point = [x + Math.cos(pose.nearTurn) * 58, y + Math.sin(pose.nearTurn) * 58];
  pen.fill(disc(tip[0] + (basket[0] - tip[0]) * fly, tip[1] + (basket[1] - tip[1]) * fly - Math.sin(fly * Math.PI) * 26, 13 - fly * 3), main.glow[1], { glow: true });
}

/** How far the chest of a gatherer is from where it is at rest, and how far it leans, for what it wears there. */
export function chestMove({ x, lean, crouch }: Pose): { x: number; y: number; turn: number } {
  const { leg, torso, scale } = BUILDS.gatherer;
  const [up, rest] = [torso * 0.84, { lean: 0.12, crouch: 0.93 }];
  return {
    x: (x * leg * 0.9 + (Math.sin(lean) - Math.sin(rest.lean)) * up) * scale,
    y: (-(crouch - rest.crouch) * leg - (Math.cos(lean) - Math.cos(rest.lean)) * up) * scale,
    turn: lean - rest.lean,
  };
}

function drawLeg({ pen, b, type, main, second }: Context, { from, joint, end }: Limb, isFar: boolean): void {
  const dark = (color: Color) => (isFar ? mix(color, NIGHT, 0.28) : color);
  const { foot, limb } = b;
  pen.fill(tube([from, joint, end], [limb * 1.35, limb * 1.1, limb * 0.85]), dark(LEGS));
  const [x, y] = end;
  pen.fill(blob([[x - foot * 0.5, y + foot * 0.35], [x - foot * 0.52, y - foot * 0.35], [x + foot * 0.1, y - foot * 0.42], [x + foot * 0.85, y], [x + foot * 0.85, y + foot * 0.35]]), dark(type === 'armored' ? ROCK : HIDE));
  const shin: Point = [(joint[0] + end[0] * 2) / 3, (joint[1] + end[1] * 2) / 3];
  pen.stroke([[shin[0] - limb * 0.42, shin[1] - 3], [shin[0] + limb * 0.42, shin[1] - 1]], isFar ? main.main : second.soft, 5);
}

function drawArm({ pen, b, type, main, second }: Context, { from, joint, end }: Limb, isFar: boolean): void {
  const color = isFar ? mix(main.deep, NIGHT, 0.25) : main.deep;
  const { limb } = b;
  pen.fill(tube([from, joint, end], [limb * 1.2, limb * 1.05, limb * 0.8]), color);
  if (type === 'armored') {
    rockFist(b.hand, pen, second.glow[1], end, joint);
    if (!isFar) boulder(pen, [from[0] - 2, from[1] - 4], b.shoulders * 0.3, main.main, second.glow[1]);
    return;
  }
  const at = (k: number): Point => [joint[0] + (end[0] - joint[0]) * k, joint[1] + (end[1] - joint[1]) * k];
  pen.fill(tube([at(0.3), at(0.55), at(0.82)], [limb * 1.15, limb * 1.2, limb * 1.05]), isFar ? main.deep : type === 'champion' ? BONE : main.main);
  pen.fill(disc(...end, b.hand), color);
}

function rockFist(r: number, pen: Pen, water: string, end: Point, joint: Point): void {
  pen.at(end, Math.atan2(end[1] - joint[1], end[0] - joint[0]), () => {
    pen.fill(poly([[-r * 1.15, -r * 0.7], [-r * 0.4, -r * 1.1], [r * 0.7, -r * 0.95], [r * 1.2, -r * 0.15], [r * 0.95, r * 0.8], [-r * 0.1, r * 1.1], [-r * 1.05, r * 0.7]]), ROCK);
    // Water runs through the cracks.
    pen.stroke([[-r * 0.7, r * 0.25], [-r * 0.05, -r * 0.1], [r * 0.25, r * 0.4], [r * 0.85, r * 0.05]], water, r * 0.3);
  });
}

function boulder(pen: Pen, [x, y]: Point, r: number, moss: string, water: string): void {
  pen.fill(poly([[x - r, y + r * 0.45], [x - r * 0.9, y - r * 0.55], [x - r * 0.15, y - r], [x + r * 0.75, y - r * 0.65], [x + r, y + r * 0.3], [x + r * 0.2, y + r * 0.85]]), ROCK);
  pen.fill(blob([[x - r * 0.95, y - r * 0.4], [x - r * 0.45, y - r * 1.05], [x + r * 0.4, y - r], [x + r * 0.9, y - r * 0.4], [x + r * 0.35, y - r * 0.45], [x, y - r * 0.15], [x - r * 0.45, y - r * 0.4]]), moss);
  pen.stroke([[x - r * 0.5, y + r * 0.35], [x - r * 0.05, y + r * 0.1], [x + r * 0.3, y + r * 0.5]], water, r * 0.2);
}

/** Cloaks and scarves, behind the body. Origin at the hips. */
function behind({ pen, b, type, main, second, sway }: Context): void {
  const top = -b.torso;
  if (type === 'ranged') {
    // Long scarves that always find a wind.
    ([[main.soft, 0, 0], [second.main, 1.4, 12], [main.main, 2.6, 22]] as const).forEach(([color, k, drop]) => {
      pen.fill(tube([[-4, top + 6], [-34, top + 2 + drop + sway(k)], [-66, top + 14 + drop - sway(k + 1)], [-98 + drop, top + 4 + drop * 1.4 + sway(k + 2) * 1.6]], [10, 13, 11, 3]), color);
    });
  } else if (type === 'champion') {
    // A cape in four strips, one for each element.
    FOUR.forEach((name, i) => {
      const x = b.shoulders * (-0.42 + i * 0.2);
      pen.fill(tube([[x * 0.6, top + 8], [x - 22 + sway(i), top * 0.35], [x - 34 + i * 3 + sway(i + 1), b.leg * 0.35], [x - 48 + i * 6 + sway(i + 2) * 1.8, b.leg * 0.72 + (i % 2) * 8]], [15, 20, 21, 5]), PALETTES[name].main);
    });
  } else if (type === 'armored') {
    // It carries a whole hillside.
    const w = b.shoulders * 0.62;
    pen.fill(poly([[-w, 4], [-w * 1.18, top * 0.7], [-w * 0.75, top * 1.34], [-w * 0.1, top * 1.5], [w * 0.5, top * 1.2], [w * 0.5, 0]]), mix(ROCK, '#3c3a38', 0.35));
    pen.fill(blob([[-w * 1.12, top * 0.78], [-w * 0.78, top * 1.38], [-w * 0.1, top * 1.55], [w * 0.5, top * 1.22], [w * 0.05, top * 1.2], [-w * 0.4, top * 1.12], [-w * 0.75, top * 0.8]]), main.main);
  } else if (type === 'gatherer') {
    // A basket full of what it gathers.
    pen.fill(blob([[-b.shoulders * 0.95, top * 0.95], [-b.shoulders * 0.35, top * 1.02], [-b.shoulders * 0.25, -2], [-b.shoulders * 0.78, 2]], 7), '#b98a4e');
    for (const [x, y] of [[-0.82, 1.02], [-0.6, 1.14], [-0.4, 1.05]] as const) pen.fill(disc(b.shoulders * x, top * y, 9), main.glow[1], { glow: true });
  } else if (type === 'antiArmor') {
    ([[main.main, 0, 0], [second.main, 1.5, 1]] as const).forEach(([color, k, i]) => {
      pen.fill(tube([[-8, top + 6], [-24 + sway(k), top * 0.5], [-28 - i * 9 + sway(k + 1), 14 - i * 12]], [15, 17, 4]), color);
    });
  } else {
    pen.fill(tube([[-6, top + 4], [-26 + sway(0), top * 0.45], [-40 + sway(1), 10]], [20, 22, 4]), main.main);
  }
}

/** Origin at the hips, so everything leans together. */
function torso({ pen, b, type, main, second, sway, pose }: Context): void {
  const { torso: h, shoulders: sw, hips: hw } = b;
  pen.fill(blob([[-hw * 0.5, 2], [-hw * 0.5, -h * 0.32], [-sw * 0.5, -h * 0.8], [-sw * 0.26, -h * 1.02], [sw * 0.26, -h * 1.02], [sw * 0.5, -h * 0.8], [hw * 0.5, -h * 0.32], [hw * 0.5, 2]], 7), main.deep);
  if (type === 'armored') {
    // Slabs roped across a broad chest.
    pen.fill(poly([[-sw * 0.36, -h * 0.9], [sw * 0.02, -h * 0.96], [sw * 0.06, -h * 0.5], [-sw * 0.3, -h * 0.44]]), ROCK);
    pen.fill(poly([[sw * 0.09, -h * 0.95], [sw * 0.42, -h * 0.86], [sw * 0.36, -h * 0.46], [sw * 0.12, -h * 0.5]]), mix(ROCK, '#ffffff', 0.14));
  }

  // The skirt: five strips, about shared out like the recipe.
  const long = b.leg * 0.6;
  const walking = pose.action === 'walk' ? 5 : 0;
  for (const i of [0, 4, 1, 3, 2]) {
    const x = hw * (-0.46 + i * 0.23);
    const w = hw * 0.31;
    const swing = sway(i * 0.9) * 0.6 + Math.sin(pose.phase * Math.PI * 2 + i) * walking - pose.lean * 14;
    const down = long * (i === 2 ? 1.12 : 0.9);
    const element = type === 'champion' ? PALETTES[FOUR[(i % 4) as 0 | 1 | 2 | 3]] : i % 2 === 0 ? main : second;
    pen.fill(poly([[x - w * 0.42, -3], [x + w * 0.42, -3], [x + w * 0.52 + swing, down * 0.72], [x + swing * 1.2, down], [x - w * 0.52 + swing, down * 0.72]]), element.main);
  }
  pen.fill(tube([[-hw * 0.52, -4], [0, -1], [hw * 0.52, -4]], [9, 10, 9]), HIDE);
  pen.fill(disc(hw * 0.12, -3, type === 'armored' ? 10 : 7), type === 'champion' ? '#f2c14a' : second.soft, { bright: true });
  if (type === 'armored') return;
  // The mantle, with a ragged edge.
  const spread = sw * 0.72;
  const tuft = (k: number) => sway(k) * 0.5;
  pen.fill(poly([[-spread, -h * 0.5 + tuft(0)], [-spread * 0.98, -h * 0.86], [-sw * 0.3, -h * 1.12], [sw * 0.3, -h * 1.12], [spread * 0.9, -h * 0.86], [spread * 0.86, -h * 0.56 + tuft(1)], [spread * 0.5, -h * 0.68], [spread * 0.3, -h * 0.42 + tuft(2)], [0, -h * 0.62], [-spread * 0.3, -h * 0.34 + tuft(3)], [-spread * 0.55, -h * 0.62]]), main.main);
  pen.stroke([[-spread * 0.75, -h * 0.74], [-spread * 0.3, -h * 0.66], [spread * 0.1, -h * 0.78], [spread * 0.5, -h * 0.74]], second.glow[1], 4);
}

// ---------- Weapons ----------

function weapon(c: Context, which: 'near' | 'far'): void {
  const { pen, b, type, main, second, pose, near, far, sway } = c;
  const { end } = which === 'near' ? near : far;
  const [x, y] = end;
  const turn = which === 'near' ? pose.nearTurn : pose.farTurn;
  if (type === 'melee') {
    pen.at(end, turn, () => {
      pen.fill(tube([[-12, 0], [18, 0], [44, 0]], [7, 8, 15]), WOOD);
      pen.fill(tube([[16, 0], [22, 0], [27, 0]], [12, 13, 13]), second.main);
    });
    const lean = pose.action === 'attack' ? -Math.cos(turn) * 24 : -10;
    pen.flame([x + Math.cos(turn) * 44, y + Math.sin(turn) * 44 + 11], 38, 58, pose.time + (which === 'near' ? 0 : 0.4), main.glow, lean);
  } else if (type === 'ranged' && which === 'near') {
    // Two blades of air and one of fire. It is out flying just after the throw.
    if (pose.action === 'attack' && pose.phase > 0.45 && pose.phase < 0.86) return;
    const r = 36;
    [main.glow[1], second.glow[1], main.glow[1]].forEach((color, i) => {
      // A third of a turn looks the same apart from the fire, so whole turns repeat cleanly.
      pen.at([x - 3, y - 6], (pose.time + i / 3) * Math.PI * 2, () => {
        pen.fill(blob([[4, -5], [r * 0.7, -r * 0.62], [r * 1.2, 0], [r * 1.1, r * 0.55], [r * 0.72, -r * 0.08]]), color, { glow: true });
      });
    });
    pen.fill(disc(x - 3, y - 6, 7), WOOD);
  } else if (type === 'antiArmor' && which === 'near') {
    pen.at(end, Math.atan2(far.end[1] - y, far.end[0] - x), () => {
      const tip = b.arm * 1.75;
      pen.fill(tube([[-52, 0], [20, 0], [tip, 0]], [7, 7.5, 7]), WOOD);
      // Ribbons of air, then a blade of rushing water.
      [0, 1].forEach((k) => {
        pen.fill(tube([[tip - 8, 0], [tip - 26, 10 + sway(k)], [tip - 46, 14 + k * 9 + sway(k + 1) * 1.6]], [7, 8, 2]), second.soft);
      });
      const w = sway(0) * 0.6;
      pen.fill(blob([[tip - 7, -2], [tip + 3, -17 + w], [tip + 22, -16 - w], [tip + 60, -3 + w], [tip + 26, 7], [tip + 14, 16 - w], [tip - 2, 11]]), main.glow[2], { glow: true });
      pen.fill(blob([[tip + 2, -2], [tip + 10, -11 + w], [tip + 46, -3 + w], [tip + 14, 6]]), main.glow[1], { glow: true });
      pen.fill(tube([[tip - 12, 0], [tip - 7, 0], [tip - 3, 0]], [12, 14, 12]), BONE, { bright: true });
    });
  } else if (type === 'gatherer' && which === 'near') {
    pen.at(end, turn, () => {
      pen.fill(tube([[-22, 0], [14, 0], [46, 0]], [7, 8, 8]), WOOD);
      if (pose.action === 'attack' && pose.phase > GATHERING.dig && pose.phase < GATHERING.fling) pen.fill(disc(58, -9, 13), main.glow[1], { glow: true });
      pen.fill(blob([[42, -5], [74, -8], [68, 11], [50, 12]]), '#6a5a52');
    });
  } else if (type === 'champion' && which === 'near') {
    pen.at(end, turn, () => {
      pen.fill(tube([[-62, 0], [0, 0], [66, 0]], [8, 9, 9]), WOOD);
      pen.fill(blob([[60, -5], [74, -30], [106, -36], [90, -18], [84, 0], [90, 18], [106, 36], [74, 30], [60, 5]]), BONE, { bright: true });
      FOUR.forEach((name, i) => {
        const a = (pose.time + i / 4) * Math.PI * 2;
        pen.fill(disc(102 + Math.cos(a) * 12, Math.sin(a) * 14, 9), PALETTES[name].glow[1], { glow: true });
      });
    });
  }
}

/** The cartoon streak that a fast weapon leaves behind. */
function smear({ pen, type, pose, chest: [x, y], b, main, second }: Context): void {
  const p = clamp((pose.phase - 0.38) / 0.24);
  if (p <= 0 || p >= 1) return;
  const fade = Math.sin(p * Math.PI);
  const arc = (r: number, from: number, to: number, width: number, color: string) => {
    const outer: Point[] = [];
    const inner: Point[] = [];
    for (let i = 0; i <= 9; i++) {
      const a = from + ((to - from) * i) / 9;
      const w = width * Math.sin((i / 9) * Math.PI * 0.86 + 0.42) * fade;
      outer.push([x + Math.cos(a) * r, y + Math.sin(a) * r]);
      inner.unshift([x + Math.cos(a) * (r - w), y + Math.sin(a) * (r - w)]);
    }
    pen.fill(blob([...outer, ...inner]), color, { glow: true });
  };
  if (type === 'melee') {
    arc(b.arm * 1.95, -2.3, 0.55, 34, main.glow[2]);
    arc(b.arm * 1.85, -2, 0.5, 19, main.glow[1]);
    arc(b.arm * 1.45, -1.8, 0.4, 9, second.glow[1]);
  } else if (type === 'armored') {
    arc(b.arm * 1.35, -1.7, 0.9, 26, main.glow[2]);
    arc(b.arm * 1.28, -1.5, 0.85, 10, second.glow[1]);
  } else if (type === 'ranged') {
    arc(b.arm * 1.3, -2.6, -0.1, 20, main.glow[1]);
    arc(b.arm * 1.1, -2.3, -0.1, 8, second.glow[1]);
  } else if (type === 'champion') {
    FOUR.forEach((name, i) => {
      arc(b.arm * (2 - i * 0.17), -2.2 + i * 0.1, 0.15, 13, PALETTES[name].glow[1]);
    });
  } else {
    for (const k of [-1, 0, 1]) {
      pen.fill(tube([[x - 30, y + 16 + k * 13], [x + 60, y + 8 + k * 12], [x + 60 + 125 * p, y + 4 + k * 7]], [2, 9 * fade + 1, 2]), k === 0 ? main.glow[1] : second.glow[1], { glow: true });
    }
  }
}

// ---------- Headwear: tells the types apart, even as a black shape ----------

/** What headwear needs to be drawn. Lodges wear it too. */
export interface Headwear {
  pen: Pen;
  type: Figure;
  main: Palette;
  second: Palette;
  sway: (k: number) => number;
  time: number;
  angry: boolean;
}

/** Cloth in the main element with the skull of a beast on top. Only the eyes show underneath. */
function head(c: Context): void {
  const { pen, type, b, main, pose } = c;
  if (type === 'champion') return;
  const h: Headwear = { ...c, time: pose.time, angry: pose.angry };
  const gape = pose.angry ? 7 : 0;
  crest(h);
  const cloth: Record<Exclude<Figure, 'champion'>, Point[]> = {
    melee: [[-26, 2], [-34, -34], [-20, -58], [8, -62], [30, -48], [24, -32], [-6, -36], [-10, 2]],
    ranged: [[-24, 2], [-32, -34], [-18, -58], [8, -60], [26, -48], [26, -36], [-6, -36], [-10, 2]],
    armored: [[-38, 4], [-42, -36], [-26, -64], [4, -70], [36, -62], [46, -38], [34, -30], [-10, -36], [-20, 4]],
    antiArmor: [[-24, 2], [-32, -34], [-18, -60], [8, -66], [32, -54], [26, -34], [-6, -36], [-10, 2]],
    gatherer: [[-22, 2], [-30, -30], [-16, -54], [8, -58], [34, -46], [36, -30], [24, -32], [-4, -36], [-8, 2]],
  };
  pen.fill(blob(cloth[type], 7), main.main);
  pen.fill(blob([[-16, -4], [-14, -30], [6, -40], [28, -34], [30, -12 + gape * 0.5], [14, 4]], 7), HOLLOW, { glow: true });
  const tall = pose.angry ? 9 : 7.5;
  for (const [x, w] of [[2, 9], [21, -8]] as const) {
    if (type === 'gatherer') {
      // Rounder and friendlier than a fighter's.
      pen.fill(disc(x + 1, -18, 6.5, 8), b.eyes[1], { glow: true });
      pen.fill(disc(x + 2, -19, 3, 4), b.eyes[0], { glow: true });
      continue;
    }
    pen.at([x, -18], Math.sign(w) * 0.32, () => {
      ([[1, b.eyes[2]], [0.68, b.eyes[1]], [0.34, b.eyes[0]]] as const).forEach(([k, color]) => {
        pen.fill(poly([[-w * k, -tall * 0.55 * k], [w * k, tall * 0.1 * k], [w * 0.5 * k, tall * 0.8 * k], [-w * 0.75 * k, tall * 0.6 * k]]), color, { glow: true });
      });
    });
  }
  skull(h);
}

/**
 * The champion wears no skull: champion and beast are one. Light burns inside it, and its jaws open
 * for a roar when it attacks. The close-ups of the clash show the same head with more detail.
 */
function beastHead(c: Context): void {
  const { pen, pose, sway, main, tribe } = c;
  const [hot, warm, deep] = main.glow;
  const attacking = pose.action === 'attack' ? Math.sin(clamp((pose.phase - 0.06) / 0.84) * Math.PI) : 0;
  const roar = 0.14 + 0.86 * Math.sqrt(attacking);
  crest({ ...c, time: pose.time, angry: pose.angry });
  // A wild mane.
  for (let i = 0; i < 7; i++) {
    const a = 1.8 + i * 0.36;
    const long = 58 + (i % 2) * 14 + sway(i);
    pen.fill(tube([[-4, -30], [-4 + Math.cos(a) * 34, -26 + Math.sin(a) * 30], [-6 + Math.cos(a) * long, -22 + Math.sin(a) * long]], [32, 27, 2]), i % 2 === 0 ? main.main : main.deep);
  }
  // The throat, full of light, and the lower jaw.
  pen.fill(blob([[-6, -30], [20, -30], [50, -18], [50, -4 + roar * 16], [26, 4 + roar * 20], [0, 0]], 7), mix(deep, HOLLOW, 0.7 - roar * 0.55), { glow: true });
  if (roar > 0.5) pen.fill(blob([[4, -22], [34, -20], [38, 0 + roar * 6], [18, 6 + roar * 8]], 7), warm, { glow: true });
  const bone = (path: Path2D) => {
    pen.fill(path, BONE, { bright: true });
  };
  pen.at([-4, -14], roar * 0.5, () => {
    for (const x of [22, 36, 50]) bone(poly([[x - 5, 6], [x + 5, 6], [x + 1, -8]]));
    bone(blob([[-6, -10], [8, -3], [32, 5], [58, 2], [69, -2], [64, 12], [40, 18], [12, 15], [-6, 6]], 7));
  });
  for (const [x, y] of [[24, -23], [38, -20], [52, -17], [66, -15]] as const) bone(poly([[x - 6, y], [x + 6, y], [x, y + 15]]));
  bone(blob([[-24, -30], [-22, -58], [-4, -76], [24, -74], [44, -58], [62, -41], [81, -29], [78, -15], [56, -16], [34, -22], [12, -20], [2, -10], [-10, -12]], 8));
  pen.fill(blob([[2, -44], [20, -53], [41, -41], [32, -28], [12, -30]], 6), HOLLOW, { glow: true });
  pen.fill(blob([[65, -31], [75, -26], [71, -20], [63, -24]], 6), HOLLOW, { glow: true });
  // One burning eye under a heavy brow.
  ([[1.25, deep], [0.88, warm], [0.45, hot]] as const).forEach(([k, color]) => {
    pen.fill(poly([[21 - 12 * k, -39 - 8 * k], [21 + 13 * k, -39 + 2 * k], [21 + 5 * k, -39 + 8 * k], [21 - 9 * k, -39 + 5 * k]]), color, { glow: true });
  });
  bone(poly([[-3, -53], [22, -60], [47, -42], [40, -38], [20, -49], [2, -45]]));
  // War paint: smooth for you, jagged for the enemy.
  const paint: Point[] = tribe === 0 ? [[-16, -40], [-15, -52], [-9, -61], [2, -67], [16, -68]] : [[-20, -40], [-9, -46], [-17, -54], [-4, -57], [-7, -69], [6, -63], [16, -72]];
  pen.stroke(paint, deep, 8);
  pen.stroke(paint, warm, 4.5);
}

/** Manes, feathers, horns and antlers, behind the hood. */
export function crest({ pen, type, main, second, sway, time }: Headwear): void {
  if (type === 'melee') {
    // A fanged hunter with a burning mane: it bites whatever is in front of it.
    pen.flame([-20, -36], 54, 62, time, main.glow, -30);
    ([[-14, -50, -30, -94, main.deep], [8, -56, 6, -102, main.main]] as const).forEach(([x, y, tx, ty, color], i) => {
      pen.fill(poly([[x - 12, y + 6], [tx + sway(i) * 0.4, ty], [x + 15, y]]), color);
    });
  } else if (type === 'ranged') {
    // Wind-swept feathers.
    [0, 1, 2, 3].forEach((i) => {
      pen.fill(tube([[-10, -56 + i * 7], [-42, -82 + i * 15 + sway(i)], [-78 + i * 6, -96 + i * 25 + sway(i + 1) * 1.6]], [14, 16, 2]), i % 2 === 1 ? second.main : main.main);
    });
  } else if (type === 'armored') {
    // Horns as wide as its shoulders: nothing small gets through.
    for (const side of [-1, 1]) {
      pen.fill(tube([[4 + side * 20, -56], [4 + side * 58, -60], [4 + side * 78, -82], [4 + side * 66, -108]], [24, 21, 14, 3]), BONE, { bright: true });
      pen.fill(tube([[4 + side * 36, -59], [4 + side * 42, -60], [4 + side * 47, -61]], [23, 23, 22]), second.main);
    }
  } else if (type === 'antiArmor') {
    pen.fill(blob([[-20, -26], [-50, -58 + sway(0)], [-28, -70], [-26, -104 + sway(1)], [0, -82], [12, -60]], 9), second.main);
  } else if (type === 'champion') {
    // A crown of antlers that carries all four elements.
    ([[-1, 'earth', 'fire'], [1, 'water', 'air']] as const).forEach(([side, low, high]) => {
      const at = (x: number, y: number): Point => [4 + side * x, y];
      pen.fill(tube([at(14, -60), at(42, -86), at(34, -118), at(50, -138)], [19, 16, 12, 4]), BONE, { bright: true });
      pen.fill(tube([at(38, -90), at(66, -96), at(76, -118)], [13, 11, 3]), BONE, { bright: true });
      pen.fill(disc(...at(50, -139), 10), PALETTES[high].glow[1], { glow: true });
      pen.fill(disc(...at(77, -119), 9), PALETTES[low].glow[1], { glow: true });
    });
  } else {
    // Round ears. Gatherers wear no bone, because they don't fight.
    [[-14, -50], [14, -54]].forEach(([x = 0, y = 0], i) => {
      pen.fill(disc(x + sway(i) * 0.3, y - 6, 11, 13), i === 1 ? main.main : main.deep);
    });
  }
}

/** The bone on top. `lit` makes its empty eyes glow. */
export function skull({ pen, type, main, second, angry }: Headwear, lit?: string): void {
  const gape = angry ? 7 : 0;
  const bone = (path: Path2D) => {
    pen.fill(path, BONE, { bright: true });
  };
  const fangs = (size: number, ...points: Point[]) => {
    for (const [x, y] of points) bone(poly([[x - size * 0.5, y], [x + size * 0.5, y], [x - size * 0.1, y + size * 1.4]]));
  };
  /** The beast's own eye. */
  const socket = (x: number, y: number, r: number) => {
    pen.fill(blob([[x - r, y - r * 0.5], [x + r * 0.5, y - r * 0.6], [x + r * 1.1, y + r * 0.6], [x - r * 0.4, y + r * 0.8]]), HOLLOW, { glow: true });
    if (lit !== undefined) pen.fill(disc(x, y, r * 0.5), lit, { glow: true });
  };
  if (type === 'melee') {
    bone(blob([[-10, -46], [0, -64], [22, -66], [44, -54 - gape * 0.5], [66, -44 - gape], [62, -33 - gape], [38, -33 - gape * 0.6], [12, -38]], 8));
    socket(20, -52, 8);
    fangs(12, [28, -35 - gape * 0.4], [42, -35 - gape * 0.7], [57, -36 - gape]);
  } else if (type === 'ranged') {
    // A long beak that points at what is far away.
    if (angry) bone(poly([[24, -30], [74, -16], [28, -20]]));
    bone(blob([[-8, -44], [0, -66], [22, -68], [42, -58], [80, -44 - gape], [112, -24 - gape], [72, -34 - gape * 0.6], [38, -37], [12, -38]], 9));
    pen.fill(poly([[78, -43 - gape], [112, -24 - gape], [74, -34 - gape * 0.6]]), second.soft, { bright: true });
    socket(20, -53, 9);
  } else if (type === 'armored') {
    bone(poly([[-24, -44], [-18, -68], [6, -78], [32, -70], [42, -46], [46, -26 - gape], [34, -20 - gape], [30, -34], [10, -40], [-10, -34], [-20, -28]]));
    socket(-4, -52, 8);
    socket(24, -52, 8);
    pen.stroke([[10, -74], [6, -64], [13, -58], [9, -48]], second.glow[1], 5);
  } else if (type === 'antiArmor') {
    // One long horn, as sharp as the spear, to pierce armour.
    bone(poly([[12, -66], [34, -56], [112, -112]]));
    ([[46, -83, 53, -67], [66, -92, 72, -81]] as const).forEach(([ax, ay, bx, by]) => {
      pen.stroke([[ax, ay - 1], [bx, by - 2]], main.main, 5);
    });
    bone(blob([[-10, -44], [0, -64], [22, -68], [42, -56], [58, -40 - gape], [40, -33 - gape * 0.5], [12, -38]], 8));
    socket(24, -51, 7.5);
    fangs(9, [30, -36 - gape * 0.3], [43, -37 - gape * 0.7]);
  } else if (type === 'champion') {
    bone(blob([[-12, -46], [-2, -70], [24, -72], [46, -58], [66, -42 - gape], [60, -32 - gape], [36, -34 - gape * 0.4], [12, -40]], 8));
    socket(22, -55, 8);
    pen.fill(disc(23, -55, 3.5), GOLD[2], { glow: true });
    fangs(11, [30, -36 - gape * 0.3], [44, -35 - gape * 0.6], [56, -35 - gape]);
  }
}
