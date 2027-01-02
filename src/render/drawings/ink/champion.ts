// The champion: a beast of the old forest that walks upright. Nobody is inside it. The skull is its face, with a jaw of its
// own, and all four elements burn in its antlers and its staff. Light and marks are blue for you, and red for the enemy.
import { clamp } from '../draw';
import { STRIKE } from '../poses';
import { breaking } from './blows';
import { arm, belt, crestOf, fist, flesh, lagOf, leg, strip, tooth } from './body';
import { smear } from './fire';
import { bone, LAMPS, sign, TRIBE, type Tribe } from './home';
import { furry, ink, lashing, light, M, type Material, part, turnedAway } from './kit';
import { type Build, type ChainPlan, chestAt, ease, gripAt, type Grip, hipAt, type Joints, type Leg, type Pose, posed, STRIDE, type Tracks, walking } from './motion';
import { angle, at, brushed, type Color, css, curve, form, type G, halo, luck, mix, nth, oval, plus, type Point, ribbon, shine, sprite, stroke, TAU, turned } from './paint';
import type { Character, FirePlan, Moment, Worn } from './record';
import { onStage } from './stage';

const BUILD: Build = { leg: 128, foot: 32, ankle: 13, torso: 84, shoulders: 88, hips: 50, arm: 118, neck: -4, head: 1.08, thick: 1.5 };
export const CHAMPION_STRIDE = STRIDE * BUILD.leg;
/** The pelt of the beast, which also covers its lodge. */
export const PELT: Material = { hi: '#c89af0', base: '#6c3f98', low: '#3f2466', deep: '#150a2c' };
const HIDE: Material = { hi: '#8f6ab8', base: '#4a2c6e', low: '#2c1a48', deep: '#0f0720' };
const FOUR = ['earth', 'water', 'air', 'fire'] as const;
const CLOTHS: readonly Material[] = [M.MOSS, M.TIDE, M.CLOUD, M.HIDE];

// ---------- Movement ----------

