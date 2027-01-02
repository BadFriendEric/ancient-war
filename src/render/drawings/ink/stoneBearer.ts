// The Stone Bearer: a giant under the skull of a great bull. It carries a standing stone on its back, and fists of rock.
import { STRIKE } from '../poses';
import { breaking } from './blows';
import { arm, belt, crestOf, eyes, flesh, type Glow, hide, hollow, hood, leg, strip, tooth } from './body';
import { smear } from './fire';
import { glowing, limb } from './higher';
import { cracks, crystal, LAMPS, turf } from './home';
import type { Look } from '../levels';
import { furry, ink, lashing, light, M, type Material, part, turnedAway } from './kit';
import { type Build, type ChainPlan, chestAt, gripAt, type Grip, hipAt, type Joints, type Pose, posed, STRIDE, type Tracks, walking } from './motion';
import { angle, at, between, brushed, type Corner, css, curve, form, type G, halo, luck, mix, nth, oval, type Point, ribbon, sprite, stroke, TAU } from './paint';
import type { Character, FirePlan, Moment, Worn } from './record';
import { onStage } from './stage';

const BUILD: Build = { leg: 80, foot: 27, ankle: 12, torso: 82, shoulders: 84, hips: 52, arm: 104, neck: -6, head: 1.16, thick: 1.72 };
export const BEARER_STRIDE = STRIDE * BUILD.leg;
const MOSSY: Glow = { glow: '#a4e83c', hot: '#d2ff6a', core: '#fbffe2', sockets: [[-13, -60], [35, -59]], eyes: [[1, -20, 8.6, 0.3], [20, -20, 7.8, -0.28]] };

const REST: Pose = {
  hipX: 0, hipY: 0.9, lean: 0.24, yaw: 0.84, head: -0.06, nearX: -0.5, nearY: 0.74, nearTurn: 1.45, farX: 0.66, farY: 0.62, farTurn: 1.2,
  nearFoot: -0.5, nearLift: 0, nearRoll: 0, farFoot: 0.46, farLift: 0, farRoll: 0,
};
/** Both fists go up with the whole weight of the stone, hang there, and come down together. */
const ATTACK: Tracks = {
  hipX: [[0, 0], [0.14, 0.03], [0.34, -0.16], [0.41, -0.12], [0.47, 0.22], [0.54, 0.28], [0.7, 0.26], [0.9, 0.02], [1, 0]],
  hipY: [[0, 0.9], [0.15, 0.82], [0.34, 0.97], [0.41, 0.98], [0.47, 0.72], [0.52, 0.64], [0.68, 0.68], [0.9, 0.9], [1, 0.9]],
  lean: [[0, 0.24], [0.15, 0.34], [0.34, -0.2], [0.41, -0.22], [0.47, 0.5], [0.53, 0.66], [0.7, 0.58], [0.9, 0.24], [1, 0.24]],
  yaw: [[0, 0.84], [0.34, 0.95], [0.47, 0.6], [0.6, 0.55], [0.9, 0.84], [1, 0.84]],
  head: [[0, -0.06], [0.15, 0.06], [0.34, -0.22], [0.41, -0.2], [0.48, 0.1], [0.56, -0.1], [0.72, -0.14], [1, -0.06]],
  nearX: [[0, -0.5], [0.15, -0.3], [0.27, -0.4], [0.34, -0.66], [0.41, -0.68], [0.465, 0.56], [0.52, 0.5], [0.7, 0.48], [0.84, 0.05], [1, -0.5]],
  nearY: [[0, 0.74], [0.15, 0.76], [0.27, -0.3], [0.34, -0.78], [0.41, -0.82], [0.465, 0.56], [0.52, 0.9], [0.7, 0.88], [0.84, 0.84], [1, 0.74]],
  nearTurn: [[0, 1.45], [0.15, 1.2], [0.27, -0.6], [0.34, -1.6], [0.41, -1.8], [0.465, 0.7], [0.52, 1.1], [0.7, 1.1], [1, 1.45]],
  farX: [[0, 0.66], [0.15, 0.7], [0.27, 0.92], [0.34, 0.78], [0.41, 0.76], [0.465, 0.92], [0.52, 0.86], [0.7, 0.82], [0.84, 0.7], [1, 0.66]],
  farY: [[0, 0.62], [0.15, 0.56], [0.27, -0.4], [0.34, -0.88], [0.41, -0.92], [0.465, 0.42], [0.52, 0.78], [0.7, 0.76], [0.84, 0.7], [1, 0.62]],
  farTurn: [[0, 1.2], [0.15, 1], [0.27, -0.6], [0.34, -1.4], [0.41, -1.6], [0.465, 0.6], [0.52, 1], [0.7, 1], [1, 1.2]],
  nearRoll: [[0, 0], [0.36, 0], [0.48, 0.5], [0.56, 0.6], [0.7, 0.45], [0.88, 0], [1, 0]],
  farFoot: [[0, 0.46], [0.34, 0.46], [0.455, 0.78], [0.72, 0.78], [0.9, 0.46], [1, 0.46]],
  farLift: [[0, 0], [0.32, 0], [0.4, 0.16], [0.455, 0], [0.71, 0], [0.81, 0.08], [0.9, 0], [1, 0]],
  farRoll: [[0, 0], [0.32, 0], [0.37, 0.25], [0.44, -0.2], [0.47, 0], [0.7, 0], [0.77, 0.2], [0.86, -0.1], [0.91, 0], [1, 0]],
};

