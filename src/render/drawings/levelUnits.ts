// The other three units, in the same direction as the dancer: the element takes over.
// Level 2 has caught it, and at level 3 only a dark shell is left with the element around it.
import type { CombatantType } from '../../sim';
import { blob, clamp, type Color, disc, type Limb, mix, Pen, type Point, poly, reach, tube } from './draw';
import { BONE, type Build, BUILDS, type Glow, HIDE, HOLLOW, type Palette, PALETTES, ROCK, skull, strideOf, WOOD } from './drawFigure';
import { DANCER_SCALE, drawDancer } from './levelDancer';
import { type Look, pick } from './levels';
import { type Action, type Pose, poseOf } from './poses';

const TAU = Math.PI * 2;
const { fire: FIRE, water: WATER, earth: EARTH, air: AIR } = PALETTES;
const lit = { glow: true };
const bright = { bright: true };

/** The units whose levels have their own looks. */
export type LevelledUnit = 'melee' | 'ranged' | 'antiArmor' | 'armored';
export type Shelled = Exclude<LevelledUnit, 'melee'>;

interface Change {
  scale: number;
  shoulders?: number;
  hand?: number;
  arm?: number;
  /** Floats this high above the ground. */
  hover?: number;
}

/** `up` lifts all of it, and `flip` turns it around its middle. */
export interface Moving extends Pose {
  up: number;
  flip: number;
}

interface Context {
  pen: Pen;
  b: Build;
  pose: Moving;
  chest: Point;
  hip: Point;
  time: number;
  level: Look;
  type: Shelled;
  action: Action;
  phase: number;
  main: Palette;
  second: Palette;
  glow: Glow;
  shell: string;
  near: Limb;
  far: Limb;
  sway: (k: number) => number;
}

interface Style {
  ground?: (c: Context) => void;
  behind: (c: Context) => void;
  torso: (c: Context) => void;
  head: (c: Context) => void;
  weapon?: (c: Context, which: 'near' | 'far') => void;
  front?: (c: Context) => void;
}

/** Pale wind needs an edge to show in daylight. */
export const WIND_EDGE = '#4d8f95';
export const SHELL = { ranged: '#22414c', antiArmor: '#12264f', armored: '#33382f' };
const GLOW = { ranged: AIR.glow, antiArmor: WATER.glow, armored: EARTH.glow };

export const BODY: Record<Shelled, Record<Look, Change>> = {
  ranged: { 1: { scale: 0.88 }, 2: { scale: 0.98 }, 3: { scale: 1.04, hover: 44 } },
  antiArmor: { 1: { scale: 0.9 }, 2: { scale: 1 }, 3: { scale: 1.06, shoulders: 52, hover: 14 } },
  armored: { 1: { scale: 0.86, shoulders: 88, hand: 17 }, 2: { scale: 0.98, hand: 23 }, 3: { scale: 1.08, shoulders: 112, hand: 33, arm: 92 } },
};

/** How much further than others a slinger skips. */
const SKIP = 1.15;

/** Each unit moves in its own way. */
export function moveOf(type: Shelled, level: Look, action: Action, phase: number, time: number): Moving {
  let p = phase;
  if (type === 'antiArmor' && action === 'attack') {
    // Coils up slowly, waits, and strikes once with everything it has.
    p = phase < 0.38 ? phase * 0.84 : phase < 0.43 ? 0.32 : phase < 0.47 ? 0.32 + ((phase - 0.43) / 0.04) * 0.14 : phase < 0.8 ? 0.46 + ((phase - 0.47) / 0.33) * 0.22 : 0.68 + ((phase - 0.8) / 0.2) * 0.319;
  }
  const pose: Moving = { ...poseOf(type, action, p, time), up: 0, flip: 1 };
  const wave = Math.sin(phase * TAU);
  if (type === 'ranged') {
    // Never quite on the ground: it skips, and twirls before it throws.
    if (action === 'walk') { pose.up = Math.abs(wave) * 20; pose.lean -= 0.1; pose.feet = [pose.feet[0] * SKIP, pose.feet[1] * SKIP]; }
    if (action === 'attack') {
      const turn = clamp((phase - 0.1) / 0.3);
      if (turn > 0 && turn < 1) { const c = Math.cos(turn * TAU); pose.flip = Math.abs(c) < 0.12 ? 0.12 * Math.sign(c || 1) : c; }
      pose.up = Math.sin(clamp((phase - 0.06) / 0.42) * Math.PI) * 30;
      if (pose.up > 4) { pose.lift = [-0.3, -0.12]; pose.feet = [-0.3, 0.1]; }
    }
  } else if (type === 'antiArmor') {
    // Prowls low, in long smooth strides.
    if (action === 'walk') { pose.lean += 0.16; pose.crouch = 0.8 + Math.cos(phase * TAU * 2) * 0.02; pose.x += Math.sin(phase * TAU * 2) * 0.08; pose.lift = [pose.lift[0] * 0.5, pose.lift[1] * 0.5]; }
    if (action === 'attack') {
      const coil = Math.sin(clamp(phase / 0.43) * Math.PI * 0.5) * (phase < 0.45 ? 1 : 0);
      pose.x -= coil * 0.3; pose.crouch -= coil * 0.12;
      if (phase > 0.38 && phase < 0.43) pose.x += Math.sin(phase * 700) * 0.02;
      if (phase >= 0.45) pose.x += 0.4 * clamp((1 - phase) / 0.2);
    }
  } else {
    // Rocks from side to side, and every step lands.
    if (action === 'walk') { pose.lean += wave * 0.1; pose.up = Math.abs(wave) * 5; pose.head -= wave * 0.08; pose.crouch = 0.9; }
    if (action === 'attack') pose.up = Math.sin(clamp((phase - 0.12) / 0.34) * Math.PI) * 14;
  }
  if (level === 3 && type !== 'armored') {
    pose.up = pose.up * 0.5 + Math.sin(time * Math.PI) * 5;
    // Rides on its element instead of walking.
    if (type === 'antiArmor') { pose.feet = action === 'attack' && phase > 0.43 ? [-0.75, 0.7] : [-0.62, 0.55]; pose.lift = [0, 0]; if (action === 'walk') pose.crouch = 0.8; }
  }
  return pose;
}