const REST: Pose = {
  hipX: -0.02, hipY: 0.87, lean: 0.24, yaw: 0.84, head: -0.1, nearX: -0.52, nearY: 0.56, nearTurn: -2.12, farX: 0.74, farY: 0.52, farTurn: 0.7,
  nearFoot: -0.46, nearLift: 0, nearRoll: 0.06, farFoot: 0.42, farLift: 0, farRoll: 0,
};
/** Rears up with the staff behind its head, roars, and brings all four elements down at once. */
const ATTACK: Tracks = {
  hipX: [[0, -0.02], [0.14, 0.02], [0.33, -0.16], [0.4, -0.14], [0.47, 0.24], [0.54, 0.34], [0.7, 0.3], [0.9, 0], [1, -0.02]],
  hipY: [[0, 0.87], [0.14, 0.8], [0.33, 0.96], [0.4, 0.97], [0.47, 0.76], [0.53, 0.68], [0.68, 0.71], [0.9, 0.87], [1, 0.87]],
  lean: [[0, 0.24], [0.14, 0.32], [0.33, -0.16], [0.4, -0.2], [0.47, 0.46], [0.53, 0.6], [0.7, 0.52], [0.9, 0.24], [1, 0.24]],
  yaw: [[0, 0.84], [0.33, 1.15], [0.4, 1.1], [0.47, 0.25], [0.55, 0], [0.7, 0.15], [0.9, 0.84], [1, 0.84]],
  head: [[0, -0.1], [0.14, 0], [0.33, -0.22], [0.42, -0.24], [0.48, -0.1], [0.56, -0.12], [0.7, -0.16], [0.9, -0.1], [1, -0.1]],
  nearX: [[0, -0.52], [0.14, -0.6], [0.26, -0.66], [0.34, -0.4], [0.4, -0.3], [0.435, 0.3], [0.465, 0.86], [0.52, 0.84], [0.68, 0.74], [0.84, -0.1], [0.92, -0.46], [1, -0.52]],
  nearY: [[0, 0.56], [0.14, 0.36], [0.26, -0.2], [0.34, -0.72], [0.4, -0.84], [0.435, -0.74], [0.465, 0.14], [0.52, 0.42], [0.68, 0.44], [0.84, 0.66], [0.92, 0.6], [1, 0.56]],
  nearTurn: [[0, -2.12], [0.14, -2.2], [0.34, -2.5], [0.4, -2.56], [0.435, -1.5], [0.465, 0.06], [0.52, 0.42], [0.68, 0.34], [0.84, -1.2], [0.92, -1.98], [1, -2.12]],
  farX: [[0, 0.74], [0.2, 0.9], [0.34, 0.9], [0.4, 0.8], [0.48, -0.1], [0.56, -0.5], [0.7, -0.4], [0.88, 0.6], [1, 0.74]],
  farY: [[0, 0.52], [0.2, 0.1], [0.34, -0.3], [0.4, -0.34], [0.48, 0.5], [0.56, 0.6], [0.7, 0.66], [0.88, 0.6], [1, 0.52]],
  farTurn: [[0, 0.7], [0.34, -0.7], [0.48, 1.4], [0.6, 2], [0.88, 0.9], [1, 0.7]],
  nearRoll: [[0, 0.06], [0.3, 0], [0.42, 0.2], [0.48, 0.66], [0.56, 0.8], [0.7, 0.6], [0.88, 0.06], [1, 0.06]],
  farFoot: [[0, 0.42], [0.32, 0.42], [0.455, 0.86], [0.72, 0.86], [0.9, 0.42], [1, 0.42]],
  farLift: [[0, 0], [0.3, 0], [0.39, 0.2], [0.455, 0], [0.71, 0], [0.81, 0.09], [0.9, 0], [1, 0]],
  farRoll: [[0, 0], [0.3, 0], [0.36, 0.3], [0.44, -0.22], [0.47, 0], [0.7, 0], [0.77, 0.22], [0.86, -0.1], [0.91, 0], [1, 0]],
};
/** Its knees give way. It holds on to the staff for a moment, and then the head sinks. */
const FALL: Tracks = {
  hipX: [[0, -0.02], [0.2, -0.12], [0.55, 0.02], [1, 0.06]],
  hipY: [[0, 0.87], [0.2, 0.9], [0.55, 0.5], [0.75, 0.46], [1, 0.44]],
  lean: [[0, 0.24], [0.2, -0.1], [0.55, 0.42], [1, 0.72]],
  head: [[0, -0.1], [0.2, -0.34], [0.55, 0.1], [1, 0.42]],
  nearX: [[0, -0.52], [0.3, 0.1], [0.55, 0.56], [1, 0.62]], nearY: [[0, 0.56], [0.3, 0.2], [0.55, 0.3], [1, 0.34]], nearTurn: [[0, -2.12], [0.4, -1.65], [1, -1.36]],
  farX: [[0, 0.74], [0.5, 0.5], [1, 0.42]], farY: [[0, 0.52], [0.5, 0.8], [1, 0.9]], farTurn: [[0, 0.7], [1, 1.4]],
  nearFoot: [[0, -0.46], [1, -0.6]], nearRoll: [[0, 0.06], [0.5, 0.9], [1, 1.1]], farFoot: [[0, 0.42], [0.4, 0.5], [1, 0.5]],
};

function poseAt(action: string, phase: number): Pose {
  const a = phase * TAU;
  if (action === 'attack') return posed(REST, ATTACK, phase);
  if (action === 'fall') return posed(REST, FALL, phase);
  if (action === 'walk') {
    // It stalks: low, with the shoulders rolling and the head held still.
    const s = Math.cos(a - 0.5);
    return {
      ...REST, ...walking(phase, 0.83, 0.034), lean: 0.34 + 0.025 * Math.cos(a * 2 - 0.4), yaw: 0.76 + 0.24 * s, head: -0.16 - 0.03 * Math.cos(a * 2 - 0.9),
      nearX: -0.48 - 0.12 * s, nearY: 0.56 + 0.04 * Math.cos(a * 2 - 1), nearTurn: -2.2 - 0.07 * s, farX: 0.66 - 0.24 * s, farY: 0.6 + 0.05 * Math.cos(a * 2 - 0.9), farTurn: 0.95 - 0.3 * s,
    };
  }
  // Breathes deep, and looks for its enemy.
  const [breath, late] = [Math.sin(a), Math.sin(a - 0.8)];
  return {
    ...REST, hipY: 0.865 + 0.014 * breath, lean: 0.24 - 0.035 * breath, yaw: 0.84 + 0.05 * late, head: -0.1 + 0.05 * Math.sin(a - 1.2),
    nearX: -0.52 - 0.02 * late, nearY: 0.56 - 0.03 * late, nearTurn: -2.12 + 0.025 * late, farX: 0.74 + 0.03 * late, farY: 0.52 - 0.05 * late, farTurn: 0.7 - 0.12 * late,
  };
}
/** How wide the jaw is open, from 0 to 1. */
function roar({ action, phase }: Pick<Moment, 'action' | 'phase'>): number {
  if (action === 'attack') return ease((phase - 0.16) / 0.14) * (1 - ease((phase - 0.62) / 0.24));
  return action === 'fall' ? 0.9 * ease(phase / 0.2) * (1 - 0.6 * ease((phase - 0.5) / 0.4)) : 0;
}

