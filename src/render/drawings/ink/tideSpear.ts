// The Tide Spear: a tall hunter of the coast with a horn like the moon, and a long spear that goes through any shell.
import { clamp } from '../draw';
import { STRIKE } from '../poses';
import { surge } from './blows';
import { arm, belt, capeLine, crestOf, eyes, type Face, fist, flesh, type Glow, HEADWEAR, hide, hollow, hood, lagOf, leg, skirt, skull, strip, tooth, torso } from './body';
import { glowing, hemOf, limb, spill, standingWave } from './higher';
import { cracks, LAMPS } from './home';
import { ink, lashing, light, M, type Material, part, turnedAway } from './kit';
import type { Look } from '../levels';
import { type Build, type ChainPlan, chestAt, type Grip, type Pose, posed, type Tracks, STRIDE, walking, gripAt } from './motion';
import { angle, at, between, blendOf, brushed, crescent, css, curve, form, type G, halo, inside, nth, oval, plus, type Point, ribbon, shine, sprite, stroke, TAU, turned } from './paint';
import type { Character, Moment, Worn } from './record';
import { onStage } from './stage';

const BUILD: Build = { leg: 98, foot: 20, ankle: 9, torso: 60, shoulders: 48, hips: 31, arm: 84, neck: 6, head: 0.98, shaft: true };
export const SPEAR_STRIDE = STRIDE * BUILD.leg;
const WET: Glow = { glow: '#2fa8ff', hot: '#6fd2ff', core: '#f0fcff', sockets: [[23, -51]], eyes: [[1, -21, 8.2, 0.32], [18, -21, 7.2, -0.28]] };
/** From the near hand to the tip of the blade. */
const TIP = 196;

/** `farX` is how far the hands are apart. */
const REST: Pose = {
  hipX: 0, hipY: 0.91, lean: 0.1, yaw: 0.8, head: 0, nearX: -0.34, nearY: 0.66, nearTurn: -0.19, farX: 0.9, farY: 0, farTurn: 0,
  nearFoot: -0.44, nearLift: 0, nearRoll: 0.06, farFoot: 0.4, farLift: 0, farRoll: 0,
};
/** A long breath, and then one blow with the whole body behind it. */
const ATTACK: Tracks = {
  hipX: [[0, 0], [0.14, 0.04], [0.34, -0.15], [0.395, -0.17], [0.43, -0.02], [0.465, 0.3], [0.51, 0.42], [0.62, 0.38], [0.84, 0.05], [1, 0]],
  hipY: [[0, 0.91], [0.14, 0.93], [0.34, 0.83], [0.425, 0.82], [0.47, 0.76], [0.52, 0.69], [0.64, 0.73], [0.86, 0.89], [1, 0.91]],
  lean: [[0, 0.1], [0.14, 0.13], [0.34, -0.03], [0.425, -0.06], [0.465, 0.3], [0.52, 0.5], [0.64, 0.42], [0.86, 0.1], [1, 0.1]],
  yaw: [[0, 0.8], [0.14, 0.72], [0.34, 1.12], [0.425, 1.18], [0.465, 0.1], [0.52, -0.22], [0.64, -0.12], [0.86, 0.76], [1, 0.8]],
  head: [[0, 0], [0.34, 0.06], [0.425, 0.09], [0.48, 0.05], [0.54, 0.14], [0.66, 0.1], [0.9, -0.02], [1, 0]],
  nearX: [[0, -0.34], [0.14, -0.28], [0.35, -0.58], [0.43, -0.64], [0.465, 0.42], [0.51, 0.66], [0.64, 0.52], [0.86, -0.28], [1, -0.34]],
  nearY: [[0, 0.66], [0.14, 0.7], [0.35, 0.44], [0.43, 0.4], [0.465, 0.28], [0.52, 0.3], [0.64, 0.38], [0.86, 0.66], [1, 0.66]],
  nearTurn: [[0, -0.19], [0.14, -0.24], [0.35, -0.1], [0.43, -0.08], [0.465, 0], [0.52, 0.04], [0.64, 0.06], [0.86, -0.22], [1, -0.19]],
  farX: [[0, 0.9], [0.35, 1.04], [0.43, 1.06], [0.465, 0.7], [0.52, 0.52], [0.64, 0.56], [0.86, 0.88], [1, 0.9]],
  nearFoot: [[0, -0.44], [0.45, -0.44], [0.53, -0.36], [0.74, -0.36], [0.86, -0.44], [1, -0.44]],
  nearRoll: [[0, 0.06], [0.3, 0], [0.42, 0.1], [0.48, 0.6], [0.53, 0.82], [0.66, 0.72], [0.86, 0.06], [1, 0.06]],
  farFoot: [[0, 0.4], [0.37, 0.4], [0.455, 1.02], [0.7, 1.02], [0.86, 0.4], [1, 0.4]],
  farLift: [[0, 0], [0.37, 0], [0.42, 0.11], [0.455, 0], [0.7, 0], [0.79, 0.09], [0.86, 0], [1, 0]],
  farRoll: [[0, 0], [0.36, 0], [0.395, 0.25], [0.44, -0.26], [0.468, 0], [0.68, 0], [0.74, 0.25], [0.83, -0.1], [0.88, 0], [1, 0]],
};

