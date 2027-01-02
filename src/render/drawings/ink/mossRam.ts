// The Moss Ram: a giant of earth with moss for a fleece and stones on its back, and with fire deep inside. It fights nobody
// but walls. Its poses are those of version 2.
import { lerp } from '../draw';
import { type RamMove, ramPose } from '../fine/creatures/ram';
import { STRIKE } from '../poses';
import { beastLeg, bent, dissolve, drain, flakes, flowing, type LegPlan } from './beasts';
import { breaking } from './blows';
import { lily, spiral } from './flora';
import { cracks, LAMPS, sign, TRIBE, type Tribe } from './home';
import { FIRE, ink, light, M, type Material, part, turnedAway } from './kit';
import { type Build, ease, type Joints } from './motion';
import { angle, at, between, brushed, type Corner, css, form, type G, halo, luck, nth, oval, plus, type Point, ribbon, shine, sprite, stroke, TAU, turned } from './paint';
import type { Character, Moment } from './record';
import { onStage } from './stage';
import { rock } from './stoneBearer';

const WOOL: Material = { hi: '#c9a878', base: '#6b4a38', low: '#3c2a2c', deep: '#150c14' };
const TIMES: Record<RamMove, number> = { idle: 2, walk: 2, push: 2, attack: 2, cheer: 1, fall: 2 };
const poseOf = (action: string, phase: number) => ramPose(action as RamMove, phase, phase * TIMES[action as RamMove], flowing);
type Ram = ReturnType<typeof poseOf>;

const BUILD: Build = { leg: 84, foot: 20, ankle: 12, torso: 60, shoulders: 120, hips: 165, arm: 40, neck: 10, head: 1, thick: 1.5 };
function jointsAt(action: string, phase: number): Joints {
  const p = poseOf(action, phase);
  const on = (x: number, y: number): Point => plus(p.at, turned([x, y], p.pitch));
  const hoof = ([x, y]: Point) => ({ from: p.at, joint: p.at, end: [x, y - BUILD.ankle] as Point, roll: 0 });
  const arm = { from: p.at, joint: p.at, end: p.at };
  const grip = { at: p.head, turn: p.turn };
  return {
    hip: on(0, 8), chest: on(2, -50), neck: p.head, lean: p.pitch, hipLean: p.pitch, head: p.turn, yaw: 1, near: arm, far: arm, nearGrip: grip, farGrip: grip,
    nearLeg: hoof(p.nearHind), farLeg: hoof(p.farHind), others: [hoof(p.farFront), hoof(p.nearFront)],
  };
}

// ---------- Legs ----------

const HIND: LegPlan = { long: 78, heel: 24, side: -1, back: 0.15, upper: [[-0.5, 6, 8], [-0.3, 20, 22], [0.1, 27, 25], [0.6, 19, 17], [1.05, 10, 11]], lower: [[-0.12, 10, 11], [0.3, 12, 10], [0.7, 9, 8], [1.05, 8.4, 8.4]], heelRows: [[-0.12, 8, 8.6], [0.5, 7.4, 7.4], [1, 9, 9]] };
const FRONT: LegPlan = { long: 76, heel: 20, side: 1, back: -0.05, upper: [[-0.5, 6, 8], [-0.3, 17, 18], [0.1, 23, 23], [0.6, 15, 15], [1.05, 10, 10]], lower: [[-0.12, 10, 10], [0.3, 11, 10], [0.7, 8.6, 8.4], [1.05, 8.4, 8.4]], heelRows: [[-0.12, 8.6, 8.6], [0.5, 7.4, 7.4], [1, 9, 9]] };
function leg(g: G, from: Point, [x, y]: Point, plan: LegPlan, far: boolean): void {
  const l = bent(from, [x, y - 13], plan);
  at(g, [x, y], y < -12 ? 0.3 : 0, () => { sprite(g, `ram-hoof-${far}`, [-26, -28, 34, 8], (s) => {
    part(s, form([[-17, 1, true], [-14, -16], [0, -20], [14, -15], [24, 1, true]]), turnedAway(M.COAL, far), { drop: 0, size: 0.6, paint: () => { for (const q of [-9, 1, 11]) brushed(s, [[q, -14], [q + 2, -6], [q + 4, 2]], css('#8a5a4a', 0.6), 1.6); } });
    cracks(s, [[[3, -17], [6, -8], [5, 0]]], LAMPS.fire, far ? 1 : 1.8);
  }); });
  beastLeg(g, l, plan, WOOL, far);
  // Shaggy above the hoof.
  const turn = angle(l.heel, l.toes);
  for (let i = 0; i < 11; i++) { const q = i / 10 - 0.5; const o = between(l.heel, l.toes, 0.1 + (i % 3) * 0.16); const a = plus(o, turned([0, q * 22], turn)); brushed(g, [a, plus(a, turned([13, q * 5], turn)), plus(a, turned([25, q * 10], turn))], ink(nth([M.MOSS.low, M.MOSS.base, M.MOSS.hi], i % 3), far ? 0.5 : 0.95), 7.5, 0.7); }
}

