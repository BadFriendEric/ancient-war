// The Hawk Rider: a Great Hawk of Air whose feathers end in embers, and a small hunter with a long lance on its back. Its
// poses are those of version 2.
import { clamp, lerp } from '../draw';
import { hawkPose, type HawkMove } from '../fine/creatures/hawk';
import { wingsOf } from '../fine/creatures/parts';
import { STRIKE } from '../poses';
import { dissolve, flakes, flowing, rake, streamer } from './beasts';
import { arm, type Face, fist, type Glow, eyes, hood, leg as humanLeg, skull, torso, belt } from './body';
import { cracks, LAMPS, sign, TRIBE, type Tribe } from './home';
import { FIRE, ink, lashing, light, M, type Material, part, turnedAway } from './kit';
import { type Build, ease, type Joints, limb, type Pose, solve } from './motion';
import { angle, at, between, brushed, css, curve, form, type G, halo, luck, muscle, nth, oval, plus, type Point, ribbon, shine, sprite, turned } from './paint';
import type { Character, Moment } from './record';
import { onStage } from './stage';
import { feather } from './windSlinger';

const SKY: Material = { hi: '#a6efe6', base: '#3f97a0', low: '#235a6e', deep: '#0b2333' };
const NIGHT: Material = { hi: '#5aa6b4', base: '#25596b', low: '#173b4d', deep: '#081a27' };
const COAL: Material = { hi: '#ffd070', base: '#ff7a2a', low: '#b8371c', deep: '#4a1018' };
const TIMES: Record<HawkMove, number> = { idle: 2, walk: 1, fly: 1, land: 1, attack: 1, cheer: 1, fall: 1 };
const poseOf = (action: string, phase: number) => hawkPose(action as HawkMove, phase, phase * TIMES[action as HawkMove], flowing);
type Hawk = ReturnType<typeof poseOf>;
type On = (x: number, y: number) => Point;
const onOf = (p: Hawk): On => (x, y) => plus(p.at, turned([x, y], p.pitch));
/** Everything is a little smaller than its poses, as in version 2. */
const SIZE = 0.94;

const BUILD: Build = { leg: 60, foot: 16, ankle: 8, torso: 50, shoulders: 78, hips: 118, arm: 40, neck: 10, head: 1, thick: 0.8 };
const LANCE = { back: -86, tip: 158 };
function jointsAt(action: string, phase: number): Joints {
  const p = poseOf(action, phase);
  const on = onOf(p);
  const s = ([x, y]: Point): Point => [x * SIZE, y * SIZE];
  const foot = ([x, y]: Point) => ({ from: s(p.at), joint: s(p.at), end: [x * SIZE, y * SIZE - BUILD.ankle] as Point, roll: 0 });
  const hand = s(on(...p.hand));
  const hold = { from: s(on(4, -90)), joint: s(on(14, -80)), end: hand };
  const grip = { at: hand, turn: p.aim + p.pitch * 0.4 };
  return { hip: s(on(4, 4)), chest: s(on(-30, -34)), neck: s(on(80, -58)), lean: p.pitch, hipLean: p.pitch, head: p.turn, yaw: 1, near: hold, far: hold, nearGrip: grip, farGrip: grip, nearLeg: foot(p.nearFoot), farLeg: foot(p.farFoot) };
}

// ---------- Wings ----------

