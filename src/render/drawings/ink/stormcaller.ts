// The Stormcaller: a flying fox that rides on a cloud of its own. Its arms are wings of skin, and lightning runs through
// them. Its storm is made of Air and Fire, so everything that shines on it is the gold of hot lightning.
import { clamp, lerp } from '../draw';
import { STRIKE } from '../poses';
import { arm, belt, crestOf, ear, eyes, type Face, fist, type Glow, hollow, hood, lagOf, leg, skirt, skull, strip, tooth, torso } from './body';
import { furry, ink, lashing, light, M, type Material, part, turnedAway } from './kit';
import { type Build, type ChainPlan, chestAt, ease, hipAt, type Joints, type Limb, type Pose, posed, STRIDE, type Tracks } from './motion';
import { angle, at, between, brushed, type Corner, css, curve, form, type G, halo, last, luck, nth, oval, type Point, ribbon, sprite, stroke, TAU } from './paint';
import type { Character, Moment, Worn } from './record';
import { onStage } from './stage';

const BUILD: Build = { leg: 88, foot: 20, ankle: 9, torso: 54, shoulders: 44, hips: 29, arm: 84, neck: 5, head: 1, thick: 0.9 };
export const CALLER_STRIDE = STRIDE * BUILD.leg;
/** How high its cloud carries it. */
const HIGH = 46;
const SKIN: Material = { hi: '#8f8fd8', base: '#40427f', low: '#272852', deep: '#0d0c26' };
const FUR: Material = { hi: '#ffc45a', base: '#d97a26', low: '#86331c', deep: '#30101a' };
const [GLOW, HOT, CORE] = ['#ff9a1c', '#ffcf4a', '#fffbe0'];
type Bolt = Pick<Glow, 'glow' | 'hot' | 'core'>;
const GOLDEN: Bolt = { glow: GLOW, hot: HOT, core: CORE };
const STORM_EYES: Glow = { glow: GLOW, hot: HOT, core: CORE, sockets: [[22, -50]], eyes: [[1, -22, 8.4, 0.3], [19, -22, 7.4, -0.26]] };

const REST: Pose = {
  hipX: -0.02, hipY: 0.86, lean: 0.08, yaw: 0.8, head: 0, nearX: -0.86, nearY: 0.12, nearTurn: 2.6, farX: 0.84, farY: 0.16, farTurn: 0.4,
  nearFoot: -0.3, nearLift: 0, nearRoll: 0.16, farFoot: 0.3, farLift: 0, farRoll: 0,
};
/** Gathers the storm between its wings, and throws it down. */
const ATTACK: Tracks = {
  hipX: [[0, -0.02], [0.3, -0.1], [0.4, -0.08], [0.48, 0.14], [0.6, 0.2], [0.72, 0.15], [1, -0.02]],
  hipY: [[0, 0.86], [0.14, 0.76], [0.34, 0.96], [0.41, 0.97], [0.49, 0.72], [0.58, 0.68], [0.74, 0.78], [1, 0.86]],
  lean: [[0, 0.08], [0.14, 0.18], [0.33, -0.24], [0.41, -0.26], [0.48, 0.34], [0.58, 0.44], [0.72, 0.3], [1, 0.08]],
  head: [[0, 0], [0.33, -0.16], [0.42, -0.1], [0.5, -0.06], [0.62, -0.1], [1, 0]],
  yaw: [[0, 0.8], [0.33, 1], [0.42, 0.95], [0.5, 0.5], [0.62, 0.45], [1, 0.8]],
  nearX: [[0, -0.86], [0.14, -0.8], [0.3, -0.66], [0.41, -0.4], [0.47, 0.2], [0.53, 0.3], [0.64, -0.1], [0.8, -0.8], [1, -0.86]],
  nearY: [[0, 0.12], [0.14, 0.45], [0.3, -0.62], [0.41, -0.88], [0.47, -0.1], [0.53, 0.5], [0.64, 0.74], [0.8, 0.46], [1, 0.12]],
  farX: [[0, 0.84], [0.14, 0.8], [0.3, 0.7], [0.41, 0.46], [0.47, 0.84], [0.55, 0.9], [0.68, 0.8], [1, 0.84]],
  farY: [[0, 0.16], [0.14, 0.45], [0.3, -0.6], [0.41, -0.86], [0.47, -0.05], [0.55, 0.36], [0.68, 0.48], [1, 0.16]],
};

