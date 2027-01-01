// The four units in version 2, at every level. They move exactly like in version 1, but cloth, ears and feathers follow
// a little later. Level 2 has caught its element, and at level 3 only a dark shell is left with the element around it.
import type { Gift } from '../../../sim';
import { clamp, type Limb, reach } from '../draw';
import { type Build, BUILDS } from '../drawFigure';
import { DANCER_SCALE } from '../levelDancer';
import { type Look, pick } from '../levels';
import { BODY, type LevelledUnit, type Moving, moveOf, SHELL } from '../levelUnits';
import { type Action, type Pose, poseOf } from '../poses';
import { between, blob, BONE, Brush, type Cloth, CLOTHS, type Color, curve, DARK, disc, LEATHER, mix, type Point, poly, TAU, tube, WOOD } from './brush';
import { placesOn } from './gifts';
import { WEARING } from './wearing';
import { beakedSkull, blades, boulder, broadSkull, ear, fangedSkull, fin, fireWheel, funnel, greatWave, hornedSkull, monolith, type Skull, STONE, wideHorns } from './parts';

const { fire: FIRE, water: WATER, earth: EARTH, air: AIR } = CLOTHS;

/** How long a movement takes, in seconds. Longer ones give cloth and fire time to move. */
export const secondsOf = (type: LevelledUnit, action: Action): number => (action === 'idle' ? 2 : action === 'attack' && (type === 'armored' || type === 'antiArmor') ? 2 : 1);

interface Body {
  pose: Moving;
  b: Build;
  lean: number;
  hip: Point;
  local: (x: number, y: number) => Point;
  near: Limb;
  far: Limb;
  legs: readonly [near: Limb, far: Limb];
  /** How high it is above the ground. */
  off: number;
}

/** What a drawing knows about the moment it shows. */
interface Moment extends Body {
  brush: Brush;
  type: LevelledUnit;
  level: Look;
  action: Action;
  phase: number;
  time: number;
  cloth: Cloth;
  trim: Cloth;
  /** The colour of its burnt or drowned shell at level 3. */
  shell: string;
  /** Where the body was a moment ago, as a share of the movement. */
  before: (ago: number) => Body;
  /** How far cloth hangs behind. */
  drag: Point;
  sway: (k: number) => number;
}

interface Style {
  ground?: (c: Moment) => void;
  behind: (c: Moment) => void;
  trail: (c: Moment) => void;
  weapon?: (c: Moment, which: 'near' | 'far') => void;
  body: (c: Moment) => void;
  head: (c: Moment) => void;
  front?: (c: Moment) => void;
}

/** The dancer's own shape at level 3: it hangs in the air. */
const FLOAT = 26;

function bodyOf(type: LevelledUnit, level: Look, action: Action, phase: number, time: number, given?: Pose): Body {
  let pose: Moving;
  let b: Build;
  let hover = 0;
  if (type === 'melee') {
    pose = { ...(given ?? poseOf('melee', action, phase, time)), up: 0, flip: 1 };
    b = { ...BUILDS.melee, scale: DANCER_SCALE[level], shoulders: level === 3 ? 52 : BUILDS.melee.shoulders };
    if (level === 3) {
      hover = FLOAT + Math.sin(time * Math.PI) * 5;
      pose.feet = action === 'attack' ? [-0.85, 0.35] : [-0.55 + pose.feet[0] * 0.12, 0.08 + pose.feet[1] * 0.12];
      pose.lift = [-0.08, -0.26];
    }
  } else {
    pose = given === undefined ? moveOf(type, level, action, phase, time) : { ...given, up: 0, flip: 1 };
    b = { ...BUILDS[type], ...BODY[type][level] };
    hover = BODY[type][level].hover ?? 0;
  }
  const { lean } = pose;
  const off = hover + pose.up;
  const hip: Point = [pose.x * b.leg * 0.9, -b.leg * pose.crouch - b.foot * 0.35 - off];
  const local = (x: number, y: number): Point => [hip[0] + x * Math.cos(lean) - y * Math.sin(lean), hip[1] + x * Math.sin(lean) + y * Math.cos(lean)];
  const chest = local(0, -b.torso * 0.84);
  const heavy = type === 'armored';
  const arm = (side: number, [x, y]: Point, bend: number) => reach(local(side * b.shoulders * 0.42, -b.torso * 0.84), [chest[0] + x * b.arm, chest[1] + y * b.arm], b.arm * 0.5, bend);
  const drop = type === 'melee' ? off * 0.75 : off;
  const leg = (side: number, foot: number, lift: number) => reach(local(side * b.hips * 0.26, -2), [hip[0] * 0.55 + foot * b.leg * 0.72, lift * b.leg - b.foot * 0.35 - drop], b.leg * 0.52, -1);
  return {
    pose, b, lean, hip, local, off,
    near: arm(-1, pose.near, pose.near[1] < -0.3 ? -1 : 1),
    far: arm(1, pose.far, pose.far[1] < -0.5 === heavy ? 1 : -1),
    legs: [leg(-1, pose.feet[0], pose.lift[0]), leg(1, pose.feet[1], pose.lift[1])],
  };
}

const COLORS: Record<LevelledUnit, readonly [cloth: Cloth, trim: Cloth]> = { melee: [FIRE, EARTH], ranged: [AIR, FIRE], armored: [EARTH, WATER], antiArmor: [WATER, AIR] };
const SHELLS: Record<LevelledUnit, string> = { melee: '#3a1420', ...SHELL };

/** `phase` runs from 0 up to 1. Feet stand at 0,0, as in version 1. It wears the gift of its lodge, if there is one. */
export function drawFineUnit(g: CanvasRenderingContext2D, type: LevelledUnit, level: Look, action: Action, phase: number, gift: Gift | null = null): void {
  const seconds = secondsOf(type, action);
  const time = phase * seconds;
  const before = (ago: number): Body => {
    const then = action === 'attack' ? Math.max(0, phase - ago) : (phase - ago + 1) % 1;
    return bodyOf(type, level, action, then, then * seconds);
  };
  drawBody(new Brush(g), type, level, action, phase, time, bodyOf(type, level, action, phase, time), before, gift);
}

/** Both arms up after a won fight. Hands and turns as in `poses.ts`. */
const CHEERS: Record<LevelledUnit, Pick<Pose, 'near' | 'far' | 'nearTurn' | 'farTurn'>> = {
  melee: { near: [-0.86, -0.5], far: [0.94, -0.46], nearTurn: -2.05, farTurn: -1.05 },
  ranged: { near: [-0.92, -0.56], far: [0.9, -0.6], nearTurn: 0, farTurn: 0 },
  armored: { near: [-0.98, -0.5], far: [0.98, -0.52], nearTurn: 0, farTurn: 0 },
  antiArmor: { near: [0.5, 0.2], far: [0.86, -0.42], nearTurn: -1.3, farTurn: -1.3 },
};

