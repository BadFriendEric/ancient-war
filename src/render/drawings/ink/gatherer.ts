// The gatherers: small folk in hoods with round ears and a ringed tail. They don't fight, so they wear no bone. What they
// dig up glows in the basket on their back.
import type { ElementType } from '../../../sim';
import { GATHERING } from '../poses';
import { arm, crestOf, fist, hood, lagOf, leg, skirt, strip } from './body';
import { crystal, flame, LAMPS, type Lamp } from './home';
import { furry, ink, light, M, type Material, part, turnedAway } from './kit';
import { type Build, chestAt, gripAt, hipAt, type Pose, posed, STRIDE, type Tracks, walking } from './motion';
import { angle, at, brushed, type Corner, css, curve, form, type G, halo, inside, luck, nth, oval, plus, type Point, ribbon, shine, sprite, stroke, TAU } from './paint';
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
  // Leans on its shovel, looks around and breathes.
  return { ...REST, hipX: 0.03 * Math.sin(a), hipY: 0.9 - 0.02 * Math.sin(a * 2), head: 0.07 * Math.sin(a - 0.8), lean: 0.06 + 0.015 * Math.sin(a * 2 - 0.6) };
}

interface Cloth { cloak: Material; dark: Material; trim: Material; lamp: Lamp; shine: string }
/** Pale fur at the face, the ears and the tail. All of them have it, so that they belong together. */
const FUR: Material = { hi: '#fff6e0', base: '#e6cfa8', low: '#a78767', deep: '#4b3236' };
const CLOTHS: Record<ElementType, Cloth> = {
  fire: { cloak: M.HIDE, dark: M.LINING, trim: M.ROPE, lamp: LAMPS.fire, shine: '#ffb878' },
  water: { cloak: M.TIDE, dark: M.DEEP, trim: FUR, lamp: LAMPS.water, shine: '#a8e6ff' },
  earth: { cloak: M.MOSS, dark: M.LEAF, trim: M.ROPE, lamp: LAMPS.earth, shine: '#eaffb0' },
  air: { cloak: M.PLUME, dark: M.CLOUD, trim: M.TIP, lamp: LAMPS.air, shine: '#d0fff0' },
};

// ---------- Parts ----------

function tail(g: G, line: readonly Point[], { cloak }: Cloth): void {
  const all = curve(line, 5);
  const widths = all.map((_, i) => 5 + 13 * Math.sin(Math.PI * (i / (all.length - 1)) ** 1.15) ** 0.7);
  part(g, ribbon(all, widths, 1), cloak, { drop: 0, size: 0.7, origin: nth(line, 0), turn: 2.4, paint: () => {
    // Rings, darker and paler in turns.
    for (const [k, m] of [[0.34, FUR], [0.56, FUR], [0.78, FUR]] as const) { const i = Math.round(k * (all.length - 1)); const a = angle(nth(all, i), nth(all, i + 1)); at(g, nth(all, i), a, () => { brushed(g, [[-2, -17], [1.5, 0], [-2, 17]], ink(m.base), 6.5, 0.1); brushed(g, [[3, -17], [6, 0], [3, 17]], ink(cloak.deep, 0.7), 3.5, 0.2); }); }
  } });
  const along = angle(nth(line, 2), nth(line, line.length - 1));
  furry(g, all.slice(5), (_, i) => along + (i % 2 === 0 ? 0.8 : -0.8), cloak, { long: 7, wide: 2.8 });
}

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

const sleeve = (m: Material, trim: Material, far: boolean) => (s: G): void => {
  part(s, form([[1, -7], [12, -8.6], [19, -9], [19, 9], [12, 8.6], [1, 7]]), turnedAway(m, far), { drop: 2, size: 0.45 });
  part(s, ribbon([[18.5, -9.6], [20, 0], [18.5, 9.6]], [5, 5.6, 5]), turnedAway(trim, far), { drop: 1.5, size: 0.22 });
};