function poseAt(action: string, phase: number): Pose {
  const a = phase * TAU;
  if (action === 'attack') return posed(REST, ATTACK, phase);
  if (action === 'walk') {
    // Its cloud does the walking. It leans into the wind and beats its wings a little.
    const beat = Math.sin(a);
    return { ...REST, lean: 0.24 + 0.03 * beat, hipX: 0.06, hipY: 0.82 + 0.03 * Math.cos(a), nearX: -0.88, nearY: -0.05 + 0.2 * beat, farX: 0.8, farY: 0.05 + 0.18 * Math.sin(a - 0.3), head: -0.05 + 0.03 * Math.cos(a) };
  }
  if (action === 'cheer') {
    const pump = Math.sin(phase * Math.PI) ** 2;
    return { ...REST, lean: -0.08, head: -0.14, hipY: 0.88 + 0.06 * pump, nearX: -0.74, nearY: -0.4 - 0.36 * pump, farX: 0.74, farY: -0.4 - 0.36 * pump };
  }
  const sway = Math.sin(a);
  return { ...REST, hipX: -0.02 + 0.03 * sway, hipY: 0.86 + 0.02 * Math.cos(a), lean: 0.08 + 0.02 * Math.sin(a - 0.6), nearY: 0.12 - 0.09 * Math.sin(a - 0.5), farY: 0.16 - 0.09 * Math.sin(a - 0.9), head: 0.04 * Math.sin(a - 1.2) };
}

// ---------- Wings ----------

/** How far a wing is open: a raised hand spreads its fingers. */
const openOf = (j: Joints, { end }: Limb): number => ease((j.chest[1] + 0.5 * BUILD.arm - end[1]) / (1.25 * BUILD.arm));
type Side = 'near' | 'far';
/** The bones in the skin, from the thumb to the elbow: length, and the direction when closed and when open. */
const BONES = [[104, 2.12, 3.72], [118, 1.94, 3.02], [106, 1.76, 2.4], [84, 1.66, 1.98]] as const;
const boneOf = (side: Side, n: number): ChainPlan => {
  const [long, closed, open] = nth(BONES, n);
  return {
    count: 5, long, stiff: 260, drag: 13, weight: 160, wind: 0.5, curl: side === 'near' ? -0.07 : 0.07, bend: 0.2,
    at: (j) => (n === 3 ? j[side].joint : j[side].end), turn: (j) => { const a = lerp(closed, open, openOf(j, j[side])); return side === 'near' ? a : Math.PI - a; },
  };
};
const WINGS = Object.fromEntries((['near', 'far'] as const).flatMap((side) => BONES.map((_, n) => [`${side}${n}`, boneOf(side, n)] as const)));

/** A fork of lightning along a line. */
export function fork(g: G, line: readonly Point[], seed: number, wide: number, alpha = 1, { glow, hot, core }: Bolt = GOLDEN): void {
  const all = curve(line, 4);
  const jagged = all.map(([x, y], i): Point => (i === 0 || i === all.length - 1 ? [x, y] : [x + (luck(seed + i * 3) - 0.5) * wide * 4.4, y + (luck(seed + i * 5) - 0.5) * wide * 4.4]));
  for (const [color, k] of [[css(glow, 0.85 * alpha), 2.6], [css(hot, alpha), 1.4], [css(core, alpha), 0.6]] as const) stroke(g, jagged, color, wide * k, false);
}