/** `phase` runs from 0 up to 1 through one pump of the arms, which repeats. */
export function drawFineCheer(g: CanvasRenderingContext2D, type: LevelledUnit, level: Look, phase: number, gift: Gift | null = null): void {
  const at = (p: number): Body => {
    const pump = Math.sin(p * Math.PI) ** 2;
    const arms = CHEERS[type];
    const pose: Pose = {
      ...poseOf(type, 'idle', p, p), lean: -0.1, crouch: 0.9 + pump * 0.08, head: -0.16 - pump * 0.06, angry: true,
      near: [arms.near[0], arms.near[1] + 0.3 * (1 - pump)], far: [arms.far[0], arms.far[1] + 0.3 * (1 - pump)], nearTurn: arms.nearTurn, farTurn: arms.farTurn,
    };
    return bodyOf(type, level, 'idle', p, p, pose);
  };
  drawBody(new Brush(g), type, level, 'idle', phase, phase, at(phase), (ago) => at((phase - ago + 1) % 1), gift);
}

/** A Wind Slinger in a pose of its own, with empty hands. Everything repeats every two seconds. */
export function drawFineCaster(brush: Brush, pose: Pose, time: number): void {
  const body = bodyOf('ranged', 2, 'attack', 0.8, time, pose);
  drawBody(brush, 'ranged', 2, 'attack', 0.8, time, body, () => body);
}

function drawBody(brush: Brush, type: LevelledUnit, level: Look, action: Action, phase: number, time: number, now: Body, before: (ago: number) => Body, gift: Gift | null = null): void {
  const { g } = brush;
  const { b, hip, lean, pose, local } = now;
  const neck = local(0, -b.torso);
  const was = before(0.09).local(0, -b.torso);
  const [cloth, trim] = COLORS[type];
  const c: Moment = {
    ...now, brush, type, level, action, phase, time, before, cloth, trim, shell: SHELLS[type],
    drag: [clamp((was[0] - neck[0]) * 1.1 + (action === 'walk' ? -13 : 0), -46, 30), clamp((was[1] - neck[1]) * 0.9, -26, 22)],
    sway: (k) => Math.sin(time * TAU * (action === 'idle' ? 0.5 : 1) + k) * 4,
  };
  const style = STYLES[type];
  const worn = gift === null ? {} : WEARING[gift];
  const places = placesOn(c);
  const heavy = type === 'armored';
  g.save();
  g.scale(pose.flip * b.scale, b.scale);
  style.ground?.(c);
  brush.at(hip, lean, () => { style.behind(c); });
  if (action === 'attack') style.trail(c);
  // In front of flames, waves and cloaks, which would hide it.
  worn.behind?.(brush, places);
  style.weapon?.(c, 'far');
  if (!heavy) armOf(c, c.far, true);
  if (!(type === 'ranged' && level === 3)) { legOf(c, c.legs[1], true); legOf(c, c.legs[0], false); }
  brush.at(hip, lean, () => { style.body(c); });
  brush.at(local(b.shoulders * 0.05, -b.torso * 0.95), lean * 0.45 + pose.head, () => { style.head(c); }, heavy ? 1.24 : 1.15);
  style.weapon?.(c, 'near');
  if (heavy) armOf(c, c.far, true);
  armOf(c, c.near, false);
  if (type === 'antiArmor') hand(c, c.far.end, false);
  style.front?.(c);
  worn.front?.(brush, places);
  g.restore();
}

// ---------- Shared parts ----------

const shaded = (isFar: boolean, color: Color): Color => (isFar ? mix(color, '#241035', 0.38) : color);

function hand({ brush, b, level, cloth }: Moment, [x, y]: Point, isFar: boolean): void {
  if (level < 3) { brush.fill(disc(x, y, b.hand * 1.05), shaded(isFar, cloth.deep), { size: 0.5 }); return; }
  brush.light(disc(x, y, b.hand * 1.15), cloth.glow[2]);
  brush.light(disc(x, y, b.hand * 0.75), cloth.glow[1]);
}

function armOf(c: Moment, limb: Limb, isFar: boolean): void {
  const { brush, b, type, level, cloth, trim, shell } = c;
  const { from, joint, end } = limb;
  const w = b.limb;
  const on = (k: number) => between(joint, end, k);
  if (type === 'armored') { stoneArm(c, limb, isFar); return; }
  if (level === 3) {
    brush.fill(tube([from, joint, end], [w * 1.3, w * 1.15, w * 0.95]), shaded(isFar, shell), { size: 0.6 });
    brush.crack([between(from, joint, 0.2), between(from, joint, 0.7), joint, on(0.4), on(0.85)], 4.4, cloth.glow);
    hand(c, end, isFar);
    return;
  }
  brush.fill(tube([from, joint, end], [w * 1.25, w * 1.05, w * 0.85]), shaded(isFar, cloth.dark), { size: 0.6 });
  brush.fill(tube([on(0.22), on(0.5), on(0.84)], [w * 1.2, w * 1.4, w * 1.1]), shaded(isFar, cloth.main), { size: 0.6 });
  for (const k of [0.34, 0.68]) {
    if (level === 2) brush.light(tube([on(k), on(k + 0.05)], [w * 1.45, w * 1.4]), isFar ? trim.glow[2] : trim.glow[1]);
    else brush.fill(tube([on(k), on(k + 0.05)], [w * 1.45, w * 1.4]), shaded(isFar, type === 'melee' ? '#8fb94a' : trim.main), { size: 0.3 });
  }
  if (type === 'ranged') {
    // Feathers along the lower arm.
    const [ax, ay] = on(0.2);
    for (const k of [0, 0.3, 0.6]) { const [x, y] = on(0.25 + k); brush.feather([x, y], [x - 16 + (ax - end[0]) * 0.12, y + 13 + (ay - end[1]) * 0.12], 9, shaded(isFar, k === 0.3 ? trim.main : cloth.light), shaded(isFar, k === 0.3 ? trim.dark : cloth.mid)); }
  }
  hand(c, end, isFar);
}

