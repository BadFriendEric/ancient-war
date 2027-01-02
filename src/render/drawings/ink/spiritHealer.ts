// The Spirit Healer: slender and calm, in a robe that becomes water where it meets the ground. A spring follows it, and its
// living water hangs in a tall crook. It wears leaves for ears, and ferns where others have horns.
import { lerp } from '../draw';
import { STRIKE } from '../poses';
import { dissolve, flakes, streamer } from './beasts';
import { arm, crestOf, eyes, type Face, fist, flesh, type Glow, hollow, hood, lagOf, skull, torso } from './body';
import { drop, fern, leaf, lily, spiral } from './flora';
import { sign, TRIBE, type Tribe } from './home';
import { ink, light, M, type Material, part, turnedAway } from './kit';
import { type Build, type ChainPlan, chestAt, ease, gripAt, type Grip, hipAt, type Joints, type Pose, posed, type Tracks } from './motion';
import { angle, at, between, brushed, type Corner, css, curve, form, type G, halo, last, luck, nth, oval, plus, type Point, ribbon, sprite, stroke, TAU } from './paint';
import type { Character, Moment, Worn } from './record';
import { onStage } from './stage';

const BUILD: Build = { leg: 98, foot: 18, ankle: 9, torso: 52, shoulders: 38, hips: 26, arm: 84, neck: 7, head: 0.98, thick: 0.8 };
/** How far one round of its walk goes. */
export const HEALER_STRIDE = 140;
const ROBE: Material = { hi: '#7fe0ff', base: '#2b86c8', low: '#1a4f92', deep: '#0a2048' };
const CAPE = { ...M.MOSS, hi: '#8fbf4a', base: '#3f7034', low: '#26472c', deep: '#0e1f1a' };
const SPRING: Glow = { glow: '#2fd0c0', hot: '#6ff0d8', core: '#f0fffa', sockets: [[21, -51]], eyes: [[2, -21, 7.6, 0.06], [18, -21, 6.8, 0.1]] };

const REST: Pose = {
  hipX: 0, hipY: 0.94, lean: 0.03, yaw: 0.8, head: 0.02, nearX: -0.34, nearY: 0.62, nearTurn: 0.6, farX: 0.74, farY: 0.28, farTurn: -Math.PI / 2 + 0.05,
  nearFoot: -0.16, nearLift: 0, nearRoll: 0, farFoot: 0.2, farLift: 0, farRoll: 0,
};
/** Lifts its crook, and pours. The water arrives at 0.46. */
const HEAL: Tracks = {
  hipY: [[0, 0.94], [0.28, 0.98], [0.46, 0.9], [0.76, 0.91], [1, 0.94]],
  hipX: [[0, 0], [0.28, -0.05], [0.48, 0.08], [0.76, 0.07], [1, 0]],
  lean: [[0, 0.03], [0.28, -0.12], [0.47, 0.2], [0.76, 0.16], [1, 0.03]],
  head: [[0, 0.02], [0.28, -0.2], [0.48, 0.06], [0.76, 0.05], [1, 0.02]],
  farX: [[0, 0.74], [0.28, 0.56], [0.46, 0.86], [0.76, 0.84], [1, 0.74]],
  farY: [[0, 0.28], [0.28, -0.24], [0.46, 0.1], [0.76, 0.12], [1, 0.28]],
  farTurn: [[0, -1.52], [0.28, -1.72], [0.46, -1.08], [0.52, -1.04], [0.76, -1.12], [1, -1.52]],
  nearX: [[0, -0.34], [0.28, -0.72], [0.46, 0.5], [0.76, 0.48], [1, -0.34]],
  nearY: [[0, 0.62], [0.28, -0.14], [0.46, 0.42], [0.76, 0.44], [1, 0.62]],
};
/** Looks up once more, and sinks into its own spring. */
const FALL: Tracks = {
  lean: [[0, 0.03], [0.2, -0.12], [0.4, 0.12], [1, 0.16]], head: [[0, 0.02], [0.2, -0.32], [0.4, 0.28], [1, 0.34]],
  nearX: [[0, -0.34], [0.2, -0.5], [0.4, 0.2], [1, 0.24]], nearY: [[0, 0.62], [0.2, 0.3], [0.4, 0.5], [1, 0.5]],
};
function poseAt(action: string, phase: number): Pose {
  const a = phase * TAU;
  if (action === 'attack') return posed(REST, HEAL, phase);
  if (action === 'fall') return posed(REST, FALL, phase);
  if (action === 'walk') {
    // It glides, and sets its crook down ahead of it once in every round, like a wanderer.
    const planted = phase < 0.62;
    const k = planted ? phase / 0.62 : (phase - 0.62) / 0.38;
    const e = planted ? k : ease(k);
    const [x, turn] = planted ? [lerp(0.92, 0.55, e), lerp(-1.75, -1.38, e)] : [lerp(0.55, 0.92, e), lerp(-1.38, -1.75, e)];
    return { ...REST, lean: 0.12 + 0.02 * Math.sin(a), hipY: 0.95 + 0.02 * Math.sin(a), head: -0.03, farX: x, farY: 0.24 - (planted ? 0 : 0.18 * Math.sin(k * Math.PI)), farTurn: turn, nearX: -0.42 - 0.08 * Math.sin(a), nearY: 0.6, nearFoot: -0.16 + 0.1 * Math.sin(a), farFoot: 0.2 - 0.1 * Math.sin(a) };
  }
  if (action === 'cheer') {
    const pump = Math.sin(phase * Math.PI) ** 2;
    return { ...REST, lean: -0.05 - 0.05 * pump, head: -0.14 - 0.1 * pump, hipY: 0.94 + 0.04 * pump, farX: 0.64, farY: 0.02 - 0.26 * pump, nearX: -0.76, nearY: -0.1 - 0.36 * pump };
  }
  const slow = Math.sin(a);
  return { ...REST, hipY: 0.94 + 0.014 * slow, farTurn: REST.farTurn + 0.02 * Math.sin(a - 0.5), nearY: 0.62 - 0.03 * Math.sin(a - 0.8), nearX: -0.34 - 0.03 * slow, head: 0.02 + 0.03 * Math.sin(a - 1), lean: 0.03 + 0.012 * Math.sin(a - 0.3) };
}

