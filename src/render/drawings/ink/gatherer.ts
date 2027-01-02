// The gatherers: small folk of a warm island, with bare arms and feet, a wrapped cloth, and a light hood with round ears.
// They don't fight, so they wear no bone. What they dig up glows in the basket on their back.
import type { ElementType } from '../../../sim';
import { GATHERING } from '../poses';
import { arm, crestOf, fist, flesh, lagOf, leg, skirt } from './body';
import { crystal, flame, LAMPS, type Lamp } from './home';
import { ink, light, M, type Material, part, turnedAway } from './kit';
import { type Build, chestAt, gripAt, hipAt, type Limb, type Pose, posed, STRIDE, type Tracks, walking } from './motion';
import { angle, at, between, blendOf, brushed, type Corner, css, curve, form, type G, halo, inside, luck, nth, oval, plus, type Point, ribbon, shine, sprite, stroke, TAU } from './paint';
import type { Character, Moment } from './record';
import { onStage } from './stage';
import { feather } from './windSlinger';

const BUILD: Build = { leg: 48, foot: 15, ankle: 7, torso: 38, shoulders: 32, hips: 26, arm: 50, neck: 1, head: 0.94, thick: 0.85, shaft: true };
export const GATHERER_STRIDE = STRIDE * BUILD.leg;

const REST: Pose = {
  hipX: 0, hipY: 0.9, lean: 0.06, yaw: 0.7, head: 0, nearX: 0.56, nearY: 0.12, nearTurn: 1.4, farX: 0.34, farY: 0, farTurn: 0,
  nearFoot: -0.26, nearLift: 0, nearRoll: 0, farFoot: 0.24, farLift: 0, farRoll: 0,
};
/** The shovel goes in, is pushed down, and throws what it found over the shoulder into the basket. */
const { dig: DIG, fling: FLING, caught: CAUGHT } = GATHERING;
const WORK: Tracks = {
  hipX: [[0, 0], [0.17, -0.1], [DIG, 0.16], [0.42, 0.2], [FLING, -0.08], [0.72, -0.1], [1, 0]],
  hipY: [[0, 0.86], [0.17, 0.95], [DIG, 0.76], [0.42, 0.68], [0.52, 0.78], [FLING, 0.96], [0.72, 0.93], [1, 0.86]],
  lean: [[0, 0.14], [0.17, -0.08], [DIG, 0.5], [0.42, 0.58], [0.52, 0.34], [FLING, -0.16], [0.72, -0.14], [1, 0.14]],
  yaw: [[0, 0.7], [0.17, 1], [DIG, 0.2], [0.42, 0.2], [FLING, 0.9], [0.72, 1], [1, 0.7]],
  head: [[0, 0.02], [0.17, 0.06], [DIG, -0.16], [0.42, -0.12], [FLING, -0.12], [CAUGHT, -0.16], [0.88, 0.04], [1, 0.02]],
  nearX: [[0, 0.1], [0.17, -0.26], [DIG, 0.3], [0.42, 0.36], [0.52, 0.36], [FLING, 0.56], [0.7, 0.5], [0.86, 0.34], [1, 0.1]],
  nearY: [[0, 0.5], [0.17, 0.16], [DIG, 0.2], [0.42, 0.3], [0.52, 0.5], [FLING, 0.06], [0.7, 0], [0.86, 0.34], [1, 0.5]],
  nearTurn: [[0, 0.16], [0.17, 0.02], [DIG, 0.84], [0.42, 0.96], [0.52, 0.1], [FLING, -1.2], [0.7, -1.62], [0.86, -0.7], [1, 0.16]],
  farX: [[0, 0.56], [0.42, 0.5], [0.52, 0.6], [FLING, 0.34], [0.7, 0.3], [1, 0.56]],
  nearFoot: [[0, -0.4], [1, -0.4]], farFoot: [[0, 0.46], [1, 0.46]],
  nearRoll: [[0, 0.05], [DIG, 0.45], [0.42, 0.5], [FLING, 0], [1, 0.05]],
};