function poseAt(action: string, phase: number): Pose {
  const a = phase * TAU;
  if (action === 'attack') return posed(REST, ATTACK, phase);
  if (action === 'walk') {
    const swing = Math.cos(a - 0.5);
    return {
      ...REST, ...walking(phase, 0.865, 0.03), lean: 0.2 + 0.02 * Math.cos(a * 2 - 0.4), yaw: 0.72 + 0.2 * swing, head: 0.03 + 0.025 * Math.cos(a * 2 - 1.4),
      nearX: -0.34 - 0.07 * swing, nearY: 0.64 + 0.03 * Math.cos(a * 2 - 1), nearTurn: -0.14 + 0.035 * Math.sin(a * 2 - 0.9),
    };
  }
  if (action === 'cheer') {
    // The spear goes up, again and again.
    const pump = Math.sin(phase * Math.PI) ** 2;
    return { ...REST, lean: -0.06, hipY: 0.9 + 0.06 * pump, head: -0.1 - 0.06 * pump, nearX: 0.24, nearY: 0.16 - 0.3 * pump, nearTurn: -1.12 - 0.08 * pump, farX: 0.5 };
  }
  // Breathes, and moves its weight from one foot to the other.
  const late = Math.sin(a - 0.7);
  return {
    ...REST, hipX: 0.03 * Math.sin(a), hipY: 0.9 + 0.014 * Math.sin(a), lean: 0.1 + 0.02 * Math.sin(a - 0.4), yaw: 0.8 + 0.05 * Math.sin(a - 0.6), head: -0.01 + 0.035 * Math.sin(a - 1.2),
    nearX: -0.34 + 0.02 * Math.sin(a - 0.8), nearY: 0.655 - 0.035 * late, nearTurn: -0.19 + 0.035 * Math.sin(a - 1.2),
  };
}

const FACE: Face = {
  skull: [[-20, -43], [-18, -60], [-4, -72], [14, -74], [32, -67], [50, -59], [66, -52], [82, -41], [80, -34], [64, -31], [48, -32], [34, -30], [22, -32], [8, -35], [-6, -35]],
  teeth: [[24, -33, 3, 9], [34, -32, 3.4, 15], [44, -32, 3, 10], [54, -33, 3.4, 16], [65, -34, 3, 10]],
  seams: [[[[2, -73], [5, -66], [0, -61], [5, -55]], 1.2], [[[5, -66], [-6, -63], [-13, -58]], 0.9]],
  paint: [[[[40, -66], [46, -56], [43, -46], [47, -35]], '#e23a34', 4.6], [[[50, -61], [55, -53], [52, -45], [55, -36]], '#3aa8ee', 2.8]],
  nose: [[67, -46, true], [77, -41], [69, -39]],
};