function poseAt(action: string, phase: number): Pose {
  const a = phase * TAU;
  if (action === 'attack') return posed(REST, ATTACK, phase);
  if (action === 'walk') {
    // Its weight rolls from side to side, and every step lands.
    const s = Math.cos(a - 0.5);
    return {
      ...REST, ...walking(phase, 0.86, 0.045), lean: 0.3 + 0.03 * Math.cos(a * 2 - 0.4), yaw: 0.78 + 0.16 * s, head: -0.08 + 0.04 * Math.cos(a * 2 - 1.4),
      nearX: -0.42 - 0.26 * s, nearY: 0.76 + 0.04 * Math.cos(a * 2 - 0.9), nearTurn: 1.5 + 0.3 * s, farX: 0.58 - 0.22 * s, farY: 0.68 + 0.04 * Math.cos(a * 2 - 0.9), farTurn: 1.25 - 0.25 * s,
    };
  }
  if (action === 'cheer') {
    // Beats its chest with both fists.
    const beat = Math.sin(phase * TAU);
    return { ...REST, lean: 0.02, hipY: 0.92, head: -0.24, nearX: -0.2 + 0.28 * beat, nearY: 0.36, nearTurn: -0.5, farX: 0.62 + 0.24 * beat, farY: 0.34, farTurn: -2.4 };
  }
  // A slow breath that lifts the stone and lets it sink again.
  const breath = Math.sin(a);
  const late = Math.sin(a - 0.8);
  return { ...REST, hipY: 0.895 + 0.016 * breath, lean: 0.24 - 0.035 * breath, head: -0.06 + 0.04 * Math.sin(a - 1.1), nearX: -0.5 - 0.025 * late, nearY: 0.74 - 0.03 * late, farX: 0.66 + 0.025 * late, farY: 0.62 - 0.03 * late };
}

// ---------- Stone ----------

/** Flat faces with hard edges, so that it can't be mistaken for cloth. */
export function rock(s: G, corners: readonly Point[], m: Material, size: number, paint?: () => void): void {
  part(s, form(corners.map(([x, y]): Corner => [x, y, true])), m, { drop: 3, size, grain: 0.5, paint: () => {
    const [[x0, y0], [x1, y1], [x2, y2]] = [nth(corners, 0), nth(corners, Math.floor(corners.length / 3)), nth(corners, Math.floor((corners.length * 2) / 3))];
    const middle: Point = [(x0 + x1 + x2) / 3, (y0 + y1 + y2) / 3];
    s.fillStyle = ink(m.deep, 0.42); s.fill(form([[x0, y0, true], [...middle, true], [x2, y2, true]]).path);
    s.fillStyle = css(m.hi, 0.3); s.fill(form([[x0, y0, true], [x1, y1, true], [...middle, true]]).path);
    paint?.();
  } });
}
/** Cushions of moss along a line. */
export function moss(s: G, line: readonly Point[], size: number, seed: number): void {
  line.forEach(([x, y], i) => { const r = size * (0.7 + luck(i + seed) * 0.6); part(s, oval(x, y, r, r * 0.72), M.MOSS, { drop: 2, size: 0.34, grain: 1 }); });
  furry(s, line, () => Math.PI / 2, M.MOSS, { long: size * 0.9, wide: 2.6, rows: 3 });
}