function legOf({ brush, b, type, level, cloth, trim, shell, time }: Moment, { from, joint, end }: Limb, isFar: boolean): void {
  const w = b.limb;
  const f = b.foot;
  const [x, y] = end;
  const on = (k: number) => between(joint, end, k);
  const burnt = level === 3 && type !== 'armored';
  brush.fill(tube([from, joint, end], [w * 1.55, w * 1.15, w * 0.85]), shaded(isFar, burnt ? shell : type === 'armored' ? (level === 3 ? shell : '#4d5a40') : '#5a4460'), { size: 0.6 });
  if (type === 'melee' && burnt) brush.fire(x - 4, y - 6, 24, -34, time, -8, { sparks: 0, light: 0 });
  const foot = blob([[x - f * 0.5, y + f * 0.35], [x - f * 0.55, y - f * 0.4], [x + f * 0.1, y - f * 0.48], [x + f * 0.9, y - f * 0.05], [x + f * 0.95, y + f * 0.35]]);
  if (type === 'armored') {
    brush.fill(foot, shaded(isFar, level === 3 ? STONE.dark : STONE.main), { size: 0.6, inside: () => { brush.light(disc(x - 2, y - f * 0.45, f * 0.6, f * 0.25), shaded(isFar, EARTH.main)); } });
    brush.fill(tube([on(0.3), on(0.42)], [w * 1.3, w * 1.25]), shaded(isFar, trim.main), { size: 0.4 });
    return;
  }
  brush.fill(foot, shaded(isFar, burnt ? shell : '#9a6240'), { size: 0.5 });
  if (burnt) { brush.crack([from, between(from, joint, 0.6), joint, on(0.5), on(0.9)], 4, cloth.glow); return; }
  // Wrapped up to the knee.
  [0.42, 0.6, 0.78].forEach((k, i) => {
    const last = i === 2;
    if (last && level === 2) brush.light(tube([on(k), on(k + 0.07)], [w * 1.25, w * 1.15]), cloth.glow[isFar ? 2 : 1]);
    else brush.fill(tube([on(k), on(k + 0.07)], [w * 1.25, w * 1.15]), shaded(isFar, last ? (isFar ? cloth.main : type === 'melee' ? '#a9d45a' : trim.light) : '#c99a63'), { size: 0.3 });
  });
}

function trunk({ brush, b }: Moment, color: Color, to: Color, inside?: () => void): void {
  const { torso: h, shoulders: sw, hips: hw } = b;
  brush.fill(blob([[-hw * 0.5, 2], [-hw * 0.46, -h * 0.34], [-sw * 0.46, -h * 0.8], [-sw * 0.24, -h], [sw * 0.26, -h], [sw * 0.48, -h * 0.8], [hw * 0.5, -h * 0.34], [hw * 0.55, 2]], 7), color, { to, axis: [0, -h, 0, 0], ...(inside === undefined ? {} : { inside }) });
}

/** Strips around the hips. `long` is their length, and `lit` paints light behind them. */
function strips({ brush, drag: [dx], sway, pose, cloth }: Moment, long: number, colors: readonly [Color, Color, Color], lit: boolean, wide = 1): void {
  const list = [[-13, 0, 0.87], [13, 0, 0.82], [-6.5, 1, 0.71], [7, 1, 0.68], [0, 2, 1]] as const;
  const strip = (x: number, down: number, i: number, k = 1) => {
    const s = dx * 0.35 + sway(i) * 0.7 - pose.lean * 12;
    return blob([[x - 5 * k, -4], [x + 5 * k, -4], [x + 6.5 * k + s * 0.7, down * 0.6], [x + s * 1.2, down], [x - 6 * k + s * 0.7, down * 0.62]], 8);
  };
  if (lit) list.forEach(([x, , size], i) => { brush.light(strip(x * wide * 1.1, long * size * 1.36, i, 1.7 * wide), cloth.glow[i % 2 ? 1 : 2]); });
  list.forEach(([x, color, size], i) => { brush.fill(strip(x * wide, long * size, i, wide), colors[color], { size: 0.5 }); });
}

function belt({ brush, b }: Moment, buckle: Color = BONE): void {
  const hw = b.hips;
  brush.fill(tube([[-hw * 0.6, -5], [0, -1], [hw * 0.62, -5]], [10, 11, 10]), LEATHER, { size: 0.5 });
  brush.fill(disc(3, -1, 6.5, 6), buckle, { size: 0.4 });
}

/** Two rows on the shoulders, made of whatever the unit hunts. */
function rows({ brush, b, drag: [dx], sway }: Moment, kind: 'hide' | 'feather' | 'scale', lower: readonly [Color, Color], upper: readonly [Color, Color]): void {
  const { torso: h, shoulders: sw } = b;
  const row = (count: number, wide: number, top: number, long: number, colors: readonly [Color, Color]) => {
    for (let i = 0; i < count; i++) {
      const q = i / (count - 1) - 0.5;
      const [x, y] = [q * wide, top + Math.abs(q) * 14];
      const s = dx * 0.14 + sway(i) * 0.35 + q * 9;
      const color = colors[i % 2] ?? colors[0];
      if (kind === 'feather') brush.feather([x, y - 4], [x + s * 1.3, y + long * 1.15], 15, color, mix(color, AIR.dark, 0.45));
      else if (kind === 'scale') brush.fill(blob([[x - 9, y - 6], [x + 9, y - 6], [x + 10 + s * 0.4, y + long * 0.45], [x + s * 0.7, y + long * 0.86], [x - 10 + s * 0.4, y + long * 0.45]], 5.4), color, { size: 0.5, inside: () => { brush.stroke(curve([[x - 8 + s * 0.4, y + long * 0.3], [x + s * 0.6, y + long * 0.6], [x + 8 + s * 0.4, y + long * 0.3]]), '#eafcff', 2, 0.45); } });
      else brush.fill(blob([[x - 7, y - 5], [x + 7, y - 5], [x + 7 + s * 0.4, y + long * 0.5], [x + s, y + long], [x - 7 + s * 0.4, y + long * 0.5]], 8), color, { size: 0.45 });
    }
  };
  row(6, sw * 1.34, -h * 0.84, 27, lower);
  row(5, sw * 1.02, -h * 0.98, 21, upper);
}

/** A cord with teeth, or with light at level 2. */
function necklace({ brush, b, level }: Moment, color: Color, glow: Cloth): void {
  const { torso: h, shoulders: sw } = b;
  brush.stroke(curve([[-sw * 0.4, -h * 0.98], [0, -h * 0.78], [sw * 0.42, -h * 0.98]]), color, 3.4);
  for (const q of [-0.22, 0, 0.22]) {
    if (level === 1) brush.fang(q * sw + 1, -h * (0.8 + Math.abs(q) * 0.35), 3, 9, 0);
    else { const y = -h * (0.76 + Math.abs(q) * 0.35); brush.light(disc(q * sw + 1, y, 5), glow.glow[2]); brush.light(disc(q * sw + 1, y, 3), glow.glow[0]); }
  }
}

/** The light in the middle of a shell, and the cracks around it. */
function core({ brush, b, cloth }: Moment): void {
  const { torso: h, shoulders: sw } = b;
  const lines: Point[][] = [[[-4, -h * 0.5], [-sw * 0.2, -h * 0.62], [-sw * 0.24, -h * 0.84]], [[4, -h * 0.5], [sw * 0.2, -h * 0.66], [sw * 0.3, -h * 0.8]], [[0, -h * 0.25], [-6, -h * 0.12]], [[-sw * 0.2, -h * 0.62], [-sw * 0.34, -h * 0.58]]];
  for (const p of lines) brush.crack(p, 6, cloth.glow);
  brush.halo(0, -h * 0.43, 34, 0.7, cloth.halo);
  brush.light(blob([[-10, -h * 0.42], [0, -h * 0.68], [11, -h * 0.42], [0, -h * 0.18]]), cloth.glow[2]);
  brush.light(blob([[-6, -h * 0.42], [0, -h * 0.58], [7, -h * 0.42], [0, -h * 0.28]]), cloth.glow[1]);
  brush.light(disc(0, -h * 0.43, 4), cloth.glow[0]);
}