// ---------- The head, with the neck at 0,0 ----------

const BACK: readonly Point[] = [[-10, -60], [-18, -80], [-44, -104], [-52, -146], [-88, -186]];
const FRONT: readonly Point[] = [[14, -58], [24, -80], [44, -108], [42, -150], [70, -196]];
/** Where the elements burn. Two on each antler. */
const TIPS: readonly Point[] = [[-116, -136], [-90, -190], [72, -200], [104, -148]];

function antlers(s: G): void {
  // The far one rises in front, so that all four tips can be seen.
  bone(s, [[40, -104], [74, -112], [102, -142]], [15, 11, 2], true);
  bone(s, [[42, -146], [22, -164], [22, -192]], [11, 8, 1], true);
  bone(s, FRONT, [24, 22, 18, 13, 2], true, 5);
  bone(s, [[-46, -106], [-86, -108], [-114, -130]], [16, 12, 2], false);
  bone(s, [[-52, -144], [-28, -164], [-26, -196]], [12, 9, 1], false);
  bone(s, [[-20, -82], [4, -98], [10, -124]], [13, 9, 1], false);
  bone(s, BACK, [26, 25, 21, 15, 2], false, 6);
}

/** The upper half of a great skull, which looks to the right. 0,0 is below the jaw joint, and `mark` the colour of its paint. */
export function greatSkull(s: G, mark: Color): void {
  for (const [x, y, l, w] of [[22, -16, 10, 3.6], [33, -20, 13, 4], [45, -20, 11, 4], [57, -20, 14, 4], [69, -20, 12, 4], [86, -20, 28, 5.4]] as const) part(s, form([[x - w, y, true], [x + w, y, true], [x + w * 0.4, y + l * 0.6], [x - 3, y + l, true], [x - w * 0.8, y + l * 0.5]]), M.BONE, { drop: 2, size: 0.3 });
  part(s, form([[-38, -30], [-40, -54], [-28, -72], [-4, -78], [18, -70], [36, -58], [66, -50], [96, -38], [103, -26], [94, -17], [66, -18], [36, -19], [20, -12], [0, -8], [-18, -16]]), M.BONE, { drop: 5, size: 1.2, grain: 1, turn: -0.3, paint: () => {
    brushed(s, [[-34, -24], [6, -20], [50, -25], [94, -24]], ink('#7a4c44', 0.65), 12, 0.6);
    brushed(s, [[-22, -68], [4, -72], [34, -56], [86, -40]], '#fffdf0', 7, 0.6);
    for (const line of [[[-4, -82], [0, -70], [-8, -62], [-2, -52]], [[44, -55], [48, -44], [42, -34]]] as Point[][]) { stroke(s, line, ink('#3a1c1e', 0.9), 1.8, false); stroke(s, line.map(([x, y]): Point => [x + 1.2, y + 1]), '#ffffff', 0.9, false); }
    for (let i = 0; i < 14; i++) brushed(s, [[-20 + i * 6, -14], [-18 + i * 6, -20], [-15 + i * 6, -25 - luck(i) * 5]], css('#2a1a2c', 0.5), 1.6);
    brushed(s, [[14, -76], [20, -62], [18, -48]], ink(mark), 5, 0.3);
  } });
  s.fillStyle = '#05010a'; s.fill(form([[-10, -42], [0, -53], [16, -56], [28, -48], [18, -41], [2, -38]]).path);
  part(s, form([[-16, -46], [-2, -62], [20, -66], [40, -52, true], [32, -49], [16, -55], [2, -51], [-9, -40]]), M.BONE, { drop: 3, size: 0.5 });
  s.fillStyle = '#1c0812'; s.fill(form([[84, -38], [95, -33], [93, -27], [85, -30]]).path);
}