function poseAt(action: string, phase: number): Pose {
  const a = phase * TAU;
  if (action === 'work') return posed(REST, WORK, phase);
  if (action === 'walk') {
    // Short legs, so it bounces. The shovel lies over the shoulder.
    const s = Math.cos(a - 0.5);
    return { ...REST, ...walking(phase, 0.86, 0.05), lean: 0.16 + 0.03 * Math.cos(a * 2), yaw: 0.66 + 0.2 * s, head: 0.03 * Math.cos(a * 2 - 1.2), nearX: 0.18 + 0.06 * s, nearY: 0.52 + 0.05 * Math.cos(a * 2), nearTurn: -0.5 + 0.05 * s, farX: 0.5 };
  }
  if (action === 'wave') {
    // Leans on its shovel and waves with the other hand, with a small bounce for each time.
    const s = Math.sin(a);
    return { ...REST, hipX: 0.03 * s, hipY: 0.9 + 0.035 * Math.cos(a * 2), lean: -0.08 + 0.05 * s, head: -0.08 + 0.07 * Math.sin(a - 0.5), farFree: 1, farX: 0.96 + 0.2 * s, farY: -0.62 + 0.14 * s, farTurn: -1.5 + 0.5 * Math.sin(a - 0.4) };
  }
  // Leans on its shovel, looks around and breathes.
  return { ...REST, hipX: 0.03 * Math.sin(a), hipY: 0.9 - 0.02 * Math.sin(a * 2), head: 0.07 * Math.sin(a - 0.8), lean: 0.06 + 0.015 * Math.sin(a * 2 - 0.6) };
}

interface Cloth { cloak: Material; dark: Material; trim: Material; lamp: Lamp; shine: string }
/** Warm and bright, so that bare arms and legs can be seen at night. */
const SUNNY: Material = { hi: '#ffc797', base: '#d99463', low: '#a05c46', deep: '#5a2c28' };
const SHELL: Material = { hi: '#fffaf0', base: '#ead8c0', low: '#b08e80', deep: '#4b3236' };
const CLOTHS: Record<ElementType, Cloth> = {
  fire: { cloak: M.HIDE, dark: M.LINING, trim: M.ROPE, lamp: LAMPS.fire, shine: '#ffb878' },
  water: { cloak: M.TIDE, dark: M.DEEP, trim: SHELL, lamp: LAMPS.water, shine: '#a8e6ff' },
  earth: { cloak: M.MOSS, dark: M.LEAF, trim: M.ROPE, lamp: LAMPS.earth, shine: '#eaffb0' },
  air: { cloak: M.PLUME, dark: M.CLOUD, trim: M.TIP, lamp: LAMPS.air, shine: '#d0fff0' },
};

// ---------- Parts ----------