// ---------- Its crook ----------

const STAFF = 96;
const ROLL: readonly Point[] = [[-116, 1], [-20, -1], [44, 2], [STAFF, 1], ...spiral([STAFF + 18, 25], 30, 0.95, -Math.PI / 2 - 0.5, 1, 11)];
/** Where its water hangs, from the hand. */
const hangOf = (grip: Grip): Point => plus(gripAt(grip, STAFF + 16, 25), [0, 12]);
function crook(g: G, { at: place, turn }: Grip): void {
  at(g, place, turn, () => { sprite(g, 'healer-crook', [-126, -24, 160, 70], (s) => {
    part(s, ribbon(ROLL, ROLL.map((_, i) => 12 - i * 0.5), 6), M.WOOD, { drop: 0, size: 0.55, grain: 1, turn: 0, paint: () => { for (let i = 0; i < 11; i++) { const x = -108 + i * 20; brushed(s, [[x, -3 + (i % 3) * 2], [x + 14, -2 + (i % 3) * 2], [x + 28, -3 + (i % 2) * 3]], ink(M.WOOD.deep, 0.5), 1.5); } } });
    for (const x of [-12, -6, 12, 18, 24]) part(s, oval(x, 0, 3.4, 7, 0.14), x === 18 || x === -6 ? { ...M.BONE } : ROBE, { drop: 1, size: 0.25 });
    for (const [x, y, a, size, tone] of [[56, -4, -2.2, 0.8, 1], [78, 6, 0.9, 0.7, 0], [112, -6, -1.4, 0.95, 1], [136, 4, -0.4, 0.8, 0], [-44, 5, 2.2, 0.7, 2]] as const) leaf(s, [x, y], a, size, tone);
  }); });
}

// ---------- Cloth ----------