/** What it is made of at each level. At level 3 hair and skin have turned to rock. */
interface Skin { name: string; shag: Material; skin: Material; fist: number }
const ROCKY: Material = { hi: '#a4a8a0', base: '#5a6068', low: '#363c4a', deep: '#12161f' };
const SKINS: Record<Look, Skin> = {
  1: { name: 'bearer', shag: M.SHAG, skin: M.SKIN, fist: 1 },
  2: { name: 'bearer2', shag: M.SHAG, skin: M.SKIN, fist: 1.1 },
  3: { name: 'bearer3', shag: ROCKY, skin: M.CLIFF, fist: 1.2 },
};

/** Gems that grow here, each with its own light that comes and goes. */
function gems(g: G, now: Moment, list: readonly (readonly [x: number, y: number, high: number, lean: number])[]): void {
  for (const [i, [x, y, high, lean]] of list.entries()) { halo(g, x + Math.sin(lean) * high * 0.5, y - high * 0.5, high * 0.75, LAMPS.earth.glow, 0.45 + 0.15 * now.wave(0.5, i)); crystal(g, [x, y], high, LAMPS.earth, lean); }
}
/** At level 3 it carries a mountain: peaks that lean on each other, with gems in the clefts. */
function mountain(g: G, now: Moment): void {
  const { joints: j } = now;
  at(g, chestAt(j, -44, 14), j.lean * 0.9 - 0.12, () => {
    gems(g, now, [[-58, -84, 54, -0.5], [-36, -112, 62, -0.22], [44, -112, 54, 0.34]]);
    sprite(g, 'bearer-mountain', [-130, -190, 90, 100], (s) => {
      const peak = (corners: readonly Point[], m: Material, size: number, moss: readonly Point[], seed: number): void => { rock(s, corners, m, size); turf(s, moss, 8, seed); };
      peak([[-108, 50], [-102, -28], [-84, -74], [-62, -52], [-44, -4], [-40, 64]], M.CLIFF, 1, [[-98, -40], [-84, -66], [-68, -52]], 3);
      peak([[6, 40], [14, -84], [38, -128], [60, -92], [70, -20], [64, 40]], M.CLIFF, 1, [[20, -92], [38, -118], [54, -96]], 5);
      peak([[-70, 64], [-62, -72], [-34, -134], [-14, -166], [12, -134], [30, -70], [40, 20], [26, 66], [-18, 76]], M.STONE, 1.5, [[-44, -110], [-28, -138], [-13, -156], [4, -138], [14, -122]], 9);
      cracks(s, [[[-44, 36], [-30, -2], [-46, -34], [-28, -70], [-36, -96]], [[-30, -2], [-12, -18]], [[-28, -70], [-10, -82]], [[-92, 34], [-82, 2], [-90, -24]], [[46, -14], [38, -46], [48, -70]]], LAMPS.earth, 2.8);
    });
    gems(g, now, [[-74, -8, 40, -0.6], [-62, 14, 28, -1]]);
  }, 0.8);
}