const FACE: readonly Point[] = [[-16, -4], [-14, -30], [6, -40], [28, -34], [30, -12], [14, 4]];

/** The hood, the dark under it and the eyes. */
function hood({ brush, pose, level, cloth, shell, type }: Moment): void {
  const gape = pose.angry ? 8 : 0;
  const [color, to] = level === 3 ? [mix(shell, '#ffffff', 0.08), shell] : [cloth.main, cloth.mid];
  const broad = type === 'armored' ? 1.2 : 1;
  brush.fill(blob([[-24 * broad, 6], [-36 * broad, -28], [-26 * broad, -56], [4, -66], [30 * broad, -50], [26 * broad, -30], [30, -8], [10, 7]], 7), color, {
    to, axis: [8, -60, -22, 4],
    inside: () => {
      for (const p of [[[-10, -60], [-24, -34], [-18, 4]], [[-2, -56], [-15, -34], [-13, 2]]] as Point[][]) {
        if (level === 3) brush.crack(curve(p), 3.6, cloth.glow);
        else brush.stroke(curve(p), cloth.dark, 2.6, 0.7);
      }
    },
  });
  brush.light(blob(FACE.map(([x, y]) => [x, y > -15 ? y + gape * 0.5 : y]), 7), DARK);
  const eyes = type === 'ranged' ? FIRE : cloth === EARTH ? WATER : cloth;
  const size = level === 3 ? 1.25 : 1;
  if (level === 3 && type !== 'armored') for (const x of [2, 21]) brush.light(poly([[x, -22], [x - 38, -33], [x - 6, -12]]), eyes.glow[2]);
  brush.eyes([[2, -17, 10], [21, -17, -9]], pose.angry ? 10 : 8.5, size, eyes.glow, eyes.halo);
}

const skullOf = ({ pose, level }: Moment, light: Cloth, marks: Cloth): Skull => ({ gape: pose.angry ? 8 : 0, lit: level > 1 ? light.glow[1] : null, marks: level > 1 ? marks.glow : null });

/** Where a blow went: `at` finds the point of the weapon in a body of a moment ago. */
function swish({ brush, before, phase }: Moment, at: (body: Body) => Point, layers: readonly (readonly [number, Color])[], long = 0.15): void {
  const p = clamp((phase - 0.36) / 0.3);
  if (p <= 0 || p >= 1) return;
  const power = Math.sin(p * Math.PI) ** 0.7;
  const path = Array.from({ length: 10 }, (_, i) => at(before((i / 9) * long)));
  for (const [w, color] of layers) brush.light(tube(path, path.map((_, i) => Math.max(0.5, w * power * Math.sin(Math.PI * (0.1 + 0.9 * (i / 9)) ** 0.6)))), color);
}

// ---------- Ember Dancer: the fire takes over ----------

const CLUB = { 1: { long: 36, w: 30, h: 46 }, 2: { long: 48, w: 44, h: 72 }, 3: { long: 52, w: 56, h: 86 } } as const;

const dancer: Style = {
  behind({ brush, b, drag: [dx, dy], sway, level, time }) {
    const h = b.torso;
    const at = (x: number, y: number, k: number): Point => [x + dx * k + sway(k * 3) * k, y + dy * k];
    if (level === 3) {
      const wheel: Point = [-8, -h * 0.95];
      fireWheel(brush, wheel, 98, time * Math.PI, time);
      // It carries stones of the earth in its recipe.
      for (let i = 0; i < 4; i++) { const a = -time * Math.PI * 0.5 + (i / 4) * TAU + 0.4; boulder(brush, [wheel[0] + Math.cos(a) * 98, wheel[1] + Math.sin(a) * 98], 16, { crack: FIRE.glow }); }
    } else {
      // The hide of the beast, torn at the bottom.
      brush.fill(blob([[8, -h], [-16, -h * 1.02], [-34, -h * 0.72], at(-42, -14, 0.5), at(-56, 22, 1), at(-42, 15, 0.95), at(-36, 34, 1.05), at(-25, 18, 0.9), at(-14, 32, 0.95), at(-6, 14, 0.7), [8, -10]], 9), '#c63a24', {
        to: '#6e1c26', axis: [0, -h, -14, 34],
        inside: () => {
          brush.stroke([[-14, -h], at(-24, -12, 0.5), at(-30, 24, 1)], '#4f1520', 3, 0.6);
          brush.stroke([[-2, -h], at(-8, -10, 0.5), at(-13, 24, 0.95)], '#4f1520', 3, 0.6);
          if (level === 2) brush.crack(curve([at(-60, 18, 1), at(-40, 8, 0.95), at(-24, 12, 0.9), at(-4, 8, 0.7)]), 9, FIRE.glow);
        },
      });
    }
    if (level === 1) return;
    // Scarves that have caught fire.
    const long = level === 2 ? 1 : 1.25;
    ([[0, 0, 1], [1.6, 24, 0]] as const).forEach(([k, drop, color]) => {
      const p: Point[] = [[-6, -h + 8], [-34 * long + dx * 0.3, -h * 0.7 + drop + sway(k)], [-68 * long + dx * 0.7, -h * 0.62 + drop - sway(k + 1) * 1.5 + dy * 0.4], [-104 * long + dx, -h * 0.8 + drop * 1.5 + sway(k + 2) * 2 + dy * 0.7]];
      brush.light(tube(p, [18, 27, 21, 1]), FIRE.glow[2]);
      brush.light(tube(p.map(([x, y]) => [x * 0.88, y + 2]), [9, 15, 10, 1]), FIRE.glow[1]);
      if (color === 0) brush.light(tube(p.map(([x, y]) => [x * 0.72, y + 3]), [3, 6, 4, 1]), FIRE.glow[0]);
    });
  },
  trail(c) {
    const long = CLUB[c.level].long + 22;
    const s = pick(c.level, 1, 1.35, 1.7);
    for (const [arm, turn] of [['near', 'nearTurn'], ['far', 'farTurn']] as const) {
      swish(c, (body) => { const [x, y] = body[arm].end; const a = body.pose[turn]; return [x + Math.cos(a) * long, y + Math.sin(a) * long]; }, [[36 * s, FIRE.glow[2]], [22 * s, FIRE.glow[1]], [9 * s, FIRE.glow[0]]]);
    }
  },
  weapon({ brush, near, far, pose, time, level, sway, action, drag: [dx] }, which) {
    const isNear = which === 'near';
    const [x, y] = (isNear ? near : far).end;
    const turn = isNear ? pose.nearTurn : pose.farTurn;
    const { long, w, h } = CLUB[level];
    const tip: Point = [x + Math.cos(turn) * long, y + Math.sin(turn) * long];
    if (level > 1) {
      const r = level === 2 ? 0.75 : 1.15;
      const k = isNear ? 0 : 2;
      const p: Point[] = [tip, [tip[0] - 30 * r + dx * 0.3, tip[1] - 26 * r + sway(k)], [tip[0] - 62 * r + dx * 0.6, tip[1] - 12 * r - sway(k + 1) * 2], [tip[0] - 92 * r + dx, tip[1] - 34 * r + sway(k + 2) * 2]];
      brush.light(tube(p, [22 * r, 24 * r, 17 * r, 1]), FIRE.glow[2]);
      brush.light(tube(p, [12 * r, 13 * r, 8 * r, 1]), FIRE.glow[1]);
    }
    brush.at([x, y], turn, () => {
      brush.fill(tube([[-15, 0], [long * 0.4, 0], [long, 0]], [7, 8.5, 17]), level === 3 ? '#3a1a22' : WOOD, { size: 0.5 });
      if (level === 3) brush.crack([[4, 0], [long * 0.3, 2], [long * 0.5, -2], [long * 0.8, 2]], 5, FIRE.glow);
      else for (const q of [0.42, 0.54, 0.66]) brush.fill(tube([[long * q, -6 - q * 3], [long * q + 2.5, 6 + q * 3]], [4.4, 4.4]), '#8fb94a', { size: 0.3 });
      if (level === 2) for (const [q, s] of [[0.78, -1], [0.98, -1], [0.78, 1], [0.98, 1]] as const) brush.fill(poly([[long * q - 4, s * 6], [long * q + 4, s * 7], [long * q + 5, s * 18]]), BONE, { size: 0.3 });
    });
    const lean = action === 'attack' ? -Math.cos(turn) * 26 : action === 'walk' ? -20 : -8;
    brush.fire(tip[0], tip[1] + 12, w, h, time + (isNear ? 0 : 0.4), lean, { light: 0.35 });
  },
  body(c) {
    const { brush, level, b, shell, time } = c;
    if (level === 3) {
      trunk(c, mix(shell, '#ffffff', 0.08), shell);
      strips(c, 36, [shell, EARTH.mid, shell], true);
      belt(c, FIRE.glow[1]);
      core(c);
      for (const side of [-1, 1]) brush.fire(side * b.shoulders * 0.5, -b.torso * 0.78, 32, 50, time + side * 0.2, -16, { sparks: 0, light: 0 });
      return;
    }
    trunk(c, '#8a2527', '#5c1a26');
    strips(c, level === 1 ? 38 : 44, ['#b5341f', '#7da63f', FIRE.main], level === 2);
    belt(c);
    rows(c, 'hide', ['#a42c22', '#b5341f'], [FIRE.main, '#f0603a']);
    necklace(c, level === 1 ? '#a9d45a' : EARTH.glow[1], FIRE);
  },
  head(c) {
    const { brush, level, drag: [dx, dy], sway, time } = c;
    if (level > 1) brush.fire(-14, -36, level === 2 ? 56 : 74, level === 2 ? 84 : 118, time, -34 + dx * 0.4, { light: 0.25 });
    const s = level === 3 ? 0.8 : 1;
    const [a, z] = level === 3 ? [c.shell, mix(c.shell, '#ffffff', 0.1)] : ['#a42c22', FIRE.main];
    ear(brush, [-15, -50], [-33 * s + dx * 0.3 + sway(0) * 0.4, -92 * s + dy * 0.2], 12, a, level === 3 ? FIRE.glow[2] : '#4f1520', -3);
    ear(brush, [9, -58], [5 + dx * 0.3 + sway(1) * 0.4, -103 * s + dy * 0.2], 13, z, level === 3 ? FIRE.glow[1] : '#6e1c26', 2);
    hood(c);
    fangedSkull(brush, skullOf(c, FIRE, FIRE));
  },
};