/** What it is made of at each level. At level 3 it has been at the bottom of the sea. */
interface Skin { name: string; cape: Material; skin: Material; spear: number }
const SKINS: Record<Look, Skin> = {
  1: { name: 'spear', cape: M.TIDE, skin: M.SKIN, spear: 1 },
  2: { name: 'spear2', cape: M.TIDE, skin: M.SKIN, spear: 1.1 },
  3: { name: 'spear3', cape: M.ABYSS, skin: M.ABYSS, spear: 1.2 },
};

function shaft(g: G, { at: hold, turn }: Grip, now: Moment, size: number): void {
  at(g, hold, turn, () => {
    if (size > 1) halo(g, 148, -2, 60, '#4fb8ff', size > 1.1 ? 0.8 : 0.5);
    sprite(g, 'spear', [-104, -40, 210, 40], (s) => {
      part(s, ribbon([[-96, 0], [0, -0.6], [118, 0]], [4, 7.4, 7.4]), M.WOOD, { drop: 0, size: 0.35, turn: 0, grain: 1 });
      tooth(s, [-94, 0], Math.PI / 2, 9, 3.6);
      lashing(s, -62, 14, 4.8, M.DEEP);
      lashing(s, 30, 15, 5, M.RED);
      halo(s, 148, -2, 46, '#2f9dff', 0.7);
      // A blade like a thin moon, with a hook at its back.
      const blade = form([[106, 0, true], [114, -9], [108, -23], [97, -34, true], [121, -27], [135, -14], [162, -10], [TIP, 1, true], [168, 8], [138, 10], [120, 9]]);
      shine(s, blade, '#123f8c', '#38b6ff', 16);
      inside(s, blade, () => {
        s.fillStyle = blendOf(s, [138, 12, 146, -18], ['#0a2a66', '#2274cc', '#7fdcff', '#ffffff']); s.fillRect(90, -40, 130, 60);
        brushed(s, [[110, 3.6], [148, 4], [192, 2]], '#06183c', 4.6); brushed(s, [[116, -1], [150, -1.6], [194, 1]], '#ffffff', 2);
        for (let i = 0; i < 8; i++) brushed(s, [[120 + i * 8, 0], [124 + i * 8, -4], [130 + i * 8, -12]], css('#0c2f6c', 0.6), 1.3);
        crescent(s, blade, 0.8, 1.8, '#f4fdff');
      });
      lashing(s, 104, 15, 6.4, M.ROPE);
    });
    // Water gathers below the blade and falls.
    for (let i = 0; i < 3; i++) {
      const [t] = now.cycle(1, i / 3);
      const [dx, dy] = turned([0, 1], -turn);
      shine(g, oval(126 + i * 22 + dx * t * t * 58, 9 + dy * t * t * 58, 2.2 * (1 - t * 0.6), 3.6 * (1 - t * 0.5)), css('#b8f0ff', 1 - t), '#38b6ff', 5);
    }
  }, size);
}