/** The stone on its back, older than the village. Its sign is one of ours: a hill with the sun inside. */
function menhir(g: G, now: Moment, level: Look): void {
  const { joints: j } = now;
  if (level === 3) { mountain(g, now); return; }
  if (level === 2) at(g, chestAt(j, -44, 14), j.lean * 0.9 - 0.12, () => { gems(g, now, [[-38, -64, 52, -0.62], [-22, -84, 66, -0.28], [6, -90, 72, 0.06], [28, -74, 50, 0.44]]); });
  at(g, chestAt(j, -44, 14), j.lean * 0.9 - 0.12, () => { sprite(g, 'bearer-stone', [-64, -112, 60, 84], (s) => {
    rock(s, [[-30, -88], [-4, -104], [26, -90], [40, -50], [42, 24], [26, 62], [-18, 70], [-44, 46], [-50, -6], [-44, -58]], M.STONE, 1.5, () => {
      for (const line of [[[-32, -70], [-22, -44], [-34, -18], [-26, 8]], [[20, -84], [12, -60], [22, -40]], [[-8, 66], [-2, 44], [10, 34]]] as Point[][]) { stroke(s, line, ink('#1e2034'), 2.6, false); stroke(s, line.map(([x, y]): Point => [x + 1.6, y + 1]), css('#eef2f2', 0.55), 1.2, false); }
      const sign: [Point[], number][] = [[[[-28, -14], [-14, -40], [2, -50], [18, -40], [30, -14]], 5], [[[-16, -12], [-8, -26], [2, -32], [12, -26], [18, -12]], 4]];
      for (const [line, w] of sign) { stroke(s, line, ink('#1d3a1e'), w + 2.4); stroke(s, line, '#9fdc42', w * 0.66); }
      s.fillStyle = '#c8ff62'; s.fill(oval(1, -14, 4.6).path);
    });
    moss(s, [[-34, -76], [-24, -90], [-10, -99], [6, -101], [20, -93]], 11, 3);
    moss(s, [[-46, 28], [-42, 44], [-30, 56]], 9, 8);
  });
    if (level === 2) { cracks(g, [[[-40, 30], [-32, 6], [-42, -18], [-30, -42], [-36, -62]], [[-32, 6], [-18, 0]]], LAMPS.earth, 2.6); gems(g, now, [[-48, 6, 34, -0.9], [-46, 26, 24, -1.3]]); }
  });
}

/** A fist in a shell of rock that is tied on with cords. It points along the hand. */
function stoneFist(g: G, { at: place, turn }: Grip, far: boolean, level: Look): void {
  const { name, fist } = SKINS[level];
  const [stone, cord] = [turnedAway(M.STONE, far), turnedAway(M.ROPE, far)];
  at(g, place, turn, () => { sprite(g, `${name}-fist-${far}`, [-34, -36, 42, 36], (s) => {
    rock(s, [[-22, -19], [-4, -27], [20, -25], [33, -10], [34, 11], [20, 25], [-6, 26], [-23, 17]], stone, 1, () => { stroke(s, [[4, -26], [10, -12], [2, 0], [10, 12]], ink('#1e2034'), 2.4, false); });
    for (const [y, r] of [[-15, 9], [0, 10], [14, 8.6]] as const) rock(s, [[24 - r * 0.6, y - r * 0.8], [24 + r * 0.8, y - r * 0.7], [24 + r * 1.2, y + r * 0.1], [24 + r * 0.6, y + r * 0.9], [24 - r * 0.7, y + r * 0.8]], stone, 0.4);
    lashing(s, -20, 11, 21, cord);
    if (!far) moss(s, [[-8, -25], [3, -28], [14, -25]], 6, 2);
    if (level > 1) cracks(s, [[[-14, -8], [-2, -2], [2, 10], [14, 14]], [[-2, -2], [10, -8], [18, -4]]], LAMPS.earth, 2);
  }); }, fist);
}

// ---------- Body ----------

/** A barrel of a body in shaggy hide, with the cords that hold the stone. */
function trunk(g: G, j: Joints, { name, shag }: Skin, level: Look): void {
  at(g, j.hip, j.hipLean + j.lean * 0.28, () => { sprite(g, `${name}-trunk`, [-66, -108, 66, 34], (s) => {
    part(s, form([[-38, -84], [0, -96], [38, -84], [43, -56], [33, -20], [31, 8], [0, 16], [-31, 8], [-33, -20], [-43, -56]]), shag, { drop: 0, size: 1.8, turn: 1.5, paint: () => {
      for (let row = 0; row < 8; row++) for (let i = 0; i < 12; i++) { const [x, y] = [-44 + i * 8 + (row % 2) * 4, -92 + row * 12]; brushed(s, [[x, y], [x + 1, y + 9], [x - 3 + luck(i + row) * 5, y + 19]], ink(mix(shag.low, shag.hi, luck(row * 12 + i)), 0.85), 5, 0.8); }
    } });
    for (const line of [[[-36, -84], [-12, -52], [6, -20], [26, 2]], [[36, -84], [16, -52], [2, -28], [-22, 2]]] as Point[][]) { const p = curve(line, 7); stroke(s, line, ink('#24121a'), 9); for (let i = 0; i < p.length - 1; i++) at(s, nth(p, i), angle(nth(p, i), nth(p, i + 1)), () => { part(s, oval(0, 0, 4.6, 3, 0.7), M.ROPE, { drop: 1, size: 0.18, grain: 0 }); }); }
    if (level === 3) cracks(s, [[[-34, -62], [-24, -46], [-30, -30], [-18, -12]], [[-24, -46], [-12, -44]], [[34, -60], [26, -42], [32, -26], [22, -10]]], LAMPS.earth, 2.4);
    rock(s, [[-9, -40], [4, -47], [16, -38], [14, -23], [2, -17], [-10, -25]], M.STONE, 0.5, () => { stroke(s, [[-4, -28], [3, -39], [10, -28]], '#a9e84a', 3.4); });
    at(s, [0, 0], 0, () => { belt(s, [[-6, M.LEATHER], [-0.6, M.MOSS], [5, M.LEATHER]]); }, 1.95, 1.5);
    for (const x of [-24, -14, 14, 24]) tooth(s, [x, 13], 0, 13, 3.6);
  }); });
}