// ---------- Wind Slinger: the wind takes over ----------

/** An effect throws its blades, so its hands are empty until they are back. */
const hasThrown = ({ action, phase }: Moment) => action === 'attack' && phase > 0.45 && phase < 0.86;

const slinger: Style = {
  ground({ brush, level, time, hip }) {
    if (level === 3) funnel(brush, -hip[1] - 14, 13, 54, time, 7, 19);
  },
  behind({ brush, b, sway, level, drag: [dx, dy] }) {
    const top = -b.torso;
    if (level > 1) {
      const wings = level === 2 ? [[-112, -26, 22], [-108, 14, 22], [-86, 46, 17]] as const : [[-132, -118, 34], [-152, -66, 33], [-142, -12, 28], [-104, 34, 20], [-56, -152, 28]] as const;
      wings.forEach(([x, y, w], i) => { brush.gust([[0, top * 0.8], [x * 0.4 + dx * 0.3, top * 0.8 + y * 0.12 + sway(i)], [x * 0.8 + dx * 0.6, top * 0.8 + y * 0.55 - sway(i + 1)], [x + dx + sway(i + 2) * 2, top * 0.8 + y + dy * 0.5]], w); });
    }
    if (level === 3) {
      const p: Point[] = [[-4, top + 10], [-40 + dx * 0.3, top + 4 + sway(3)], [-82 + dx * 0.6, top + 10 - sway(4)], [-120 + dx, top - 4 + sway(5) * 2]];
      brush.light(tube(p, [10, 17, 12, 1]), FIRE.glow[2]);
      brush.light(tube(p.map(([x, y]) => [x * 0.85, y]), [4, 8, 5, 1]), FIRE.glow[1]);
      return;
    }
    // A short cloak of long feathers.
    const feathers = [[-44, 12, AIR.mid], [-34, 22, FIRE.mid], [-24, 28, AIR.main], [-12, 30, AIR.mid], [-2, 26, AIR.main]] as const;
    feathers.forEach(([x, y, color], i) => { brush.feather([-6 + i * 2, top * 0.86], [x + dx * (1 - i * 0.14) + sway(i) * 0.8, y + dy * 0.7], 17, color, mix(color, AIR.deep, 0.5), i % 2 ? FIRE.light : undefined); });
    // A scarf that always finds a wind.
    const p: Point[] = [[-4, top + 4], [-28 + dx * 0.3, top + 6 + sway(0)], [-56 + dx * 0.7, top + 14 - sway(1) + dy * 0.4], [-80 + dx * 1.1, top + 10 + sway(2) * 1.4 + dy * 0.7]];
    brush.fill(tube(p, [11, 14, 12, 3]), level === 1 ? FIRE.main : FIRE.light, { size: 0.5, inside: () => { brush.stroke(curve(p), '#ffd9a0', 2, 0.8); } });
  },
  trail(c) {
    const s = pick(c.level, 1, 1.3, 1.6);
    swish(c, (body) => { const [x, y] = body.near.end; return [x + 12, y - 8]; }, [[32 * s, '#3f7f8a'], [24 * s, '#8fd3cf'], [14 * s, '#ffffff']], 0.18);
    if (c.level > 1) swish(c, (body) => { const [x, y] = body.near.end; return [x - 8, y + 14]; }, [[13 * s, FIRE.glow[2]], [6 * s, FIRE.glow[1]]], 0.16);
  },
  weapon(c, which) {
    if (hasThrown(c)) return;
    const { brush, level, time, near, far } = c;
    const r = pick(level, 25, 33, 40);
    if (which === 'near') blades(brush, [near.end[0] - 3, near.end[1] - 6], r, time * TAU, 1);
    else if (level > 1) blades(brush, [far.end[0] + 4, far.end[1] - 6], r, -time * TAU, level === 3 ? 1 : 0);
  },
  body(c) {
    const { level, shell } = c;
    if (level === 3) {
      trunk(c, mix(shell, '#ffffff', 0.1), shell);
      strips(c, 34, [shell, FIRE.mid, shell], true);
      belt(c, FIRE.glow[1]);
      core(c);
      return;
    }
    trunk(c, AIR.dark, AIR.deep);
    strips(c, level === 1 ? 36 : 44, [AIR.mid, FIRE.main, AIR.light], level === 2);
    belt(c);
    rows(c, 'feather', [AIR.mid, AIR.main], [AIR.light, level === 1 ? AIR.main : FIRE.light]);
    necklace(c, level === 1 ? FIRE.main : FIRE.glow[1], FIRE);
  },
  head(c) {
    const { brush, level, drag: [dx, dy], sway } = c;
    if (level === 3) [0, 1, 2, 3].forEach((i) => { brush.gust([[-6, -58 + i * 9], [-44 + dx * 0.3, -92 + i * 19 + sway(i)], [-84 + dx * 0.6, -98 + i * 25 - sway(i + 1)], [-124 + i * 8 + dx, -132 + i * 38 + sway(i + 2) * 2]], 23); });
    else {
      // A crest of feathers.
      const crest = [[-30, -104, 0], [-54, -92, 1], [-66, -70, 0], [-66, -46, 1], [-58, -24, 0]] as const;
      const s = level === 1 ? 0.92 : 1.18;
      crest.slice(0, level === 1 ? 4 : 5).forEach(([x, y, hot], i) => { brush.feather([-8, -56 + i * 6], [x * s + dx * 0.4 + sway(i) * 0.9, y * s + dy * 0.3 + sway(i + 1) * 0.7], 18, hot ? FIRE.main : AIR.light, hot ? FIRE.dark : AIR.mid, hot ? undefined : FIRE.light); });
    }
    hood(c);
    beakedSkull(brush, skullOf(c, FIRE, FIRE));
  },
  front({ brush, level, time, hip }) {
    if (level < 3) return;
    // Two more blades circle it.
    for (const k of [0, 0.5]) { const a = (time * 0.5 + k) * TAU; if (Math.sin(a) > -0.2) blades(brush, [hip[0] + Math.cos(a) * 84, hip[1] - 26 + Math.sin(a) * 22], 19, time * 2 * TAU, k ? 1 : 0); }
  },
};