/** `phase` runs from 0 up to 1. Everything around it repeats every two seconds. */
export function drawUnit(g: CanvasRenderingContext2D, type: LevelledUnit, level: Look, action: Action, phase: number, time: number): void {
  if (type === 'melee') { drawDancer(g, level, action, phase, time); return; }
  const change = BODY[type][level];
  const b = { ...BUILDS[type], ...change };
  const pose = moveOf(type, level, action, phase, time);
  const pen = new Pen(g);
  const { lean } = pose;
  const off = (change.hover ?? 0) + pose.up;
  const hip: Point = [pose.x * b.leg * 0.9, -b.leg * pose.crouch - b.foot * 0.35 - off];
  const local = (x: number, y: number): Point => [hip[0] + x * Math.cos(lean) - y * Math.sin(lean), hip[1] + x * Math.sin(lean) + y * Math.cos(lean)];
  const chest = local(0, -b.torso * 0.84);
  const heavy = type === 'armored';
  const arm = (side: number, [x, y]: Point, bend: number) => reach(local(side * b.shoulders * 0.42, -b.torso * 0.84), [chest[0] + x * b.arm, chest[1] + y * b.arm], b.arm * 0.5, bend);
  const leg = (side: number, foot: number, lift: number) => reach(local(side * b.hips * 0.26, -2), [hip[0] * 0.55 + foot * b.leg * 0.72, lift * b.leg - b.foot * 0.35 - off], b.leg * 0.52, -1);
  const c: Context = {
    pen, b, pose, chest, hip, time, level, type, action, phase,
    main: PALETTES[b.main], second: PALETTES[b.second], glow: GLOW[type], shell: SHELL[type],
    near: arm(-1, pose.near, pose.near[1] < -0.3 ? -1 : 1), far: arm(1, pose.far, pose.far[1] < -0.5 === heavy ? 1 : -1),
    sway: (k) => Math.sin(time * TAU + k) * 4,
  };
  const look = STYLES[type];
  const legs = !(type === 'ranged' && level === 3);
  g.save();
  g.scale(pose.flip * b.scale, b.scale);
  look.ground?.(c);
  pen.at(hip, lean, () => { look.behind(c); });
  if (action === 'attack') smear(c);
  look.weapon?.(c, 'far');
  if (!heavy) limb(c, c.far, true, true);
  if (legs) { limb(c, leg(1, pose.feet[1], pose.lift[1]), true, false); limb(c, leg(-1, pose.feet[0], pose.lift[0]), false, false); }
  pen.at(hip, lean, () => { look.torso(c); });
  pen.at(local(b.shoulders * 0.05, -b.torso * 0.95), lean * 0.45 + pose.head, () => { look.head(c); }, 1.26);
  look.weapon?.(c, 'near');
  if (heavy) limb(c, c.far, true, true);
  limb(c, c.near, false, true);
  if (type === 'antiArmor') pen.fill(disc(...c.far.end, b.hand * 0.95), level === 3 ? c.glow[1] : c.main.deep);
  look.front?.(c);
  g.restore();
}

// ---------- Shared parts ----------

