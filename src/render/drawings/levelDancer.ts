// The Ember Dancer at each level: the fire takes over. Level 2 has caught it, and at level 3 only
// a burnt shell is left, floating in front of a wheel of fire.
import { blob, clamp, type Color, disc, type Limb, mix, Pen, type Point, poly, reach, tube } from './draw';
import { BONE, type Build, BUILDS, HIDE, HOLLOW, PALETTES, ROCK, WOOD } from './drawFigure';
import { type Look, pick } from './levels';
import { type Action, type Pose, poseOf } from './poses';

const TAU = Math.PI * 2;
export const FIRE = PALETTES.fire;
export const EARTH = PALETTES.earth;
const lit = { glow: true };
const bright = { bright: true };
export const CHAR = '#3a1420';

interface Change {
  scale: number;
  shoulders?: number;
  lean?: number;
  /** Hangs this high in the air. */
  float?: number;
}

interface Context {
  pen: Pen;
  b: Build;
  pose: Pose;
  chest: Point;
  sway: (k: number) => number;
  time: number;
  level: Look;
}

/** What each level changes in the body and the way it stands. */
const BODY: Record<Look, Change> = { 1: { scale: 0.9 }, 2: { scale: 1 }, 3: { scale: 1.08, shoulders: 52, lean: 0.02, float: 26 } };
export const DANCER_SCALE: Record<Look, number> = { 1: BODY[1].scale, 2: BODY[2].scale, 3: BODY[3].scale };

export function drawDancer(g: CanvasRenderingContext2D, level: Look, action: Action, phase: number, time: number): void {
  const change = BODY[level];
  const b = { ...BUILDS.melee, ...change };
  const pose = poseOf('melee', action, phase, time);
  pose.lean += change.lean ?? 0;
  const pen = new Pen(g);
  const { lean } = pose;
  const float = change.float ? change.float + Math.sin(time * Math.PI) * 5 : 0;
  if (float) {
    // It hangs in the air, with its toes trailing.
    pose.feet = action === 'attack' ? [-0.85, 0.35] : [-0.55 + pose.feet[0] * 0.12, 0.08 + pose.feet[1] * 0.12];
    pose.lift = [-0.08, -0.26];
  }
  const hip: Point = [pose.x * b.leg * 0.9, -b.leg * pose.crouch - b.foot * 0.35 - float];
  const local = (x: number, y: number): Point => [hip[0] + x * Math.cos(lean) - y * Math.sin(lean), hip[1] + x * Math.sin(lean) + y * Math.cos(lean)];
  const chest = local(0, -b.torso * 0.84);
  const arm = (side: number, [x, y]: Point, bend: number) => reach(local(side * b.shoulders * 0.42, -b.torso * 0.84), [chest[0] + x * b.arm, chest[1] + y * b.arm], b.arm * 0.5, bend);
  const leg = (side: number, foot: number, lift: number) => reach(local(side * b.hips * 0.26, -2), [hip[0] * 0.55 + foot * b.leg * 0.72, lift * b.leg - b.foot * 0.35 - float * 0.75], b.leg * 0.52, -1);
  const near = arm(-1, pose.near, pose.near[1] < -0.3 ? -1 : 1);
  const far = arm(1, pose.far, pose.far[1] < -0.5 ? -1 : 1);
  const sway = (k: number) => Math.sin(time * TAU + k) * 4;
  const c: Context = { pen, b, pose, chest, sway, time, level };

  pen.at([0, 0], 0, () => {
    pen.at(hip, lean, () => { flame.behind(c); });
    if (action === 'attack') smear(c);
    flame.weapon(c, far.end, pose.farTurn, 0.4);
    limb(c, far, true, true);
    limb(c, leg(1, pose.feet[1], pose.lift[1]), true, false);
    limb(c, leg(-1, pose.feet[0], pose.lift[0]), false, false);
    pen.at(hip, lean, () => { flame.torso(c); });
    pen.at(local(b.shoulders * 0.05, -b.torso * 0.95), lean * 0.45 + pose.head, () => { flame.head(c); }, 1.26);
    flame.weapon(c, near.end, pose.nearTurn, 0);
    limb(c, near, false, true);
  }, b.scale);
}