/** Paint on the skull: round for you, jagged for the enemy. */
function marks(s: G, tribe: Tribe): void {
  const { mark } = TRIBE[tribe];
  const color = ink(tribe === 0 ? '#2f8ff0' : '#e8302a');
  if (tribe === 0) { stroke(s, [[-34, -36], [-35, -54], [-24, -67], [-8, -71]], color, 6); for (const x of [48, 57, 66]) brushed(s, [[x, -53 + (x - 48) * 0.22], [x + 4, -46 + (x - 48) * 0.2], [x + 1, -37]], color, 4, 0.3); } else { stroke(s, [[-34, -34], [-26, -46], [-36, -54], [-22, -60], [-24, -71], [-8, -68]], color, 5.4, false); stroke(s, [[46, -36], [52, -50], [58, -36], [64, -47], [70, -35]], color, 4, false); }
  brushed(s, [[2, -76], [10, -72], [18, -67]], ink(mark, 0.8), 2, 0.5);
}

function jaw(s: G): void {
  for (const [x, l, w] of [[20, 10, 3.4], [31, 11, 3.6], [43, 9, 3.4], [55, 11, 3.6], [66, 9, 3.2], [76, 20, 4.6]] as const) part(s, form([[x - w, 5, true], [x - w * 0.5, -l * 0.5], [x + 1, -l, true], [x + w * 0.6, -l * 0.4], [x + w, 5, true]]), M.BONE, { drop: 2, size: 0.28 });
  part(s, form([[-16, -16], [-6, -18], [4, -4], [24, 1], [54, 3], [80, 1], [88, 6], [80, 15], [50, 18], [18, 15], [-6, 8]]), M.BONE, { drop: 4, size: 0.8, grain: 1, paint: () => { brushed(s, [[-8, 2], [22, 12], [56, 14], [84, 9]], ink('#6a4040', 0.7), 8, 0.6); } });
  // A beard of coarse hair.
  furry(s, curve([[0, 9], [18, 15], [36, 17], [52, 17]], 4), () => Math.PI / 2 + 0.25, PELT, { long: 20, wide: 5, rows: 3 });
}

export function championHead(g: G, now: Worn & Pick<Moment, 'cycle'>, tribe: Tribe): void {
  const { lamp } = TRIBE[tribe];
  const open = roar(now);
  const gone = now.action === 'fall' ? ease((now.phase - 0.45) / 0.4) : 0;
  at(g, now.joints.neck, now.joints.head, () => { at(g, [-4, 14], 0, () => {
    sprite(g, 'champion-antlers', [-130, -215, 120, -40], antlers);
    at(g, [-10, -18], open * 0.52, () => { sprite(g, 'champion-jaw', [-24, -28, 96, 48], jaw); });
    if (open > 0.05) {
      // The spirit inside shines out of its throat.
      halo(g, 30, -6, 46 * open, lamp.glow, 0.95); g.fillStyle = css(lamp.hot, 0.9);
      g.fill(form([[-2, -10], [30, -16], [64, -16, true], [50, -4 + open * 14], [22, 2 + open * 8]]).path);
      g.fillStyle = lamp.core; g.fill(form([[4, -9], [28, -13], [50, -13, true], [36, -4 + open * 7], [18, -2 + open * 4]]).path);
    }
    sprite(g, `champion-skull-${tribe}`, [-50, -92, 112, 16], (s) => { greatSkull(s, tribe === 0 ? '#2f8ff0' : '#e8302a'); marks(s, tribe); });
    const strong = (0.9 + open * 0.3 + 0.08 * now.wave(0.5)) * (1 - gone * 0.85);
    halo(g, 11, -47, 32 * strong, lamp.glow, strong);
    shine(g, form([[-5, -43, true], [4, -51], [20, -52, true], [13, -43]]), css(lamp.hot, 1 - gone * 0.7), lamp.glow, 12);
    g.fillStyle = css(lamp.core, 1 - gone); g.fill(form([[0, -44, true], [6, -49], [16, -50, true], [10, -44]]).path);
  }, 1); }, BUILD.head);
}