function limb({ pen, b, type, level, main, second, shell, glow }: Context, { from, joint, end }: Limb, isFar: boolean, isArm: boolean): void {
  const over = level === 3;
  const dark = (color: Color) => (isFar ? mix(color, '#201028', 0.28) : color);
  const w = b.limb;
  const [x, y] = end;
  const at = (k: number): Point => [joint[0] + (end[0] - joint[0]) * k, joint[1] + (end[1] - joint[1]) * k];
  if (type === 'armored' && isArm) {
    if (over) {
      // The fists have come off. A stream holds them.
      pen.fill(tube([from, joint, end], [w * 0.5, w * 0.95, w * 0.5]), WATER.glow[2], lit);
      pen.fill(tube([from, joint, end], [w * 0.2, w * 0.45, w * 0.2]), WATER.glow[0], lit);
    } else pen.fill(tube([from, joint, end], [w * 1.2, w * 1.05, w * 0.8]), dark(main.deep));
    fist(pen, b.hand, level, end, joint);
    if (!isFar) boulder(pen, [from[0] - 2, from[1] - 4], b.shoulders * pick(level, 0.22, 0.27, 0.27), main.main, level > 1 ? glow[1] : null);
    return;
  }
  pen.fill(tube([from, joint, end], isArm ? [w * 1.2, w * 1.05, w * 0.8] : [w * 1.35, w * 1.1, w * 0.85]), dark(over ? shell : isArm ? main.deep : '#4a3a4c'));
  if (over) pen.stroke([from, joint, end], glow[type === 'armored' ? 1 : 2], 4);
  if (isArm) {
    if (!over) pen.fill(tube([at(0.3), at(0.55), at(0.82)], [w * 1.15, w * 1.2, w * 1.05]), dark(main.main));
    pen.fill(disc(x, y, b.hand), over ? glow[1] : dark(main.deep), over ? lit : {});
    return;
  }
  const f = b.foot;
  pen.fill(blob([[x - f * 0.5, y + f * 0.35], [x - f * 0.52, y - f * 0.35], [x + f * 0.1, y - f * 0.42], [x + f * 0.85, y], [x + f * 0.85, y + f * 0.35]]), dark(type === 'armored' ? ROCK : over ? shell : HIDE));
  const shin = at(0.66);
  if (!over) pen.stroke([[shin[0] - w * 0.42, shin[1] - 3], [shin[0] + w * 0.42, shin[1] - 1]], isFar ? main.main : second.soft, 5);
}

function fist(pen: Pen, r: number, level: Look, end: Point, joint: Point): void {
  pen.at(end, Math.atan2(end[1] - joint[1], end[0] - joint[0]), () => {
    pen.fill(poly([[-r * 1.15, -r * 0.7], [-r * 0.4, -r * 1.1], [r * 0.7, -r * 0.95], [r * 1.2, -r * 0.15], [r * 0.95, r * 0.8], [-r * 0.1, r * 1.1], [-r * 1.05, r * 0.7]]), level === 3 ? mix(ROCK, '#2a2c26', 0.35) : ROCK);
    if (level === 3) pen.fill(poly([[-r * 1.15, -r * 0.7], [-r * 0.4, -r * 1.1], [r * 0.7, -r * 0.95], [r * 0.3, -r * 0.55], [-r * 0.5, -r * 0.6]]), EARTH.main);
    if (level > 1) pen.stroke([[-r * 0.7, r * 0.25], [-r * 0.05, -r * 0.1], [r * 0.25, r * 0.4], [r * 0.85, r * 0.05]], level === 3 ? EARTH.glow[1] : WATER.glow[1], r * 0.24);
  });
}

function boulder(pen: Pen, [x, y]: Point, r: number, moss: Color, crack: Color | null): void {
  pen.fill(poly([[x - r, y + r * 0.45], [x - r * 0.9, y - r * 0.55], [x - r * 0.15, y - r], [x + r * 0.75, y - r * 0.65], [x + r, y + r * 0.3], [x + r * 0.2, y + r * 0.85]]), ROCK);
  pen.fill(blob([[x - r * 0.95, y - r * 0.4], [x - r * 0.45, y - r * 1.05], [x + r * 0.4, y - r], [x + r * 0.9, y - r * 0.4], [x + r * 0.35, y - r * 0.45], [x, y - r * 0.15], [x - r * 0.45, y - r * 0.4]]), moss);
  if (crack) pen.stroke([[x - r * 0.5, y + r * 0.35], [x - r * 0.05, y + r * 0.1], [x + r * 0.3, y + r * 0.5]], crack, r * 0.2);
}

function trunk({ pen, b }: Context, color: Color): void {
  const { torso: h, shoulders: sw, hips: hw } = b;
  pen.fill(blob([[-hw * 0.5, 2], [-hw * 0.5, -h * 0.32], [-sw * 0.5, -h * 0.8], [-sw * 0.26, -h * 1.02], [sw * 0.26, -h * 1.02], [sw * 0.5, -h * 0.8], [hw * 0.5, -h * 0.32], [hw * 0.5, 2]], 7), color);
}