/** A wing that reaches from `s` along `span`, with feathers that trail along `back`. */
export function wing(g: G, s: Point, [vx, vy]: Point, [cx, cy]: Point, far: boolean, ragged: number, now: Pick<Moment, 'wave'>): void {
  const on = (k: number, c = 0): Point => [s[0] + vx * k + cx * c, s[1] + vy * k + cy * c];
  const bones: Point[] = [s, on(0.32, 0.06), on(0.62, -0.06), on(0.92, 0.02)];
  const spine = curve(bones, 8);
  const root = (u: number): Point => nth(spine, Math.round(u * (spine.length - 1)));
  const put = (from: Point, to: Point, wide: number, m: Material, tip: Material | null) => { const long = Math.hypot(to[0] - from[0], to[1] - from[1]); if (long > 10) feather(g, from, angle(from, to), long, wide, m, tip, far); };
  const many = 11;
  // The long feathers, from the body to the tip. Those at the tip turn outwards, and bend in the wind.
  for (let i = 0; i < many; i++) {
    const u = i / (many - 1); const [x, y] = root(u); const out = u ** 2.2;
    const trail = 1.06 - 0.5 * out + 0.1 * Math.sin(u * Math.PI); const torn = 1 - ragged * luck(i) * 0.6; const flutter = now.wave(2, i) * 2.5;
    put([x, y], [x + (cx * trail + vx * out * 0.56) * torn, y + (cy * trail + vy * out * 0.56) * torn + flutter], 27, i % 2 === 0 ? NIGHT : SKY, u > 0.2 ? COAL : null);
  }
  for (let i = 0; i < many - 1; i++) { const u = 0.03 + (i / (many - 1)) * 0.9; const [x, y] = root(u); put([x, y], [x + cx * 0.6 + vx * u * u * 0.18, y + cy * 0.6 + vy * u * u * 0.18], 24, i % 3 === 1 ? M.PLUME : SKY, null); }
  for (let i = 0; i < many - 2; i++) { const u = 0.02 + (i / (many - 2)) * 0.86; const [x, y] = root(u); put([x, y], [x + cx * 0.34 + vx * u * 0.05, y + cy * 0.34 + vy * u * 0.05], 20, i % 2 === 0 ? M.PLUME : SKY, null); }
  part(g, ribbon([[s[0] - vx * 0.06, s[1] - vy * 0.06], ...bones], [4, 26, 23, 17, 4]), turnedAway(SKY, far), { drop: far ? 0 : 3, size: 0.6, origin: s, turn: angle(s, on(1)), paint: () => { for (let i = 0; i < 34; i++) { const o = root(luck(i * 3)); brushed(g, [[o[0], o[1] - 6 + luck(i) * 10], [o[0] + cx * 0.09, o[1] + cy * 0.09 + luck(i) * 8]], ink(i % 2 === 0 ? SKY.hi : SKY.low, 0.6), 3, 0.6); } } });
}

// ---------- The hawk ----------