// ---------- Shared parts ----------

function limb({ pen, b, level }: Context, { from, joint, end }: Limb, isFar: boolean, isArm: boolean): void {
  const burnt = level === 3;
  const dark = (color: Color) => (isFar ? mix(color, '#201028', 0.28) : color);
  const w = b.limb;
  const [x, y] = end;
  const at = (k: number): Point => [joint[0] + (end[0] - joint[0]) * k, joint[1] + (end[1] - joint[1]) * k];
  pen.fill(tube([from, joint, end], isArm ? [w * 1.2, w * 1.05, w * 0.8] : [w * 1.35, w * 1.1, w * 0.85]), dark(burnt ? CHAR : isArm ? FIRE.deep : '#4a3a4c'));
  if (burnt) pen.stroke([from, joint, end], FIRE.glow[2], 4);
  if (isArm) {
    if (!burnt) pen.fill(tube([at(0.3), at(0.55), at(0.82)], [w * 1.15, w * 1.2, w * 1.05]), dark(FIRE.main));
    pen.fill(disc(x, y, b.hand), burnt ? FIRE.glow[1] : dark(FIRE.deep), burnt ? lit : {});
    return;
  }
  const f = b.foot;
  pen.fill(blob([[x - f * 0.5, y + f * 0.35], [x - f * 0.52, y - f * 0.35], [x + f * 0.1, y - f * 0.42], [x + f * 0.85, y], [x + f * 0.85, y + f * 0.35]]), dark(burnt ? CHAR : HIDE));
  const shin = at(0.66);
  if (burnt) pen.flame([x - 4, y + 5], 26, -30, 0.3, FIRE.glow, -8);
  else pen.stroke([[shin[0] - w * 0.42, shin[1] - 3], [shin[0] + w * 0.42, shin[1] - 1]], isFar ? FIRE.main : EARTH.soft, 5);
}

function skirt({ pen, b, pose, sway }: Context, main: Color, second: Color, burning: boolean, long: number): void {
  const hw = b.hips;
  for (const i of [0, 4, 1, 3, 2]) {
    const x = hw * (-0.46 + i * 0.23);
    const w = hw * 0.31;
    const swing = sway(i * 0.9) * 0.6 + (pose.action === 'walk' ? Math.sin(pose.phase * TAU + i) * 5 : 0) - pose.lean * 14;
    const down = b.leg * long * (i === 2 ? 1.12 : 0.9);
    if (burning) pen.fill(poly([[x - w * 0.8 + swing, down * 0.6], [x + w * 0.8 + swing, down * 0.6], [x + swing * 1.6 - 8, down * 1.5 + sway(i) * 2]]), FIRE.glow[i % 2 ? 1 : 2], lit);
    pen.fill(poly([[x - w * 0.42, -3], [x + w * 0.42, -3], [x + w * 0.52 + swing, down * 0.72], [x + swing * 1.2, down], [x - w * 0.52 + swing, down * 0.72]]), i % 2 === 0 ? main : second);
  }
  pen.fill(tube([[-hw * 0.52, -4], [0, -1], [hw * 0.52, -4]], [9, 10, 9]), HIDE);
}

function trunk({ pen, b }: Context, color: Color): void {
  const { torso: h, shoulders: sw, hips: hw } = b;
  pen.fill(blob([[-hw * 0.5, 2], [-hw * 0.5, -h * 0.32], [-sw * 0.5, -h * 0.8], [-sw * 0.26, -h * 1.02], [sw * 0.26, -h * 1.02], [sw * 0.5, -h * 0.8], [hw * 0.5, -h * 0.32], [hw * 0.5, 2]], 7), color);
}