function skirt({ pen, b, pose, sway, action }: Context, main: Color, second: Color, long: number, glow: Glow | null = null): void {
  const hw = b.hips;
  for (const i of [0, 4, 1, 3, 2]) {
    const x = hw * (-0.46 + i * 0.23);
    const w = hw * 0.31;
    const swing = sway(i * 0.9) * 0.6 + (action === 'walk' ? Math.sin(pose.phase * TAU + i) * 5 : 0) - pose.lean * 14;
    const down = b.leg * long * (i === 2 ? 1.12 : 0.9);
    const strip = (k: number, d: number) => poly([[x - w * 0.42 * k, -3], [x + w * 0.42 * k, -3], [x + w * 0.52 * k + swing, d * 0.72], [x + swing * 1.2, d], [x - w * 0.52 * k + swing, d * 0.72]]);
    if (glow) pen.fill(strip(1.7, down * 1.4), glow[i % 2 ? 1 : 2], lit);
    pen.fill(strip(1, down), i % 2 === 0 ? main : second);
  }
  pen.fill(tube([[-hw * 0.52, -4], [0, -1], [hw * 0.52, -4]], [9, 10, 9]), HIDE);
}

function mantle({ pen, b, sway }: Context, color: Color, mark: Color): void {
  const { torso: h, shoulders: sw } = b;
  const s = sw * 0.72;
  const t = (k: number) => sway(k) * 0.5;
  pen.fill(poly([[-s, -h * 0.5 + t(0)], [-s * 0.98, -h * 0.86], [-sw * 0.3, -h * 1.12], [sw * 0.3, -h * 1.12], [s * 0.9, -h * 0.86], [s * 0.86, -h * 0.56 + t(1)], [s * 0.5, -h * 0.68], [s * 0.3, -h * 0.42 + t(2)], [0, -h * 0.62], [-s * 0.3, -h * 0.34 + t(3)], [-s * 0.55, -h * 0.62]]), color);
  pen.stroke([[-s * 0.75, -h * 0.74], [-s * 0.3, -h * 0.66], [s * 0.1, -h * 0.78], [s * 0.5, -h * 0.74]], mark, 4);
}

/** The light in the middle of a shell, and the cracks around it. */
function cracks({ pen, b, glow }: Context): void {
  const { torso: h, shoulders: sw } = b;
  pen.fill(blob([[-9, -h * 0.42], [0, -h * 0.66], [10, -h * 0.42], [0, -h * 0.2]]), glow[1], lit);
  const lines: Point[][] = [[[-4, -h * 0.5], [-sw * 0.2, -h * 0.62], [-sw * 0.24, -h * 0.84]], [[4, -h * 0.5], [sw * 0.2, -h * 0.66], [sw * 0.3, -h * 0.8]], [[0, -h * 0.25], [-6, -h * 0.12]]];
  for (const p of lines) pen.stroke(p, glow[1], 5);
  pen.fill(disc(0, -h * 0.43, 5), glow[0], lit);
}

const CLOTH: Record<Shelled, Point[]> = {
  ranged: [[-24, 2], [-32, -34], [-18, -58], [8, -60], [26, -48], [26, -36], [-6, -36], [-10, 2]],
  armored: [[-38, 4], [-42, -36], [-26, -64], [4, -70], [36, -62], [46, -38], [34, -30], [-10, -36], [-20, 4]],
  antiArmor: [[-24, 2], [-32, -34], [-18, -60], [8, -66], [32, -54], [26, -34], [-6, -36], [-10, 2]],
};
function hood(c: Context): void {
  const { pen, pose, level, type, b, main, second, sway, time, shell } = c;
  const eyes = b.eyes;
  pen.fill(blob(CLOTH[type], 7), level === 3 ? shell : main.main);
  pen.fill(blob([[-16, -4], [-14, -30], [6, -40], [28, -34], [30, -12 + (pose.angry ? 4 : 0)], [14, 4]], 7), HOLLOW, lit);
  const size = level === 3 ? 1.25 : 1;
  const tall = (pose.angry ? 9 : 7.5) * size;
  for (const [x, w] of [[2, 9 * size], [21, -8 * size]] as const) {
    if (level === 3 && type !== 'armored') pen.fill(poly([[x, -23], [x - 34, -33], [x - 6, -13]]), eyes[2], lit);
    pen.at([x, -18], Math.sign(w) * 0.32, () => {
      ([[1, eyes[2]], [0.68, eyes[1]], [0.34, eyes[0]]] as const).forEach(([k, color]) => { pen.fill(poly([[-w * k, -tall * 0.55 * k], [w * k, tall * 0.1 * k], [w * 0.5 * k, tall * 0.8 * k], [-w * 0.75 * k, tall * 0.6 * k]]), color, lit); });
    });
  }
  skull({ pen, type, main, second, sway, time, angry: pose.angry }, level > 1 ? eyes[1] : undefined);
}