/** What it has found so far, over the rim of the basket. */
function cargo(g: G, element: ElementType, now: Moment): void {
  const { lamp } = CLOTHS[element];
  halo(g, 0, -28, 34, lamp.glow, 0.6);
  if (element === 'earth') { for (const [x, h, lean] of [[-10, 26, -0.35], [8, 24, 0.3], [-1, 34, 0]] as const) crystal(g, [x, -14], h, lamp, lean); return; }
  if (element === 'air') {
    for (const [x, turn, tip] of [[-8, -2, true], [7, -1.2, false]] as const) feather(g, [x, -16], turn + now.wave(0.5, x) * 0.05, 27, 10, M.PLUME, tip ? M.TIP : M.CLOUD);
    for (let i = 0; i < 3; i++) { const s = now.wave(0.5, i * 2) * 4; brushed(g, [[-14 + i * 9, -18], [-18 + i * 11 + s, -30], [-8 + i * 11 - s, -37], [-2 + i * 10, -31]], css(['#3fd0c4', '#ffffff', '#b4fff0'][i] ?? '#ffffff', 0.95), 6, 0.9); }
    return;
  }
  for (const [x, y, r] of [[-9, -21, 9], [8, -20, 8.5], [-1, -28, 9.5]] as const) lump(g, [x, y], r, lamp);
}
function lump(g: G, [x, y]: Point, r: number, lamp: Lamp): void {
  halo(g, x, y, r * 2.1, lamp.glow, 0.6);
  g.fillStyle = lamp.deep; g.fill(oval(x, y, r * 1.18).path);
  const ball = oval(x, y, r);
  g.fillStyle = lamp.glow; g.fill(ball.path);
  inside(g, ball, () => { brushed(g, [[x - r, y - r * 0.1], [x - r * 0.1, y - r * 0.75], [x + r * 0.8, y - r * 0.4]], lamp.hot, r, 0.5); });
  g.fillStyle = lamp.core; g.fill(oval(x - r * 0.25, y - r * 0.4, r * 0.34, r * 0.26).path);
}
function basket(g: G): void {
  sprite(g, `gatherer-basket-${css(light.color)}`, [-26, -28, 26, 34], (s) => {
    part(s, form([[-19, -18, true], [19, -18, true], [17, 10], [12, 26], [-12, 26], [-17, 10]]), M.ROPE, { drop: 0, size: 0.8, paint: () => {
      for (let row = 0; row < 7; row++) for (let i = -4; i < 5; i++) { const [x, y] = [i * 6 + (row % 2) * 3, -12 + row * 6.4]; brushed(s, [[x - 4, y + 1], [x, y - 1], [x + 4, y + 1]], ink(row % 2 === 0 ? M.WOOD.low : M.ROPE.hi, 0.95), 3.4, 0.5); }
    } });
    part(s, ribbon([[-21, -18], [0, -15], [21, -18]], [6.5, 7.5, 6.5]), M.WOOD, { drop: 2, size: 0.3, paint: () => { for (let i = -6; i < 7; i++) stroke(s, [[i * 3.6 - 1.6, -11], [i * 3.6 + 1.6, -22]], ink(M.ROPE.hi, 0.9), 1.5); } });
  });
}

function shovel(g: G, { at: place, turn }: { at: Point; turn: number }, trim: Material, element: ElementType): void {
  at(g, place, turn, () => { sprite(g, `gatherer-shovel-${element}`, [-26, -20, 92, 20], (s) => {
    part(s, ribbon([[-18, 0], [10, 0.6], [56, 0]], [5, 5.6, 6]), M.WOOD, { drop: 0, size: 0.35, turn: 0, grain: 1 });
    part(s, ribbon([[-20, -7], [-18, 0], [-20, 7]], [5, 6, 5]), M.WOOD, { drop: 1, size: 0.25 });
    part(s, form([[49, -11], [62, -13], [76, -10], [87, 0, true], [76, 10], [62, 13], [49, 11]]), M.STONE, { drop: 2, size: 0.7, paint: () => { brushed(s, [[52, -5], [66, -7], [82, -1]], ink('#ffffff', 0.9), 3, 0.5); stroke(s, [[54, 0], [78, 0]], ink(M.STONE.deep, 0.8), 1.8); } });
    for (const x of [44, 48, 52]) part(s, ribbon([[x - 1, -7], [x + 1, 0], [x - 1, 7]], [3, 3.4, 3]), trim, { drop: 1.2, size: 0.2, grain: 0 });
  }); });
}

/** A cord with shells around the wrist. */
const bracelet = (trim: Material, far: boolean) => (s: G): void => { for (const x of [15, 19]) part(s, ribbon([[x - 1, -7.6], [x + 1, 0], [x - 1, 7.6]], [3.6, 4, 3.6]), turnedAway(trim, far), { drop: 1.2, size: 0.2, grain: 0 }); };