// ---------- Its fleece ----------

const TONES: readonly Material[] = [
  { hi: '#6f9440', base: '#3a5c30', low: '#213a28', deep: '#0c1a16' }, { hi: '#93b84a', base: '#4f7a34', low: '#2c4c2c', deep: '#102018' }, M.MOSS, { hi: '#eaffa0', base: '#8fc04a', low: '#4c7a36', deep: '#182e1c' },
];
/** A curl of moss, 30 in every direction. */
export function curl(g: G, place: Point, r: number, tone: number, way: number, turn: number): void {
  at(g, place, turn, () => { sprite(g, `ram-curl-${tone}-${way}`, [-38, -38, 38, 42], (s) => {
    const m = nth(TONES, tone);
    part(s, form([[-30, 0], [-21, -24], [0, -31], [23, -22], [31, 2], [22, 24], [2, 33], [-22, 23]]), m, { drop: 2, size: 0.75, grain: 1, paint: () => {
      const roll = spiral([0, 1], 24, 1.5, 0.6, way, 16);
      stroke(s, roll, ink(m.deep, 0.85), 6.4); stroke(s, roll.map(([x, y]): Point => [x + 1.5, y - 2]), ink(m.hi, 0.85), 3);
      for (let i = 0; i < 34; i++) { const a = luck(i * 3 + tone) * TAU; const d = 8 + luck(i * 5) * 24; const [x, y] = [Math.cos(a) * d, Math.sin(a) * d]; brushed(s, [[x, y], [x + Math.cos(a + way * 1.5) * 6, y + Math.sin(a + way * 1.5) * 6]], ink(i % 3 === 0 ? m.hi : m.low, 0.6), 2.2, 0.7); }
    } });
    // Loose tufts at its lower edge.
    for (let i = 0; i < 9; i++) { const a = 0.35 + (i / 8) * 2.4; const [x, y] = [Math.cos(a) * 27, Math.sin(a) * 27]; brushed(s, [[x, y - 3], [x + Math.cos(a) * 4, y + 3], [x + Math.cos(a) * 7, y + 9]], ink(nth([m.low, m.base, m.hi], i % 3)), 5, 0.7); }
  }); }, r / 30);
}
/** Where they are, how large, and how light: from the belly up, so that each covers the one below. */
const LOW = [[-76, 30, 24, 0], [-42, 37, 26, 0], [-4, 39, 26, 0], [34, 37, 27, 0], [68, 27, 26, 0], [-96, 2, 26, 1], [-62, 8, 28, 1], [-22, 12, 30, 1], [18, 10, 30, 1], [56, 2, 32, 1], [88, -8, 26, 1]] as const;
const HIGH = [[-92, -28, 25, 2], [-58, -26, 29, 1], [-20, -24, 31, 2], [22, -28, 33, 1], [64, -34, 32, 2], [-70, -50, 24, 3], [-34, -55, 28, 2], [6, -60, 31, 3], [46, -66, 32, 3], [80, -56, 26, 3]] as const;