/** A light for each element in its antlers. They burn brighter before a blow, and go out when it falls. */
function crown(g: G, now: Moment): void {
  const power = now.action === 'attack' ? ease((now.phase - 0.1) / 0.25) * (1 - ease((now.phase - 0.5) / 0.3)) : 0;
  const size = now.action === 'fall' ? 1 - ease((now.phase - 0.2) / 0.5) : 1 + power * 0.35;
  if (size < 0.05) return;
  FOUR.forEach((element, i) => {
    const [x, y] = nth(TIPS, i);
    const { core, hot, glow, deep } = LAMPS[element];
    const place = plus(now.joints.neck, turned([(x - 4) * BUILD.head, (y + 14) * BUILD.head], now.joints.head));
    const float = plus(place, [now.wave(0.5, i * 1.6) * 2, -9 + now.wave(1, i * 2.1) * 2]);
    halo(g, ...float, 44 * size, glow, 0.75 + 0.1 * now.wave(1, i));
    // A wisp that stays behind.
    for (let n = 0; n < 3; n++) { const [t] = now.cycle(1, n / 3 + i * 0.21); g.fillStyle = css(hot, 1 - t); g.fill(oval(float[0] - t * 16 - now.ground * t * 0.06, float[1] - t * 24 + 2, 4.4 * (1 - t) * size).path); }
    for (const [color, r] of [[deep, 12.4], [glow, 10.4], [hot, 7.6], [core, 4.6]] as const) { g.fillStyle = color; g.fill(oval(float[0], float[1], r * size).path); }
  });
}

// ---------- The staff ----------

const TOP = 128;
function staff(g: G, now: Moment, { at: hold, turn }: Grip): void {
  const gone = now.action === 'fall' ? 1 - ease((now.phase - 0.3) / 0.5) : 1;
  at(g, hold, turn, () => {
    sprite(g, 'champion-staff', [-120, -62, 190, 62], (s) => {
      part(s, ribbon([[-106, 2], [-50, -2], [0, 0], [60, 3], [112, 0]], [8, 10, 11, 11, 14]), M.WOOD, { drop: 0, size: 0.5, turn: 0, grain: 1 });
      tooth(s, [-104, 2], Math.PI / 2, 18, 6);
      lashing(s, -66, 16, 6.6, M.RED); lashing(s, 24, 20, 7, M.ROPE); lashing(s, 74, 12, 7.4, M.MOSS);
      // Two horns that close around the lights.
      for (const k of [-1, 1]) bone(s, [[104, k * 4], [112, k * 30], [138, k * 46], [168, k * 40], [184, k * 22]], [15, 18, 15, 10, 1], k < 0, 3);
      lashing(s, 96, 20, 10, M.ROPE);
    });
    if (gone > 0.03) {
      const power = now.action === 'attack' ? ease((now.phase - 0.1) / 0.3) * (1 - ease((now.phase - 0.55) / 0.3)) : 0;
      halo(g, TOP + 16, 0, (62 + power * 34) * gone, '#dfe8ff', 0.7);
      FOUR.forEach((element, i) => {
        const a = (i / 4) * TAU + now.phase * TAU * (now.action === 'attack' ? 2 : 1);
        const p: Point = [TOP + 16 + Math.cos(a) * 19, Math.sin(a) * 19];
        const { core, glow, hot } = LAMPS[element];
        brushed(g, Array.from({ length: 6 }, (_, n): Point => { const b = a - 1.3 + (n / 5) * 1.3; return [TOP + 16 + Math.cos(b) * 19, Math.sin(b) * 19]; }), css(glow, 0.9), 9 * gone, 0.6);
        halo(g, ...p, 18 * gone, glow, 0.9);
        for (const [color, r] of [[glow, 7.6], [hot, 5.6], [core, 3.2]] as const) { g.fillStyle = color; g.fill(oval(...p, r * gone).path); }
      });
      g.fillStyle = '#ffffff'; g.fill(oval(TOP + 16, 0, (6 + power * 3) * gone).path);
    }
  });
}

// ---------- Body ----------