/** Fins like torn sails behind the head, each with its spine. */
function fins(g: G, lag: Point, grow: number): void {
  const list: [Point, Point, number][] = [[[-22, -22], [-62, -14], 20], [[-23, -36], [-82, -42], 24], [[-20, -52], [-78, -78], 25], [[-8, -64], [-46, -108], 23]];
  list.forEach(([root, tip, wide], i) => {
    const long = Math.hypot(tip[0] - root[0], tip[1] - root[1]);
    const end = plus(tip, [lag[0] * 0.9, lag[1] * 0.9]);
    at(g, root, angle(root, end), () => { sprite(g, `spear-fin-${i}`, [-14, -wide, long + 6, wide], (s) => {
      part(s, form([[-10, -wide * 0.35], [long * 0.45, -wide * 0.5], [long, 0, true], [long * 0.7, wide * 0.2], [long * 0.52, wide * 0.72, true], [long * 0.34, wide * 0.3], [-10, wide * 0.5]]), i % 2 === 0 ? M.DEEP : M.TIDE, { drop: 0, size: 0.6, turn: 0, paint: () => {
        for (const k of [0.2, 0.5]) brushed(s, [[-6, wide * k * 0.3], [long * 0.3, wide * k * 0.5], [long * 0.5, wide * k]], ink(M.DEEP.deep, 0.7), 2);
      } });
      brushed(s, [[-8, -wide * 0.2], [long * 0.5, -wide * 0.3], [long, 0]], '#bdf2ff', 2.6, 0.5);
    }); }, (Math.hypot(end[0] - root[0], end[1] - root[1]) / long) * grow, grow);
  });
}

export function spearHead(g: G, now: Worn, empty = false, level: Look = 1): void {
  const { name, cape } = SKINS[level];
  const { joints: j } = now;
  const lag = lagOf(now, BUILD.head);
  at(g, j.neck, j.head, () => {
    fins(g, lag, HEADWEAR[level]);
    if (!empty) sprite(g, `${name}-hood`, [-60, -100, 60, 34], (s) => { hood(s, cape, { ...M.DEEP, hi: '#7fe4ee' }); if (level === 3) cracks(s, [[[-27, -6], [-24, -24], [-30, -38], [-22, -54]], [[-24, -24], [-17, -30]]], LAMPS.water, 1.8); });
    sprite(g, `${name}-skull`, [-40, -200, 116, 20], (s) => {
      const spine: Point[] = [[10, -62], [48, -76], [84, -104], [101, -146], [99, -186]];
      part(s, ribbon(spine, [23, 20, 14, 7.5, 0.6], 14), M.BONE, { drop: 0, size: 0.8, turn: -0.8, paint: () => {
        const line = curve(spine, 14);
        for (let i = 3; i < line.length - 5; i += 3) {
          const [a, b] = [nth(line, i), nth(line, i + 1)];
          const w = 13 * (1 - i / line.length) + 1.5;
          at(s, a, angle(a, b) + 0.5, () => { brushed(s, [[1, w], [-1.4, 0], [0, -w * 0.7]], ink('#7a4c34', 0.75), 2); });
        }
        // Two bands of the tide near the root.
        for (const [i, c] of [[9, '#2f8fe0'], [14, '#e23a34']] as const) { const [a, b] = [nth(line, i), nth(line, i + 1)]; at(s, a, angle(a, b), () => { stroke(s, [[0, -13], [2, 0], [0, 13]], c, 4.4); }); }
      } });
      skull(s, FACE);
      // At higher levels, the light of the deep shines through bone and horn.
      if (level > 1) cracks(s, [[[4, -72], [9, -65], [5, -60], [12, -55]], [[40, -60], [46, -54], [43, -48], [52, -43]], [[46, -54], [56, -53]], [[36, -73], [52, -76], [58, -84], [74, -94], [78, -106], [89, -116]], ...(level === 3 ? [[[89, -116], [91, -132], [98, -142], [98, -160]] as Point[]] : [])], LAMPS.water, 1.6);
    });
    eyes(g, now, empty ? hollow(WET) : WET);
  }, BUILD.head);
}