// ---------- Its head ----------

export const HORN = spiral([-16, 2], 56, 1.3, -1.3, -1, 18);
export function horn(s: G, far: boolean): void {
  const line = far ? spiral([2, -22], 52, 1.1, -0.5, -1, 16) : HORN;
  const m = turnedAway(M.BONE, far);
  part(s, ribbon(line, line.map((_, i) => (i === 0 ? 17 : 36 - i * 1.85)), 5), far ? { ...M.BONE, hi: '#a8b0c8', base: '#7a7690', low: '#4c4560', deep: '#1c1626' } : m, { drop: 4, size: 0.9, grain: 1, turn: 0.8, paint: () => {
    for (let i = 1; i < line.length - 2; i++) { const [a, b] = [nth(line, i), nth(line, i + 1)]; const t = angle(a, b); for (const k of [0, 0.5]) { const o = between(a, b, k); const w = 19 - i * 0.9; brushed(s, [plus(o, turned([3, -w], t)), plus(o, turned([-2, 0], t)), plus(o, turned([3, w], t))], ink(k === 0 ? '#5a3a30' : '#a8815c', k === 0 ? 0.85 : 0.6), k === 0 ? 3 : 1.7, 0.5); } }
  } });
  // Fire has found its way into the horn.
  if (!far) cracks(s, [-2, -2.9, -3.7, -4.5].map((a): Point[] => { const o = (r: number, q: number): Point => [-16 + Math.cos(a + q) * r, 2 + Math.sin(a + q) * r]; return [o(62, 0), o(53, 0.11), o(47, -0.05), o(37, 0.07)]; }), LAMPS.fire, 2.4);
}
/** A forehead like a hammer, seen from the side. */
function mask(s: G): void {
  part(s, form([[-34, 16], [-38, -24], [-14, -50], [22, -52], [48, -32], [60, 0], [68, 32], [60, 48], [40, 49], [26, 36], [14, 26], [-8, 28]]), M.BONE, { drop: 4, size: 1.2, grain: 1, turn: 0.8, paint: () => {
    brushed(s, [[-20, 24], [10, 20], [30, 38], [56, 46]], ink('#7a4c44', 0.7), 13, 0.5);
    brushed(s, [[6, -46], [34, -36], [50, -8], [62, 26]], '#fffdf0', 7, 0.6);
    for (const line of [[[38, 14], [50, 26], [48, 40]], [[-6, -46], [-2, -36], [-9, -28]], [[30, 8], [36, 18], [33, 28]]] as Point[][]) { stroke(s, line, ink('#3a1c1e', 0.85), 1.9); stroke(s, line.map(([x, y]): Point => [x + 1.2, y + 1]), '#ffffff', 0.8); }
    for (let i = 0; i < 10; i++) brushed(s, [[-6 + i * 6, 26 + i * 1.8], [-4 + i * 6, 19 + i * 1.8], [-1 + i * 6, 14 + i * 1.6]], css('#2a1a2c', 0.45), 1.5);
  } });
  // A plate of stone where it hits.
  rock(s, [[8, -50], [18, -62], [40, -56], [58, -34], [64, -10], [56, -6], [44, -24], [28, -40]], M.STONE, 0.7);
  cracks(s, [[[24, -54], [32, -44], [30, -36], [42, -30], [46, -18], [56, -14]], [[42, -30], [52, -32]]], LAMPS.fire, 2.2);
  s.fillStyle = '#12040c'; s.fill(form([[58, 22], [65, 27], [61, 36], [53, 30]]).path);
  s.fillStyle = '#05010a'; s.fill(form([[6, -18, true], [22, -22], [38, -6, true], [26, 5], [10, 0]]).path);
  part(s, form([[-2, -20], [20, -31], [44, -11], [40, -3, true], [22, -17], [4, -12]]), M.BONE, { drop: 3, size: 0.5 });
}
function head(g: G, p: Ram, now: Moment): void {
  const heat = now.action === 'attack' ? ease((now.phase - 0.14) / 0.25) * (1 - ease((now.phase - 0.5) / 0.2)) : 0;
  const alive = 1 - p.stone;
  at(g, p.head, p.turn, () => {
    sprite(g, 'ram-horn-far', [-90, -100, 90, 80], (s) => { horn(s, true); });
    // A beard that swings.
    for (const [i, x, long] of [[0, 6, 30], [1, 18, 42], [2, 30, 50], [3, 42, 36]] as const) { const sway = now.wave(1, i * 0.8) * 3 * alive; const line: Point[] = [[x, 30], [x - 2 + sway * 0.5, 34 + long * 0.5], [x - 9 + sway, 36 + long]]; part(g, ribbon(line, [17, 14, 1]), nth(TONES, 1 + (i % 2)), { drop: 2, size: 0.45, turn: 1.5, grain: 1 }); }
    sprite(g, 'ram-mask', [-60, -80, 84, 64], mask);
    if (alive > 0.05) { g.save(); g.globalAlpha *= alive; halo(g, 23, -7, 30 + heat * 16, FIRE.glow, 0.8 + heat * 0.2); shine(g, form([[12, -13, true], [24, -13], [34, -5, true], [23, 0]]), '#ffae3c', FIRE.glow, 8); g.fillStyle = '#fffbe0'; g.fill(oval(23, -7, 4.6, 2.8, 0.3).path); g.restore(); }
    sprite(g, 'ram-horn', [-100, -80, 70, 80], (s) => { horn(s, false); });
    // Moss grows where the horns begin.
    curl(g, [16, -52], 15, 2, 1, 0.4); curl(g, [-4, -50], 18, 3, -1, 0);
    if (heat > 0) halo(g, 44, -30, 60, FIRE.glow, 0.7 * heat);
  }, 1.14);
}