function talons(g: G, [x, y]: Point, turn: number, open: number, far: boolean): void {
  at(g, [x, y], turn, () => {
    for (const [a, long] of [[Math.PI - 0.5, 14], [0.5 + open * 0.5, 19], [-0.05, 24], [-0.4 - open * 0.5, 20]] as const) {
      const end: Point = [Math.cos(a) * long, Math.sin(a) * long * (open > 0.3 ? 1 : 0.5)];
      part(g, ribbon([[0, 0], between([0, 0], end, 0.5), end], [9, 8, 7]), turnedAway(M.BEAK, far), { drop: 2, size: 0.3 });
      at(g, end, a + 0.5, () => { sprite(g, `hawk-claw-${far}`, [-6, -6, 18, 8], (s) => { part(s, form([[-3, -4], [6, -2], [15, 4, true], [4, 4], [-3, 4]]), turnedAway(M.COAL, far), { drop: 2, size: 0.25 }); }); });
    }
  });
}
function leg(g: G, from: Point, [x, y]: Point, grip: number, far: boolean): void {
  const l = limb(from, [x, y - 7], 80, 1);
  part(g, ribbon([l.joint, between(l.joint, l.end, 0.5), l.end], [12, 9, 9]), turnedAway(M.BEAK, far), { drop: far ? 0 : 2, size: 0.4, paint: () => { for (let i = 1; i < 6; i++) { const o = between(l.joint, l.end, i / 6); brushed(g, [[o[0] - 6, o[1] - 1], [o[0], o[1] + 1.5], [o[0] + 6, o[1] - 1]], ink(M.BEAK.deep, 0.5), 1.4, 0.4); } } });
  talons(g, l.end, grip > 0.3 ? 0.9 - grip * 0.9 : 0, grip, far);
  part(g, muscle(l.from, l.joint, [[-0.3, 10, 12], [0, 23, 22], [0.45, 18, 16], [0.9, 8, 8], [1.12, 4, 4]]), turnedAway(SKY, far), { drop: far ? 0 : 3, size: 0.8 });
  const t = angle(l.from, l.joint);
  for (let row = 2; row >= 0; row--) for (let i = 0; i < 3; i++) { const o = plus(between(l.from, l.joint, 0.05 + row * 0.27), turned([0, (i - 1) * (13 - row * 3)], t)); feather(g, o, t + (i - 1) * 0.1, 24, 14, (i + row) % 2 === 0 ? SKY : M.PLUME, null, far); }
}
/** Body of the hawk, at its middle. */
function trunk(s: G): void {
  part(s, form([[-66, -8], [-36, -31], [14, -43], [54, -41], [75, -12], [60, 23], [14, 34], [-34, 20]]), NIGHT, { drop: 0, size: 1.2 });
  // Rows of feathers, pale with the colour of fire on its breast.
  for (let row = 7; row >= 0; row--) for (let i = 0; i < 6; i++) {
    const [x, y] = [-46 + row * 15, -30 + i * 11 + (row % 2) * 5];
    if ((x / 72) ** 2 + ((y + 4) / 36) ** 2 > 0.98) continue;
    const breast = x + y * 0.9 > 26;
    feather(s, [x + 8, y], Math.PI - 0.16 - i * 0.05, 26, 14, breast ? ((i + row) % 4 === 1 ? COAL : M.PLUME) : (i + row) % 3 === 0 ? SKY : NIGHT, null);
  }
}
/** Short, deep and hooked: made for tearing. In the space of a worn skull. */
function mask(s: G): void {
  part(s, form([[42, -66], [60, -68], [82, -56], [94, -34], [90, -4, true], [80, -19], [66, -31], [44, -33]]), M.BEAK, { drop: 2, size: 0.8, turn: 0.5, paint: () => {
    brushed(s, [[78, -50], [92, -28], [90, -2]], ink('#3a1620', 0.95), 20, 0.5); brushed(s, [[50, -62], [72, -56], [86, -38]], '#fff0c0', 3.4, 0.6); brushed(s, [[48, -38], [66, -36], [82, -22]], ink('#8f3d22', 0.8), 2.4, 0.5);
  } });
  const face: Face = { skull: [[-22, -40], [-21, -62], [-2, -78], [24, -79], [44, -70], [54, -62], [52, -46], [46, -34], [24, -31], [4, -33], [-12, -34]], teeth: [], nose: [[58, -56], [68, -52], [62, -48], [57, -50]], seams: [[[[-4, -76], [0, -68], [-5, -62], [0, -55]], 1.3], [[[30, -76], [33, -69], [30, -63]], 1]], paint: [[[[-16, -54], [-8, -47], [4, -42]], '#1f9a94', 3.4], [[[46, -68], [50, -54], [46, -38]], '#e8542c', 3.4]] };
  skull(s, face);
  // An angry brow with a point, which no other skull has.
  part(s, form([[-4, -62], [16, -75], [42, -66], [56, -56, true], [34, -57], [18, -61], [2, -55]]), M.BONE, { drop: 3, size: 0.5 });
  cracks(s, [[[6, -79], [11, -71], [6, -66], [14, -62]], [[11, -71], [20, -73]]], LAMPS.fire, 1.5);
}
export function hawkHead(g: G, p: Pick<Hawk, 'pitch' | 'turn' | 'gape'>, place: Point): void {
  at(g, place, p.pitch * 0.25 + p.turn, () => { at(g, [-9, 53], 0, () => {
    at(g, [16, -32], p.gape * 0.05, () => { sprite(g, 'hawk-jaw', [-10, -14, 60, 20], (s) => { part(s, form([[-7, -8], [22, -4], [50, 4, true], [38, 11], [12, 10], [-7, 5]]), M.BEAK, { drop: 0, size: 0.5, turn: 0.2 }); }); });
    at(g, [0, 0], -p.gape * 0.012, () => {
      sprite(g, 'hawk-mask', [-40, -100, 110, 20], mask);
      halo(g, 23, -50, 26, FIRE.glow, 0.95); shine(g, form([[12, -55, true], [24, -54], [33, -48, true], [22, -45]]), '#ffb43c', FIRE.glow, 8); g.fillStyle = '#fffbe0'; g.fill(oval(23, -50, 4.4, 2.8, 0.25).path);
    });
  }); }, 1.06);
}

// ---------- The hunter ----------