/** Long hair in locks that swing behind the head. `turn` is where each one points, from the top of the back to below. */
function locks(g: G, now: Moment, root: (k: number) => Point, from: number, to: number, long: number, name: string, rows = 2): void {
  const lag = lagOf(now, BUILD.head);
  for (let row = 0; row < rows; row++) for (let i = 0; i < 10; i++) {
    const k = (i + (row % 2) * 0.5) / 9.5;
    const a = from + (to - from) * k + (luck(i * 3 + row) - 0.5) * 0.2;
    const r = Math.round((long - row * 20) * (0.8 + luck(i * 7 + row * 5) * 0.4));
    const [x, y] = root(k);
    const tip: Point = [x + Math.cos(a) * r + lag[0] * 1.1, y + Math.sin(a) * r + lag[1] * 1.1 + now.wave(0.5, i * 0.7 + row) * 3];
    at(g, [x, y], angle([x, y], tip), () => { sprite(g, `${name}-${row}-${i}`, [-20, -26, r + 8, 26], (s) => {
      const m = row === 0 ? HIDE : PELT;
      part(s, ribbon([[-14, 0], [r * 0.3, -6], [r * 0.7, -5], [r, 3]], [26, 27, 16, 0.5]), m, { drop: 2, size: 0.7, turn: 0, grain: 1, paint: () => { for (let n = 0; n < 7; n++) brushed(s, [[-8, -9 + n * 3], [r * 0.45, -12 + n * 2.6], [r * 0.95, 1]], ink(n % 2 === 0 ? m.hi : m.low, 0.5), 2.2, 0.7); } });
    }); }, Math.hypot(tip[0] - x, tip[1] - y) / r, 1);
  }
}

/** A deep chest in short fur, with cords and the tribe's sign on the belt. */
function trunk(g: G, j: Joints, tribe: Tribe): void {
  at(g, j.hip, j.hipLean + j.lean * 0.3, () => { sprite(g, `champion-trunk-${tribe}`, [-70, -112, 72, 40], (s) => {
    part(s, form([[-40, -86], [0, -98], [42, -84], [50, -58], [38, -24], [30, 8], [0, 16], [-30, 8], [-32, -24], [-45, -56]]), HIDE, { drop: 0, size: 1.8, turn: 1.5, grain: 1, paint: () => {
      for (let row = 0; row < 8; row++) for (let i = 0; i < 12; i++) { const [x, y] = [-46 + i * 9 + (row % 2) * 4, -94 + row * 12]; brushed(s, [[x, y], [x + 1, y + 8], [x - 2 + luck(i + row) * 4, y + 17]], ink(mix(HIDE.low, HIDE.hi, luck(row * 12 + i) * 0.9), 0.85), 4.6, 0.8); }
      brushed(s, [[6, -74], [14, -56], [34, -52]], ink(HIDE.deep, 0.8), 6, 0.6); brushed(s, [[10, -36], [20, -34], [32, -38]], ink(HIDE.deep, 0.7), 4, 0.6);
    } });
    // Teeth of everything that it has beaten.
    const cord = curve([[-34, -84], [-8, -50], [18, -44], [42, -70]], 6);
    stroke(s, cord, ink('#24121a'), 6); stroke(s, cord, ink(M.ROPE.base), 3.4);
    for (let i = 3; i < cord.length - 2; i += 2) tooth(s, nth(cord, i), (i / cord.length - 0.5) * -0.5, 15 + luck(i) * 7, 4);
    at(s, [0, 0], 0, () => { belt(s, [[-7, M.LEATHER], [-1, M.ROPE], [5, M.LEATHER]]); }, 1.95, 1.6);
    sign(s, [20, 3], 10, tribe);
  }); });
}
/** A plate of bone on the near shoulder, with the same sign. */
function plate(g: G, { near, lean }: Joints, tribe: Tribe): void {
  const turn = clamp((angle(near.from, near.joint) - Math.PI / 2) * 0.4, -0.45, 0.5) + lean * 0.3;
  at(g, near.from, turn, () => { sprite(g, `champion-plate-${tribe}`, [-46, -40, 44, 44], (s) => {
    furry(s, curve([[-30, 12], [-14, 22], [4, 24], [22, 18]], 3), () => Math.PI / 2, PELT, { long: 17, wide: 5, rows: 3 });
    part(s, form([[-32, 10], [-30, -10], [-14, -27], [10, -26], [27, -10], [28, 9], [14, 19], [-4, 21], [-20, 18]]), M.BONE, { drop: 4, size: 0.9, grain: 1, paint: () => { brushed(s, [[-26, 10], [-4, 15], [22, 9]], ink('#7a4c44', 0.6), 7, 0.6); } });
    sign(s, [-1, -3], 12, tribe);
  }); });
}