const AREA = [250, 370, 330, 50] as const;
const ENDS = [-130, -170, 240, 8] as const;
export const mossRam = (tribe: Tribe): Character => ({
  build: BUILD, poseAt: () => { throw new Error('A Moss Ram has joints of its own'); }, jointsAt, fires: [],
  tips: (j) => [plus(j.neck, turned([44, -44], j.head))],
  chains: { tail: { count: 4, long: 34, stiff: 60, drag: 7, weight: 300, wind: 0.5, bend: 0.5, at: (j) => plus(j.hip, turned([-108, -16], j.lean)), turn: () => Math.PI - 0.9 } },
  draw: (g, now) => {
    const { action, phase, lines } = now;
    const pose = poseOf(action, phase);
    // Its head is longer than in version 2, and would sink into the ground.
    const p: Ram = action === 'fall' ? { ...pose, head: [pose.head[0], Math.min(pose.head[1], -62)] } : pose;
    const on = (x: number, y: number): Point => plus(p.at, turned([x, y], p.pitch));
    const falling = action === 'fall';
    const gone = falling ? ease((phase - 0.84) / 0.16) : 0;
    light.color = '#f2ffb0';
    const breath = now.wave(0.5) * 1.5 * (1 - p.stone);
    const grow = (list: readonly (readonly [number, number, number, number])[], seed: number) => { for (const [i, [x, y, r, tone]] of list.entries()) curl(g1, on(x, y + breath * (1 - i * 0.03)), r, tone, (i + seed) % 2 === 0 ? 1 : -1, p.pitch + (((i + seed) % 3) - 1) * 0.3); };
    let g1 = g;
    onStage(g, (body) => {
      g1 = body;
      leg(body, on(-58, 20), p.farHind, HIND, true);
      leg(body, on(60, 22), p.farFront, FRONT, true);
      part(body, ribbon(lines['tail'] ?? [], [20, 24, 18, 4]), nth(TONES, 2), { drop: 0, size: 0.6, grain: 1 });
      part(body, form([on(-106, -22), on(-62, -62), on(20, -84), on(84, -70), on(106, -20), on(86, 38), on(10, 54), on(-76, 46), on(-114, 12)] as Corner[]), nth(TONES, 0), { drop: 0, size: 1.4 });
      grow(LOW, 0);
      leg(body, on(-70, 22), p.nearHind, HIND, false);
      leg(body, on(44, 24), p.nearFront, FRONT, false);
      // Stones have grown on its back, as on a hill, with fire in them.
      for (const [i, [x, y, w, h, lean]] of ([[-80, -38, 36, 62, -0.26], [-40, -54, 30, 62, -0.12], [38, -58, 42, 84, 0.02], [80, -54, 38, 70, 0.24]] as const).entries()) at(body, on(x, y), p.pitch + lean, () => { sprite(body, `ram-stone-${i}`, [-40, -100, 40, 20], (s) => {
        rock(s, [[-w * 0.5, 12], [-w * 0.56, -h * 0.5], [-w * 0.24, -h * 0.9], [w * 0.12, -h], [w * 0.46, -h * 0.7], [w * 0.54, -h * 0.2], [w * 0.46, 12]], M.STONE, 0.9);
        cracks(s, [[[-w * 0.1, -h * 0.9], [w * 0.1, -h * 0.66], [-w * 0.12, -h * 0.44], [w * 0.08, -h * 0.2], [0, 4]], [[w * 0.1, -h * 0.66], [w * 0.4, -h * 0.56]]], LAMPS.fire, 2.6);
        for (let k = 0; k < 7; k++) { const q = (luck(k * 3 + i) - 0.5) * w * 0.8; brushed(s, [[q, -h * (0.96 - Math.abs(q) / w * 0.5)], [q + 1, -h * 0.84 + Math.abs(q) * 0.7], [q - 1, -h * (0.78 - luck(k) * 0.2) + Math.abs(q) * 0.7]], ink(nth([M.MOSS.low, M.MOSS.base, M.MOSS.hi], k % 3)), 6, 0.7); }
      }); });
      grow(HIGH, 11);
      // The ends of its locks hang over its legs.
      grow([[-74, 20, 22, 1], [46, 24, 23, 1], [-48, 30, 18, 0], [70, 18, 19, 2]], 21);
      // Embers glow deep down between its locks.
      if (p.stone < 0.95) { body.save(); body.globalAlpha *= 1 - p.stone; body.globalCompositeOperation = 'source-atop'; for (const [i, [x, y]] of ([[-94, -12], [-70, -6], [-50, 12], [-84, 20], [-64, -38], [50, -18], [64, 10], [36, 14], [-52, -44], [60, -50]] as const).entries()) { const o = on(x, y); halo(body, ...o, 21, FIRE.glow, 0.72 + 0.24 * now.wave(1, i * 1.9)); cracks(body, [[plus(o, [-9, -3]), plus(o, [-2, 3]), plus(o, [3, -2]), plus(o, [10, 3])]], LAMPS.fire, 1.9); } body.restore(); }
      // A blanket in the colours of its tribe, tied on with a rope.
      const { cloth, mark } = TRIBE[tribe];
      const swing = now.wave(action === 'idle' ? 0.5 : 1) * 2.5 * (1 - p.stone);
      const edge: Corner[] = tribe === 0 ? [[30, 14], [22 + swing, 30], [-4 + swing, 36], [-32 + swing, 28]] : [[32, 12, true], [22 + swing, 36, true], [12 + swing, 20, true], [0 + swing, 42, true], [-12 + swing, 20, true], [-24 + swing, 38, true], [-36 + swing, 22, true]];
      const onto = ([x, y, sharp]: Corner): Corner => { const [a, b] = on(x, y); return sharp === true ? [a, b, true] : [a, b]; };
      part(body, form(([[-26, -84], [0, -96], [26, -90], [34, -38], ...edge, [-38, -34]] as Corner[]).map(onto)), cloth, { drop: 5, size: 0.9, turn: 1.4, origin: on(0, 0), paint: () => {
        for (const x of [-18, 4, 22]) brushed(body, [on(x, -90), on(x * 1.2, -30), on(x * 1.3 + swing, 30)], ink(cloth.deep, 0.5), 8, 0.6);
        for (const y of [-2, 6]) brushed(body, [on(-44, y - 4), on(-2, y + 2), on(40, y - 6)], ink(mark), 2.4, 0.1);
        for (let i = 0; i < 6; i++) { const x = -32 + i * 12; stroke(body, [on(x, 2), on(x + 6, -3), on(x + 12, 2)], ink(mark), 1.7, false); }
      } });
      at(body, on(-2, -36), p.pitch, () => { sign(body, [0, 0], 15, tribe); });
      for (const [a, b] of [[[-38, -62], [30, -68]]] as const) part(body, ribbon([on(...a), on(-4, -74), on(...b)], [6, 7, 6]), M.ROPE, { drop: 3, size: 0.3 });
      // A thick neck.
      const neck = on(84, -24);
      part(body, ribbon([on(44, -16), on(62, -20), neck, [p.head[0] - 22, p.head[1] + 4]], [20, 74, 70, 50]), nth(TONES, 0), { drop: 4, size: 1.1 });
      for (const [i, [k, r, y]] of ([[0.5, 17, 24], [0.2, 23, 26], [0.6, 20, -2], [0.2, 25, 2], [0.5, 20, -26], [0.05, 26, -24], [-0.22, 24, 0], [-0.2, 22, 26]] as const).entries()) curl(body, [lerp(neck[0], p.head[0] - 26, k), lerp(neck[1], p.head[1], k) + y], r, y < -10 ? 3 : y > 10 ? 1 : 2, i % 2 === 0 ? 1 : -1, p.pitch);
      head(body, p, now);
      // At the end it turns to stone.
      if (p.stone > 0.01) {
        drain(body, p.stone);
        body.save(); body.globalCompositeOperation = 'source-atop';
        const grey = body.createLinearGradient(0, -190, 0, 0); grey.addColorStop(0, css('#dfe6ea', 0.42 * p.stone)); grey.addColorStop(1, css('#4a5268', 0.5 * p.stone));
        body.fillStyle = grey; body.fillRect(-300, -400, 700, 500);
        for (let i = 0; i < 30; i++) { const [x, y] = [-120 + luck(i * 3) * 340, -160 + luck(i * 5) * 160]; brushed(body, [[x, y - 7], [x + 2, y], [x - 1, y + 8]], css(i % 2 === 0 ? '#ffffff' : '#151826', 0.5 * p.stone), 2.6, 0.7); }
        body.restore();
      }
      dissolve(body, gone, ENDS, null);
    }, AREA);
    if (falling) { [[-66, -92, 0.7], [-4, -108, 0.95], [56, -104, 0.8], [-104, -56, 0.6], [118, -96, 0.6]].forEach(([x = 0, y = 0, size = 0], i) => { const k = ease((phase - 0.6 - luck(i) * 0.05) / 0.16) * (1 - gone); lily(g, [x, y + 26], size * k, k); }); flakes(g, gone, ENDS, ['#b9bcbc', '#7f8694', '#9ccc50', '#4c5261'], 50); }
    // Snorts hot air.
    if (action === 'walk' || action === 'idle' || action === 'push') for (const o of [0, 0.12, 0.24]) { const [t] = now.cycle(0.5, o); if (t < 0.4) { const k = t / 0.4; const [x, y] = plus(p.head, turned([74, 42], p.turn)); halo(g, x + k * 34, y + k * 8, 9 + k * 18, '#ffe6c8', 0.5 * (1 - k)); } }
    const t = (phase - STRIKE) / 0.34;
    if (action === 'attack' && t > 0 && t < 1) { breaking(g, [196, 2], t, 1.15); halo(g, 220, -70, 110 * (1 - t) + 10, '#ffb04a', 0.8 * (1 - t) ** 2); }
  },
});