/** Two thin cords, and nothing on its feet. */
function anklet(g: G, { joint, end }: Limb, trim: Material): void {
  for (const k of [0.72, 0.84]) at(g, between(joint, end, k), angle(joint, end), () => { brushed(g, [[-0.6, -5.6], [1, 0], [-0.6, 5.6]], ink(trim.low), 3, 0.1); brushed(g, [[-0.6, -5.4], [1, 0], [-0.6, 5.4]], ink(trim.hi), 1.7, 0.1); });
}

/** Bare to the waist, with the straps of the basket and a cord of shells. */
function chest(s: G, { trim }: Cloth): void {
  part(s, form([[-14, -33], [0, -40], [14, -33], [14.5, -20], [11, -6], [13, 8], [0, 12], [-13, 8], [-11, -6], [-14.5, -20]]), SUNNY, { drop: 0, size: 0.9, turn: 1.5, paint: () => {
    brushed(s, [[-10, -19], [-1, -16], [3, -17], [12, -20]], ink(SUNNY.low, 0.7), 2.4); brushed(s, [[2, -30], [1.6, -14], [2, 2]], ink(SUNNY.low, 0.6), 2);
  } });
  for (const k of [-1, 1]) { brushed(s, [[k * 10, -38], [k * 12, -24], [k * 9, -6]], ink(M.LEATHER.deep), 5, 0.1); brushed(s, [[k * 10, -38], [k * 12, -24], [k * 9, -6]], ink(M.LEATHER.hi), 2.8, 0.1); }
  const cord = curve([[-11, -36], [-6, -27], [2, -23], [9, -28], [12, -36]], 4);
  stroke(s, cord, ink(trim.low), 1.8, false);
  for (let i = 2; i < cord.length - 1; i += 3) part(s, oval(...nth(cord, i), 2.9, 3.5), SHELL, { drop: 1.2, size: 0.2, grain: 0 });
}

/** A cloth wrapped around the hips. Its hem swings with every step. */
function wrapped(g: G, { lines, joints: j }: Moment, { cloak, dark, trim }: Cloth): void {
  const hung = ['skirt0', 'skirt1', 'skirt2'].map((name) => lines[name] ?? []);
  const [a = [], b = [], c = []] = hung;
  const down = (line: readonly Point[], k: number): Point => nth(line, Math.round(k * (line.length - 1)));
  const left = plus(down(a, 1), [-6, 0]); const right = plus(down(c, 1), [6, 0]); const middle = down(b, 1);
  part(g, form([hipAt(j, -13, -7), hipAt(j, 0, -4), hipAt(j, 13, -7), plus(down(c, 0.5), [6, 0]), [...right, true], [...middle], [...left, true], plus(down(a, 0.5), [-6, 0])]), cloak, { drop: 3, size: 0.8, turn: 1.5, origin: j.hip, paint: () => {
    for (const k of [0.1, 0.36, 0.64, 0.88]) { const top = hipAt(j, -12 + k * 24, -5); const low: Point = [left[0] + (right[0] - left[0]) * k, (left[1] + right[1]) / 2 + 4]; brushed(g, [top, [(top[0] + low[0]) / 2 + 1, (top[1] + low[1]) / 2], low], ink(cloak.deep, 0.5), 4, 0.7); }
    // A woven border, with a row of leaves over it.
    const hem = curve([plus(left, [-2, -4]), plus(middle, [0, -4]), plus(right, [2, -4])], 8);
    brushed(g, hem, ink(dark.low), 9, 0.05); brushed(g, hem.map(([x, y]): Point => [x, y - 4.5]), ink(trim.hi), 1.8, 0.05);
    for (let i = 1; i < hem.length - 1; i += 2) { const [x, y] = nth(hem, i); g.fillStyle = ink(trim.hi); g.fill(form([[x - 2.6, y + 2.4, true], [x, y - 2.6, true], [x + 2.6, y + 2.4, true]]).path); }
    for (let i = 2; i < hem.length - 1; i += 4) { const [x, y] = nth(hem, i); brushed(g, [[x - 4, y - 10], [x, y - 13], [x + 4, y - 16]], ink(trim.hi, 0.85), 4, 0.9); }
  } });
  // Its end is folded over and tied at the side.
  const knot = hipAt(j, 9, -5); const end = plus(down(c, 0.86), [-1, 0]);
  part(g, form([plus(knot, [-4, 0]), plus(knot, [4, 0]), plus(end, [6, -3]), [...plus(end, [1, 5]), true], plus(end, [-4, -4])]), dark, { drop: 2, size: 0.4 });
  at(g, j.hip, j.hipLean, () => { part(g, ribbon([[-14, -8], [0, -4.5], [14, -8]], [6, 6.6, 6]), trim, { drop: 1.5, size: 0.3 }); });
  part(g, oval(...knot, 4.6, 4), dark, { drop: 2, size: 0.3 });
}