/** A tunic, a belt with a pouch, and over them a round cape with a hem like leaves. */
function dress(s: G, { cloak, dark, trim }: Cloth): void {
  part(s, form([[-15, -30], [0, -38], [15, -30], [16, -8], [18, 10], [0, 14], [-18, 10], [-16, -8]]), dark, { drop: 0, size: 0.9, turn: 1.4 });
  part(s, ribbon([[-17, 0], [0, 4], [17, 0]], [7, 8, 7]), M.LEATHER, { drop: 2, size: 0.3 });
  part(s, form([[3, 2], [14, 1], [15, 11], [9, 15], [3, 11]]), M.LEATHER, { drop: 2, size: 0.35, paint: () => { stroke(s, [[2, 6], [9, 8], [16, 5]], ink(M.ROPE.hi), 1.6); } });
  const hem = Array.from({ length: 7 }, (_, i): Corner[] => { const a = (i / 6) * 2 - 1; const [x, y] = [a * 25, -7 - a * a * 9]; return i === 6 ? [[x, y - 4]] : [[x, y - 4], [x + 4.2, y + 7 - Math.abs(a + 0.17) * 3, true]]; }).flat();
  part(s, form([[-12, -41], [0, -44], [12, -41], [25, -26], ...[...hem].reverse(), [-25, -26]]), cloak, { drop: 5, size: 0.9, turn: 1.4, paint: () => {
    for (let i = 0; i < 24; i++) { const [x, y] = [-24 + luck(i * 3) * 48, -38 + luck(i * 7) * 26]; brushed(s, [[x, y], [x + x * 0.05, y + 5], [x + x * 0.1, y + 11]], ink(i % 2 === 0 ? cloak.hi : cloak.low, 0.65), 3.6, 0.8); }
    brushed(s, [[-26, -17], [0, -10], [26, -17]], ink(trim.hi, 0.95), 2.4, 0.1);
  } });
  // The straps of the basket.
  for (const k of [-1, 1]) brushed(s, [[k * 13, -40], [k * 15, -26], [k * 12, -10]], ink(M.LEATHER.deep), 5, 0.1);
  for (const k of [-1, 1]) brushed(s, [[k * 13, -40], [k * 15, -26], [k * 12, -10]], ink(M.LEATHER.hi), 3, 0.1);
}

function shoulder(s: G, { cloak, trim }: Cloth): void {
  part(s, form([[-13, -9], [2, -13], [15, -7], [16, 8], [12, 18, true], [7, 11], [1, 20, true], [-4, 12], [-11, 17, true], [-15, 4]]), cloak, { drop: 4, size: 0.7, turn: 1.4, paint: () => {
    for (let i = 0; i < 12; i++) { const [x, y] = [-12 + luck(i * 3) * 25, -10 + luck(i * 7) * 16]; brushed(s, [[x, y], [x, y + 5], [x - 1, y + 10]], ink(i % 2 === 0 ? cloak.hi : cloak.low, 0.7), 3.4, 0.8); }
    brushed(s, [[-15, 5], [0, 9], [17, 5]], ink(trim.hi, 0.95), 2.2, 0.1);
  } });
}