function mantle({ pen, b, sway }: Context, color: Color, mark: Color): void {
  const { torso: h, shoulders: sw } = b;
  const s = sw * 0.72;
  const t = (k: number) => sway(k) * 0.5;
  pen.fill(poly([[-s, -h * 0.5 + t(0)], [-s * 0.98, -h * 0.86], [-sw * 0.3, -h * 1.12], [sw * 0.3, -h * 1.12], [s * 0.9, -h * 0.86], [s * 0.86, -h * 0.56 + t(1)], [s * 0.5, -h * 0.68], [s * 0.3, -h * 0.42 + t(2)], [0, -h * 0.62], [-s * 0.3, -h * 0.34 + t(3)], [-s * 0.55, -h * 0.62]]), color);
  pen.stroke([[-s * 0.75, -h * 0.74], [-s * 0.3, -h * 0.66], [s * 0.1, -h * 0.78], [s * 0.5, -h * 0.74]], mark, 4);
}

/** The hood and the eyes under it. */
function hood({ pen, pose, level }: Context, cloth: Color, eye: number): void {
  const gape = pose.angry ? 7 : 0;
  pen.fill(blob([[-26, 2], [-34, -34], [-20, -58], [8, -62], [30, -48], [24, -32], [-6, -36], [-10, 2]], 7), cloth);
  pen.fill(blob([[-16, -4], [-14, -30], [6, -40], [28, -34], [30, -12 + gape * 0.5], [14, 4]], 7), HOLLOW, lit);
  const tall = (pose.angry ? 9 : 7.5) * eye;
  for (const [x, w] of [[2, 9 * eye], [21, -8 * eye]] as const) {
    if (level === 3) pen.fill(poly([[x, -23], [x - 36, -34], [x - 6, -13]]), FIRE.glow[2], lit);
    pen.at([x, -18], Math.sign(w) * 0.32, () => {
      ([[1, FIRE.glow[2]], [0.68, FIRE.glow[1]], [0.34, FIRE.glow[0]]] as const).forEach(([k, color]) => { pen.fill(poly([[-w * k, -tall * 0.55 * k], [w * k, tall * 0.1 * k], [w * 0.5 * k, tall * 0.8 * k], [-w * 0.75 * k, tall * 0.6 * k]]), color, lit); });
    });
  }
}

function ears({ pen, sway }: Context, size: number): void {
  ([[-14, -50, -30, -94, FIRE.deep], [8, -56, 6, -102, FIRE.main]] as const).forEach(([x, y, tx, ty, color], i) => {
    pen.fill(poly([[x - 12, y + 6], [x + (tx - x) * size + sway(i) * 0.4, y + (ty - y) * size], [x + 15, y]]), color);
  });
}

/** The fanged skull. `gape` opens its mouth, and `eyes` makes them glow. */
export function fangedSkull(pen: Pen, gape: number, eyes: boolean): void {
  const bone = (path: Path2D) => { pen.fill(path, BONE, bright); };
  bone(blob([[-10, -46], [0, -64], [22, -66], [44, -54 - gape * 0.5], [66, -44 - gape], [62, -33 - gape], [38, -33 - gape * 0.6], [12, -38]], 8));
  pen.fill(blob([[12, -56], [24, -57], [29, -47], [17, -46]]), HOLLOW, lit);
  if (eyes) pen.fill(disc(21, -51, 4.6), FIRE.glow[1], lit);
  for (const [x, y] of [[28, -35 - gape * 0.4], [42, -35 - gape * 0.7], [57, -36 - gape]] as const) bone(poly([[x - 6, y], [x + 6, y], [x - 1, y + 17]]));
}

