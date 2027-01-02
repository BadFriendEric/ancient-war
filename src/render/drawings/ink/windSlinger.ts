// The Wind Slinger: as light as the crane whose long beak it wears. Its arms are wings, and its blade comes flying.
import { STRIKE } from '../poses';
import { gust } from './blows';
import { arm, belt, crestOf, eyes, type Face, fist, flesh, type Glow, HEADWEAR, hollow, hood, lagOf, leg, skirt, skull, strip, torso } from './body';
import { smear } from './fire';
import { glowing, hemOf, limb, storm, streams } from './higher';
import { cracks, LAMPS } from './home';
import type { Look } from '../levels';
import { ink, lashing, light, M, type Material, part, turnedAway } from './kit';
import { type Build, type ChainPlan, chestAt, ease, gripAt, hipAt, type Limb, type Pose, posed, STRIDE, type Tracks, walking } from './motion';
import { angle, at, between, brushed, css, form, type G, halo, luck, nth, oval, plus, type Point, sprite, stroke, TAU } from './paint';
import type { Character, Moment, Worn } from './record';
import { onStage } from './stage';

const BUILD: Build = { leg: 102, foot: 19, ankle: 9, torso: 52, shoulders: 42, hips: 26, arm: 82, neck: 9, head: 0.96, thick: 0.86 };
export const SLINGER_STRIDE = STRIDE * BUILD.leg;
const GOLD: Glow = { glow: '#ff9a1c', hot: '#ffc23c', core: '#fffbe0', sockets: [[18, -52]], eyes: [[1, -21, 8, 0.3], [18, -21, 7, -0.26]] };

const REST: Pose = {
  hipX: 0, hipY: 0.92, lean: 0.06, yaw: 0.8, head: 0, nearX: -0.8, nearY: 0.02, nearTurn: -1.9, farX: 0.74, farY: 0.34, farTurn: -0.5,
  nearFoot: -0.36, nearLift: 0, nearRoll: 0.1, farFoot: 0.32, farLift: 0, farRoll: 0,
};
/** Coils up like a spring, and lets the whole body fly after the arm. The blade leaves at 0.46. */
const ATTACK: Tracks = {
  hipX: [[0, 0], [0.16, 0.02], [0.34, -0.2], [0.4, -0.1], [0.47, 0.26], [0.56, 0.36], [0.68, 0.3], [0.9, 0.02], [1, 0]],
  hipY: [[0, 0.92], [0.3, 0.84], [0.41, 0.96], [0.48, 0.88], [0.58, 0.78], [0.72, 0.86], [0.9, 0.92], [1, 0.92]],
  lean: [[0, 0.06], [0.33, -0.3], [0.4, -0.2], [0.48, 0.36], [0.58, 0.5], [0.7, 0.34], [0.9, 0.06], [1, 0.06]],
  yaw: [[0, 0.8], [0.33, 1.25], [0.4, 1.1], [0.47, 0], [0.56, -0.5], [0.68, -0.1], [0.9, 0.8], [1, 0.8]],
  head: [[0, 0], [0.33, 0.16], [0.46, 0.04], [0.56, -0.16], [0.72, -0.06], [1, 0]],
  nearX: [[0, -0.8], [0.18, -0.9], [0.33, -0.8], [0.4, -0.5], [0.465, 0.8], [0.52, 0.9], [0.62, 0.55], [0.76, -0.5], [0.86, -0.7], [1, -0.8]],
  nearY: [[0, 0.02], [0.18, -0.2], [0.33, -0.55], [0.4, -0.72], [0.465, -0.3], [0.52, 0.16], [0.62, 0.66], [0.76, 0.72], [0.86, 0.5], [1, 0.02]],
  nearTurn: [[0, -1.9], [0.33, -2.9], [0.4, -2.2], [0.465, -0.1], [0.52, 0.6], [0.62, 1.2], [0.78, 0.4], [1, -1.9]],
  farX: [[0, 0.74], [0.2, 0.86], [0.34, 0.92], [0.46, 0.2], [0.56, -0.5], [0.7, -0.4], [0.88, 0.6], [1, 0.74]],
  farY: [[0, 0.34], [0.2, -0.1], [0.34, -0.34], [0.46, 0.4], [0.56, 0.3], [0.7, 0.5], [0.88, 0.5], [1, 0.34]],
  nearFoot: [[0, -0.36], [0.46, -0.36], [0.56, -0.24], [0.74, -0.24], [0.88, -0.36], [1, -0.36]],
  nearRoll: [[0, 0.1], [0.3, 0], [0.42, 0.25], [0.48, 0.75], [0.57, 0.9], [0.7, 0.6], [0.88, 0.1], [1, 0.1]],
  farFoot: [[0, 0.32], [0.16, 0.32], [0.3, 0.16], [0.455, 0.9], [0.7, 0.9], [0.88, 0.32], [1, 0.32]],
  farLift: [[0, 0], [0.15, 0], [0.3, 0.3], [0.38, 0.22], [0.455, 0], [0.69, 0], [0.79, 0.12], [0.88, 0], [1, 0]],
  farRoll: [[0, 0], [0.15, 0], [0.3, 0.5], [0.44, -0.28], [0.47, 0], [0.67, 0], [0.74, 0.25], [0.85, -0.12], [0.89, 0], [1, 0]],
};