function head(g: G, now: Moment, element: ElementType): void {
  const { cloak, dark, trim, lamp } = CLOTHS[element];
  const lag = lagOf(now, BUILD.head);
  at(g, now.joints.neck, now.joints.head, () => {
    for (const [name, x, y, far, k] of [['far', 19, -61, true, 0.16], ['near', -18, -58, false, 0.22]] as const) at(g, plus([x, y], [lag[0] * k, lag[1] * k]), (x / 60) + lag[0] * 0.012, () => { sprite(g, `gatherer-ear-${element}-${name}`, [-22, -26, 22, 18], (s) => {
      furry(s, curve([[-13, 4], [-14, -9], [-5, -18], [6, -17], [14, -8], [12, 5]], 6), ([px, py]) => Math.atan2(py + 4, px), turnedAway(FUR, far), { long: 5, wide: 2.6, rows: 2 });
      part(s, oval(0, -4, 14, 14.5), turnedAway(cloak, far), { drop: 0, size: 0.6 });
      part(s, oval(1.5, -2, 8.4, 9.4), turnedAway(dark, far), { drop: 2, size: 0.4, paint: () => { s.fillStyle = css('#08040c', 0.5); s.fill(oval(1.5, 2, 6, 7).path); for (let i = 0; i < 5; i++) brushed(s, [[-4 + i * 2.6, 9], [-3 + i * 2.2, 1], [-1 + i * 1.2, -6]], ink(FUR.base, 0.8), 1.7, 0.7); } });
    }); });
    sprite(g, `gatherer-hood-${element}`, [-60, -100, 60, 34], (s) => {
      hood(s, cloak, FUR);
      // A darker stripe over the middle, and stitches along it.
      brushed(s, [[2, -73], [10, -66], [14, -52]], ink(dark.base, 0.9), 11, 0.5);
      for (const [x, y] of [[4, -69], [9, -63], [13, -56]] as const) stroke(s, [[x - 4, y + 1.6], [x + 4, y - 1.6]], ink(trim.hi), 1.7, false);
      // A patch, sewn on by hand.
      part(s, form([[-28, -46, true], [-17, -50, true], [-15, -38, true], [-26, -35, true]]), dark, { drop: 1, size: 0.3 });
      for (const [x, y] of [[-27, -40], [-22, -49], [-15, -44], [-20, -36]] as const) stroke(s, [[x - 2.6, y - 1.4], [x + 2.6, y + 1.4]], ink(trim.hi), 1.7, false);
    });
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
  const { cloak, dark, trim, lamp } = cloth;
  return {
    build: BUILD, poseAt, fires: [],
    chains: {
      skirt0: skirt(-11, 0.14, 24), skirt1: skirt(0, 0, 27), skirt2: skirt(10, -0.12, 23), crest: crestOf(BUILD.head),
      tail: { count: 7, long: 66, stiff: 60, drag: 5, weight: 260, wind: 0.8, curl: 0.3, bend: 0.5, at: (j) => hipAt(j, -12, 0), turn: (j) => 2.3 + j.hipLean },
    },
    draw: (g, now) => {
      const { joints: j, lines } = now;
      const back = chestAt(j, -25, 20);
      const into = plus(back, [0, -24]);
      if (element === 'fire') { halo(g, ...into, 40, lamp.glow, 0.5); const calm = { ...now, ground: now.ground * 0.25 }; flame(g, plus(into, [-7, 4]), 0.62, calm, 3); flame(g, plus(into, [6, 5]), 0.55, calm, 8); }
      light.color = cloth.shine;
      const wrap = { from: 0.3, turns: 4, materials: [trim, M.LEATHER, M.LEATHER] };
      onStage(g, (body) => {
        tail(body, lines['tail'] ?? [], cloth);
        at(body, back, j.lean * 0.8 - 0.08, () => { if (element !== 'fire') cargo(body, element, now); basket(body); });
        arm(body, j.far, true, `gatherer-${element}`, sleeve(cloak, trim, true), BUILD.thick);
        leg(body, j.farLeg, BUILD, true, `gatherer-${element}`, wrap); leg(body, j.nearLeg, BUILD, false, `gatherer-${element}`, wrap);
        strip(body, lines['skirt0'] ?? [], dark, 13); strip(body, lines['skirt2'] ?? [], dark, 12); strip(body, lines['skirt1'] ?? [], cloak, 14, [[3.2, css(trim.hi)]]);
        at(body, j.hip, j.hipLean + j.lean * 0.4, () => { sprite(body, `gatherer-dress-${element}`, [-34, -50, 34, 22], (s) => { dress(s, cloth); }); });
        shovel(body, j.nearGrip, trim, element);
        fist(body, j.farGrip, true, BUILD.thick);
        arm(body, j.near, false, `gatherer-${element}`, sleeve(cloak, trim, false), BUILD.thick); fist(body, j.nearGrip, false, BUILD.thick);
        // The cape falls over its shoulder.
        at(body, j.near.from, j.lean + 0.12, () => { sprite(body, `gatherer-shoulder-${element}`, [-22, -18, 22, 26], (s) => { shoulder(s, cloth); }); });
        head(body, now, element);
      });
      if (now.action === 'work') harvest(g, now, element, into);
    },
  };
};