const HEMS = ['robe0', 'robe1', 'robe2', 'robe3', 'robe4'] as const;
const robeLine = (x: number, spread: number, k: number): ChainPlan => ({ count: 7, long: 108, stiff: 90, drag: 7, weight: 900, wind: 0.5 + k * 0.1, bend: 0.22, at: (j) => hipAt(j, x, -4), turn: () => Math.PI / 2 + spread });
function robe(g: G, now: Moment): void {
  const lines = HEMS.map((name) => now.lines[name] ?? []);
  const down = (p: Point): Point => [p[0], Math.min(2, p[1])];
  const hem = lines.flatMap((l, i): Corner[] => { const p = down(last(l)); const next = lines[i + 1]; if (next === undefined) return [p]; const q = down(last(next)); const m = between(p, q, 0.5); return [p, [m[0], m[1] - 5]]; });
  const left = nth(lines, 0); const right = nth(lines, lines.length - 1);
  part(g, form([nth(left, 0), nth(left, 2), nth(left, 4), ...hem, nth(right, 4), nth(right, 2), nth(right, 0)]), ROBE, { drop: 0, size: 1.2, origin: nth(left, 0), turn: 1.6, grain: 0.8, paint: () => {
    for (let i = 0; i < 4; i++) { const fold = nth(lines, i).map((p, n): Point => between(p, nth(nth(lines, i + 1), n), 0.5)); brushed(g, fold, ink(ROBE.deep, 0.6), 11, 0.8); brushed(g, fold.map(([x, y]): Point => [x + 5, y]), css('#a8ecff', 0.5), 4, 0.8); }
    // Further down it turns into water, with foam where it touches the ground.
    for (let i = 0; i < 22; i++) { const q = (i / 21) * 4; const k = Math.min(3, Math.floor(q)); const p = (n: number): Point => between(nth(nth(lines, k), n), nth(nth(lines, k + 1), n), q - k); const start = 3 + (i % 3); brushed(g, [p(start), p(5), down(p(6))], css(nth(['#bff2ff', '#5cc8f8', '#ffffff', '#1c5cb4'], i % 4), 0.75), 3 + luck(i) * 3, 0.5); }
    for (const l of lines) halo(g, ...down(last(l)), 24, '#8fe6ff', 0.6);
  } });
}
/** A long sleeve that hangs from the forearm like water over an edge. */
function sleeve(g: G, j: Joints, line: readonly Point[], side: 'near' | 'far'): void {
  const { joint, end } = j[side];
  const m = turnedAway(ROBE, side === 'far');
  const a = between(joint, end, 0.15); const b = between(joint, end, 0.86);
  const tip = last(line);
  part(g, form([a, between(a, b, 0.5), b, [b[0] + 2, b[1] + 8], [(b[0] + tip[0]) / 2 + 5, (b[1] + tip[1]) / 2], [...tip, true], between(tip, a, 0.5)]), m, { drop: side === 'far' ? 0 : 3, size: 0.6, paint: () => { for (const k of [0.3, 0.55, 0.8]) brushed(g, [between(a, b, k), between(between(a, b, k), tip, 0.6), tip], css(k === 0.55 ? '#dff8ff' : '#123f86', 0.6), 3, 0.6); } });
}
const LEAVES = ['cape0', 'cape1', 'cape2'] as const;
/** A cloak of leaves. The lowest row is the longest, and the others lie over it. */
function cape(g: G, now: Moment): void {
  const lines = LEAVES.map((name) => now.lines[name] ?? []);
  const across = (q: number, n: number): Point => { const k = Math.min(1, Math.floor(q)); return between(nth(nth(lines, k), n), nth(nth(lines, k + 1), n), q - k); };
  const [first, , final] = lines;
  part(g, form([nth(first ?? [], 0), nth(first ?? [], 3), nth(first ?? [], 5), across(1, 6), nth(final ?? [], 5), nth(final ?? [], 3), nth(final ?? [], 0)]), CAPE, { drop: 0, size: 1 });
  for (let row = 6; row >= 0; row--) for (let i = 0; i < 7; i++) {
    const q = Math.min(2, ((i + (row % 2) * 0.5) / 6.5) * 2);
    const [a, b] = [across(q, row), across(q, row + 1)];
    const p = between(a, b, luck(row * 7 + i) * 0.3);
    leaf(g, p, angle(a, row === 6 ? plus(b, [0, 1]) : b) + (luck(i * 3 + row) - 0.5) * 0.5, 0.95 + luck(i + row * 5) * 0.3, [1, 0, 2, 0][(i * 2 + row) % 4]);
  }
}

// ---------- Head and body ----------