function claws(g: G, { at: place, turn }: Grip, far: boolean, spread: number): void {
  const m = turnedAway(HIDE, far);
  at(g, place, turn, () => {
    part(g, form([[-13, -10], [4, -14], [17, -10], [20, 2], [14, 12], [-4, 13], [-14, 8]]), m, { drop: far ? 0 : 3, size: 0.7 });
    for (const [i, [x, y, a]] of ([[12, -11, -0.55], [18, -4, -0.18], [18, 4, 0.2], [10, 11, 0.75]] as const).entries()) at(g, [x, y], a * (0.7 + spread), () => {
      part(g, ribbon([[-5, 0], [7, -2], [15, 1]], [10, 9, 7]), m, { drop: 1.5, size: 0.35 });
      part(g, ribbon([[13, 0], [23, 0], [32, 7 + (i % 2) * 2]], [7, 5, 0.5]), turnedAway(M.BONE, far), { drop: 1.5, size: 0.3, grain: 0.3 });
    });
  });
}
/** Three claws on a foot, which roll with it. */
function toes(g: G, { end, roll }: Leg, far: boolean): void {
  for (const [x, y] of [[BUILD.foot * 0.8, 9], [BUILD.foot * 1.02, 7], [BUILD.foot * 1.2, 4]] as const) at(g, plus(end, turned([x, y], Math.min(roll, 0.12))), Math.min(roll, 0.12), () => { part(g, ribbon([[-5, -2], [5, -1], [13, 5]], [7, 6, 0.6]), turnedAway(M.BONE, far), { drop: 1.5, size: 0.3, grain: 0.3 }); });
}
/** Long hair below the knee and at the elbow. */
function tufts(g: G, a: Point, b: Point, far: boolean, side: number): void {
  const along = angle(a, b);
  const points = Array.from({ length: 7 }, (_, i): Point => { const k = -0.05 + i * 0.1; return plus([a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k], turned([0, side * (11 - i * 0.6)], along)); });
  furry(g, points, () => along + side * 0.55, turnedAway(HIDE, far), { long: 17, wide: 4.6, rows: 3 });
}

const guard = (far: boolean) => (s: G): void => {
  for (const [i, x] of [8, 15, 22, 29].entries()) part(s, ribbon([[x - 1.4, -9.2], [x + 1.4, 0], [x - 1.4, 9]], [6, 6.4, 6]), turnedAway(nth(CLOTHS, i), far), { drop: 1, size: 0.24, grain: 0.3 });
};

// ---------- The blow ----------

/** Where the staff lands, each element breaks out in its own direction. */
function unity(g: G, [x, y]: Point, p: number): void {
  const out = ease(p * 3.2); const fade = 1 - ease((p - 0.25) / 0.75);
  halo(g, x, y - 20, 105 * fade + 1, '#e8f0ff', 0.7 * fade);
  FOUR.forEach((element, n) => {
    const { core, hot, glow, deep } = LAMPS[element];
    for (let i = 0; i < 5; i++) {
      const a = -2.7 + n * 0.72 + (i - 2) * 0.14; const far = (72 + luck(n * 9 + i) * 62) * out;
      const [cos, sin] = [Math.cos(a), Math.sin(a)];
      const line: Point[] = [[x + cos * far * (0.2 + p * 0.7), y + sin * far * (0.2 + p * 0.7)], [x + cos * far * 0.75 - sin * 7, y + sin * far * 0.75 + cos * 7], [x + cos * (far + p * 34), y + sin * (far + p * 34)]];
      for (const [color, w] of [[deep, 17], [glow, 13], [hot, 7.5], [core, 3]] as const) brushed(g, line, css(color, Math.min(1, fade * 1.5)), w * (0.25 + 0.75 * fade), 0.85);
    }
  });
  for (let i = 0; i < 28; i++) { const a = -2.9 + luck(i * 11) * 2.7; const far = (40 + luck(i * 5) * 120) * (out * 0.6 + p * 0.5); g.fillStyle = css(LAMPS[nth(FOUR, i % 4)].hot, fade); g.fill(oval(x + Math.cos(a) * far, y + Math.sin(a) * far + p * p * 60, (1.4 + luck(i * 9) * 2.6) * (1 - p * 0.7)).path); }
}