function smear({ pen, pose, chest: [x, y], b, level, type, main, second }: Context): void {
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
  const big = 0.7 + level * 0.3;
  if (type === 'armored') {
    arc(b.arm * (1.2 + level * 0.12), -1.7, 0.9, 24 * big, main.glow[2]);
    arc(b.arm * (1.14 + level * 0.12), -1.5, 0.85, 10 * big, main.glow[1]);
    if (level > 1) arc(b.arm * 1.05, -1.3, 0.7, 7 * big, second.glow[1]);
  } else if (type === 'ranged') {
    arc(b.arm * 1.4 * big, -2.6, -0.1, 22 * big, WIND_EDGE);
    arc(b.arm * 1.36 * big, -2.5, -0.1, 14 * big, main.glow[1]);
    arc(b.arm * 1.1 * big, -2.3, -0.1, 8, second.glow[1]);
  } else {
    const long = 90 + level * 35;
    for (const k of [-1, 0, 1]) pen.fill(tube([[x - 60, y + 16 + k * 15], [x + 40, y + 8 + k * 13], [x + 50 + long * p, y + 4 + k * 7]], [2, 10 * fade * big + 1, 2]), k === 0 ? main.glow[0] : k > 0 ? main.glow[1] : second.glow[1], lit);
  }
}

// ---------- Wind Slinger: the wind takes over ----------

/** Wind with a dark edge and a white core. */
export function gust(pen: Pen, points: readonly Point[], width: number): void {
  const last = points.length - 1;
  const w = (k: number) => points.map((_, i) => 0.5 + width * k * Math.sin(((i + 0.4) / (last + 0.62)) ** 0.8 * Math.PI));
  pen.fill(tube(points, w(1)), WIND_EDGE, lit);
  pen.fill(tube(points, w(0.72)), AIR.main, lit);
  pen.fill(tube(points, w(0.28)), AIR.glow[0], lit);
}

/** A whirlwind that stands on 0,0. */
export function funnel(pen: Pen, height: number, foot: number, top: number, time: number, rings: number, width: number): void {
  for (let i = 0; i < rings; i++) {
    const k = i / (rings - 1);
    const y = -6 - k * height;
    const r = foot + (top - foot) * k ** 1.3;
    const turn = time * TAU * 1.0 + i * 1.3;
    const x = Math.sin(time * TAU + i * 0.9) * 3;
    gust(pen, Array.from({ length: 11 }, (_, j): Point => { const a = turn + (j / 10) * 4.6; return [x + Math.cos(a) * r, y + Math.sin(a) * r * 0.3]; }), width * (0.7 + k * 0.6));
  }
}

function disk(pen: Pen, [x, y]: Point, r: number, time: number, fires: number): void {
  for (let i = 0; i < 3; i++) pen.at([x, y], (time + i / 3) * TAU, () => {
    const s = (k: number) => blob([[4, -5], [r * 0.7 * k, -r * 0.62 * k], [r * 1.2 * k, 0], [r * 1.1 * k, r * 0.55 * k], [r * 0.72 * k, -r * 0.08]]);
    pen.fill(s(1.14), i < fires ? '#a5380f' : WIND_EDGE, lit);
    pen.fill(s(1), i < fires ? FIRE.glow[1] : AIR.glow[1], lit);
  });
  pen.fill(disc(x, y, r * 0.2), WOOD);
}

const slinger: Style = {
  ground({ pen, level, time, hip }) {
    if (level === 3) funnel(pen, -hip[1] - 14, 13, 52, time, 7, 21);
  },
  behind({ pen, b, sway, level, main, second }) {
    const top = -b.torso;
    if (level === 1) {
      pen.fill(tube([[-4, top + 6], [-30, top + 8 + sway(0)], [-60, top + 16 - sway(1)], [-78, top + 12 + sway(2)]], [10, 12, 9, 2]), main.main);
      return;
    }
    if (level === 2) {
      ([[0, -10], [1.5, 16]] as const).forEach(([k, drop]) => { gust(pen, [[-4, top + 8], [-36, top + drop + sway(k)], [-72, top + drop + 12 - sway(k + 1)], [-112, top + drop * 1.7 + sway(k + 2) * 2]], 22); });
      pen.fill(tube([[-4, top + 6], [-34, top + 14 + sway(3)], [-66, top + 26 - sway(4)], [-88, top + 22 + sway(5)]], [10, 12, 9, 2]), second.main);
      return;
    }
    // Wings of wind, wide at the top where the dancer is round.
    ([[-132, -128, 34], [-150, -72, 32], [-140, -16, 26], [-58, -160, 28]] as const).forEach(([x, y, w], i) => { gust(pen, [[0, top * 0.7], [x * 0.42, top * 0.7 + y * 0.12 + sway(i)], [x * 0.85, top * 0.7 + y * 0.55 - sway(i + 1)], [x + sway(i + 2) * 2, top * 0.7 + y]], w); });
    pen.fill(tube([[-4, top + 10], [-40, top + 2 + sway(3)], [-80, top + 8 - sway(4)], [-118, top - 6 + sway(5) * 2]], [10, 16, 12, 1]), FIRE.glow[2], lit);
    pen.fill(tube([[-8, top + 10], [-40, top + 2 + sway(3)], [-76, top + 7 - sway(4)]], [4, 7, 1]), FIRE.glow[1], lit);
  },
  torso(c) {
    const { level, main, second } = c;
    if (level === 3) { trunk(c, c.shell); skirt(c, c.shell, FIRE.main, 0.42, AIR.glow); cracks(c); return; }
    trunk(c, main.deep);
    skirt(c, main.main, second.main, level === 1 ? 0.45 : 0.6);
    mantle(c, main.main, level === 1 ? second.main : second.glow[1]);
  },
  head(c) {
    const { pen, level, sway, main, second } = c;
    if (level < 3) for (let i = 0; i < level * 2; i++) pen.fill(tube([[-10, -56 + i * 7], [-34 - level * 6, -76 + i * 14 + sway(i)], [-50 - level * 14 + i * 6, -84 - level * 5 + i * 25 + sway(i + 1) * 1.6]], [13, 15, 2]), i % 2 === 1 ? second.main : main.main);
    else [0, 1, 2].forEach((i) => { gust(pen, [[-6, -58 + i * 10], [-44, -88 + i * 20 + sway(i)], [-84, -92 + i * 26 - sway(i + 1)], [-122 + i * 8, -126 + i * 40 + sway(i + 2) * 2]], 24); });
    hood(c);
  },
  weapon(c, which) {
    const { pen, level, action, phase, time, near, far } = c;
    // An effect throws its blades, so its hands are empty until they are back.
    const thrown = action === 'attack' && phase > 0.45 && phase < 0.86;
    const r = pick(level, 24, 32, 40);
    if (which === 'near' && !thrown) disk(pen, [near.end[0] - 3, near.end[1] - 6], r, time, 1);
    if (which === 'far' && level > 1 && !thrown) disk(pen, [far.end[0] + 4, far.end[1] - 6], r, -time, level === 3 ? 1 : 0);
  },
  front({ pen, level, time, hip }) {
    if (level < 3) return;
    // Two more blades circle it.
    for (const k of [0, 0.5]) { const a = (time * 0.5 + k) * TAU; if (Math.sin(a) > -0.2) disk(pen, [hip[0] + Math.cos(a) * 84, hip[1] - 26 + Math.sin(a) * 22], 19, time * 2, k ? 1 : 0); }
  },
};