function smear({ pen, pose, chest: [x, y], b, level }: Context): void {
  const p = clamp((pose.phase - 0.38) / 0.24);
  if (p <= 0 || p >= 1) return;
  const fade = Math.sin(p * Math.PI);
  const arc = (r: number, from: number, to: number, width: number, color: Color) => {
    const outer: Point[] = [];
    const inner: Point[] = [];
    for (let i = 0; i <= 9; i++) {
      const a = from + ((to - from) * i) / 9;
      const w = width * Math.sin((i / 9) * Math.PI * 0.86 + 0.42) * fade;
      outer.push([x + Math.cos(a) * r, y + Math.sin(a) * r]);
      inner.unshift([x + Math.cos(a) * (r - w), y + Math.sin(a) * (r - w)]);
    }
    pen.fill(blob([...outer, ...inner]), color, lit);
  };
  const r = b.arm * (1.7 + level * 0.2);
  arc(r, -2.3, 0.55, 16 + level * 9, FIRE.glow[2]);
  arc(r * 0.95, -2, 0.5, 8 + level * 5, FIRE.glow[1]);
  if (level > 1) arc(r * 0.76, -1.8, 0.4, 9, EARTH.glow[1]);
  if (level === 3) arc(r * 1.2, -2.7, 0.9, 12, FIRE.glow[0]);
}

interface Club {
  length: number;
  width: number;
  height: number;
  wood: Color;
}

/** A burning club. */
function club({ pen, pose, time }: Context, [x, y]: Point, turn: number, k: number, { length, width, height, wood }: Club): void {
  pen.at([x, y], turn, () => {
    pen.fill(tube([[-12, 0], [length * 0.4, 0], [length, 0]], [7, 8, 15]), wood);
    pen.fill(tube([[length * 0.36, 0], [length * 0.5, 0], [length * 0.62, 0]], [12, 13, 13]), EARTH.main);
  });
  const lean = pose.action === 'attack' ? -Math.cos(turn) * 24 : -10;
  pen.flame([x + Math.cos(turn) * length, y + Math.sin(turn) * length + 11], width, height, time + k, FIRE.glow, lean);
}

// ---------- The fire takes over ----------