const CLOAK = ['cloak0', 'cloak1', 'cloak2', 'cloak3'];
function back(g: G, now: Moment, cape: Material): void {
  hide(g, now, CLOAK, {
    m: cape,
    dip: (k, across, n) => [[...between(across(k + 0.34, n - 1), across(k + 0.34, n), 0.45), true], [...across(k + 0.5, n), true], [...between(across(k + 0.72, n - 1), across(k + 0.72, n), 0.55), true]],
    paint: (across, n) => {
      const fold = (q: number): Point[] => Array.from({ length: n }, (_, i) => across(q, i + 1));
      for (const q of [0.45, 1, 1.6, 2.1, 2.65]) { brushed(g, fold(q), ink(cape.deep, 0.75), 12, 0.8); brushed(g, fold(q).map(([x, y]): Point => [x + 5, y - 1]), ink('#57c2f2', 0.75), 4, 0.9); }
      // Waves along the hem, in the white of foam.
      for (const [row, c, w] of [[n - 2.1, '#dff8ff', 3.6], [n - 2.9, '#49b8ee', 2.6]] as const) {
        const wave = Array.from({ length: 19 }, (_, i) => { const q = (i / 18) * 3; const r = row + (i % 2 === 0 ? 0.25 : -0.25); return between(across(q, Math.floor(r)), across(q, Math.floor(r) + 1), r % 1); });
        brushed(g, wave, ink(c, 0.9), w, 0.3);
      }
    },
  });
}

/** Scales of shell across the chest, and a wide belt. */
function dress(s: G): void {
  for (const [y, n] of [[-20, 3], [-30, 4], [-40, 5], [-50, 5]] as const) for (let i = 0; i < n; i++) {
    const x = (i - (n - 1) / 2) * 8.6;
    part(s, form([[x - 5.4, y - 7, true], [x + 5.4, y - 7, true], [x + 5, y + 2], [x, y + 7, true], [x - 5, y + 2]]), (i + n) % 3 === 0 ? M.DEEP : M.TIDE, { drop: 2, size: 0.3, grain: 0.3 });
  }
  belt(s, [[-7, M.RED], [-1.4, M.ROPE], [4.2, M.DEEP]]);
  part(s, form([[1, -12, true], [11, -11], [14, -3], [9, 7, true], [1, 0]]), M.BONE, { drop: 3, size: 0.4 });
}

function guard(far: boolean) {
  return (s: G): void => {
    part(s, form([[9, -9], [20, -9.8], [34, -7], [34, 6.6], [20, 8.4], [9, 8.2]]), turnedAway(M.DEEP, far), { drop: 2, size: 0.5 });
    for (const [x, m] of [[12, M.ROPE], [18, M.ROPE], [30, M.RED]] as const) part(s, ribbon([[x - 1.4, -9.6], [x + 1.4, 0], [x - 1.4, 9]], [3.6, 4, 3.6]), turnedAway(m, far), { drop: 1, size: 0.2, grain: 0 });
  };
}

/** A shell on the near shoulder, with ribs like a fan. */
function shell(g: G, { joints: { near } }: Moment): void {
  const turn = clamp((angle(near.from, near.joint) - Math.PI / 2) * 0.45, -0.4, 0.55);
  at(g, near.from, turn, () => { sprite(g, 'spear-shell', [-34, -26, 30, 30], (s) => {
    part(s, form([[-22, 11, true], [-20, -5], [-6, -17], [10, -14], [18, -2], [17, 11, true], [10, 15, true], [4, 13], [-2, 18, true], [-8, 14], [-15, 18, true]]), M.BONE, { drop: 0, size: 0.8, paint: () => {
      for (const x of [-16, -8, 0, 8, 15]) brushed(s, [[0, -16], [x * 0.6, -2], [x, 17]], ink('#2b7fb8', 0.8), 2.8, 0.6);
    } });
  }); });
}