const FACE: Face = {
  skull: [[-20, -42], [-18, -61], [0, -74], [20, -73], [36, -62], [52, -52], [68, -42], [71, -35], [62, -30], [48, -32], [32, -33], [14, -35], [-2, -36]],
  teeth: [], nose: [[62, -41], [68, -38], [67, -33], [61, -35]],
  seams: [[[[6, -74], [9, -67], [5, -61], [8, -56]], 1.1], [[[44, -54], [47, -47], [44, -41]], 1]],
  paint: [[[[-2, -68], [-9, -62], [-6, -54], [1, -57], [-1, -62]], '#1f86c0', 3], [[[34, -58], [44, -49], [56, -42]], '#4fb02e', 3.2], [[[36, -52], [45, -45], [54, -40]], '#1f86c0', 2.2]],
};
/** Ferns that are about to open. Antlers belong to the champion alone. */
function ferns(g: G, now: Worn, lag: Point, far: boolean): void {
  const way = now.wave(0.5, far ? 1 : 0) * 2 + lag[0] * 0.5;
  const [root, mid, top, r] = far ? [[16, -64], [25, -98], [9, -126], 16] as const : [[-5, -66], [-12, -102], [-34, -128], 19] as const;
  const line: Point[] = [root, [mid[0] + way * 0.5, mid[1]], ...spiral([top[0] - r * 0.4 + way, top[1] + r * 0.8 + lag[1] * 0.4], r, 1.15, -0.5, -1, 11)];
  for (const [k, side] of [[0.3, 1], [0.55, -1], [0.8, 1], [1.05, -1]] as const) leaf(g, between(root, nth(line, 1), k), side > 0 ? -0.5 : -2.5, 0.72, 1, far);
  fern(g, line, line.map((_, i) => 12 - i * 0.62), '#3fe0b8', far);
}
export function healerHead(g: G, now: Worn, empty = false): void {
  const lag = lagOf(now, BUILD.head);
  at(g, now.joints.neck, now.joints.head, () => {
    ferns(g, now, lag, true);
    leaf(g, [4, -56], -2.75 + lag[1] * 0.02, 1.9, 2, true);
    if (!empty) sprite(g, 'healer-hood', [-60, -100, 60, 34], (s) => { hood(s, ROBE, M.MOSS); });
    ferns(g, now, lag, false);
    sprite(g, 'healer-skull', [-40, -100, 110, 20], (s) => { skull(s, FACE); });
    leaf(g, [-9, -47], -2.95 + lag[1] * 0.03 + now.wave(0.5, 2) * 0.04, 2.1, 1);
    eyes(g, now, empty ? hollow(SPRING) : SPRING);
  }, BUILD.head);
}
const dress = (tribe: Tribe) => (s: G): void => {
  const { cloth, mark } = TRIBE[tribe];
  // The top of the robe, and a broad belt in the colours of its tribe.
  part(s, form([[-20, -54], [0, -62], [20, -54], [19, -34], [13.6, -15], [17, 8], [0, 13], [-17, 8], [-13.6, -15], [-19, -34]]), ROBE, { drop: 0, size: 1, turn: 1.5, paint: () => { for (const x of [-9, 1, 10]) brushed(s, [[x, -56], [x * 0.7, -30], [x, 4]], ink(ROBE.deep, 0.5), 3.4); } });
  part(s, form([[-17, -15], [0, -11], [17, -15], [18, 1], [0, 6], [-18, 1]]), cloth, { drop: 3, size: 0.45, paint: () => { stroke(s, [[-18, -11], [0, -7], [18, -11]], ink(mark), 1.8); stroke(s, [[-18, -2], [0, 2], [18, -2]], ink(mark), 1.8); } });
  sign(s, [1, -3.4], 5.4, tribe);
};
/** Leaves around its shoulders. */
function collar(g: G, j: Joints): void {
  for (const [many, r, y, size] of [[8, 29, 2, 1.05], [7, 21, -7, 0.9]] as const) for (let i = 0; i < many; i++) { const q = i / (many - 1) - 0.5; leaf(g, chestAt(j, q * 2 * r, y + Math.abs(q) * 11), Math.PI / 2 - q * 1.1 + j.lean, size, (i + many) % 2); }
}
const cuff = (far: boolean) => (s: G): void => { part(s, form([[4, -9], [20, -9.4], [36, -7.4], [36, 7], [20, 8.6], [4, 9]]), turnedAway(ROBE, far), { drop: 2, size: 0.5 }); for (const x of [30, 34]) part(s, ribbon([[x - 1, -8], [x + 1, 0], [x - 1, 8]], [3, 3.4, 3]), turnedAway(M.BONE, far), { drop: 1, size: 0.2 }); };