/** A mane of moss and hair over the shoulders, wide like a hill. */
function mantle(g: G, j: Joints, { name, shag }: Skin): void {
  at(g, chestAt(j, 0, 0), j.lean * 0.9, () => { sprite(g, `${name}-mantle`, [-82, -48, 76, 62], (s) => {
    const edge: Point[] = [[-68, 24], [-58, 34], [-44, 30], [-30, 36], [-14, 30], [2, 36], [18, 29], [34, 34], [48, 25], [58, 22]];
    furry(s, curve(edge, 3), () => Math.PI / 2, shag, { long: 20, wide: 6, rows: 3 });
    part(s, form([[-68, 24], [-64, -4], [-44, -26], [-10, -36], [26, -32], [50, -14], [58, 22], ...[...edge].reverse().slice(1, -1).map(([x, y]): Corner => [x, y])]), shag, { drop: 0, size: 1.6, turn: 1.4, paint: () => {
      for (let row = 0; row < 5; row++) for (let i = 0; i < 17; i++) { const [x, y] = [-70 + i * 8 + (row % 2) * 4, -32 + row * 13 + Math.abs(i - 8) * 1.6]; brushed(s, [[x, y], [x + (i - 8) * 0.5, y + 9], [x + (i - 8), y + 21]], ink(mix(shag.low, shag.hi, luck(row * 17 + i) * 0.9), 0.9), 6, 0.8); }
    } });
    moss(s, [[-62, 2], [-54, -12], [-42, -22], [-28, -28]], 11, 5); moss(s, [[38, -18], [48, -8], [54, 4]], 9, 9);
    rock(s, [[-66, 4], [-52, -10], [-36, -6], [-30, 10], [-42, 24], [-60, 20]], M.STONE, 0.7);
  }); });
}