// ---------- Tide Spear: the water takes over ----------

const spear: Style = {
  ground({ brush, level, time, pose, phase, action, hip }) {
    if (level < 3) return;
    const curl = action === 'attack' && phase > 0.43 ? clamp((1 - phase) / 0.3) : 0;
    brush.at([-14 + hip[0] * 0.6, -pose.up * 0.4], 0, () => { greatWave(brush, 0.98, time, curl); });
  },
  behind({ brush, b, sway, level, drag: [dx, dy], time }) {
    const h = b.torso;
    const at = (x: number, y: number, k: number): Point => [x + dx * k + sway(k * 3) * k, y + dy * k];
    if (level === 3) return;
    if (level === 2) {
      brush.stream([[-6, -h + 4], [-46 + dx * 0.3, -h * 0.8 + sway(3)], [-80 + dx * 0.6, -h * 0.55 + sway(4)], [-114 + dx, -h * 0.78 + sway(5)]], [20, 24, 16, 2], time);
      brush.stream([[-6, -h + 6], [-38 + dx * 0.3, -h * 0.5 + sway(0)], [-60 + dx * 0.6, 14 + sway(1)], [-98 + dx, 32 + sway(2)]], [26, 32, 24, 3], time + 0.4);
    }
    // A cloak like the tail of a fish, with bones in it.
    const tips: Point[] = [at(-54, 26, 1), at(-34, 38, 1.05), at(-12, 34, 0.95)];
    const [p, q, r] = tips as [Point, Point, Point];
    brush.fill(blob([[8, -h], [-16, -h * 1.02], [-32, -h * 0.7], at(-38, -14, 0.5), p, at(-40, 20, 0.95), q, at(-20, 20, 0.9), r, at(-4, 12, 0.7), [8, -10]], 8), WATER.main, {
      to: WATER.deep, axis: [0, -h, -14, 38],
      inside: () => { for (const tip of tips) brush.stroke([[-8, -h], between([-8, -h], tip, 0.6), tip], level === 1 ? AIR.main : WATER.glow[1], 2.6, 0.8); },
    });
  },
  trail(c) {
    const { brush, phase, near, far, level, b } = c;
    const p = clamp((phase - 0.4) / 0.24);
    if (p <= 0 || p >= 1) return;
    const [x, y] = far.end;
    const turn = Math.atan2(y - near.end[1], x - near.end[0]);
    const fade = Math.sin(p * Math.PI);
    const tip = b.arm * pick(level, 0.6, 0.95, 1.2);
    const long = 70 + level * 45;
    // Water that is torn along by the thrust.
    brush.at([x, y], turn, () => {
      for (const k of [-1, 1, 0]) {
        const path: Point[] = [[tip - long * 1.5, k * 22], [tip - long * 0.7, k * 26], [tip, k * 15], [tip + 40 + long * 0.35 * p, 0]];
        const w = (k === 0 ? 0.6 : 1) * fade * (0.8 + level * 0.25);
        brush.light(tube(path, [1, 12 * w, 16 * w, 1]), WATER.glow[2]);
        brush.light(tube(path, [0.6, 6 * w, 8 * w, 0.6]), k === 0 ? '#ffffff' : WATER.glow[1]);
      }
      for (let i = 0; i < 4 + level * 2; i++) { const a = (i - 2 - level) * 0.4; brush.light(disc(tip + 30 + Math.cos(a) * 60 * p, Math.sin(a) * 58 * p, 6 * fade), i % 2 ? WATER.glow[1] : '#ffffff'); }
    });
  },
  weapon({ brush, b, sway, level, near, far, time, drag: [dx] }, which) {
    if (which === 'far') return;
    const [x, y] = near.end;
    brush.at(near.end, Math.atan2(far.end[1] - y, far.end[0] - x), () => {
      const tip = b.arm * pick(level, 1.45, 1.75, 1.95);
      const s = pick(level, 0.68, 1.05, 1.15);
      brush.fill(tube([[-54, 0], [20, 0], [tip, 0]], [6, 7.5, 7]), level === 3 ? BONE : WOOD, { size: 0.4 });
      brush.fill(disc(-55, 0, 6), BONE, { size: 0.3 });
      for (const q of [0.16, 0.24, 0.32]) brush.fill(tube([[tip * q, -5], [tip * q + 2, 5]], [4.6, 4.6]), AIR.main, { size: 0.3 });
      // Ribbons.
      for (let k = 0; k <= Math.min(2, level); k++) brush.fill(tube([[tip - 10, 0], [tip - 26 + dx * 0.2, 11 + sway(k)], [tip - 44 + dx * 0.5, 14 + k * 9 + sway(k + 1) * 1.6], [tip - 62 + dx * 0.8, 12 + k * 13 + sway(k + 2) * 2]], [6, 8, 6, 1.5]), k % 2 ? WATER.light : AIR.light, { size: 0.35 });
      const w = sway(0) * 0.6;
      const blade = (dy: number, turn: number, k: number) => { brush.at([tip, dy], turn, () => {
        brush.halo(26, 0, 44, 0.45, WATER.halo);
        brush.light(blob([[-8, -2], [3, -19 + w], [24, -17 - w], [70, -3 + w], [28, 9], [14, 18 - w], [-3, 12]]), '#175fc4');
        brush.light(blob([[-4, -2], [6, -14 + w], [24, -13 - w], [60, -3 + w], [24, 6], [13, 12 - w], [-1, 8]]), WATER.glow[2]);
        brush.light(blob([[2, -3], [11, -11 + w], [50, -4 + w], [14, 4]]), WATER.glow[1]);
        brush.light(tube([[8, -5], [22, -6], [42, -4]], [1, 4, 1]), '#ffffff');
        for (const d of [0, 0.5]) { const run = (time + d) % 1; brush.light(disc(4 + run * 58, 12 - run * 18, 3.4 * Math.sin(run * Math.PI)), '#e8feff'); }
      }, s * k); };
      if (level === 3) { blade(-14, -0.4, 0.78); blade(14, 0.4, 0.78); }
      blade(0, 0, level === 3 ? 1.12 : 1);
      brush.fill(tube([[tip - 13, 0], [tip - 7, 0], [tip - 2, 0]], [12, 15, 12]), BONE, { size: 0.4 });
    });
  },
  body(c) {
    const { level, shell } = c;
    if (level === 3) {
      trunk(c, mix(shell, '#ffffff', 0.1), shell);
      strips(c, 38, [shell, AIR.dark, shell], true);
      belt(c, WATER.glow[1]);
      core(c);
      return;
    }
    trunk(c, WATER.dark, WATER.deep);
    strips(c, level === 1 ? 38 : 46, [WATER.mid, AIR.main, WATER.main], level === 2);
    belt(c);
    rows(c, 'scale', [WATER.dark, WATER.mid], [WATER.main, level === 1 ? '#4aa0ea' : WATER.light]);
    necklace(c, level === 1 ? AIR.main : WATER.glow[1], WATER);
  },
  head(c) {
    const { brush, level, sway } = c;
    fin(brush, sway, pick(level, 0.85, 1.08, 1.32), level > 1);
    hood(c);
    hornedSkull(brush, skullOf(c, WATER, WATER));
  },
};