function wing(g: G, now: Moment, side: Side): void {
  const j = now.joints;
  const { from, joint, end } = j[side];
  const far = side === 'far';
  const bones = BONES.map((_, n) => now.lines[`${side}${n}`] ?? [end]);
  const flank = hipAt(j, far ? 10 : -12, -6);
  const tips = [...bones.map((b) => last(b)), flank];
  const middle = between(joint, flank, 0.5);
  const hem = tips.flatMap((tip, i): Corner[] => { const next = tips[i + 1]; return next === undefined ? [[...tip, true]] : [[...tip, true], between(between(tip, next, 0.5), i === 3 ? joint : end, 0.24)]; });
  const m = turnedAway(SKIN, far);
  part(g, form([[...from, true], [...joint, true], [...end, true], ...hem]), m, { drop: 0, size: 1.4, origin: joint, turn: 1.9, grain: 0.7, paint: () => {
    // Light comes through the thin skin between the bones.
    for (let i = 0; i < 4; i++) { const p = between(between(nth(tips, i), nth(tips, i + 1), 0.5), i === 3 ? joint : end, 0.42); halo(g, ...p, 44, i % 2 === 0 ? '#ff7a2c' : '#c85a8c', far ? 0.34 : 0.5); }
    for (const b of bones) brushed(g, b.map(([x, y]): Point => [x + 4, y + 2]), ink(SKIN.deep, 0.65), 13, 0.5);
    brushed(g, [from, middle, flank], ink(SKIN.deep, 0.6), 26, 0.6);
    const pulse = now.action === 'attack' ? ease((now.phase - 0.12) / 0.26) * (1 - ease((now.phase - 0.5) / 0.2)) : 0;
    for (let i = 0; i < 4; i++) {
      const [a, b] = [nth(bones, i), nth(bones, Math.min(3, i + 1))];
      fork(g, [nth(a, 1), between(nth(a, 3), nth(b, 3), 0.45), between(last(a), last(b), 0.55)], i * 7 + (far ? 40 : 0), 1 + pulse * 1.1, (far ? 0.6 : 0.85) * (0.8 + 0.2 * now.wave(1.5, i * 2)));
      fork(g, [nth(b, 2), between(nth(a, 2), nth(b, 2), 0.5)], i * 11 + 3, 0.7 + pulse * 0.7, far ? 0.5 : 0.7);
    }
  } });
  bones.forEach((b, i) => {
    part(g, ribbon(b, [7, 6.4, 5, 4, 1.6]), turnedAway(SKIN, far), { drop: 2, size: 0.3 });
    at(g, nth(b, 2), 0, () => { sprite(g, `caller-knuckle-${far}`, [-6, -6, 6, 6], (s) => { part(s, oval(0, 0, 3.8), m, { drop: 0, size: 0.28 }); }); });
    at(g, last(b), angle(nth(b, b.length - 2), last(b)), () => { sprite(g, `caller-claw-${far}`, [-8, -8, 18, 8], (s) => { part(s, form([[-5, -2.8], [5, -1.6], [14, 3, true], [4, 3.2], [-5, 2.8]]), turnedAway(M.BONE, far), { drop: 2, size: 0.25 }); }); }, i === 0 ? 1.3 : 1);
  });
}

// ---------- Its cloud ----------