function poseAt(action: string, phase: number): Pose {
  const a = phase * TAU;
  if (action === 'attack') return posed(REST, ATTACK, phase);
  if (action === 'walk') {
    // Steps high, like a wader.
    const feet = walking(phase, 0.885, 0.045);
    const s = Math.cos(a - 0.5);
    return {
      ...REST, ...feet, nearLift: feet.nearLift * 1.5, farLift: feet.farLift * 1.5, lean: 0.17 + 0.03 * Math.cos(a * 2 - 0.4), yaw: 0.66 + 0.28 * s, head: 0.03 + 0.045 * Math.cos(a * 2 - 1.6),
      nearX: -0.78 - 0.1 * s, nearY: 0.12 + 0.07 * Math.cos(a * 2 - 0.6), nearTurn: -2.1 - 0.12 * s, farX: 0.72 - 0.12 * s, farY: 0.36 + 0.07 * Math.cos(a * 2 - 0.9),
    };
  }
  if (action === 'cheer') {
    const pump = Math.sin(phase * Math.PI) ** 2;
    return { ...REST, lean: -0.1, hipY: 0.9 + 0.07 * pump, head: -0.16 - 0.06 * pump, nearX: -0.66, nearY: -0.2 - 0.36 * pump, nearTurn: -1.9, farX: 0.74, farY: -0.15 - 0.36 * pump };
  }
  // Never quite still: the wind lifts its arms, and it weighs almost nothing.
  const [sway, lift] = [Math.sin(a), Math.sin(a - 0.6)];
  return {
    ...REST, hipX: 0.03 * sway, hipY: 0.905 + 0.022 * sway, lean: 0.06 + 0.025 * Math.sin(a - 0.5), yaw: 0.8 + 0.08 * Math.sin(a - 0.4), head: 0.045 * Math.sin(a - 1.3),
    nearX: -0.8 - 0.02 * lift, nearY: 0.02 - 0.07 * lift, nearTurn: -1.9 + 0.08 * lift, farX: 0.74 + 0.02 * lift, farY: 0.34 - 0.08 * Math.sin(a - 0.9), nearRoll: 0.16 + 0.08 * sway,
  };
}

// ---------- Feathers ----------