// ---------- Tide Spear: the water takes over ----------

/** A great wave that curls to the right, standing on 0,0. */
export function wave(pen: Pen, s: number, time: number, curl = 0): void {
  const w = (k: number) => Math.sin(time * TAU + k) * 4;
  const at = (pts: readonly Point[]) => pts.map(([x, y]): Point => [x * s, y * s]);
  const tip = 62 + curl * 60 + w(0);
  pen.fill(blob(at([[-158, 10], [-140, -66], [-110, -148 + w(1)], [-44, -212 + w(2)], [34, -212], [tip, -168 + curl * 30], [tip - 8, -146 + curl * 30], [18, -172], [-34, -148], [-58, -92], [-34, -40], [18, -16], [84, 0], [74, 12]]), 7), WATER.glow[2], lit);
  pen.fill(blob(at([[-128, 6], [-114, -66], [-90, -134 + w(1)], [-36, -190 + w(2)], [22, -194], [-24, -168], [-62, -118], [-74, -64], [-44, -14], [20, 4]]), 7), WATER.glow[1], lit);
  pen.stroke(at([[-112, -30], [-102, -84], [-74, -136]]), WATER.glow[0], 7 * s);
  // Foam in the colour of the wind.
  const foam: [x: number, y: number, r: number][] = [[-104, -160, 9], [-84, -184, 13], [-56, -204, 17], [-26, -214, 16], [6, -216, 18], [32, -210, 16], [52, -194, 16], [tip + 2, -170 + curl * 30, 12], [tip - 4, -148 + curl * 30, 8]];
  for (const [i, [x, y, r]] of foam.entries()) pen.fill(disc(x * s, (y + w(i)) * s, r * s), i % 2 ? AIR.main : AIR.glow[0], lit);
}

function stream(pen: Pen, points: readonly [Point, Point, Point, Point], width: number): void {
  pen.fill(tube(points, [0.7, 1, 0.8, 0.12].map((k) => width * k)), WATER.glow[2], lit);
  pen.fill(tube(points, [0.3, 0.5, 0.4, 0.05].map((k) => width * k)), WATER.glow[1], lit);
}