/** A flower of five petals, tucked behind an ear. */
function flower(s: G, place: Point, size: number): void {
  at(s, place, 0.3, () => {
    for (let i = 0; i < 5; i++) at(s, [0, 0], (i / 5) * TAU, () => { part(s, form([[0, 0, true], [-4.6, -6], [-2.4, -12], [3.4, -11.6], [4.4, -5]]), SHELL, { drop: 1, size: 0.25, grain: 0, paint: () => { brushed(s, [[0, 0], [0, -5]], '#ffbe4c', 4, 0.7); } }); });
    s.fillStyle = '#ff9a3c'; s.fill(oval(0, 0, 2.3).path);
  }, size);
}

/** Thin cloth around the head, held by a woven band. The face stays in the dark. */
function headcloth(s: G, { cloak, dark, trim }: Cloth): void {
  part(s, form([[-19, 4], [-30, -10], [-33, -36], [-23, -59], [-3, -67], [19, -61], [31, -42], [31, -22], [24, -7], [11, 0], [-3, 0], [-9, 5], [-20, 9, true]]), cloak, { drop: 0, size: 1.3, turn: 2, paint: () => {
    for (const [line, w] of [[[[-2, -68], [-17, -46], [-19, -18], [-12, 8]], 7], [[[-18, -62], [-28, -38], [-27, -10]], 5]] as [Point[], number][]) { brushed(s, line, ink(cloak.deep, 0.45), w, 0.8); brushed(s, line.map(([x, y]): Point => [x + 5, y]), ink(cloak.hi, 0.5), w * 0.4, 0.8); }
    for (const [x, y] of [[-26, -26], [-22, -42], [-13, -55], [-24, -11]] as const) brushed(s, [[x - 3, y + 2], [x, y], [x + 3, y - 3]], ink(trim.hi, 0.8), 3.4, 0.9);
  } });
  const face = form([[-10, -41], [6, -46], [25, -42], [30, -26], [24, -9], [9, -1], [-6, -7], [-14, -24]]);
  s.fillStyle = blendOf(s, [10, -46, 10, 0], ['#040108', '#0d0410', '#1c0a18']); s.fill(face.path);
  // The band runs around the forehead and hangs loosely below the chin.
  part(s, ribbon([[-15, -20], [-11, -40], [6, -48], [25, -44], [32, -28]], [3, 6.5, 7.5, 6.5, 3]), dark, { drop: 2, size: 0.3, paint: () => { for (let i = 0; i < 8; i++) { const [x, y] = nth(curve([[-15, -20], [-11, -40], [6, -48], [25, -44], [32, -28]], 2), i); stroke(s, [[x - 1.6, y + 2], [x, y - 2], [x + 1.6, y + 2]], ink(trim.hi), 1.4, false); } } });
}