/** A bull's skull that looks at you over its shoulder, with horns as wide as it is tall. */
function bull(s: G): void {
  const horns: [Point[], number][] = [[[[-20, -76], [-52, -78], [-88, -92], [-108, -124], [-100, -154]], 1], [[[44, -75], [72, -78], [102, -94], [118, -126], [108, -154]], -1]];
  for (const [spine, side] of horns) part(s, ribbon(spine, [27, 25, 20, 12, 0.6], 12), M.BONE, { drop: 0, size: 1, turn: side > 0 ? 0.4 : -0.4, paint: () => {
    const line = curve(spine, 12);
    brushed(s, line.slice(28), ink('#33202a', 0.95), 21, 0.3);
    for (let i = 3; i < 28; i += 3) { const [a, b] = [nth(line, i), nth(line, i + 1)]; at(s, a, angle(a, b), () => { brushed(s, [[1.5, -14], [-1.5, 0], [1.5, 14]], ink('#7a4c34', 0.7), 2.4); }); }
  } });
  for (const [x, side] of [[-24, 1], [48, -1]] as const) for (let i = 0; i < 3; i++) at(s, [x - side * i * 6, -76], side * 0.1, () => { part(s, oval(0, 0, 3.4, 15), M.MOSS, { drop: 2, size: 0.3 }); });
  for (const [x, l] of [[-9, 11], [0, 14], [10, 13], [20, 14], [29, 11]] as const) tooth(s, [x, -35], 0, l, 4);
  part(s, form([[-26, -76], [-10, -90], [12, -94], [34, -90], [50, -76], [48, -60], [42, -50], [34, -42], [32, -33], [10, -29], [-12, -33], [-14, -42], [-22, -50], [-27, -60]]), M.BONE, { drop: 6, size: 1.3, grain: 0.85, turn: 1.3, paint: () => {
    brushed(s, [[-22, -60], [-16, -44], [-10, -32]], ink('#9a6a4b', 0.5), 9, 0.6);
    for (const line of [[[10, -93], [6, -84], [12, -77], [8, -68]], [[32, -88], [28, -80], [33, -74]], [[-12, -88], [-9, -80], [-15, -74]]] as Point[][]) { stroke(s, line, ink('#5e3326', 0.85), 1.6); stroke(s, line.map(([x, y]): Point => [x + 1.2, y + 0.8]), '#ffffff', 0.8); }
    // A mark of green earth, drawn with two fingers.
    for (const [dx, w] of [[-4.5, 4.6], [4.5, 4.6]] as const) brushed(s, [[11 + dx, -90], [11 + dx * 1.3, -74], [11 + dx * 0.7, -58]], ink('#5fa02c', 0.95), w, 0.3);
    for (let i = 0; i < 11; i++) brushed(s, [[-12 + i * 4.4, -33], [-11 + i * 4.4, -38], [-10 + i * 4.4, -42 - luck(i) * 4]], css('#2a1a2c', 0.45), 1.3);
  } });
  for (const [x, side] of [[-13, 1], [35, -1]] as const) {
    s.fillStyle = '#12060e'; s.fill(form([[x - 10 * side, -64, true], [x, -69], [x + 10 * side, -60], [x + 6 * side, -52], [x - 6 * side, -52]]).path);
    part(s, form([[x - 14 * side, -70, true], [x, -75], [x + 14 * side, -63, true], [x + 11 * side, -60], [x, -69], [x - 11 * side, -65]]), M.BONE, { drop: 3, size: 0.45 });
  }
  for (const x of [6, 16]) { s.fillStyle = '#1c0812'; s.fill(form([[x - 3, -46, true], [x + 2, -48], [x + 3, -40], [x - 1, -38]]).path); }
  moss(s, [[-16, -88], [-6, -93]], 7, 12);
}

export function bearerHead(g: G, now: Worn, empty = false, level: Look = 1): void {
  const { name, shag } = SKINS[level];
  const { joints: j } = now;
  at(g, j.neck, j.head, () => {
    if (!empty) sprite(g, `${name}-hood`, [-60, -100, 60, 34], (s) => { hood(s, M.MOSS, shag); });
    sprite(g, `${name}-skull`, [-122, -166, 130, 10], (s) => {
      bull(s);
      // At higher levels, the light of the gems shines through the bone.
      if (level > 1) cracks(s, [[[-14, -84], [-8, -76], [-15, -70]], [[30, -90], [25, -80], [33, -74], [30, -66]], ...(level === 3 ? [[[-34, -77], [-52, -74], [-62, -82], [-80, -84]], [[58, -76], [72, -74], [82, -84], [96, -86]]] as Point[][] : [])], LAMPS.earth, 1.9);
    });
    eyes(g, now, empty ? hollow(MOSSY) : MOSSY);
  }, BUILD.head);
}

const guard = (shag: Material) => (far: boolean) => {
  return (s: G): void => {
    part(s, form([[6, -8.6], [18, -9.6], [30, -7.4], [30, 7], [18, 8.6], [6, 8]]), turnedAway(shag, far), { drop: 2, size: 0.45, grain: 1 });
    for (const x of [8, 24]) lashing(s, x, 6, 8.6, turnedAway(x === 8 ? M.MOSS : M.ROPE, far));
  };
};