const spear: Style = {
  ground({ pen, level, time, pose, phase, action, hip }) {
    if (level < 3) return;
    const curl = action === 'attack' && phase > 0.43 ? clamp((1 - phase) / 0.3) : 0;
    pen.at([-14 + hip[0] * 0.6, -pose.up * 0.4], 0, () => { wave(pen, 0.98, time, curl); });
  },
  behind({ pen, b, sway, level, main, second }) {
    const top = -b.torso;
    if (level === 1) pen.fill(tube([[-8, top + 6], [-22 + sway(0), top * 0.5], [-28 + sway(1), 4]], [14, 16, 4]), main.main);
    if (level === 2) {
      stream(pen, [[-6, top + 6], [-36 + sway(0), top * 0.5], [-54 + sway(1), 14], [-92 + sway(2), 34]], 30);
      stream(pen, [[-4, top + 4], [-44, top * 0.8 + sway(3)], [-78, top * 0.55 + sway(4)], [-110, top * 0.75 + sway(5)]], 20);
      pen.fill(tube([[-6, top + 8], [-26 + sway(1), top * 0.45], [-36 + sway(2), 6]], [8, 10, 3]), second.main);
    }
  },
  torso(c) {
    const { level, main, second } = c;
    if (level === 3) { trunk(c, c.shell); skirt(c, c.shell, AIR.main, 0.5, WATER.glow); cracks(c); return; }
    trunk(c, main.deep);
    skirt(c, main.main, second.main, level === 1 ? 0.5 : 0.62);
    mantle(c, main.main, level === 1 ? second.main : main.glow[1]);
  },
  head(c) {
    const { pen, level, sway, second } = c;
    if (level === 1) pen.fill(blob([[-20, -30], [-38, -52 + sway(0)], [-22, -76 + sway(1)], [6, -62]], 9), second.main);
    else {
      // A fin of water.
      const s = level === 2 ? 1 : 1.3;
      pen.fill(blob([[-16, -22], [-50 * s, -52 + sway(0)], [-34 * s, -66], [-58 * s, -98 * s + sway(1)], [-14, -86], [-10 * s, -118 * s + sway(2)], [16, -60]], 9), WATER.glow[2], lit);
      pen.fill(blob([[-14, -30], [-34 * s, -56 + sway(0)], [-22, -64], [-36 * s, -86 * s + sway(1)], [-8, -76], [-6, -98 * s + sway(2)], [12, -60]], 9), WATER.glow[1], lit);
    }
    hood(c);
  },
  weapon({ pen, b, sway, level, near, far }, which) {
    if (which === 'far') return;
    const [x, y] = near.end;
    pen.at(near.end, Math.atan2(far.end[1] - y, far.end[0] - x), () => {
      const tip = b.arm * pick(level, 1.45, 1.75, 1.95);
      const s = pick(level, 0.62, 1.05, 1.15);
      pen.fill(tube([[-52, 0], [20, 0], [tip, 0]], [7, 7.5, 7]), level === 3 ? BONE : WOOD, level === 3 ? bright : {});
      [0, 1].slice(0, level).forEach((k) => { pen.fill(tube([[tip - 8, 0], [tip - 26, 10 + sway(k)], [tip - 46, 14 + k * 9 + sway(k + 1) * 1.6]], [7, 8, 2]), AIR.soft); });
      const w = sway(0) * 0.6;
      const blade = (dy: number, turn: number, k: number) => { pen.at([tip, dy], turn, () => {
        pen.fill(blob([[-7, -2], [3, -17 + w], [22, -16 - w], [66, -3 + w], [26, 7], [14, 16 - w], [-2, 11]]), WATER.glow[2], lit);
        pen.fill(blob([[2, -2], [10, -11 + w], [50, -3 + w], [14, 6]]), WATER.glow[1], lit);
        pen.fill(tube([[8, -3], [22, -4], [38, -3]], [1, 4, 1]), WATER.glow[0], lit);
      }, s * k); };
      if (level === 3) { blade(-14, -0.4, 0.78); blade(14, 0.4, 0.78); }
      blade(0, 0, level === 3 ? 1.12 : 1);
      pen.fill(tube([[tip - 12, 0], [tip - 7, 0], [tip - 3, 0]], [12, 14, 12]), BONE, bright);
    });
  },
};

// ---------- Stone Bearer: the mountain takes over ----------

/** A standing stone with moss on its top, on x,y. */
export function monolith(pen: Pen, [x, y]: Point, w: number, h: number, lean: number, { dark = 0, crack = null }: { dark?: number; crack?: Color | null } = {}): void {
  const top: Point = [x + lean, y - h];
  const stone = mix(ROCK, '#2a2c26', dark);
  pen.fill(poly([[x - w * 0.5, y], [x - w * 0.46 + lean * 0.4, y - h * 0.6], [top[0] - w * 0.28, top[1] + h * 0.08], [top[0] + w * 0.12, top[1]], [top[0] + w * 0.42, top[1] + h * 0.16], [x + w * 0.5, y]]), stone);
  pen.fill(poly([[top[0] - w * 0.36, top[1] + h * 0.16], [top[0] - w * 0.28, top[1] + h * 0.08], [top[0] + w * 0.12, top[1]], [top[0] + w * 0.42, top[1] + h * 0.16], [top[0] + w * 0.24, top[1] + h * 0.26], [top[0], top[1] + h * 0.17], [top[0] - w * 0.18, top[1] + h * 0.28]]), EARTH.main);
  if (crack) pen.stroke([[x + lean * 0.7, y - h * 0.62], [x + lean * 0.5 - w * 0.14, y - h * 0.48], [x + lean * 0.4 + w * 0.08, y - h * 0.34], [x, y - h * 0.18]], crack, w * 0.13);
}