function head(g: G, now: Moment, element: ElementType): void {
  const cloth = CLOTHS[element];
  const { cloak, dark, lamp } = cloth;
  const lag = lagOf(now, BUILD.head);
  at(g, now.joints.neck, now.joints.head, () => {
    for (const [name, x, y, far, k] of [['far', 19, -59, true, 0.16], ['near', -18, -56, false, 0.22]] as const) at(g, plus([x, y], [lag[0] * k, lag[1] * k]), (x / 60) + lag[0] * 0.012, () => { sprite(g, `gatherer-ear-${element}-${name}`, [-22, -26, 22, 18], (s) => {
      part(s, oval(0, -4, 13.4, 14.4), turnedAway(cloak, far), { drop: 0, size: 0.6 });
      part(s, oval(1.5, -2.4, 7.8, 9), turnedAway(dark, far), { drop: 2, size: 0.4, paint: () => { s.fillStyle = css('#08040c', 0.45); s.fill(oval(1.5, 2, 6, 7).path); } });
    }); });
    sprite(g, `gatherer-hood-${element}`, [-60, -100, 60, 34], (s) => { headcloth(s, cloth); flower(s, [-15, -51], 0.95); });
    const blinks = now.action === 'idle' && now.phase > 0.9 && now.phase < 0.96;
    const wide = now.action === 'work' && now.phase > FLING && now.phase < CAUGHT + 0.08 ? 1.14 : 1;
    for (const [x, k] of [[0, 1], [19, 0.92]] as const) {
      halo(g, x, -23, 21, lamp.glow, 0.75);
      shine(g, oval(x, -23, 6.9 * k, blinks ? 1.2 : 8.6 * k * wide), lamp.hot, lamp.glow, 8);
      if (!blinks) { g.fillStyle = lamp.core; g.fill(oval(x + 0.6, -22, 4.6 * k, 5.8 * k * wide).path); g.fillStyle = '#ffffff'; g.fill(oval(x + 2, -26.5, 1.9, 2.3).path); }
    }
  }, BUILD.head);
}

/** One thing that it dug up. */
function find(g: G, [x, y]: Point, size: number, element: ElementType, now: Moment): void {
  const { lamp } = CLOTHS[element];
  if (element === 'water') { lump(g, [x, y], 11 * size, lamp); return; }
  halo(g, x, y, 26 * size, lamp.glow, 0.7);
  at(g, [x, y], now.phase * 9, () => {
    if (element === 'earth') { for (const a of [-1.9, 0.2, 2.2]) at(g, [Math.sin(a) * 4, -Math.cos(a) * 4], a, () => { crystal(g, [0, 4], 20, lamp, 0); }); return; }
    if (element === 'air') { for (const [i, color] of ['#1f6a78', '#3fd0c4', '#d2fff4', '#ffffff'].entries()) brushed(g, Array.from({ length: 12 }, (_, n): Point => { const a = n * 0.62; const d = 1.5 + n * 1.1; return [Math.cos(a) * d, Math.sin(a) * d]; }), color, [10, 7.5, 4.5, 2][i] ?? 2, 0.8); return; }
    const coal = form([[-11, 2, true], [-7, -9, true], [3, -11, true], [11, -3, true], [8, 8, true], [-4, 11, true]]);
    shine(g, coal, lamp.glow, lamp.glow, 10); g.lineWidth = 3; g.strokeStyle = '#1c0810'; g.stroke(coal.path);
    g.fillStyle = '#3a1218'; for (const p of [[[-9, 1], [-5, -7], [0, -3], [-3, 3]], [[2, -9], [9, -3], [5, 0], [1, -4]], [[-3, 9], [1, 3], [7, 3], [6, 7]]] as Point[][]) g.fill(form(p.map(([a, b]): Corner => [a, b, true])).path);
    brushed(g, [[-5, 5], [0, 0], [8, 2]], lamp.core, 2.6, 0.5);
  }, size);
}