const HUNTER: Build = { leg: 66, foot: 17, ankle: 8, torso: 50, shoulders: 40, hips: 27, arm: 76, neck: 4, head: 0.9, thick: 0.82 };
const HUNTER_SIZE = 0.66;
const SEATED: Pose = { hipX: 0, hipY: 0.5, lean: 0, yaw: 0.8, head: 0, nearX: 0, nearY: 0, nearTurn: 0, farX: 0.7, farY: 0.55, farTurn: 0.3, nearFoot: 0.34, nearLift: 0, nearRoll: 0.25, farFoot: 0.5, farLift: 0, farRoll: 0 };
const GOLD: Glow = { glow: '#ff9a1c', hot: '#ffc23c', core: '#fffbe0', sockets: [[20, -50]], eyes: [[1, -21, 8.6, 0.3], [18, -21, 7.4, -0.26]] };
const BEAKED: Face = { skull: [[-20, -42], [-19, -60], [-4, -74], [16, -74], [34, -66], [50, -56], [58, -40], [55, -26, true], [47, -36], [30, -33], [12, -35], [-6, -35]], teeth: [], nose: [[42, -54], [49, -50], [46, -47], [41, -49]], seams: [[[[2, -74], [6, -67], [2, -61]], 1.1]], paint: [[[[40, -64], [50, -50], [55, -34]], '#ff7a2a', 7], [[[-10, -62], [0, -56], [8, -60]], '#1f9a94', 3]] };

function hunter(g: G, now: Moment, p: Hawk, tribe: Tribe): void {
  const on = onOf(p);
  const { cloth, mark } = TRIBE[tribe];
  const seat = on(0, -44 + p.seat);
  const tilt = p.pitch * 0.5;
  const hipY = -SEATED.hipY * HUNTER.leg - HUNTER.ankle;
  const inside = ([x, y]: Point): Point => { const [a, b] = turned([(x - seat[0]) / HUNTER_SIZE, (y - seat[1]) / HUNTER_SIZE], -tilt); return [a, b + hipY]; };
  const pose = { ...SEATED, lean: p.lean, nearTurn: p.aim + p.pitch * 0.4 - tilt };
  const { chest } = solve(pose, HUNTER);
  const reach = (to: Point): Point => [(to[0] - chest[0]) / HUNTER.arm, (to[1] - chest[1]) / HUNTER.arm];
  const [nearX, nearY] = reach(inside(on(...p.hand)));
  const [farX, farY] = reach(inside(on(50, -54)));
  const j = solve({ ...pose, nearX, nearY, farX, farY }, HUNTER);
  at(g, seat, tilt, () => { at(g, [0, -hipY], 0, () => {
    const back = (k: number, n: number): Point => [j.chest[0] - 8 - k * 14 - n * 11, j.chest[1] + 2 + n * (15 - k * 2) + now.wave(1, n * 0.9 + k) * n * 1.1];
    // A short cloak in the colours of its tribe: round for you, torn for the enemy.
    const edge = tribe === 0 ? [back(0, 4.6), back(0.7, 4.9), back(1.4, 4.5)].map(([x, y]) => [x, y] as const) : [back(0, 5.2), back(0.4, 3.9), back(0.8, 5.3), back(1.1, 3.8), back(1.5, 5)].map(([x, y]) => [x, y, true] as const);
    part(g, form([j.chest, back(0, 2), ...edge, back(1.5, 2), back(1.2, 0)]), cloth, { drop: 0, size: 0.9, paint: () => { brushed(g, [back(0.5, 0), back(0.6, 2.5), back(0.7, 5)], ink(cloth.deep, 0.6), 9, 0.6); brushed(g, [back(-0.2, 3.6), back(0.7, 3.8), back(1.7, 3.5)], ink(mark), 3, 0.2); } });
    arm(g, j.far, true, 'hunter', guard(true), 0.8); fist(g, j.farGrip, true, 0.75);
    humanLeg(g, j.nearLeg, HUNTER, false, 'hunter', { from: 0.3, turns: 6, materials: [COAL, M.LEATHER, M.ROPE] });
    torso(g, j, 'hunter', (s) => {
      for (const [y, n] of [[-30, 4], [-40, 5], [-50, 5]] as const) for (let i = 0; i < n; i++) feather(s, [(i - (n - 1) / 2) * 8.4, y - 6], Math.PI / 2 + (i - (n - 1) / 2) * -0.1, 20, 12, (i + n) % 2 === 0 ? SKY : M.PLUME, null);
      belt(s, [[-6, COAL], [0, M.LEATHER], [5, COAL]]);
    });
    at(g, j.neck, j.head - 0.06, () => {
      for (const [i, a, long] of [[0, -2.7, 64], [1, -2.96, 84], [2, -3.24, 66]] as const) feather(g, [-16, -50 + i * 13], a + now.wave(1, i) * 0.05, long, 15, i % 2 === 0 ? SKY : M.PLUME, COAL);
      sprite(g, 'hunter-hood', [-60, -100, 60, 34], (s) => { hood(s, SKY, M.PLUME); });
      sprite(g, 'hunter-skull', [-40, -100, 110, 20], (s) => { skull(s, BEAKED); });
      eyes(g, now, GOLD);
    }, HUNTER.head);
    at(g, j.nearGrip.at, j.nearGrip.turn, () => { at(g, [0, 0], 0, () => { lance(g, tribe, now); }, 1 / HUNTER_SIZE); });
    arm(g, j.near, false, 'hunter', guard(false), 0.8); fist(g, j.nearGrip, false, 0.8);
  }); }, HUNTER_SIZE);
}
const guard = (far: boolean) => (s: G): void => { part(s, form([[9, -8.6], [20, -9], [34, -6.4], [34, 6], [20, 7.6], [9, 7.8]]), turnedAway(COAL, far), { drop: 2, size: 0.45 }); for (const x of [12, 30]) lashing(s, x, 6, 9, turnedAway(M.ROPE, far)); };
function lance(g: G, tribe: Tribe, now: Moment): void {
  const sway = now.wave(1) * 3;
  // A strip of cloth below its head.
  part(g, ribbon([[104, 2], [94, 14 + sway * 0.4], [80, 22 + sway], [64, 25 + sway * 1.6]], [6, 9, 8, tribe === 0 ? 6 : 1]), TRIBE[tribe].cloth, { drop: 2, size: 0.3 });
  sprite(g, 'hawk-lance', [LANCE.back - 6, -16, LANCE.tip + 4, 16], (s) => {
    part(s, ribbon([[LANCE.back, 0], [0, -0.6], [112, 0]], [6, 8, 8]), M.WOOD, { drop: 0, size: 0.35, turn: 0, grain: 1 });
    for (const x of [-60, 30]) lashing(s, x, 14, 5.4, M.ROPE);
    part(s, form([[102, -5], [114, -13], [134, -8], [LANCE.tip, 0, true], [134, 7], [114, 12], [102, 5]]), M.BONE, { drop: 2, size: 0.5, paint: () => { brushed(s, [[106, 0], [130, 0], [156, 0]], ink('#9a6a4b', 0.6), 2.4); brushed(s, [[120, 9], [138, 6], [156, 0]], css('#ff7a24', 0.9), 4, 0.5); } });
    lashing(s, 98, 12, 6.4, COAL);
  });
}