const PUFFS = Array.from({ length: 22 }, (_, i) => { const a = luck(i * 3 + 2) * TAU; const d = Math.sqrt(luck(i * 5 + 1)); return { x: Math.cos(a) * d * 74, y: Math.sin(a) * d * 15, r: 27 - Math.abs(Math.cos(a) * d) * 13 + luck(i) * 6, i }; });
/** Half of its cloud: what is behind its feet, or in front of them. `fire` is how bright it is inside. */
export function cloud(g: G, now: Pick<Moment, 'wave' | 'cycle'>, front: boolean, fire: number, bolt = GOLDEN): void {
  const list = PUFFS.filter(({ i }) => i % 2 === (front ? 0 : 1)).map(({ x, y, r, i }) => ({ x: x + now.wave(0.5, i) * 2 - 4, y: y + (front ? 7 : -5) - HIGH + 10 + now.wave(0.5, i * 2.1) * 2, r, i })).sort((a, b) => a.y - b.y);
  const tones = front ? ['#0a0d22', '#27305a', '#4c5b92', '#93a7d6'] : ['#070a1a', '#1a2146', '#303c6e', '#56689c'];
  for (const { x, y, r, i } of list) tones.forEach((color, pass) => {
    g.fillStyle = color;
    if (pass < 2) g.fill(oval(x, y, r * (1.1 - pass * 0.1), r * (0.9 - pass * 0.08)).path);
    // Light lies on it in strokes of a dry brush that follow its round shape.
    else for (let n = 0; n < 7; n++) {
      const d = r * (0.94 - n * 0.13 - (pass - 2) * 0.05); const a = -1.9 + luck(i * 7 + n) * 0.7; const long = (1.5 - (pass - 2) * 0.55) * (0.6 + luck(i * 3 + n) * 0.6);
      brushed(g, [0, 0.33, 0.66, 1].map((q): Point => [x + Math.cos(a + q * long) * d, y + Math.sin(a + q * long) * d * 0.82]), css(color, pass === 2 ? 0.7 : 0.8), pass === 2 ? 5 : 2.6, 0.7);
    }
  });
  g.save(); g.globalCompositeOperation = 'source-atop';
  // Its belly glows from the fire inside.
  for (const [x, seed] of [[-42, 1], [2, 2], [40, 3]] as const) halo(g, x, -HIGH + 30, 46, bolt.glow, clamp((0.34 + 0.24 * now.wave(1, seed * 2)) * (front ? 1 : 0.6) + fire * 0.5));
  g.restore();
  if (front) for (const [line, seed] of [[[[-62, -HIGH + 14], [-40, -HIGH + 24], [-16, -HIGH + 16]], 5], [[[8, -HIGH + 24], [34, -HIGH + 14], [60, -HIGH + 20]], 9]] as const) fork(g, line, seed + now.cycle(1.5, seed * 0.3)[1] * 4, 1.5 + fire, clamp(0.35 + 0.65 * now.wave(1.5, seed)) + fire, bolt);
}
/** Short bolts that fall out of it, and rain that is made of light. */
function below(g: G, now: Moment, fire: number): void {
  halo(g, -4, -8, 74, GLOW, 0.22 + fire * 0.3);
  for (const [x, offset] of [[-34, 0], [26, 0.5]] as const) {
    const [t, n] = now.cycle(1, offset);
    if (t > 0.3) continue;
    const to = x + (luck(n + offset * 9) - 0.5) * 24;
    fork(g, [[x, -HIGH + 26], [(x + to) / 2 + 6, -12], [to, 3]], n * 5 + offset * 10, 1.7, 1 - t / 0.3);
    halo(g, to, 2, 22, HOT, 0.8 * (1 - t / 0.3));
  }
}

// ---------- Head and body ----------

const FACE: Face = {
  skull: [[-16, -41], [-16, -58], [-2, -71], [17, -71], [32, -62], [47, -55], [62, -51], [73, -45], [74, -38], [62, -34], [46, -32], [30, -30], [14, -33], [0, -35]],
  teeth: [[22, -33, 2.4, 7, 1], [28, -33, 2.4, 9, 1], [35, -33, 2.4, 8, 1], [42, -33, 2.4, 9, 1], [49, -34, 2.4, 8, 1], [61, -36, 3.4, 19, 3]],
  seams: [[[[4, -71], [6, -65], [2, -60], [5, -56]], 1.1], [[[42, -58], [45, -52], [42, -47]], 1]],
  paint: [[[[34, -63], [44, -52], [58, -44], [70, -42]], '#ff9a2c', 3.6], [[[-10, -62], [0, -60], [6, -66]], '#4a58b0', 3.4]],
  nose: [[65, -47], [71, -45], [71, -41], [66, -42]],
};