const bearer: Style = {
  behind({ pen, b, level, main, time }) {
    const top = -b.torso;
    const w = b.shoulders * 0.62;
    if (level === 1) {
      pen.fill(poly([[-w, 4], [-w * 1.1, top * 0.7], [-w * 0.6, top * 1.2], [w * 0.5, top * 1.14], [w * 0.5, 0]]), mix(ROCK, '#3c3a38', 0.35));
      return;
    }
    if (level === 2) {
      monolith(pen, [-w * 0.95, top * 0.5], 34, 78, -20, { dark: 0.3 });
      monolith(pen, [-w * 0.35, top * 0.7], 40, 92, -10, { dark: 0.2, crack: WATER.glow[1] });
    } else {
      // It carries a mountain, with a spring at the top.
      monolith(pen, [w * 0.72, top * 0.7], 46, 122, 22, { dark: 0.42 });
      monolith(pen, [-w * 1.15, top * 0.35], 48, 118, -40, { dark: 0.42 });
      monolith(pen, [-w * 0.72, top * 0.6], 58, 158, -26, { dark: 0.28, crack: EARTH.glow[1] });
      monolith(pen, [w * 0.05, top * 0.8], 66, 178, 0, { dark: 0.2 });
      const run = (k: number) => Math.sin(time * TAU + k) * 2;
      const fall: Point[] = [[-w * 0.36, top * 2.35], [-w * 0.42 + run(0), top * 1.8], [-w * 0.52 + run(1), top * 1.2], [-w * 0.7, top * 0.5]];
      pen.fill(tube(fall, [10, 22, 26, 30]), WATER.glow[2], lit);
      pen.fill(tube(fall, [4, 11, 13, 14]), WATER.glow[1], lit);
    }
    pen.fill(poly([[-w, 4], [-w * 1.18, top * 0.7], [-w * 0.75, top * 1.34], [-w * 0.1, top * 1.5], [w * 0.5, top * 1.2], [w * 0.5, 0]]), mix(ROCK, '#3c3a38', 0.35));
    pen.fill(blob([[-w * 1.12, top * 0.78], [-w * 0.78, top * 1.38], [-w * 0.1, top * 1.55], [w * 0.5, top * 1.22], [w * 0.05, top * 1.2], [-w * 0.4, top * 1.12], [-w * 0.75, top * 0.8]]), main.main);
  },
  torso(c) {
    const { pen, b, level, main, second, shell } = c;
    const { torso: h, shoulders: sw } = b;
    trunk(c, level === 3 ? shell : main.deep);
    if (level < 3) {
      pen.fill(poly([[-sw * 0.36, -h * 0.9], [sw * 0.02, -h * 0.96], [sw * 0.06, -h * 0.5], [-sw * 0.3, -h * 0.44]]), ROCK);
      if (level === 2) pen.fill(poly([[sw * 0.09, -h * 0.95], [sw * 0.42, -h * 0.86], [sw * 0.36, -h * 0.46], [sw * 0.12, -h * 0.5]]), mix(ROCK, '#ffffff', 0.14));
    } else cracks(c);
    skirt(c, level === 3 ? shell : main.main, second.main, 0.55);
    pen.fill(disc(b.hips * 0.12, -3, 10), second.soft, bright);
  },
  head(c) {
    const { pen, level, second } = c;
    const s = pick(level, 0.62, 1, 1.3);
    for (const side of [-1, 1]) {
      const at = (x: number, y: number): Point => [4 + side * (20 + x * s), -56 + y * s];
      pen.fill(tube([at(0, 0), at(38, -4), at(58, -26), at(46, -52)], [24 * s, 21 * s, 14 * s, 3]), BONE, bright);
      if (level > 1) pen.fill(tube([at(16, -3), at(27, -5)], [23 * s, 22 * s]), second.main);
    }
    hood(c);
  },
};

const STYLES: Record<Shelled, Style> = { ranged: slinger, antiArmor: spear, armored: bearer };

/** Those who float have no steps to match, so this only sets their rhythm. */
const FLOATS: Record<LevelledUnit, number | null> = { melee: 110, ranged: 80, antiArmor: 80, armored: null };

/** How far one repeat of the walk carries a unit, so that its feet do not slide. */
export function strideOfUnit(type: Exclude<CombatantType, 'beast'>, level: Look): number {
  if (type === 'champion') return strideOf(type);
  // A gallop, and a slow step.
  if (type === 'ashHound') return 260;
  if (type === 'ramBearer') return 120;
  // They ride a cloud and a hawk, and the healer floats, so any length would do.
  if (type === 'stormcaller' || type === 'hawkRider' || type === 'spiritHealer') return strideOf('ranged');
  const floats = FLOATS[type];
  if (level === 3 && floats !== null) return floats;
  const scale = type === 'melee' ? DANCER_SCALE[level] : BODY[type][level].scale;
  return strideOf(type) * scale * (type === 'ranged' ? SKIP : 1);
}