/** One feather along x, painted once for each colour and length. */
export function feather(g: G, place: Point, turn: number, long: number, wide: number, m: Material, tip: Material | null, far = false): void {
  const whole = Math.round(long / 4) * 4;
  at(g, place, turn, () => { sprite(g, `feather-${whole}-${wide}-${css(m.base)}-${css(tip?.base ?? '#000')}-${far}`, [-4, -wide, whole + 4, wide], (s) => {
    const shape = form([[0, -wide * 0.16], [whole * 0.35, -wide * 0.52], [whole * 0.8, -wide * 0.44], [whole, 0, true], [whole * 0.84, wide * 0.4], [whole * 0.64, wide * 0.5], [whole * 0.58, wide * 0.28, true], [whole * 0.52, wide * 0.52], [whole * 0.25, wide * 0.42], [0, wide * 0.16]]);
    part(s, shape, turnedAway(m, far), { drop: 0, size: 0.34, turn: 0.35, grain: 0.7, paint: () => {
      if (tip !== null) { brushed(s, [[whole * 0.64, 0], [whole * 0.9, 0], [whole * 1.3, 0]], ink(far ? tip.low : tip.base), wide * 1.5, 0.4); brushed(s, [[whole * 0.58, -wide * 0.6], [whole * 0.62, 0], [whole * 0.58, wide * 0.6]], ink(tip.deep, 0.8), 2); }
      for (let i = 0; i < 7; i++) for (const side of [-1, 1]) brushed(s, [[whole * (0.12 + i * 0.12), 0], [whole * (0.2 + i * 0.12), side * wide * 0.5]], ink(m.deep, 0.3), 1);
      brushed(s, [[0, 0], [whole * 0.5, 0.4], [whole * 0.97, 0]], far ? ink(m.deep, 0.7) : '#ffffff', 1.5, 0.3);
    } });
  }); }, long / whole, 1);
}

/** What it is made of at each level. At level 3 it is as dark as a storm. */
interface Skin { name: string; cloud: Material; skin: Material; blade: number }
const SKINS: Record<Look, Skin> = {
  1: { name: 'slinger', cloud: M.CLOUD, skin: M.SKIN, blade: 1.3 },
  2: { name: 'slinger2', cloud: M.CLOUD, skin: M.SKIN, blade: 1.58 },
  3: { name: 'slinger3', cloud: M.STORM, skin: M.STORM, blade: 1.8 },
};

/** Feathers that hang from an arm, like a wing. They open when the arm moves. */
function wing(g: G, { from, joint, end }: Limb, line: readonly Point[], far: boolean, cloud: Material): void {
  const lag = angle(nth(line, 0), nth(line, line.length - 1));
  for (let i = 0; i < 9; i++) {
    const k = i / 8;
    const place = k < 0.5 ? between(from, joint, k * 2) : between(joint, end, (k - 0.5) * 1.7);
    const long = 34 + 30 * Math.sin(Math.PI * (0.25 + 0.6 * k));
    feather(g, place, lag + (0.5 - k) * 0.5 + (luck(i + 3) - 0.5) * 0.12, long, 15, i % 3 === 1 ? cloud : M.PLUME, i % 3 === 1 ? null : M.TIP, far);
  }
  for (let i = 0; i < 6; i++) { const k = i / 5; feather(g, k < 0.5 ? between(from, joint, k * 2) : between(joint, end, (k - 0.5) * 1.5), lag + (0.5 - k) * 0.4, 28, 12, cloud, null, far); }
}

/** A cloak of long feathers. The lowest row is the longest, and the others lie over it. */
const CLOAK = ['cloak0', 'cloak1', 'cloak2'];
function cloak(g: G, now: Moment, cloud: Material): void {
  const lines = CLOAK.map((name) => now.lines[name] ?? [[0, 0] as Point]);
  const across = (q: number, n: number): Point => { const k = Math.min(1, Math.floor(q)); return between(nth(nth(lines, k), n), nth(nth(lines, k + 1), n), q - k); };
  const rows = [[4, 10, 50, 17, M.PLUME, M.TIP], [3, 9, 42, 16, cloud, null], [2, 8, 38, 15, M.PLUME, null], [1, 7, 34, 14, cloud, null], [0, 6, 30, 14, M.PLUME, null]] as const;
  for (const [row, many, long, wide, m, tip] of rows) for (let i = 0; i < many; i++) {
    const q = (i / (many - 1)) * 2;
    const [a, b] = [across(q, row), across(q, row + 1)];
    feather(g, a, angle(a, b) + (luck(i * 3 + row) - 0.5) * 0.14, long + luck(i + row * 5) * 10, wide, m, tip);
  }
}