/** Its arms are in the sleeves of its robe. */
const dressed = (paint: () => void): void => { const bare = flesh.m; flesh.m = ROBE; paint(); flesh.m = bare; };

/** The spring that follows it. */
function spring(g: G, now: Moment, grow: number, alpha: number): void {
  if (alpha <= 0) return;
  g.save(); g.globalAlpha *= alpha;
  at(g, [-4, 2], 0, () => { halo(g, 0, 0, 92, '#2f9dff', 0.7); }, grow, 0.28 * grow);
  for (const [r, color] of [[54, '#0c2f74'], [47, '#1f6fd0'], [36, '#4fb4f0'], [20, '#a8ecff']] as const) { g.fillStyle = css(color, 0.9); g.fill(oval(-4, 2, r * grow, r * 0.2 * grow).path); }
  for (const o of [0, 0.33, 0.66]) { const [t] = now.cycle(0.5, o); g.strokeStyle = css('#e6fbff', 1 - t); g.lineWidth = 2.6 * (1 - t) + 0.4; g.stroke(oval(-4, 2, (14 + 46 * t) * grow, (3 + 9 * t) * grow).path); }
  // Small drops leap out of it.
  for (let i = 0; i < 5; i++) { const [t, n] = now.cycle(1, i / 5); const x = -4 + (luck(i * 3 + n) - 0.5) * 84 * grow; const y = -34 * Math.sin(t * Math.PI) * (0.5 + luck(i + n)); g.fillStyle = i % 2 === 0 ? '#dff8ff' : '#62bcff'; g.fill(oval(x, y, 2.2, 3).path); }
  g.restore();
}