function scarf(g: G, line: readonly Point[], wide: number, dark: boolean): void {
  const s = ribbon(line, line.map((_, i) => wide * (0.6 + 0.5 * Math.sin((i / (line.length - 1)) * Math.PI)) * (i === line.length - 1 ? 0.2 : 1)));
  part(g, s, dark ? { ...M.RED, base: '#8f1a32', hi: '#dc3a3a' } : M.RED, { drop: 0, size: 0.6, origin: nth(line, 0), turn: 3 });
  const [a, b] = [nth(line, line.length - 3), nth(line, line.length - 1)];
  for (let i = 0; i < 3; i++) brushed(g, [a, b, [b[0] + (b[0] - a[0]) * 0.6, b[1] + (b[1] - a[1]) * 0.6 + (i - 1) * 7]], ink(dark ? M.RED.low : M.RED.base), 4, 0.8);
}
const tie = (long: number, turn: number, wind: number): ChainPlan => ({ count: 10, long, stiff: 26, drag: 3.6, weight: 320, wind, bend: 0.42, at: (j) => chestAt(j, -12, -9), turn: () => turn });

export const tideSpear = (level: Look): Character => { const { name, cape, skin, spear } = SKINS[level]; return {
  build: BUILD, poseAt, fires: [], tips: (j) => [gripAt(j.nearGrip, 124 * spear)],
  ...(level === 3 ? { aura: (g: G, now: Moment) => { standingWave(g, now, [now.joints.hip[0] - 14, 0]); } } : {}),
  chains: {
    cloak0: capeLine([0, 3], 0.1, 92, 0), cloak1: capeLine([-10, -2], 0.34, 104, 1), cloak2: capeLine([-18, 0], 0.58, 106, 2), cloak3: capeLine([-22, 10], 0.84, 90, 3),
    skirt0: skirt(-10, 0.2, 58), skirt1: skirt(2, 0, 70), skirt2: skirt(11, -0.16, 54),
    scarf0: tie(122, 2.95, 3.2), scarf1: tie(92, 2.65, 2.8), crest: crestOf(BUILD.head),
  },
  draw: (g, now) => {
    const { joints: j, lines } = now;
    const wrap = { from: 0.34, turns: level === 3 ? 0 : 6, materials: [M.DEEP, M.ROPE, M.ROPE] };
    if (level > 1) spill(g, now, hemOf(now, CLOAK, 8), level === 2 ? 62 : 74, level === 2 ? 15 : 17);
    light.color = '#a8e6ff';
    flesh.m = skin;
    onStage(g, (body) => {
      back(body, now, cape);
      arm(body, j.far, true, name, guard(true));
      leg(body, j.farLeg, BUILD, true, name, wrap); leg(body, j.nearLeg, BUILD, false, name, wrap);
      strip(body, lines['skirt0'] ?? [], cape, 15); strip(body, lines['skirt2'] ?? [], cape, 14);
      strip(body, lines['skirt1'] ?? [], M.DEEP, 17, [[2, '#dff8ff'], [2.8, '#ff6a50'], [3.6, '#dff8ff']]);
      torso(body, j, name, dress);
      if (level === 3) glowing(body, j, LAMPS.water);
      scarf(body, lines['scarf1'] ?? [], 13, true); scarf(body, lines['scarf0'] ?? [], 16, false);
      spearHead(body, now, false, level);
      part(body, ribbon([chestAt(j, -18, -11), chestAt(j, -2, -2), chestAt(j, 17, -10)], [13, 16, 11]), M.RED, { drop: 4, size: 0.5 });
      shaft(body, j.nearGrip, now, spear);
      fist(body, j.farGrip, true);
      arm(body, j.near, false, name, guard(false)); if (level === 3) cracks(body, [limb(j.near).slice(0, 3)], LAMPS.water, 1.7); shell(body, now); fist(body, j.nearGrip, false);
      body.globalCompositeOperation = 'source-atop';
      halo(body, ...plus(j.nearGrip.at, turned([142, 0], j.nearGrip.turn)), 110, '#4cb8ff', 0.2);
    }, [230, 370, 385, 40]);
    flesh.m = M.SKIN;
    const p = (now.phase - STRIKE) / 0.26;
    if (now.action === 'attack' && p > 0 && p < 1) at(g, j.nearGrip.at, j.nearGrip.turn, () => { surge(g, p, TIP * spear); });
  },
}; };