// ---------- The blade ----------

/** Three wings of bone around a ring. A third of a turn looks the same again. */
export function blade(g: G, place: Point, turn: number, size = 1): void {
  halo(g, place[0], place[1], 40, '#7df2e0', 0.5);
  at(g, place, turn, () => { sprite(g, 'slinger-blade', [-36, -36, 36, 36], (s) => {
    for (let i = 0; i < 3; i++) at(s, [0, 0], (i * TAU) / 3, () => {
      part(s, form([[-3, -6], [8, -13], [20, -14], [32, -5, true], [25, -3], [17, 1], [8, 6], [0, 7]]), M.BONE, { drop: 2, size: 0.45, paint: () => { brushed(s, [[6, -6], [16, -9], [29, -6]], ink('#1f9a94', 0.95), 3.4, 0.6); } });
      brushed(s, [[7, -13], [20, -14.5], [32, -5]], '#d8fff6', 2, 0.6);
    });
    part(s, oval(0, 0, 8), M.TIP, { drop: 2, size: 0.4 });
    s.fillStyle = '#123040'; s.fill(oval(0, 0, 3.4).path);
  }); }, size);
}
/** Where its middle is, from the hand that holds one of its wings. */
const HELD: Point = [25, 0];

// ---------- Head and body ----------

const FACE: Face = {
  skull: [[-20, -44], [-19, -60], [-6, -73], [12, -76], [30, -70], [43, -61], [56, -58], [58, -44], [44, -38], [26, -33], [8, -36], [-8, -36]],
  teeth: [], nose: [[46, -54], [55, -52], [54, -49], [47, -50]],
  seams: [[[[0, -74], [4, -68], [-1, -62], [3, -56]], 1.2], [[[-4, -62], [-13, -57], [-18, -52]], 0.9]],
  paint: [[[[-4, -73], [-9, -62], [-7, -50]], '#1f9a94', 4], [[[36, -66], [40, -56], [38, -42]], '#e8542c', 3.4]],
};
const TIPPED = { ...M.PLUME, hi: '#ffffff' };