const shawl = (x: number, turn: number, long: number, k: number): ChainPlan => ({ count: 8, long, stiff: 62, drag: 6, weight: 820, wind: 1 + k * 0.16, curl: 0.02, bend: 0.3, at: (j) => chestAt(j, x, 14), turn: (j) => Math.PI / 2 + turn + j.lean * 0.5 });
const flap = (x: number, turn: number, long: number): ChainPlan => ({ count: 6, long, stiff: 95, drag: 8.5, weight: 1300, wind: 0.5, bend: 0.25, at: (j) => hipAt(j, x, 5), turn: (j) => Math.PI / 2 + turn + j.hipLean });
/** One trail for each element, side by side. */
const trail = (i: number): FirePlan => ({ at: (j) => gripAt(j.nearGrip, TOP + 46 - i * 15), root: (j) => gripAt(j.nearGrip, TOP + 26 - i * 15), size: 1, seed: i });
/** How long its attack takes in the game. */
export const ATTACK_SECONDS = 1;
const LANDS: Point = [BUILD.leg * 2.02, -12];

export const champion = (tribe: Tribe): Character => ({
  build: BUILD, poseAt, tips: (j) => [gripAt(j.nearGrip, TOP + 16)], fires: FOUR.map((_, i) => trail(i)),
  chains: {
    cloak0: shawl(-8, 0.14, 136, 0), cloak1: shawl(-20, 0.34, 152, 1), cloak2: shawl(-30, 0.56, 150, 2), cloak3: shawl(-38, 0.8, 132, 3),
    skirt0: flap(-19, 0.16, 50), skirt1: flap(3, 0, 70), skirt2: flap(21, -0.14, 46), crest: crestOf(BUILD.head),
  },
  draw: (g, now) => {
    const { joints: j, lines, trails, phase } = now;
    const wrap = { from: 0.44, turns: 4, materials: CLOTHS };
    const { cloth, mark } = TRIBE[tribe];
    const isSwung = now.action === 'attack' && phase > 0.38 && phase < STRIKE + 0.12;
    // Only what came after the staff began to move, or the trail starts with a knot.
    const swung = Math.round(((phase - 0.4) * ATTACK_SECONDS) / now.tick);
    light.color = '#dfe6ff'; flesh.m = HIDE;
    if (isSwung) trails.forEach((one, i) => { const { glow, hot, core, deep } = LAMPS[nth(FOUR, i)]; smear(g, { ...one, past: one.past.slice(0, Math.max(1, swung)) }, now.tick, [[deep, 1], [glow, 0.84], [hot, 0.46], [core, 0.18]]); });
    onStage(g, (body) => {
      locks(body, now, (k) => chestAt(j, -16 - 22 * k, -22 + 46 * k), -2.3, -4.35, 142, 'champion-mane');
      [3, 2, 1, 0].forEach((i) => { strip(body, lines[`cloak${String(i)}`] ?? [], nth(CLOTHS, i), 25, [[3, '#fff0d0'], [5, nth(CLOTHS, i).hi as string], [5.7, '#fff0d0']]); });
      arm(body, j.far, true, 'champion', guard(true), BUILD.thick); tufts(body, j.far.joint, j.far.end, true, 1);
      claws(body, { at: j.farGrip.at, turn: angle(j.far.joint, j.far.end) * 0.5 + j.farGrip.turn * 0.5 }, true, roar(now));
      leg(body, j.farLeg, BUILD, true, 'champion', wrap); toes(body, j.farLeg, true); tufts(body, j.farLeg.joint, j.farLeg.end, true, 1);
      leg(body, j.nearLeg, BUILD, false, 'champion', wrap); toes(body, j.nearLeg, false); tufts(body, j.nearLeg.joint, j.nearLeg.end, false, 1);
      strip(body, lines['skirt0'] ?? [], cloth, 26); strip(body, lines['skirt2'] ?? [], cloth, 25);
      trunk(body, j, tribe);
      strip(body, lines['skirt1'] ?? [], cloth, 29, [[1.6, mark], [2.4, cloth.deep as string], [3.2, mark]]);
      locks(body, now, (k) => chestAt(j, 34 - 66 * k, -18 + 14 * Math.sin(k * 3)), 0.9, 2.75, 66, 'champion-ruff');
      championHead(body, now, tribe);
      staff(body, now, j.nearGrip);
      arm(body, j.near, false, 'champion', guard(false), BUILD.thick); tufts(body, j.near.joint, j.near.end, false, 1);
      plate(body, j, tribe);
      fist(body, j.nearGrip, false, BUILD.thick);
    }, [290, 520, 440, 60]);
    flesh.m = M.SKIN;
    crown(g, now);
    const p = (phase - STRIKE) / 0.36;
    if (now.action === 'attack' && p > 0 && p < 1) { breaking(g, LANDS, p, 0.9); unity(g, LANDS, p); }
  },
});