export function callerHead(g: G, now: Worn, empty = false): void {
  const lag = lagOf(now, BUILD.head);
  const some = (k: number): Point => [lag[0] * k, lag[1] * k + now.wave(0.5) * 1.5];
  at(g, now.joints.neck, now.joints.head, () => {
    ear(g, 'caller-ear-far', [8, -60], [38, -122], 17, -5, turnedAway(SKIN, true), turnedAway(FUR, true), some(0.5));
    if (!empty) sprite(g, 'caller-hood', [-60, -100, 60, 34], (s) => { hood(s, SKIN, FUR); });
    ear(g, 'caller-ear', [-8, -56], [-26, -130], 21, -7, SKIN, FUR, some(0.7));
    for (const [a, b, seed] of [[[-11, -76], [-22, -112], 4]] as const) fork(g, [a, between(a, b, 0.5), [b[0] + lag[0] * 0.6, b[1] + lag[1] * 0.6]], seed, 1, 0.9);
    sprite(g, 'caller-skull', [-40, -100, 110, 20], (s) => { skull(s, FACE); });
    eyes(g, now, empty ? hollow(STORM_EYES) : STORM_EYES);
  }, BUILD.head);
}

function dress(s: G): void {
  stroke(s, [[-20, -52], [0, -34], [16, -14]], ink(M.LEATHER.deep), 8); stroke(s, [[-20, -53], [0, -35], [16, -15]], ink(M.LEATHER.hi), 5);
  for (let i = 0; i < 4; i++) { const [x, y] = between([-14, -47], [12, -18], i / 3); part(s, oval(x, y, 3.6, 4.6, 0.7), i % 2 === 1 ? FUR : M.BONE, { drop: 2, size: 0.3 }); }
  belt(s, [[-6, SKIN], [0, FUR], [5.4, SKIN]]);
  // The sign of lightning, in gold.
  for (const [color, w] of [[ink(M.LEATHER.deep), 7], [HOT, 3.4]] as const) stroke(s, [[6, -10], [-2, 0], [5, 0], [-3, 11]], color, w, false);
}
/** The golden collar that flying foxes really have. */
function collar(g: G, j: Joints): void {
  const edge = curve([chestAt(j, -27, -1), chestAt(j, -16, 3), chestAt(j, 2, 5), chestAt(j, 19, 0)], 7);
  const out = ([x]: Point): number => Math.PI / 2 + 0.35 - (x - j.chest[0]) * 0.016;
  furry(g, edge, out, FUR, { long: 15, wide: 5.4, rows: 3 });
  furry(g, edge.map(([x, y]): Point => [x + 2, y - 8]), out, FUR, { long: 13, wide: 5.4, rows: 3 });
}
const guard = (far: boolean) => (s: G): void => {
  for (let i = 0; i < 5; i++) part(s, ribbon([[9 + i * 4.6, -8], [11.5 + i * 4.6, 0], [9 + i * 4.6, 8]], [5, 5.6, 5]), turnedAway(i % 2 === 0 ? FUR : M.LEATHER, far), { drop: 1.5, size: 0.24, grain: 0.3 });
  // The claw of the wing is tied to the arm.
  tooth(s, [34, -4], Math.PI + 0.7, 15, 4);
  lashing(s, 31, 5, 7.6, turnedAway(M.ROPE, far));
};