export function slingerHead(g: G, now: Worn, empty = false, level: Look = 1): void {
  const { name, cloud } = SKINS[level];
  const { joints: j } = now;
  const lag = lagOf(now, BUILD.head);
  at(g, j.neck, j.head, () => {
    // Long plumes that the wind has combed back.
    const plumes: [Point, Point, number, Material][] = [[[-20, -24], [-72, 4], 11, cloud], [[-22, -34], [-104, -14], 11, M.PLUME], [[-22, -44], [-84, -36], 13, M.TIP], [[-20, -54], [-122, -50], 11, M.PLUME], [[-16, -62], [-90, -68], 13, cloud], [[-10, -68], [-112, -88], 11, M.PLUME]];
    plumes.forEach(([root, tip, wide, m], i) => {
      const end = plus(between(root, tip, HEADWEAR[level]), [lag[0] * 1.1, lag[1] * 1.1 + now.wave(1, i * 0.8) * 1.8]);
      feather(g, root, angle(root, end), Math.hypot(end[0] - root[0], end[1] - root[1]), wide, m, m === M.PLUME ? M.TIP : null);
    });
    if (!empty) sprite(g, `${name}-hood`, [-60, -100, 60, 34], (s) => { hood(s, cloud, TIPPED); if (level === 3) cracks(s, [[[-27, -6], [-24, -24], [-30, -38], [-22, -54]], [[-24, -24], [-17, -30]]], LAMPS.air, 1.8); });
    sprite(g, `${name}-skull`, [-40, -100, 150, 30], (s) => {
      // The lower half hangs open in front of the face.
      part(s, form([[26, -38], [48, -39], [74, -32], [104, -14, true], [72, -25], [46, -32], [28, -31]]), M.BEAK, { drop: 2, size: 0.4, turn: 0.4 });
      part(s, form([[38, -62], [56, -62], [82, -57], [110, -42], [134, -12, true], [108, -30], [82, -42], [58, -44], [40, -42]]), M.BEAK, { drop: 3, size: 0.8, turn: 0.3, paint: () => {
        brushed(s, [[96, -50], [116, -36], [136, -10]], ink('#3a1620', 0.95), 20, 0.5);
        brushed(s, [[44, -50], [78, -48], [108, -35]], ink('#8f3d22', 0.8), 2.2, 0.5);
        brushed(s, [[48, -59], [80, -54], [108, -41]], '#fff0c0', 2.6, 0.6);
      } });
      skull(s, FACE);
      // At higher levels, wind shines through the bone.
      if (level > 1) cracks(s, [[[8, -75], [13, -67], [8, -61], [15, -56]], [[13, -67], [22, -70]], [[44, -60], [56, -54], [66, -56], [80, -50], ...(level === 3 ? [[92, -48], [104, -40]] as Point[] : [])]], LAMPS.air, 1.6);
    });
    eyes(g, now, empty ? hollow(GOLD) : GOLD);
  }, BUILD.head);
}

/** Small feathers over the chest, a cord with a disc, and the belt with spare blades. */
function dress(s: G): void {
  for (const [y, n] of [[-26, 3], [-35, 4], [-44, 5], [-53, 5]] as const) for (let i = 0; i < n; i++) feather(s, [(i - (n - 1) / 2) * 8.4, y - 6], Math.PI / 2 + (i - (n - 1) / 2) * -0.1, 20, 12, (i + n) % 2 === 0 ? M.PLUME : M.CLOUD, null);
  stroke(s, [[-20, -58], [-6, -42], [0, -36], [8, -43], [20, -58]], ink('#4a1a1c'), 4); stroke(s, [[-20, -58], [-6, -42], [0, -36], [8, -43], [20, -58]], ink(M.TIP.base), 2.4);
  part(s, oval(0, -33, 6.4), M.BEAK, { drop: 3, size: 0.35 });
  belt(s, [[-6, M.TIP], [-0.4, M.ROPE], [5, M.CLOUD]]);
}

function guard(far: boolean) {
  return (s: G): void => {
    part(s, form([[9, -8.6], [20, -9], [34, -6.4], [34, 6], [20, 7.6], [9, 7.8]]), turnedAway(M.TIP, far), { drop: 2, size: 0.45 });
    for (const x of [12, 30]) lashing(s, x, 6, 9, turnedAway(M.ROPE, far));
  };
}

const plumeLine = (root: Point, turn: number, long: number, k: number): ChainPlan => ({ count: 6, long, stiff: 95, drag: 7, weight: 620, wind: 1.1 + k * 0.2, curl: 0.04, bend: 0.28, at: (j) => chestAt(j, ...root), turn: (j) => Math.PI / 2 + turn + j.lean * 0.5 });
const sleeve = (arm: 'near' | 'far'): ChainPlan => ({ count: 3, long: 46, stiff: 55, drag: 7, weight: 900, wind: 0.9, bend: 0.9, at: (j) => j[arm].joint, turn: () => Math.PI / 2 + 0.34 });
const AIR = [['#123f52', 1], ['#2f9aa0', 0.72], ['#8ff5e2', 0.44], ['#ffffff', 0.16]] as const;