const ENDS = [-90, -330, 190, 6] as const;
export const spiritHealer = (tribe: Tribe): Character => ({
  build: BUILD, poseAt, fires: [], tips: (j) => [hangOf(j.farGrip)],
  chains: {
    robe0: robeLine(-14, 0.62, 2), robe1: robeLine(-7, 0.3, 1), robe2: robeLine(0, 0, 0), robe3: robeLine(7, -0.26, 0), robe4: robeLine(14, -0.54, 1),
    cape0: { count: 8, long: 118, stiff: 50, drag: 6, weight: 760, wind: 0.8, bend: 0.24, at: (j) => chestAt(j, 0, 2), turn: () => Math.PI / 2 + 0.12 }, cape1: { count: 8, long: 138, stiff: 46, drag: 6, weight: 700, wind: 1, curl: 0.05, bend: 0.24, at: (j) => chestAt(j, -14, 2), turn: () => Math.PI / 2 + 0.3 }, cape2: { count: 8, long: 142, stiff: 44, drag: 6, weight: 620, wind: 1.2, curl: 0.07, bend: 0.24, at: (j) => chestAt(j, -20, 8), turn: () => Math.PI / 2 + 0.5 },
    sleeveNear: { count: 4, long: 40, stiff: 30, drag: 6, weight: 900, wind: 0.6, bend: 0.9, at: (j) => between(j.near.joint, j.near.end, 0.6), turn: () => Math.PI / 2 + 0.2 }, sleeveFar: { count: 4, long: 40, stiff: 30, drag: 6, weight: 900, wind: 0.6, bend: 0.9, at: (j) => between(j.far.joint, j.far.end, 0.6), turn: () => Math.PI / 2 + 0.1 },
    stole: { count: 7, long: 88, stiff: 90, drag: 8, weight: 1100, wind: 0.5, bend: 0.24, at: (j) => hipAt(j, 3, 0), turn: () => Math.PI / 2 - 0.05 },
    sash: { count: 8, long: 92, stiff: 26, drag: 6, weight: 420, wind: 1.5, bend: 0.4, at: (j) => hipAt(j, -14, -8), turn: () => Math.PI - 0.7 },
    crest: crestOf(BUILD.head),
  },
  draw: (g, now) => {
    const { joints: j, lines, action, phase } = now;
    const falling = action === 'fall';
    const sink = falling ? ease((phase - 0.34) / 0.38) : 0;
    const gone = falling ? ease((phase - 0.72) / 0.28) : 0;
    light.color = '#b8f4ff';
    spring(g, now, 1 + (falling ? ease((phase - 0.24) / 0.3) * 0.6 : 0), falling ? 1 - ease((phase - 0.86) / 0.14) : 1);
    const hang = hangOf(j.farGrip);
    // How much water is left in its crook.
    const size = action === 'attack' ? 19 + 12 * ease((phase - 0.05) / 0.25) - 19 * ease((phase - STRIKE + 0.02) / 0.24) + 7 * ease((phase - 0.8) / 0.2) : action === 'cheer' ? 20 + 6 * Math.sin(phase * Math.PI) ** 2 : 19;
    onStage(g, (body) => {
      const person = () => {
        cape(body, now);
        streamer(body, lines['sash'] ?? [], 15, tribe);
        robe(body, now);
        // The colours of its tribe down the front, which can also be seen in a crowd.
        streamer(body, lines['stole'] ?? [], 21, tribe);
        torso(body, j, `healer-${tribe}`, dress(tribe));
        sleeve(body, j, lines['sleeveFar'] ?? [], 'far'); dressed(() => { arm(body, j.far, true, 'healer', cuff(true), 0.95); });
        collar(body, j);
        lily(body, chestAt(j, 4, 16), 0.62, 0.85);
        healerHead(body, now);
      };
      const hands = () => { sleeve(body, j, lines['sleeveNear'] ?? [], 'near'); dressed(() => { arm(body, j.near, false, 'healer', cuff(false), 0.95); }); fist(body, j.nearGrip, false, 0.8); };
      if (!falling) { crook(body, j.farGrip); person(); fist(body, j.farGrip, true, 0.8); hands(); return; }
      at(body, [0, sink * 320], 0, () => { person(); hands(); });
      body.clearRect(-400, 3, 800, 500);
      body.globalCompositeOperation = 'destination-over'; crook(body, j.farGrip); body.globalCompositeOperation = 'source-over';
      dissolve(body, gone, ENDS, null);
    }, [230, 380, 260, 60]);
    const falls = falling ? ease((phase - 0.6) / 0.16) ** 2 : 0;
    const place: Point = [hang[0], lerp(hang[1] + size * 0.5, -6, falls)];
    if (falls < 1) { brushed(g, [[hang[0], hang[1] - 15], [hang[0] + now.wave(0.5), hang[1] - 6], [place[0], place[1] - size]], css('#c8f2ff', 0.9 * (1 - falls)), 3, 0.3); drop(g, place, size, now, 1, falls * 0.5); }
    if (falling) {
      flakes(g, gone, ENDS, ['#9ccc50', '#6fd6f2', '#4f8c36', '#eafcff'], 34);
      const p = (phase - 0.74) / 0.2;
      if (p > 0 && p < 1) for (let i = 0; i < 16; i++) { const a = Math.PI + (i / 15) * Math.PI; const r = (3 + luck(i) * 4) * (1 - p); g.fillStyle = i % 3 === 0 ? '#eafcff' : '#62d4ff'; g.fill(oval(hang[0] + Math.cos(a) * 70 * p, Math.sin(a) * 74 * Math.sin(p * Math.PI) - 4, r, r * 1.3).path); }
      const bloom = ease((phase - 0.6) / 0.2) * (1 - ease((phase - 0.9) / 0.1));
      lily(g, [-4, 4], 1.7 * bloom, bloom);
      return;
    }
    const t = (phase - STRIKE + 0.06) / 0.4;
    if (action !== 'attack' || t <= 0 || t >= 1) return;
    // The water leaves the drop in an arc.
    halo(g, ...place, 90 * (1 - t) + 20, '#8fe6ff', 0.8 * (1 - t));
    const way = (k: number): Point => [place[0] + k * 92, place[1] + 10 - Math.sin(k * 2.2) * 34 + k * k * 120];
    const [from, to] = [Math.max(0, t * 1.5 - 0.5), Math.min(1, t * 2.2)];
    const arc = curve(Array.from({ length: 7 }, (_, i) => way(lerp(from, to, i / 6))), 3);
    for (const [color, w] of [['#071634', 17], ['#1f6fd0', 13], ['#62bcff', 8], ['#f2fdff', 3]] as const) brushed(g, arc, color, w * (1 - t * 0.5), 0.7);
    for (let i = 0; i < 14; i++) { const k = lerp(from, to, luck(i * 3)); const [x, y] = way(k); g.fillStyle = i % 2 === 0 ? '#eafcff' : '#62bcff'; g.fill(oval(x + (luck(i * 5) - 0.5) * 34, y + (luck(i * 7) - 0.5) * 30 + t * 14, 2.6 * (1 - t) + 0.6).path); }
  },
});