const flame = {
  behind({ pen, b, sway, time, level }: Context): void {
    const top = -b.torso;
    if (level === 1) {
      pen.fill(tube([[-6, top + 4], [-22 + sway(0), top * 0.45], [-32 + sway(1), 4]], [16, 18, 4]), FIRE.main);
      return;
    }
    if (level === 3) {
      // A wheel of fire turns behind it, and carries stones of the earth in its recipe.
      const [cx, cy, r] = [-8, top * 0.95, 98] as const;
      const spin = time * Math.PI;
      for (let i = 0; i < 8; i++) {
        const a = spin + (i / 8) * TAU;
        const at = (radius: number, o: number): Point => [cx + Math.cos(a + o) * radius, cy + Math.sin(a + o) * radius];
        const flick = 1 + 0.12 * Math.sin(time * TAU + i * 2);
        pen.fill(blob([at(r - 14, -0.42), at(r + 9, -0.2), at(r + 15, 0.12), at((r + 42) * flick, 0.55), at(r + 1, 0.42), at(r - 15, 0.4)], 7), FIRE.glow[2], lit);
      }
      const ring = (radius: number, wide: number, color: Color) => { pen.fill(tube(Array.from({ length: 25 }, (_, i): Point => [cx + Math.cos((i / 24) * TAU) * radius, cy + Math.sin((i / 24) * TAU) * radius]), new Array<number>(25).fill(wide)), color, lit); };
      ring(r, 24, FIRE.glow[2]);
      ring(r, 14, FIRE.glow[1]);
      ring(r - 1, 5, FIRE.glow[0]);
      for (let i = 0; i < 4; i++) {
        const a = -spin * 0.5 + (i / 4) * TAU + 0.4;
        const [x, y] = [cx + Math.cos(a) * r, cy + Math.sin(a) * r];
        pen.fill(poly([[x - 15, y + 6], [x - 9, y - 13], [x + 8, y - 14], [x + 16, y + 2], [x + 4, y + 14]]), ROCK);
        pen.fill(poly([[x - 15, y + 6], [x - 9, y - 13], [x + 8, y - 14], [x + 16, y + 2], [x, y + 3]]), EARTH.glow[1], bright);
      }
    }
    // Scarves that have caught fire.
    const long = level === 2 ? 1 : 1.25;
    ([[0, 0, 1], [1.6, 24, 0]] as const).forEach(([k, drop, color]) => {
      const p: Point[] = [[-6, top + 8], [-34 * long, top * 0.7 + drop + sway(k)], [-68 * long, top * 0.62 + drop - sway(k + 1) * 1.5], [-104 * long, top * 0.8 + drop * 1.5 + sway(k + 2) * 2]];
      pen.fill(tube(p, [18, 26, 21, 2]), FIRE.glow[2], lit);
      pen.fill(tube(p.map(([x, y]) => [x * 0.86, y + 2]), [8, 13, 9, 1]), FIRE.glow[color], lit);
    });
  },
  torso(c: Context): void {
    const { pen, b, level, time } = c;
    const { torso: h, shoulders: sw } = b;
    if (level < 3) {
      trunk(c, FIRE.deep);
      skirt(c, FIRE.main, EARTH.main, level === 2, level === 1 ? 0.5 : 0.6);
      mantle(c, FIRE.main, level === 1 ? EARTH.main : FIRE.glow[1]);
      return;
    }
    // Burnt through: a black shell with the fire showing in the cracks.
    trunk(c, CHAR);
    pen.at([0, -8], Math.PI, () => { pen.flame([0, 6], 48, 62, time, FIRE.glow, 14); });
    skirt(c, CHAR, EARTH.main, true, 0.5);
    pen.fill(blob([[-9, -h * 0.42], [0, -h * 0.66], [10, -h * 0.42], [0, -h * 0.2]]), FIRE.glow[1], lit);
    const cracks: Point[][] = [[[-4, -h * 0.5], [-sw * 0.2, -h * 0.62], [-sw * 0.24, -h * 0.84]], [[4, -h * 0.5], [sw * 0.2, -h * 0.66], [sw * 0.3, -h * 0.8]], [[0, -h * 0.25], [-6, -h * 0.12]]];
    for (const p of cracks) pen.stroke(p, FIRE.glow[2], 5);
    pen.fill(disc(0, -h * 0.43, 5), FIRE.glow[0], lit);
    for (const side of [-1, 1]) pen.flame([side * sw * 0.52, -h * 0.76], 36, 50, time + side * 0.2, FIRE.glow, -16);
  },
  head(c: Context): void {
    const { pen, pose, time, level } = c;
    if (level > 1) pen.flame([-16, -34], level === 2 ? 62 : 84, level === 2 ? 88 : 124, time, FIRE.glow, level === 2 ? -32 : -30);
    ears(c, pick(level, 0.8, 0.9, 0.72));
    hood(c, level === 3 ? CHAR : FIRE.main, level === 3 ? 1.25 : 1);
    fangedSkull(pen, pose.angry ? 7 : 0, level > 1);
    const cracks: Point[][] = [[[4, -62], [10, -54], [6, -48]], [[36, -58], [42, -49], [50, -47]]];
    if (level === 3) for (const p of cracks) pen.stroke(p, FIRE.glow[2], 4);
  },
  weapon(c: Context, end: Point, turn: number, k: number): void {
    const { pen, level, sway } = c;
    if (level === 1) { club(c, end, turn, k, { length: 34, width: 27, height: 38, wood: WOOD }); return; }
    const long = level === 2 ? 48 : 52;
    const [x, y]: Point = [end[0] + Math.cos(turn) * long, end[1] + Math.sin(turn) * long];
    // Ribbons of fire that follow the clubs.
    const r = level === 2 ? 0.75 : 1.15;
    const p: Point[] = [[x, y], [x - 30 * r, y - 26 * r + sway(k)], [x - 62 * r, y - 12 * r - sway(k + 1) * 2], [x - 92 * r, y - 34 * r + sway(k + 2) * 2]];
    pen.fill(tube(p, [22 * r, 24 * r, 17 * r, 2]), FIRE.glow[2], lit);
    pen.fill(tube(p, [12 * r, 12 * r, 8 * r, 1]), FIRE.glow[1], lit);
    club(c, end, turn, k, { length: long, width: level === 2 ? 44 : 58, height: level === 2 ? 70 : 84, wood: level === 3 ? CHAR : WOOD });
  },
};