export const windSlinger = (level: Look): Character => { const { name, cloud, skin, blade: size } = SKINS[level]; return {
  build: BUILD, poseAt,
  ...(level === 3 ? { aura: (g: G, now: Moment) => { storm(g, now, [now.joints.hip[0] - 4, 0], false); } } : {}),
  tips: (j) => [gripAt(j.nearGrip, ...HELD)],
  fires: [{ at: (j) => gripAt(j.nearGrip, 46), root: (j) => gripAt(j.nearGrip, 4), size: 1, seed: 2 }],
  chains: {
    cloak0: plumeLine([-2, 2], 0.14, 66, 0), cloak1: plumeLine([-14, -2], 0.44, 74, 1), cloak2: plumeLine([-20, 8], 0.8, 62, 2),
    skirt0: skirt(-9, 0.2, 42), skirt1: skirt(1, 0.02, 54), skirt2: skirt(10, -0.16, 40),
    sleeveNear: sleeve('near'), sleeveFar: sleeve('far'), crest: crestOf(BUILD.head),
  },
  draw: (g, now) => {
    const { joints: j, lines, trails: [trail], phase } = now;
    const wrap = { from: 0.42, turns: level === 3 ? 0 : 5, materials: [M.TIP, M.ROPE, M.ROPE] };
    const isAttack = now.action === 'attack';
    // Gone while it flies. Then the hand takes the next one from the belt.
    const isHeld = !isAttack || phase < STRIKE + 0.005 || phase > 0.77;
    const spin = (now.action === 'idle' ? phase * TAU * (2 / 3) : 0) + (isAttack ? ease((phase - 0.05) / 0.3) * TAU : 0);
    if (level > 1) {
      // Wind has got under its feathers.
      const k = level === 2 ? 1 : 1.15;
      streams(g, now, hemOf(now, CLOAK, 5).map(({ at: root, turn }, i) => [root, turn * 0.55 + Math.PI * 0.45, (70 + (i % 2) * 30) * k, 10] as const));
    }
    light.color = '#c9fff2';
    flesh.m = skin;
    if (trail !== undefined && isAttack && phase < STRIKE + 0.12) smear(g, trail, now.tick, AIR);
    onStage(g, (body) => {
      wing(body, j.far, lines['sleeveFar'] ?? [], true, cloud);
      cloak(body, now, cloud);
      fist(body, j.farGrip, true, BUILD.thick);
      arm(body, j.far, true, name, guard(true), BUILD.thick);
      leg(body, j.farLeg, BUILD, true, name, wrap); leg(body, j.nearLeg, BUILD, false, name, wrap);
      strip(body, lines['skirt0'] ?? [], M.PLUME, 13); strip(body, lines['skirt2'] ?? [], M.PLUME, 12);
      strip(body, lines['skirt1'] ?? [], M.TIP, 15, [[2, '#fff4d0'], [3.2, '#1f8a8a']]);
      torso(body, j, name, dress);
      if (level === 3) glowing(body, j, LAMPS.air);
      at(body, hipAt(j, -14, 0), j.hipLean, () => { blade(body, [0, 0], 0.4); }, 0.62);
      slingerHead(body, now, false, level);
      if (isHeld) blade(body, gripAt(j.nearGrip, ...HELD), j.nearGrip.turn + spin, size);
      wing(body, j.near, lines['sleeveNear'] ?? [], false, cloud);
      arm(body, j.near, false, name, guard(false), BUILD.thick);
      if (level === 3) cracks(body, [limb(j.near).slice(0, 3)], LAMPS.air, 1.7);
      fist(body, j.nearGrip, false, BUILD.thick);
    }, [245, 340, 250, 40]);
    flesh.m = M.SKIN;
    if (level === 3) storm(g, now, [j.hip[0] - 4, 0], true);
    const p = (phase - STRIKE) / 0.24;
    if (isAttack && p > 0 && p < 1) gust(g, [BUILD.leg * 1.42 + p * 30, -BUILD.leg * 1.3], p);
  },
}; };