const AREA = [320, 390, 250, 110] as const;
const ENDS = [-190, -150, 170, 40] as const;
export const hawkRider = (tribe: Tribe): Character => ({
  build: BUILD, poseAt: () => { throw new Error('A Hawk Rider has joints of its own'); }, jointsAt, fires: [],
  tips: (j) => [plus(j.nearGrip.at, turned([(LANCE.tip - 14) * SIZE, 0], j.nearGrip.turn))],
  chains: { cloth: { count: 8, long: 112, stiff: 44, drag: 6, weight: 320, wind: 1.5, bend: 0.4, at: (j) => plus(j.chest, turned([8, -26], j.lean)), turn: (j) => Math.PI + 0.05 + j.lean } },
  draw: (g, now) => {
    const { action, phase } = now;
    const p = poseOf(action, phase);
    const falling = action === 'fall';
    const ragged = falling ? clamp((phase - 0.1) / 0.5) : 0;
    const gone = falling ? ease((phase - 0.68) / 0.32) : 0;
    const on = onOf(p);
    const { near, far } = wingsOf(p.beat, p.open);
    light.color = '#ffe0a8';
    onStage(g, (body) => { at(body, [0, 0], 0, () => {
      wing(body, on(26, -22), turned(far.span, p.pitch), turned(far.back, p.pitch), true, ragged, now);
      for (let i = 0; i < 7; i++) { const q = i - 3; const a = Math.PI + q * (0.07 + p.tail * 0.12) - 0.12 + p.pitch; feather(body, on(-40, -4 + q * 2), a + now.wave(1, i) * 0.02, 112 - Math.abs(q) * 8, 25, i % 2 === 0 ? SKY : NIGHT, COAL); }
      leg(body, on(22, 16), p.farFoot, p.farGrip, true);
      at(body, p.at, p.pitch, () => { sprite(body, 'hawk-trunk', [-80, -60, 90, 50], trunk); });
      leg(body, on(2, 16), p.nearFoot, p.nearGrip, false);
      // The saddle cloth shows whose it is, even high above the ground.
      const { cloth, mark } = TRIBE[tribe];
      streamer(body, (now.lines['cloth'] ?? []).map(([x, y]): Point => [x / SIZE, y / SIZE]), 20, tribe);
      const hem = tribe === 0 ? [[36, 6], [10, 20], [-18, 8]] as const : [[38, 8, true], [28, -2, true], [18, 20, true], [6, 4, true], [-6, 20, true], [-20, 6, true]] as const;
      at(body, p.at, p.pitch, () => { sprite(body, `hawk-saddle-${tribe}`, [-50, -70, 60, 40], (s) => {
        part(s, form([[-26, -38], [4, -50], [34, -44], ...hem]), cloth, { drop: 4, size: 0.7, paint: () => { brushed(s, [[-30, -4], [8, 2], [40, -6]], ink(mark), 2.6, 0.1); brushed(s, [[-28, -30], [6, -40], [38, -36]], ink(mark), 2.6, 0.1); } });
        sign(s, [8, -19], 9, tribe);
        part(s, ribbon([[-26, -36], [4, -50], [34, -42]], [15, 17, 12]), M.LEATHER, { drop: 3, size: 0.5 });
      }); });
      hunter(body, now, p, tribe);
      // The neck stretches to wherever the head is, so that the head can stay still while it walks.
      const top = on(80 + p.shift[0], -58 + p.shift[1]);
      const root = on(40, -12); const middle = on(66, -36);
      part(body, ribbon([root, middle, top], [60, 50, 40]), SKY, { drop: 4, size: 0.9 });
      const a = angle(top, root);
      for (const [row, many, long, wide, m] of [[0.95, 6, 46, 20, NIGHT], [0.66, 6, 42, 19, SKY], [0.36, 5, 38, 18, M.PLUME], [0.08, 5, 32, 16, SKY]] as const) for (let i = 0; i < many; i++) { const q = i / (many - 1) - 0.5; const o = plus(between(top, root, row), turned([0, q * 40], a)); feather(body, o, a + q * 1.1 + now.wave(1, i + row * 5) * 0.04, long, wide, m, row > 0.9 ? COAL : null); }
      // A scarf of its tribe around its neck.
      const knot = between(top, root, 0.7);
      part(body, ribbon([plus(knot, turned([-4, -30], a)), plus(knot, turned([9, 0], a)), plus(knot, turned([-4, 30], a))], [10, 15, 10]), cloth, { drop: 4, size: 0.5, paint: () => { for (let i = -4; i < 5; i++) { const o = plus(knot, turned([6 - Math.abs(i) * 2, i * 6], a)); brushed(body, [plus(o, turned([-5, -2], a)), plus(o, turned([4, 0], a)), plus(o, turned([-5, 2], a))], ink(mark), 1.8, 0.2); } } });
      hawkHead(body, p, top);
      wing(body, on(-2, -20), turned(near.span, p.pitch), turned(near.back, p.pitch), false, ragged, now);
      dissolve(body, gone, ENDS, '#ff9a3c');
    }, SIZE); }, AREA);
    if (falling) {
      flakes(g, gone, ENDS, ['#ff9a3c', '#8ad6cf', '#f4fff8', '#3f8f96'], 40);
      // Feathers sail down.
      for (let i = 0; i < 12; i++) { const t = clamp((phase - 0.2 - luck(i) * 0.3) / 0.6); if (t <= 0 || t >= 1) continue; const x = -130 + luck(i * 3) * 240; g.save(); g.globalAlpha *= 1 - t ** 3; feather(g, [x + Math.sin(t * 7 + i) * 18, lerp(-170 - luck(i * 5) * 60, -6, t)], Math.sin(t * 7 + i + 1) * 0.7, 36, 13, i % 2 === 0 ? SKY : M.PLUME, i % 3 === 0 ? COAL : null); g.restore(); }
    }
    if (action === 'attack') rake(g, (phase - STRIKE + 0.04) / 0.32, [130, -64], 1.15, 0.1, ['#3a0a12', '#ff5a14', '#ffc04a', '#ffffff']);
  },
});