// ---------- Stone Bearer: the mountain takes over ----------

function stoneArm({ brush, b, level, shell, trim }: Moment, { from, joint, end }: Limb, isFar: boolean): void {
  const w = b.limb;
  const r = b.hand;
  if (level === 3) {
    // The fists have come off. A stream holds them.
    const path = [from, joint, end];
    brush.light(tube(path, [w * 0.6, w, w * 0.6]), '#175fc4');
    brush.light(tube(path, [w * 0.44, w * 0.8, w * 0.44]), WATER.glow[2]);
    brush.light(tube(path, [w * 0.2, w * 0.4, w * 0.2]), WATER.glow[1]);
    brush.light(tube(path, [w * 0.06, w * 0.14, w * 0.06]), '#ffffff');
  } else {
    brush.fill(tube([from, joint, end], [w * 1.25, w * 1.1, w * 0.85]), shaded(isFar, '#55753a'), { size: 0.7 });
    for (const k of [0.3, 0.5]) { const [a, z] = [between(joint, end, k), between(joint, end, k + 0.09)]; brush.fill(tube([a, z], [w * 1.2, w * 1.15]), shaded(isFar, level === 2 ? trim.light : trim.main), { size: 0.4 }); }
  }
  const dark = (isFar ? 0.22 : 0) + (level === 3 ? 0.2 : 0);
  brush.at(end, Math.atan2(end[1] - joint[1], end[0] - joint[0]), () => {
    const stone = (color: string) => mix(color, '#2a2838', dark);
    const fist: Point[] = [[-r * 1.15, -r * 0.7], [-r * 0.4, -r * 1.1], [r * 0.7, -r * 0.98], [r * 1.22, -r * 0.2], [r * 0.98, r * 0.8], [-r * 0.1, r * 1.1], [-r * 1.05, r * 0.7]];
    brush.fill(poly(fist), stone(STONE.main), {
      to: stone(STONE.dark), axis: [0, -r, 0, r], size: Math.min(1, r / 24),
      inside: () => {
        brush.light(poly([[-r * 1.2, -r * 0.6], [-r * 0.4, -r * 1.2], [r * 0.8, -r * 1.1], [r * 1.2, -r * 0.3], [r * 0.5, -r * 0.5], [-r * 0.3, -r * 0.4]]), stone(STONE.light));
        // Knuckles.
        for (const k of [-0.3, 0.16, 0.6]) brush.stroke([[r * 1.2, r * k], [r * 0.62, r * (k + 0.04)]], stone(STONE.deep), Math.max(1.6, r * 0.09), 0.8);
        if (level > 1) brush.light(blob([[-r * 1.2, -r * 0.5], [-r * 0.5, -r * 1.2], [r * 0.5, -r * 1.15], [r * 0.2, -r * 0.62], [-r * 0.2, -r * 0.76], [-r * 0.6, -r * 0.4]], 7), EARTH.light, EARTH.mid, [0, -r, 0, -r * 0.4]);
      },
    });
    if (level > 1) brush.crack([[-r * 0.8, r * 0.3], [-r * 0.2, -r * 0.05], [r * 0.12, r * 0.45], [r * 0.6, r * 0.2]], r * 0.26, level === 3 ? EARTH.glow : WATER.glow);
  });
  if (!isFar) boulder(brush, [from[0] - 2, from[1] - 4], b.shoulders * pick(level, 0.24, 0.29, 0.28), { dark: level === 3 ? 0.2 : 0, crack: level > 1 ? (level === 3 ? EARTH.glow : WATER.glow) : null, ...(level === 3 ? { tint: shell } : {}) });
}