const heavy = (root: Point, turn: number, long: number, k: number): ChainPlan => ({ count: 7, long, stiff: 110, drag: 9, weight: 1300, wind: 0.7 + k * 0.1, curl: 0.02, bend: 0.22, at: (j) => chestAt(j, ...root), turn: (j) => Math.PI / 2 + turn + j.lean * 0.4 });
const flap = (x: number, turn: number, long: number): ChainPlan => ({ count: 6, long, stiff: 100, drag: 9, weight: 1500, wind: 0.5, bend: 0.24, at: (j) => hipAt(j, x, 4), turn: (j) => Math.PI / 2 + turn + j.hipLean });
const swing = (grip: 'nearGrip' | 'farGrip'): FirePlan => ({ at: (j) => gripAt(j[grip], 26), root: (j) => gripAt(j[grip], -6), size: 1, seed: 1 });
const DUST = [['#1d2a1c', 0.9], ['#5f8f35', 0.66], ['#b9ef58', 0.34], ['#fbffe0', 0.14]] as const;

export const stoneBearer = (level: Look): Character => { const look = SKINS[level]; const { name, shag, skin } = look; return {
  build: BUILD, poseAt, tips: (j) => [gripAt(j.nearGrip, 20), gripAt(j.farGrip, 20)], fires: [swing('nearGrip'), swing('farGrip')],
  chains: {
    cloak0: heavy([-14, 6], 0.1, 86, 0), cloak1: heavy([-30, 4], 0.26, 96, 1), cloak2: heavy([-48, 10], 0.42, 92, 2),
    skirt0: flap(-20, 0.16, 54), skirt1: flap(2, 0, 62), skirt2: flap(21, -0.14, 52), crest: crestOf(BUILD.head),
  },
  draw: (g, now) => {
    const { joints: j, lines, trails: [near, far] } = now;
    const wrap = { from: 0.2, turns: level === 3 ? 0 : 5, materials: [M.SHAG, M.ROPE, M.SHAG] };
    const isDown = now.action === 'attack' && now.phase < STRIKE + 0.1 && now.phase > 0.38;
    light.color = '#eaffb0';
    if (isDown && far !== undefined) smear(g, far, now.tick, DUST);
    flesh.m = skin;
    onStage(g, (body) => {
      hide(body, now, ['cloak0', 'cloak1', 'cloak2'], {
        m: M.MOSS, dip: (k, across, n) => [[...between(across(k + 0.4, n - 1), across(k + 0.4, n), 0.5), true], [...across(k + 0.6, n), true]],
        paint: (across, n) => { for (let row = n - 1; row >= 1; row--) for (let i = 0; i < 9; i++) { const q = Math.min(2, ((i + (row % 2) * 0.5) / 9) * 2); const [a, b] = [across(q, row), across(q, row + 1)]; brushed(body, [a, between(a, b, 0.7), [b[0] - 3, b[1] + 6]], ink(mix(M.MOSS.low, M.MOSS.hi, luck(row * 9 + i) * 0.85), 0.9), 7, 0.8); } },
      });
      menhir(body, now, level);
      arm(body, j.far, true, name, guard(shag)(true), BUILD.thick); stoneFist(body, j.farGrip, true, level);
      leg(body, j.farLeg, BUILD, true, name, wrap); leg(body, j.nearLeg, BUILD, false, name, wrap);
      if (level === 3) glowing(body, j, LAMPS.earth, 5);
      strip(body, lines['skirt0'] ?? [], shag, 26); strip(body, lines['skirt2'] ?? [], shag, 25);
      trunk(body, j, look, level);
      strip(body, lines['skirt1'] ?? [], M.MOSS, 28, [[1.6, '#f6e6b0'], [2.5, '#24401f'], [3.4, '#f6e6b0']]);
      mantle(body, j, look);
      bearerHead(body, now, false, level);
      arm(body, j.near, false, name, guard(shag)(false), BUILD.thick); if (level === 3) cracks(body, [limb(j.near, 5).slice(0, 3)], LAMPS.earth, 2.2); stoneFist(body, j.nearGrip, false, level);
    }, [260, 400, 250, 40]);
    flesh.m = M.SKIN;
    if (isDown && near !== undefined) smear(g, near, now.tick, DUST);
    const p = (now.phase - STRIKE) / 0.34;
    if (now.action === 'attack' && p > 0 && p < 1) breaking(g, [BUILD.leg * 1.62, 2], p, SKINS[level].fist);
  },
}; };