/** What sprays from the ground, and what flies into the basket. */
function harvest(g: G, now: Moment, element: ElementType, into: Point): void {
  const { lamp } = CLOTHS[element];
  const { phase, joints: { nearGrip } } = now;
  const tip = gripAt(nearGrip, 68);
  if (phase > DIG + 0.05 && phase < FLING) find(g, gripAt(nearGrip, 66, -5), Math.min(1, (phase - DIG - 0.05) / 0.08), element, now);
  const spray = (phase - DIG + 0.02) / 0.24;
  if (spray > 0 && spray < 1) for (let i = 0; i < 12; i++) {
    const [x, y] = [84 + (i - 5) * 8 * spray, -3 - (30 + luck(i) * 34) * 4 * spray * (1 - spray)];
    const r = (2.4 + luck(i * 3) * 4) * (1 - spray * spray);
    g.fillStyle = css(lamp.deep); g.fill(oval(x, y, r * 1.3).path); g.fillStyle = [lamp.core, lamp.hot, lamp.glow, '#8a6a58'][i % 4] ?? lamp.hot; g.fill(oval(x, y, r).path);
  }
  const fly = (phase - FLING) / (CAUGHT - FLING);
  if (fly < 0 || fly > 1) return;
  const where = (k: number): Point => [tip[0] + (into[0] - tip[0]) * k, tip[1] + (into[1] - tip[1]) * k - Math.sin(k * Math.PI) * 48];
  brushed(g, Array.from({ length: 6 }, (_, i) => where(Math.max(0, fly - 0.3 + i * 0.06))), css(lamp.glow, 0.8), 11, 0.7);
  find(g, where(fly), 1 - fly * 0.2, element, now);
}

export const gathererOf = (element: ElementType): Character => {
  const cloth = CLOTHS[element];
  const { trim, lamp } = cloth;
  return {
    build: BUILD, poseAt, fires: [], tips: () => [],
    chains: {
      skirt0: skirt(-11, 0.16, 27), skirt1: skirt(0, 0, 30), skirt2: skirt(10, -0.14, 26), crest: crestOf(BUILD.head),
    },
    draw: (g, now) => {
      const { joints: j } = now;
      const back = chestAt(j, -25, 20);
      const into = plus(back, [0, -24]);
      if (element === 'fire') { halo(g, ...into, 40, lamp.glow, 0.5); const calm = { ...now, ground: now.ground * 0.25 }; flame(g, plus(into, [-7, 4]), 0.62, calm, 3); flame(g, plus(into, [6, 5]), 0.55, calm, 8); }
      light.color = cloth.shine;
      flesh.m = SUNNY;
      const bare = { from: 1, turns: 0, materials: [] };
      onStage(g, (body) => {
        at(body, back, j.lean * 0.8 - 0.08, () => { if (element !== 'fire') cargo(body, element, now); basket(body); });
        arm(body, j.far, true, `gatherer-${element}`, bracelet(trim, true), BUILD.thick);
        leg(body, j.farLeg, BUILD, true, `gatherer-${element}`, bare); leg(body, j.nearLeg, BUILD, false, `gatherer-${element}`, bare);
        anklet(body, j.nearLeg, trim);
        at(body, j.hip, j.hipLean + j.lean * 0.4, () => { sprite(body, `gatherer-chest-${element}`, [-34, -50, 34, 22], (s) => { chest(s, cloth); }); });
        wrapped(body, now, cloth);
        shovel(body, j.nearGrip, trim, element);
        fist(body, j.farGrip, true, BUILD.thick);
        arm(body, j.near, false, `gatherer-${element}`, bracelet(trim, false), BUILD.thick); fist(body, j.nearGrip, false, BUILD.thick);
        head(body, now, element);
      });
      flesh.m = M.SKIN;
      if (now.action === 'work') harvest(g, now, element, into);
    },
  };
};