const bearer: Style = {
  behind({ brush, b, level, time }) {
    const top = -b.torso;
    const w = b.shoulders * 0.62;
    const back: Point[] = level === 1
      ? [[-w, 4], [-w * 1.16, top * 0.66], [-w * 0.72, top * 1.18], [0, top * 1.24], [w * 0.5, top * 1.12], [w * 0.5, 0]]
      : [[-w, 4], [-w * 1.18, top * 0.7], [-w * 0.75, top * 1.34], [-w * 0.1, top * 1.5], [w * 0.5, top * 1.2], [w * 0.5, 0]];
    if (level === 2) {
      monolith(brush, [-w * 0.95, top * 0.5], 34, 80, -20, { dark: 0.25 });
      monolith(brush, [-w * 0.3, top * 0.7], 42, 96, -10, { dark: 0.12, crack: WATER.glow });
    } else if (level === 3) {
      // It carries a mountain, with a spring at the top.
      monolith(brush, [w * 0.72, top * 0.7], 48, 122, 22, { dark: 0.4 });
      monolith(brush, [-w * 1.15, top * 0.35], 50, 118, -40, { dark: 0.36 });
      monolith(brush, [-w * 0.72, top * 0.6], 60, 158, -26, { dark: 0.22, crack: EARTH.glow });
      monolith(brush, [w * 0.05, top * 0.8], 68, 178, 0, { dark: 0.12 });
      const run = (k: number) => Math.sin(time * TAU + k) * 2;
      brush.stream([[-w * 0.3, top * 2.42], [-w * 0.42 + run(0), top * 1.8], [-w * 0.52 + run(1), top * 1.2], [-w * 0.7, top * 0.5]], [9, 21, 26, 30], time);
      // A small wood grows up there.
      for (const [x, y, s] of [[w * 0.34, top * 2.62, 1], [w * 0.62, top * 2.4, 0.7], [-w * 1.02, top * 2.16, 0.75]] as const) brush.at([x, y], 0, () => {
        brush.light(tube([[0, 4], [0, -8]], [4, 3]), '#5a3a2c');
        for (const [r, y2] of [[13, -6], [10, -16], [6, -25]] as const) brush.fill(poly([[-r, y2], [0, y2 - 14], [r, y2]]), '#4f8f45', { size: 0.4 });
      }, s);
    }
    brush.fill(poly(back), '#77766c', {
      to: '#46474f', axis: [0, top * 1.4, 0, 0],
      inside: () => {
        brush.light(poly([[-w * 1.3, 4], [-w * 1.2, top * 0.7], [-w * 0.7, top * 0.86], [-w * 0.62, 4]]), '#8f8e82');
        brush.light(blob([[-w * 1.3, top * 0.62], [-w * 0.86, top * 1.5], [-w * 0.1, top * 1.66], [w * 0.7, top * 1.24], [w * 0.3, top * 1.06], [0, top * 1.2], [-w * 0.24, top * 0.94], [-w * 0.5, top * 1.06], [-w * 0.72, top * 0.6], [-w * 0.94, top * 0.76]], 7), EARTH.light, EARTH.mid, [0, top * 1.5, 0, top * 0.7]);
      },
    });
    for (let i = 0; i < 4; i++) brush.light(disc(-w * (0.95 - i * 0.24), top * (0.94 + i * 0.13), 3), i % 2 ? '#fff3c4' : '#ffb35c');
  },
  trail(c) {
    const s = pick(c.level, 1, 1.25, 1.5);
    const p = clamp((c.phase - 0.38) / 0.26);
    if (p <= 0 || p >= 1) return;
    // Both fists come down in one arc around the chest.
    const [x, y] = c.local(0, -c.b.torso * 0.84);
    const [r, end] = [c.b.arm * 1.16, -1.7 + 2.7 * Math.min(1, p * 1.7)];
    const from = Math.max(-1.9, end - 2.4 * (1 - p * 0.6));
    const path = Array.from({ length: 12 }, (_, i): Point => { const a = end - ((end - from) * i) / 11; return [x + Math.cos(a) * r, y + Math.sin(a) * r]; });
    const power = Math.sin(p * Math.PI) ** 0.7;
    for (const [w, color] of [[40, EARTH.glow[2]], [25, EARTH.glow[1]], [9, c.level > 1 ? '#e8feff' : EARTH.glow[0]]] as const) c.brush.light(tube(path, path.map((_, i) => Math.max(0.5, w * s * power * (1 - i / 11) ** 0.7))), color);
  },
  body(c) {
    const { brush, b, level, shell, trim, sway } = c;
    const { torso: h, shoulders: sw, hips: hw } = b;
    trunk(c, level === 3 ? mix(shell, '#ffffff', 0.08) : EARTH.mid, level === 3 ? shell : EARTH.deep);
    if (level < 3) {
      // Slabs roped across a broad chest.
      const slab = (points: readonly Point[], color: Color, lit: Color) => { brush.fill(poly(points), color, { size: 0.6, inside: () => { brush.light(poly([points[0] as Point, points[1] as Point, between(points[1] as Point, points[2] as Point, 0.4), between(points[0] as Point, points[3] as Point, 0.3)]), lit); } }); };
      slab([[-sw * 0.38, -h * 0.9], [sw * 0.02, -h * 0.97], [sw * 0.06, -h * 0.5], [-sw * 0.3, -h * 0.42]], STONE.main, STONE.light);
      slab([[sw * 0.08, -h * 0.96], [sw * 0.42, -h * 0.86], [sw * 0.36, -h * 0.44], [sw * 0.11, -h * 0.5]], STONE.mid, STONE.main);
      brush.stroke([[-sw * 0.46, -h * 0.66], [0, -h * 0.72], [sw * 0.46, -h * 0.66]], '#c99a63', 5);
      brush.stroke([[-sw * 0.2, -h * 0.94], [-sw * 0.12, -h * 0.4]], '#c99a63', 4);
      if (level === 2) brush.crack([[-sw * 0.3, -h * 0.56], [-sw * 0.16, -h * 0.62], [-sw * 0.06, -h * 0.52]], 6, WATER.glow);
    } else core(c);
    strips(c, 32, level === 3 ? [shell, trim.main, shell] : [EARTH.mid, trim.main, EARTH.main], false, 2.1);
    brush.fill(tube([[-hw * 0.56, -5], [0, 0], [hw * 0.58, -5]], [12, 14, 12]), LEATHER, { size: 0.6 });
    boulder(brush, [hw * 0.1, -2], 10, { moss: false, tint: trim.light });
    for (const x of [-0.34, 0.4]) brush.light(disc(hw * x + sway(x) * 0.1, 10, 4.5, 6), trim.light);
  },
  head(c) {
    const { brush, level } = c;
    wideHorns(brush, pick(level, 0.62, 1, 1.3), WATER);
    hood(c);
    broadSkull(brush, skullOf(c, WATER, level === 3 ? EARTH : WATER));
    if (level === 3) brush.light(blob([[-24, -62], [-8, -80], [16, -84], [40, -68], [28, -66], [20, -72], [8, -68], [-4, -72], [-14, -62]], 7), EARTH.light, EARTH.mid, [0, -82, 0, -62]);
  },
};

const STYLES: Record<LevelledUnit, Style> = { melee: dancer, ranged: slinger, antiArmor: spear, armored: bearer };