/** What it gathers between its hands, and lets go. */
function charge(g: G, now: Moment): void {
  const { phase, joints: j } = now;
  const k = ease((phase - 0.14) / 0.24) * (1 - ease((phase - STRIKE + 0.01) / 0.05));
  const [a, b] = [j.near.end, j.far.end];
  const middle: Point = [(a[0] + b[0]) / 2, Math.min(a[1], b[1]) - 62 * k];
  if (k > 0.02) {
    halo(g, ...middle, 82 * k, GLOW, 0.8 * k);
    const beat = Math.floor(phase * 30);
    for (const hand of [a, b]) for (const n of [0, 1]) fork(g, [hand, between(hand, middle, 0.5), middle], beat * 3 + n * 7 + hand[0], (2 - n * 0.7) * k, k);
    for (const [r, color] of [[17, css(GLOW, 0.8)], [12, HOT], [7, CORE]] as const) { g.fillStyle = color; g.fill(oval(...middle, r * k, r * k).path); }
    for (let i = 0; i < 7; i++) { const t = (phase * 9 + i / 7) % 1; const q = i * 2.4; fork(g, [middle, [middle[0] + Math.cos(q) * 30 * k * t, middle[1] + Math.sin(q) * 30 * k * t]], i + beat, 1.1 * k, 1 - t); }
  }
  const p = (phase - STRIKE + 0.01) / 0.16;
  if (p > 0 && p < 1) {
    // It leaves both hands at once, forward and down.
    for (const [hand, seed] of [[a, 3], [b, 8], [b, 15]] as const) fork(g, [hand, [hand[0] + 46, hand[1] + 18 + seed * 2], [Math.max(hand[0], 60) + 96, lerp(hand[1], -20, 0.5 + seed / 40)]], seed + Math.floor(p * 3) * 5, 3.2 * (1 - p), 1 - p);
    halo(g, ...b, 80 * (1 - p * 0.5), HOT, 0.9 * (1 - p));
  }
}

export const stormcaller: Character = {
  build: BUILD, poseAt, fires: [], tips: (j) => [j.near.end, j.far.end],
  chains: { ...WINGS, skirt0: skirt(-11, 0.2, 44), skirt1: skirt(1, 0.02, 58), skirt2: skirt(11, -0.16, 42), crest: crestOf(BUILD.head) },
  draw: (g, now) => {
    const { joints: j, lines, phase } = now;
    const fire = now.action === 'attack' ? ease((phase - 0.14) / 0.24) * (1 - ease((phase - 0.5) / 0.3)) : 0;
    const rise = now.wave(0.5) * 3;
    light.color = '#ffc47a';
    below(g, now, fire);
    const wrap = { from: 0.34, turns: 6, materials: [FUR, SKIN, M.ROPE] };
    at(g, [0, rise], 0, () => {
      onStage(g, (body) => {
        cloud(body, now, false, fire);
        at(body, [0, -HIGH], 0, () => {
          wing(body, now, 'far'); wing(body, now, 'near');
          fist(body, j.farGrip, true, 0.9); arm(body, j.far, true, 'caller', guard(true), 0.9);
          leg(body, j.farLeg, BUILD, true, 'caller', wrap); leg(body, j.nearLeg, BUILD, false, 'caller', wrap);
          strip(body, lines['skirt0'] ?? [], SKIN, 14); strip(body, lines['skirt2'] ?? [], SKIN, 13);
          strip(body, lines['skirt1'] ?? [], FUR, 16, [[2.2, '#3a3f86'], [2.9, '#fff0b8'], [3.6, '#3a3f86']]);
          torso(body, j, 'caller', dress);
          collar(body, j);
          callerHead(body, now);
          arm(body, j.near, false, 'caller', guard(false), 0.9); fist(body, j.nearGrip, false, 0.9);
        });
        cloud(body, now, true, fire);
        body.globalCompositeOperation = 'source-atop';
        if (fire > 0) halo(body, (j.near.end[0] + j.far.end[0]) / 2, Math.min(j.near.end[1], j.far.end[1]) - HIGH - 50, 150, GLOW, 0.42 * fire);
      }, [270, 400, 270, 40]);
      at(g, [0, -HIGH], 0, () => { if (now.action === 'attack') charge(g, now); });
    });
  },
};
