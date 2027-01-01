// Ash Hounds, the Spirit Healer and the Ram Bearers. Like the Hawk Riders, each draws a movement at a moment from 0 to 1,
// standing at 0,0 and facing right.
import { reach } from '../../../src/render/drawings/draw.ts';
import { between, blob, BONE, CLOTHS, curve, DARK, disc, mix, OLD_BONE, poly, TAU, tube, WOOD } from '../../../src/render/drawings/fine/brush.ts';
import { boulder } from '../../../src/render/drawings/fine/parts.ts';
import { bump, calm, clamp, embers, keyed, landing, lerp, luck, mixPoint, pennant, rake, smooth, span, TRIBE } from './parts.js';

const { fire: FIRE, water: WATER, earth: EARTH } = CLOTHS;
const STRIKE = 0.46;
const faded = (far, color) => (far ? mix(color, '#180f22', 0.42) : color);

// ---------- Ash Hounds ----------

const ASH = { light: '#cbc4c6', main: '#8f868d', mid: '#675e68', dark: '#453d49', deep: '#272029' };
const DOG = { hip: [-46, -78], chest: [34, -80], head: [78, -112], turn: 0.1, gape: 0, tail: -0.5, arch: 0, nearFront: [38, 0], farFront: [54, 0], nearHind: [-58, 0], farHind: [-40, 0], fire: 1 };
const dog = (list) => list.map(([t, p, how]) => [t, { ...DOG, ...p }, how]);
const DOG_MOVES = {
  // Digs in its feet and slides the last bit.
  arrive: dog([
    [0, { hip: [-50, -84], chest: [36, -76], nearFront: [92, -8], farFront: [108, -14], nearHind: [-96, -18], farHind: [-84, -26], head: [88, -100], tail: 0.1 }],
    [0.3, { hip: [-54, -50], chest: [22, -66], nearFront: [84, 0], farFront: [100, 0], nearHind: [-28, 0], farHind: [-8, 0], head: [58, -110], turn: -0.25, gape: 6, tail: -1.3, arch: 6 }, 'fast'],
    [0.6, { hip: [-50, -62], chest: [26, -62], nearFront: [70, 0], farFront: [84, 0], nearHind: [-44, 0], farHind: [-24, 0], head: [76, -86], gape: 5, tail: -1.1 }],
    [1, {}],
  ]),
  // A leap with open jaws, a shake, and away again before anyone can hit back.
  attack: dog([
    [0, {}],
    [0.28, { hip: [-62, -56], chest: [6, -54], head: [44, -70], turn: 0.05, gape: 2, tail: -0.9, arch: 9, nearFront: [30, 0], farFront: [44, 0], nearHind: [-62, 0], farHind: [-44, 0] }],
    [STRIKE, { hip: [-4, -96], chest: [74, -118], head: [124, -134], turn: 0.05, gape: 12, tail: 0.3, nearFront: [124, -84], farFront: [134, -100], nearHind: [-60, -36], farHind: [-46, -46] }, 'fast'],
    [0.56, { hip: [14, -80], chest: [82, -104], head: [122, -118], turn: 0.5, gape: 0, tail: -0.6, nearFront: [112, -58], farFront: [122, -70], nearHind: [-10, 0], farHind: [8, 0] }],
    [0.66, { hip: [10, -76], chest: [78, -98], head: [116, -116], turn: -0.25, gape: 0, tail: -0.9, nearFront: [106, -52], farFront: [116, -62], nearHind: [-8, 0], farHind: [8, 0] }],
    [0.84, { hip: [-40, -94], chest: [34, -100], head: [72, -130], turn: 0.1, gape: 3, tail: -0.2, nearFront: [48, -34], farFront: [60, -40], nearHind: [-30, -26], farHind: [-16, -32], arch: 7 }],
    [1, {}],
  ]),
  fall: dog([
    [0, { gape: 6 }],
    [0.22, { hip: [-40, -88], chest: [30, -98], head: [58, -146], turn: -0.7, gape: 10, tail: -1.2, nearFront: [52, -32], farFront: [66, -40] }],
    [0.48, { hip: [-44, -40], chest: [28, -28], head: [76, -26], turn: 0.3, gape: 5, tail: 0.2, nearFront: [70, -4], farFront: [84, -2], nearHind: [-78, -2], farHind: [-64, 0], fire: 0.5 }, 'fast'],
    [1, { hip: [-44, -22], chest: [28, -18], head: [80, -16], turn: 0.1, gape: 2, tail: 0.3, nearFront: [72, -2], farFront: [86, 0], nearHind: [-80, 0], farHind: [-66, 0], fire: 0 }],
  ]),
};

/** A long, narrow skull with ears that lie back in the wind. The middle of its head is at 0,0. */
function houndHead(brush, { gape, time, fire }) {
  const sway = Math.sin(time * TAU) * 3;
  for (const [dx, dy, far] of [[8, -4, true], [0, 0, false]]) {
    brush.fill(blob([[-2 + dx, -16 + dy], [-26 + dx, -46 + dy + sway], [-66 + dx, -58 + dy + sway], [-44 + dx, -30 + dy], [-20 + dx, -4 + dy]], 7), faded(far, ASH.main), { to: faded(far, ASH.dark), axis: [0, -10, -60, -54], size: 0.5, inside: () => { brush.light(blob([[-8 + dx, -15 + dy], [-28 + dx, -38 + dy + sway], [-54 + dx, -51 + dy + sway], [-30 + dx, -28 + dy]], 7), FIRE.dark); } });
  }
  brush.light(blob([[2, 2], [30, 4], [52, 8 + gape], [30, 12 + gape], [0, 14]], 7), mix(DARK, FIRE.glow[2], clamp(gape / 9) * 0.8));
  brush.at([-2, 8], gape * 0.05, () => {
    for (const [x, long] of [[34, 9], [48, 14]]) brush.at([x, 6], Math.PI, () => { brush.fang(0, 0, 3.6, long, -0.2); });
    brush.fill(blob([[-10, -2], [20, 4], [56, 3], [54, 11], [24, 15], [-4, 10]], 7), BONE, { to: OLD_BONE, axis: [0, 0, 0, 14], size: 0.5 });
  });
  for (const [x, long] of [[30, 10], [42, 9], [58, 20]]) brush.fang(x, 4, 4.4, long, -0.2);
  brush.fill(blob([[-26, 2], [-26, -14], [-8, -27], [14, -23], [34, -13], [62, -8], [72, 0], [66, 9], [36, 8], [12, 10], [-8, 14]], 7), BONE, {
    to: OLD_BONE, axis: [10, -26, 0, 14], shade: 0.3, size: 0.7,
    inside: () => {
      // Burnt from the nose upwards.
      brush.light(blob([[46, -20], [80, -12], [80, 14], [56, 12], [50, 0]], 7), ASH.dark);
      brush.crack([[-16, -18], [-6, -10], [-14, -2]], 3.6, FIRE.glow);
    },
  });
  brush.light(blob([[2, -12], [18, -14], [28, -6], [14, 0], [4, -2]], 7), DARK);
  if (fire > 0.1) brush.halo(16, -7, 18, 0.7 * fire, FIRE.halo);
  brush.light(poly([[7, -11], [25, -6], [15, -2]]), mix(DARK, FIRE.glow[1], fire));
  brush.fill(poly([[-4, -14], [14, -22], [34, -9], [30, -6], [12, -15]]), BONE, { shade: 0.2, size: 0.4 });
}

function dogLeg(brush, from, foot, hind, far) {
  const long = hind ? 43 : 35;
  const [x, y] = foot;
  const limb = reach(from, [x - (hind ? 8 : 2), y - 15], long, hind ? 1 : -1);
  brush.fill(tube([from, limb.joint, limb.end], hind ? [38, 17, 10] : [27, 15, 10]), faded(far, ASH.main), { to: faded(far, ASH.dark), axis: [...from, ...limb.end], size: 0.6 });
  brush.fill(tube([limb.end, [x, y - 4], [x + 11, y - 3]], [10, 11, 10]), faded(far, ASH.deep), { size: 0.4 });
  // Its feet still glow.
  brush.light(disc(x + 12, y - 2, 4.4, 2.6), faded(far, FIRE.glow[2]));
}

function hound(brush, move, t, time, tribe) {
  let p = DOG;
  if (move === 'idle') { const b = Math.sin(time * Math.PI); p = { ...DOG, head: [78 + b * 2, -110 + Math.sin(time * TAU) * 4], turn: 0.1 + b * 0.08, tail: -0.6 + Math.sin(time * TAU) * 0.35, gape: 2 + Math.sin(time * TAU) * 1.5, chest: [34, -80 - Math.sin(time * TAU) * 1.5] }; }
  if (move === 'walk') {
    const c = Math.cos(t * TAU);
    const s = Math.sin(t * TAU);
    const step = (at, wide, k) => { const a = (t + k) * TAU; return [at + wide * Math.cos(a), Math.min(0, Math.sin(a) * 36)]; };
    // Stretches out flat, then folds up so far that its back feet land in front of its front feet.
    p = { ...DOG, hip: [-46 - c * 10, -82 - s * 9], chest: [36 + c * 12, -82 + s * 7], arch: 9 - c * 11, head: [84 + c * 16, -104 + s * 5], turn: 0.12 - s * 0.06, tail: 0.05 + c * 0.2, gape: 3 + c * 2, nearFront: step(44, 74, 0), farFront: step(56, 74, -0.1), nearHind: step(-30, 74, 0.5), farHind: step(-20, 74, 0.4) };
  }
  if (DOG_MOVES[move]) p = keyed(DOG_MOVES[move], t);
  const gone = move === 'fall' ? span(t, 0.5, 0.86) : 0;
  const [hip, chest] = [p.hip, p.chest];
  const mid = [(hip[0] + chest[0]) / 2, (hip[1] + chest[1]) / 2 - p.arch];
  const tilt = Math.atan2(chest[1] - hip[1], chest[0] - hip[0]);
  const neck = [chest[0] + 12, chest[1] - 12];
  if (move === 'arrive') landing(brush, span(t, 0.05, 0.8), 74);
  brush.faint(1 - gone, () => {
    // Its tail is a whip of smoke with a spark at the end.
    const tail = Array.from({ length: 5 }, (_, i) => { const a = Math.PI + 0.1 - p.tail * (0.4 + i * 0.12) + Math.sin(time * TAU - i) * 0.12; return [hip[0] - 12 + Math.cos(a) * i * 22, hip[1] - 8 - Math.sin(Math.PI - a) * i * 22]; });
    brush.fill(tube(tail, [15, 12, 9, 6, 3]), ASH.mid, { to: ASH.deep, axis: [...hip, ...tail[4]], size: 0.5 });
    if (p.fire > 0.2) brush.fire(tail[4][0], tail[4][1] + 5, 15, 24 * p.fire, time, -8, { light: 0.25, sparks: 0 });
    dogLeg(brush, [hip[0] + 8, hip[1] + 4], p.farHind, true, true);
    dogLeg(brush, [chest[0] + 4, chest[1] + 8], p.farFront, false, true);
    // A deep chest and hardly any belly.
    brush.fill(tube([[hip[0] - 6, hip[1]], [mid[0] - 10, mid[1] - 4], [chest[0] - 8, chest[1] + 4], [chest[0] + 14, chest[1] + 2]], [34, 27, 56, 42]), ASH.main, {
      to: ASH.deep, axis: [mid[0], mid[1] - 26, mid[0], mid[1] + 34],
      inside: () => {
        for (const k of [0, 1, 2]) brush.crack(curve([[chest[0] - 8 - k * 12, chest[1] - 8], [chest[0] - 14 - k * 12, chest[1] + 8], [chest[0] - 8 - k * 11, chest[1] + 24]], 4), 4.4 * p.fire + 0.5, FIRE.glow);
        brush.light(blob([[hip[0] - 20, hip[1] - 20], [mid[0], mid[1] - 20], [chest[0], chest[1] - 30], [chest[0], chest[1] - 18], [mid[0], mid[1] - 10], [hip[0], hip[1] - 10]], 7), ASH.light);
      },
    });
    // A mane that burns from its head to its tail.
    if (p.fire > 0.15) for (const [k, size] of [[0.05, 0.5], [0.3, 0.62], [0.58, 0.86], [0.84, 1.1]]) { const at = k < 0.5 ? mixPoint(hip, mid, k * 2) : mixPoint(mid, chest, k * 2 - 1); brush.fire(at[0], at[1] - 10 - k * 8, 27 * size, 40 * size * p.fire, time + k, -20 * size - tilt * 20, { light: k > 0.8 ? 0.3 : 0, sparks: calm.on ? 0 : 1 }); }
    dogLeg(brush, hip, p.nearHind, true, false);
    dogLeg(brush, [chest[0] - 2, chest[1] + 8], p.nearFront, false, false);
    brush.fill(tube([[chest[0] + 2, chest[1] - 4], [(neck[0] + p.head[0]) / 2, (neck[1] + p.head[1]) / 2 + 3], [p.head[0] - 8, p.head[1] + 2]], [44, 30, 28]), ASH.main, { to: ASH.mid, axis: [...p.head, ...chest], size: 0.6 });
    const collar = [[neck[0] + 4, neck[1] - 16], [neck[0] + 20, neck[1] + 4]];
    brush.at([collar[0][0] - 2, collar[0][1] - 4], tilt + 0.1, () => { pennant(brush, [0, 0], 0, 62, tribe, time); }, 0.62);
    brush.fill(tube(collar, [11, 11]), tribe === 0 ? '#3b7fb0' : '#c33a2c', { size: 0.4 });
  });
  // At the end only its skull is left.
  const last = move === 'fall' ? span(t, 0.84, 1) : 0;
  brush.faint(1 - last, () => { brush.at(p.head, p.turn, () => { houndHead(brush, { gape: p.gape, time, fire: p.fire }); }, 0.98); });
  // Ash blows off behind it as it runs, and is all that remains when it falls.
  if (move === 'walk' && !calm.on) for (let i = 0; i < 6; i++) { const k = (t + i / 6) % 1; brush.faint(0.5 * (1 - k), () => { brush.light(disc(hip[0] - 20 - k * 74, hip[1] + 8 - luck(i) * 40 - k * 10, 5 + k * 8, 4 + k * 6), i % 2 ? ASH.light : ASH.mid); }); }
  if (gone > 0) {
    const k = span(t, 0.46, 1);
    for (let i = 0; i < (calm.on ? 10 : 22); i++) { const out = smooth(k); const r = (5 + luck(i) * 9) * (1 - k * 0.6); brush.faint((1 - k) * 0.9, () => { brush.light(disc(-70 + luck(i) * 150 - out * 50 * luck(i + 3), -8 - luck(i + 5) * 30 - out * 60 * luck(i + 7), r, r * 0.8), i % 3 ? ASH.main : ASH.light); }); }
    embers(brush, k, 9, [0, -16], 130, 90);
  }
  if (move === 'attack') rake(brush, span(t, STRIKE, 0.7), [156, -104], 0.7, 0.2);
}

// ---------- The Spirit Healer ----------

const spiral = ([x, y], r, turns, from, dir, n = 12) => Array.from({ length: n + 1 }, (_, i) => { const k = i / n; const a = from + dir * k * turns * TAU; const s = r * (1 - k * 0.82); return [x + Math.cos(a) * s, y + Math.sin(a) * s]; });
const petal = (brush, a, long, wide, color, to) => { brush.at([0, 0], a, () => { brush.fill(blob([[0, 0], [long * 0.45, -wide], [long, 0], [long * 0.45, wide]], 7), color, { to, axis: [0, 0, long, 0], size: 0.35 }); }); };
/** A water lily that opens from 0 to 1. */
export function lily(brush, [x, y], size, open) {
  brush.at([x, y], 0, () => {
    for (const [n, long, lift, color] of [[6, 30, 0.1, '#bfe6f2'], [5, 24, 0.5, '#eafaff'], [3, 16, 0.9, '#ffffff']]) for (let i = 0; i < n; i++) { const q = n === 1 ? 0 : i / (n - 1) - 0.5; petal(brush, -Math.PI / 2 + q * Math.PI * open * (1.05 - lift * 0.5), long, 7, color, '#ffb7c8'); }
    brush.light(disc(0, -5, 5, 4), '#ffd76a');
  }, size);
}

/** A drop of living water. A small fish of light swims in it. */
export function drop(brush, [x, y], r, time, stretch = 0) {
  if (r < 1) return;
  const w = Math.sin(time * TAU) * 0.05;
  brush.halo(x, y, r * 2.3, 0.6, WATER.halo);
  const shape = blob([[-r * (1 + w), 0], [-r * 0.7, -r * 0.76], [0, -r * (1.06 - w + stretch)], [r * 0.7, -r * 0.76], [r * (1 + w), 0], [r * 0.7, r * 0.74], [0, r * (1 - w)], [-r * 0.7, r * 0.74]].map(([a, b]) => [a + x, b + y]), 6);
  brush.fill(shape, '#8be6ff', {
    to: '#1f7ff0', axis: [x - r * 0.5, y - r, x + r * 0.4, y + r], shade: 0.22, size: 0.5,
    inside: () => {
      const a = time * Math.PI;
      const [fx, fy] = [x + Math.cos(a) * r * 0.42, y + Math.sin(a) * r * 0.3];
      brush.at([fx, fy], a + Math.PI / 2, () => { brush.light(blob([[-r * 0.3, 0], [0, -r * 0.15], [r * 0.3, 0], [0, r * 0.15]]), '#ffffff'); brush.light(poly([[-r * 0.24, 0], [-r * 0.48, -r * 0.15], [-r * 0.48, r * 0.15]]), '#eafcff'); });
    },
  });
  brush.light(disc(x - r * 0.38, y - r * 0.46, r * 0.24, r * 0.15), '#ffffff');
}

/** Water that jumps from the healer to a friend. `k` runs from 0 to 1. */
export function healing(brush, from, to, k, time) {
  if (k <= 0 || k >= 1) return;
  const top = [(from[0] + to[0]) / 2, Math.min(from[1], to[1]) - 70];
  const at = (q) => { const [a, b] = [mixPoint(from, top, q), mixPoint(top, to, q)]; return mixPoint(a, b, q); };
  const [start, end] = [smooth(span(k, 0.55, 1)), smooth(span(k, 0, 0.35))];
  if (end - start > 0.03) {
    const path = Array.from({ length: 9 }, (_, i) => at(lerp(start, end, i / 8)));
    brush.stream(path, path.map((_, i) => 5 + 13 * Math.sin(((i + 1) / 10) * Math.PI)), time * 1.5, calm.on ? 0 : 4);
  }
  // Around the friend it rises from the ground, with leaves of earth in it.
  const arrived = span(k, 0.28, 1);
  if (arrived <= 0) return;
  const ground = [to[0], to[1] + 78];
  brush.faint(bump(arrived, 0, 1) ** 0.6, () => {
    brush.halo(to[0], to[1] + 20, 96, 0.4, '#8ff0d0');
    for (let i = 0; i < (calm.on ? 4 : 8); i++) { const u = (arrived * 1.3 + i / 8) % 1; const x = ground[0] + Math.sin(i * 2.4 + u * 4) * 48; const y = ground[1] - u * 150; if (i % 2) brush.at([x, y], i + u * 3, () => { brush.light(blob([[-9, 0], [0, -5], [10, 0], [0, 5]]), EARTH.light); }, 1.3 - u * 0.6); else brush.light(disc(x, y, 7 * (1 - u * 0.6), 9 * (1 - u * 0.6)), '#8be6ff'); }
  });
  lily(brush, ground, 1.5 * smooth(arrived * 3) * (1 - span(arrived, 0.85, 1)), smooth(arrived * 2));
}

const CALM_POSE = { near: [50, -78], far: [84, -102], ball: [90, -142], size: 24, lean: 0.04, head: 0, pulse: 0, y: 0, squash: 1, flat: 1 };
const heal = (list) => list.map(([t, p, how]) => [t, { ...CALM_POSE, ...p }, how]);
const HEAL_MOVES = {
  attack: heal([
    [0, {}],
    [0.24, { near: [-26, -128], far: [52, -152], ball: [14, -262], size: 33, lean: -0.1, head: -0.2, pulse: 0.5, y: -12 }],
    [STRIKE, { near: [64, -118], far: [84, -130], ball: [118, -158], size: 27, lean: 0.24, head: 0.05, pulse: 1, y: -4 }, 'fast'],
    [0.76, { near: [62, -112], far: [82, -122], ball: [114, -150], size: 13, lean: 0.2, pulse: 0.5 }],
    [1, {}],
  ]),
  settle: heal([
    [0, { lean: 0.2, pulse: 1, y: -14, ball: [82, -132] }],
    [0.4, { lean: -0.06, pulse: 1.3, y: 0, ball: [98, -138], squash: 0.93 }],
    [0.7, { pulse: -0.2, squash: 1.03 }],
    [1, {}],
  ]),
  fall: heal([
    [0, { head: -0.1 }],
    [0.2, { near: [-34, -120], far: [56, -150], ball: [10, -250], size: 30, lean: -0.16, head: -0.35, y: -16 }],
    [0.34, { near: [-44, -104], far: [60, -120], ball: [8, -258], size: 0, lean: -0.05, head: 0.15, y: -6 }],
    [0.72, { near: [-50, -22], far: [56, -24], ball: [8, -200], size: 0, lean: 0.06, head: 0.3, squash: 0.2, flat: 1.5, pulse: 0.6 }],
    [1, { near: [-50, -16], far: [56, -16], ball: [8, -200], size: 0, squash: 0.06, flat: 1.8 }],
  ]),
};

function healer(brush, move, t, time, tribe) {
  let p = { ...CALM_POSE, ball: [90, -142 + Math.sin(time * Math.PI) * 5], y: Math.sin(time * Math.PI) * 2, pulse: Math.sin(time * Math.PI) * 0.2 };
  if (move === 'walk') {
    // Like a jellyfish: it draws its robe together, shoots ahead, and then drifts.
    const push = t < 0.35 ? smooth(t / 0.35) : 1 - smooth((t - 0.35) / 0.65);
    p = { ...CALM_POSE, pulse: 1 - push * 1.9, y: -6 - push * 20, lean: 0.06 + push * 0.18, ball: [92 - push * 12, -142 + push * 16], near: [48 - push * 12, -78], head: 0.06 };
  }
  if (HEAL_MOVES[move]) p = keyed(HEAL_MOVES[move], t);
  const sway = (k) => Math.sin(time * TAU * 0.5 + k);
  const gone = move === 'fall' ? span(t, 0.74, 0.96) : 0;
  // It never touches the ground. A spring wells up below it instead.
  brush.faint((move === 'fall' ? 1 - span(t, 0.8, 1) : 1) * 0.85, () => {
    const r = 46 + p.pulse * 8 + (move === 'fall' ? 50 * span(t, 0.3, 0.8) : 0);
    brush.light(disc(0, 2, r, r * 0.25), '#1f6fc8');
    brush.light(disc(0, 1, r * 0.8, r * 0.18), '#4fb4f0');
    brush.stroke(curve([[-r * 0.5, 2 + sway(0)], [0, 5 + sway(1)], [r * 0.5, 2 + sway(2)]]), '#d8f7ff', 3, 0.8);
  });
  brush.faint(1 - gone, () => {
    brush.at([0, p.y], 0, () => {
      const wide = 50 + p.pulse * 15;
      const turn = (x, y) => [x + -y * p.lean * 0.9, y];
      const neck = turn(0, -122);
      // Long ribbons of water where others have legs.
      for (let i = 0; i < 5; i++) { const x = (i - 2) * wide * 0.42; const long = 12 + (i % 2) * 8 - p.pulse * 7; brush.fill(tube([[x, -40], [x - 4 + sway(i) * 4, -20], [x - 8 - p.lean * 50 + sway(i + 1) * 8, -14 + long]], [22, 16, 3]), i % 2 ? '#62c8f0' : '#3a9be4', { size: 0.5 }); }
      const far = reach(turn(20, -108), p.far, 36, 1);
      const sleeve = ({ from, joint, end }, isFar) => {
        brush.fill(tube([from, joint, end], [24, 27, 31]), faded(isFar, WATER.main), { to: faded(isFar, WATER.dark), axis: [...from, ...end], size: 0.6 });
        const a = Math.atan2(end[1] - joint[1], end[0] - joint[0]);
        brush.fill(tube([between(joint, end, 0.8), end], [33, 35]), faded(isFar, EARTH.main), { size: 0.4 });
        brush.fill(disc(end[0] + Math.cos(a) * 11, end[1] + Math.sin(a) * 11, 8), faded(isFar, '#2b4f52'), { size: 0.4 });
      };
      sleeve(far, true);
      // The robe is a bell. At its edge, cloth turns into water.
      const hem = Array.from({ length: 9 }, (_, i) => { const q = i / 8 - 0.5; return [q * 2 * wide - p.lean * 26, -24 + (i % 2) * 9 + sway(i) * 2 - Math.abs(q) * 8]; });
      brush.fill(blob([turn(-20, -126), turn(-34, -96), [-wide * 0.84 - p.lean * 16, -58], ...hem, [wide * 0.84 - p.lean * 10, -58], turn(34, -96), turn(20, -126)], 6), WATER.main, {
        to: '#7fe0f5', axis: [0, -110, 0, -18],
        inside: () => {
          for (let i = 0; i < 6; i++) { const q = i / 5 - 0.5; brush.stroke(curve([turn(q * 36, -116), [q * wide * 1.4, -66], [q * 2 * wide - p.lean * 26, -14]]), i % 2 ? WATER.dark : '#8fd4f8', 3.6, 0.55); }
          for (let i = 0; i < 5; i++) { const q = (i / 4 - 0.5) * 1.7; brush.at([q * wide - p.lean * 20, -40 - (1 - Math.abs(q)) * 4], 0, () => { brush.stroke(spiral([0, 0], 8, 1.3, 0, 1, 10), '#eafcff', 2.8, 0.9); }); }
        },
      });
      pennant(brush, turn(-26, -104), 0.5, 46, tribe, time);
      // A mantle of moss and leaves.
      for (const [count, r, y, long] of [[7, 42, -104, 30], [6, 32, -116, 24]]) for (let i = 0; i < count; i++) { const q = i / (count - 1) - 0.5; const [x, top] = turn(q * 2 * r, y + Math.abs(q) * 15); brush.fill(blob([[x - 9, top - 6], [x + 9, top - 6], [x + 9 + q * 8, top + long * 0.5], [x + q * 15 + sway(i), top + long], [x - 9 + q * 8, top + long * 0.5]], 7), i % 2 ? EARTH.main : EARTH.light, { to: EARTH.dark, axis: [x, top, x, top + long], size: 0.45 }); }
      lily(brush, turn(6, -88), 0.62, 0.85);
      // The head: a round skull without teeth, and horns that roll up like young ferns.
      brush.at(neck, p.lean * 0.4 + p.head, () => {
        for (const side of [-1, 1]) {
          const c = side < 0 ? [-47, -70] : [58, -68];
          const roll = spiral(c, 28, 1.3, side < 0 ? 0.5 : Math.PI - 0.5, side < 0 ? 1 : -1, 14);
          const stem = [[side < 0 ? -12 : 24, -52], [side < 0 ? -18 : 30, -42], ...roll];
          brush.fill(tube(stem, stem.map((_, i) => 19 - i * 0.75)), BONE, { to: OLD_BONE, axis: [...stem[0], ...c], shade: 0.3, size: 0.4 });
        }
        brush.fill(blob([[-28, 8], [-38, -26], [-28, -56], [4, -68], [34, -54], [34, -24], [30, 6], [4, 14]], 7), WATER.mid, { to: WATER.deep, axis: [8, -60, -20, 8] });
        brush.light(blob([[-18, -2], [-16, -32], [6, -42], [30, -34], [32, -10], [12, 7]], 7), DARK);
        // Kind eyes, closed in a smile. Nobody else has them.
        for (const x of [-1, 20]) { brush.halo(x, -16, 17, 0.6, '#8ff0d0'); brush.stroke(curve([[x - 7, -13], [x, -21], [x + 7, -13]], 5), '#8ff0d0', 5); brush.stroke(curve([[x - 6, -13.5], [x, -20], [x + 6, -13.5]], 5), '#ffffff', 2); }
        brush.fill(blob([[-28, -28], [-24, -56], [4, -72], [34, -60], [44, -38], [36, -28], [18, -34], [-4, -36]], 7), BONE, { to: OLD_BONE, axis: [6, -70, 0, -28], shade: 0.3, size: 0.7, inside: () => { brush.stroke(spiral([8, -53], 9, 1.4, 0.4, 1), EARTH.main, 3.4); brush.light(blob([[-30, -60], [-16, -76], [0, -74], [-8, -62], [-14, -50]], 7), EARTH.light); } });
        for (const x of [30, 38]) brush.light(disc(x, -41, 2.2), DARK);
      }, 1.02);
      sleeve(reach(turn(-20, -108), p.near, 36, 1), false);
      if (p.size > 1) drop(brush, p.ball, p.size, time);
    }, [p.flat, p.squash]);
  });
  if (move === 'fall') {
    // The drop bursts, the robe runs out, and a lily opens where it stood.
    const k = span(t, 0.3, 0.62);
    if (k > 0 && k < 1) for (let i = 0; i < (calm.on ? 7 : 14); i++) { const a = (i / 14) * TAU; const r = (4 + luck(i) * 6) * (1 - k); brush.light(disc(10 + Math.cos(a) * 88 * smooth(k), -270 + Math.sin(a) * 50 * smooth(k) + k * k * 190, r, r * 1.3), i % 3 ? '#62d4ff' : '#eafcff'); }
    brush.faint(1 - span(t, 0.92, 1), () => { lily(brush, [4, 0], 1.7 * smooth(span(t, 0.56, 0.76)), smooth(span(t, 0.62, 0.84))); });
  }
}

// ---------- The Ram Bearers ----------

const HIDE = { light: '#a8764a', main: '#7d5236', mid: '#5f3c2c', dark: '#432a26', deep: '#281a1e' };
const RAM = { x: 0, y: 0, pitch: 0, log: 0, roof: 0, break: 0 };
const ramming = (list) => list.map(([t, p, how]) => [t, { ...RAM, ...p }, how]);
const RAM_MOVES = {
  // They draw the log back, hold, and throw their whole weight behind it.
  attack: ramming([[0, {}], [0.34, { x: -26, log: -46, pitch: -0.05, y: 4 }], [STRIKE, { x: 30, log: 40, pitch: 0.035, y: -2 }, 'fast'], [0.56, { x: 18, log: 14, pitch: -0.045, y: -4 }], [0.72, { x: 8, log: 4 }], [1, {}]]),
  fall: ramming([[0, {}], [0.16, { x: -8, pitch: -0.06, y: -5 }], [0.34, { x: 10, pitch: 0.12, y: 16 }, 'fast'], [0.46, { x: 10, pitch: 0.08, y: 14 }], [0.64, { x: 14, pitch: 0.02, y: 54, log: 20, break: 0.3 }, 'fast'], [1, { x: 14, y: 60, log: 24, break: 1 }]]),
};

/** Seen from the side: a forehead like a hammer, and a horn that rolls around its cheek. */
function ramSkull(brush, heat, stone = 0) {
  const horn = (dx, dy, far, from = -1.3) => { const roll = spiral([-16 + dx, 2 + dy], 54, 1.3, from, -1, 16); brush.horn(roll, roll.map((_, i) => 34 - i * 1.8), { color: faded(far, mix('#f0dcb4', '#b4b3a6', stone)), dark: faded(far, mix('#a87c52', '#55565c', stone)), rings: 9 }); };
  horn(18, -24, true, -0.45);
  brush.fill(blob([[-34, 16], [-38, -24], [-14, -50], [22, -50], [48, -30], [60, 2], [66, 34], [56, 48], [36, 46], [18, 24], [-8, 26]], 7), mix(BONE, '#b4b3a6', stone), {
    to: mix(OLD_BONE, '#66676b', stone), axis: [10, -50, 10, 46], shade: 0.34,
    inside: () => {
      // A plate of stone where it hits.
      brush.light(blob([[16, -60], [40, -44], [60, -12], [80, 0], [80, -60]], 7), '#97968a');
      for (const p of [[[22, -44], [34, -28], [30, -16], [44, -4]], [[34, -28], [48, -24]]]) brush.crack(p, 6, FIRE.glow.map((color) => mix(color, DARK, stone)));
      brush.stroke([[36, 18], [48, 30], [46, 42]], '#a87c52', 2.4, 0.8);
    },
  });
  brush.light(blob([[58, 24], [63, 28], [60, 34], [55, 30]], 6), DARK);
  brush.light(blob([[10, -16], [28, -18], [34, -6], [22, 2], [10, -4]], 7), DARK);
  brush.halo(23, -8, 26, (0.5 + heat * 0.4) * (1 - stone), FIRE.halo);
  brush.light(poly([[13, -14], [33, -8], [22, -2]]), mix(FIRE.glow[1], DARK, stone));
  brush.fill(poly([[2, -20], [22, -28], [42, -10], [36, -6], [20, -18]]), mix(BONE, '#b4b3a6', stone), { shade: 0.2, size: 0.5 });
  horn(0, 0, false);
  // Fire has found its way into the horn.
  if (stone < 1) brush.faint(1 - stone, () => { for (const a of [-2, -2.9, -3.7]) { const at = (r, o) => [-16 + Math.cos(a + o) * r, 2 + Math.sin(a + o) * r]; brush.crack([at(58, 0), at(50, 0.1), at(46, -0.04), at(37, 0.06)], 4.6, FIRE.glow); } });
}

/** Stones and sparks that fly off where something heavy hits. */
export function splinters(brush, k, [x, y]) {
  if (k <= 0 || k >= 1) return;
  for (let i = 0; i < (calm.on ? 5 : 12); i++) { const a = -1.9 + (i / 11) * 3.6; const d = 24 + smooth(k) * (60 + luck(i) * 50); const r = (7 + luck(i) * 7) * (1 - k * 0.6); brush.at([x + Math.cos(a) * d * 0.7, y + Math.sin(a) * d + k * k * 50], a + k * 4, () => { brush.fill(poly([[-r, -r * 0.5], [r * 0.3, -r], [r, r * 0.2], [-r * 0.3, r]]), i % 3 ? '#97968a' : FIRE.glow[2], { size: 0.3 }); }); }
}

function ramBearers(brush, move, t, time, tribe) {
  let p = { ...RAM, y: Math.sin(time * Math.PI) * 1.5 };
  const marching = move === 'walk' || move === 'push';
  // All feet on one side move together, and with every step the whole roof drops and rises.
  if (marching) { const beat = Math.abs(Math.sin(t * TAU)); p = { ...RAM, y: 3 - beat * 8, pitch: (move === 'push' ? 0.05 : 0) + Math.sin(t * TAU * 2) * 0.012, log: Math.sin(t * TAU * 2) * 5 + (move === 'push' ? 12 : 0), roof: beat }; }
  if (RAM_MOVES[move]) p = keyed(RAM_MOVES[move], t);
  const gone = move === 'fall' ? span(t, 0.74, 1) : 0;
  const rock = (x, y) => [p.x + x * Math.cos(p.pitch) - y * Math.sin(p.pitch), p.y + x * Math.sin(p.pitch) + y * Math.cos(p.pitch)];
  const legs = (far) => {
    [-88, -24, 40].forEach((x, i) => {
      const k = (t + (far ? 0.5 : 0) + i * 0.035) % 1;
      const wide = move === 'push' ? 25 : 30;
      const foot = marching ? (k < 0.5 ? [lerp(wide, -wide, k * 2), 0] : [lerp(-wide, wide, smooth(k * 2 - 1)), -19 * Math.sin((k * 2 - 1) * Math.PI)]) : [move === 'attack' ? p.x * -0.4 : (i - 1) * 3, 0];
      const hip = [x + p.x + (far ? 16 : 0), -52 + p.y * 0.6];
      const spread = move === 'fall' ? (i - 1) * 26 * span(t, 0.3, 0.6) : 0;
      const limb = reach(hip, [x + (far ? 18 : 0) + foot[0] + p.x * 0.4 + spread, foot[1] - 7], 27, -1);
      brush.fill(tube([limb.from, limb.joint, limb.end], [27, 21, 17]), faded(far, EARTH.dark), { size: 0.6 });
      const [a, b] = limb.end;
      brush.fill(blob([[a - 11, b + 7], [a - 12, b - 7], [a + 4, b - 9], [a + 20, b - 1], [a + 20, b + 7]]), faded(far, '#9a6240'), { size: 0.5 });
      brush.fill(tube([between(limb.joint, limb.end, 0.4), between(limb.joint, limb.end, 0.7)], [21, 20]), faded(far, i === 1 ? FIRE.main : EARTH.main), { size: 0.4 });
    });
  };
  if (move === 'push') landing(brush, t, 100);
  if (move === 'attack') landing(brush, span(t, STRIKE, 0.95), 130);
  brush.faint(1 - gone, () => {
    legs(true);
    // It is dark under the roof. Only their eyes show.
    brush.fill(blob([rock(-132, -56), rock(-128, -110), rock(0, -132), rock(104, -112), rock(104, -52), rock(40, -42), rock(-60, -42)], 8), '#1a1220', { size: 0.5 });
    const beam = (x, y) => rock(x + p.log, y);
    brush.fill(tube([beam(-176, -88), beam(-40, -86), beam(122, -84)], [32, 35, 38]), WOOD, {
      to: '#5a3526', axis: [...beam(0, -104), ...beam(0, -66)],
      inside: () => { for (let i = 0; i < 8; i++) { const [x, y] = beam(-168 + i * 38, -94 + (i % 3) * 8); brush.stroke([[x, y], [x + 30, y + 1]], '#4a2d28', 2.4, 0.6); } },
    });
    brush.light(disc(...beam(-177, -88), 9, 15), '#d9a868');
    brush.stroke(curve([beam(-180, -96), beam(-174, -88), beam(-179, -80)], 3), WOOD, 2.4);
    for (const x of [-142, 92]) brush.fill(tube([beam(x, -106), beam(x, -66)], [11, 11]), FIRE.main, { to: FIRE.dark, axis: [...beam(x, -106), ...beam(x, -66)], size: 0.4 });
    legs(false);
    [-94, -30, 34].forEach((x, i) => {
      const [a, b] = rock(x, -66 + (marching ? Math.sin(t * TAU * 2 + i) * 2 : 0));
      // Round hoods under the beam, and arms that hold it.
      brush.fill(blob([[a - 24, b + 24], [a - 26, b - 4], [a - 12, b - 24], [a + 12, b - 25], [a + 25, b - 6], [a + 24, b + 24]], 7), EARTH.main, { to: EARTH.deep, axis: [a, b - 24, a, b + 24], size: 0.6 });
      brush.light(blob([[a - 10, b + 9], [a - 9, b - 10], [a + 6, b - 15], [a + 22, b - 8], [a + 20, b + 10], [a + 6, b + 15]], 7), DARK);
      const shut = !marching && move === 'idle' && (time * 0.5 + i * 0.31) % 1 > 0.94;
      if (!shut) brush.eyes([[a + 2, b - 1, 7], [a + 15, b - 1, -6]], move === 'attack' || move === 'push' ? 8 : 6.4, 1, FIRE.glow, FIRE.halo);
    });
    pennant(brush, rock(-120, -172), 0.05, 66, tribe, time);
    brush.fill(tube([rock(-112, -130), rock(-119, -184)], [8, 6]), WOOD, { size: 0.3 });
    // The roof: heavy hides over ribs, one over the other like the plates of a beetle.
    const plates = [[-112, 0.3], [-62, 0.16], [-10, 0], [42, -0.12], [90, -0.3]];
    plates.forEach(([x, lean], i) => {
      const out = p.break;
      const at = rock(x + (i - 2) * 26 * out, -126 + Math.abs(i - 1.8) * 9 - p.roof * (i % 2 ? 3 : 1) - bump(out, 0, 1) * 50 + out * 34);
      brush.at(at, p.pitch - lean * 1.2 + out * (i - 2) * 0.35, () => {
        brush.fill(blob([[-38, -18], [-20, -35], [18, -36], [38, -18], [41, 22], [30, 46], [14, 38], [-2, 50], [-18, 38], [-34, 46], [-41, 20]], 7), i % 2 ? HIDE.main : HIDE.light, {
          to: HIDE.dark, axis: [6, -36, -6, 48],
          inside: () => {
            brush.light(blob([[-46, -44], [46, -44], [44, -14], [20, -20], [8, -8], [-8, -20], [-22, -10], [-44, -16]], 7), i % 2 ? EARTH.main : EARTH.light);
            for (const y of [6, 17, 28]) brush.stroke([[-7, y - 3], [7, y + 3]], HIDE.deep, 3, 0.8);
            brush.stroke([[0, 0], [0, 33]], HIDE.deep, 2.4, 0.7);
            if (i % 2 === 0) { brush.crack([[-24, 6], [-16, 16], [-25, 27]], 5, FIRE.glow); brush.crack([[24, 6], [16, 16], [25, 27]], 5, FIRE.glow); }
          },
        });
        // A claw of bone stands on every plate.
        brush.horn([[-5, -32], [-9, -50], [-22, -64]], [16, 11, 2], { rings: 0 });
      });
    });
    for (const [x, y, r] of [[-38, -158, 10], [66, -148, 9]]) if (p.break === 0) boulder(brush, rock(x, y - p.roof * 2), r, { moss: true });
    // The head of the ram falls off last, and rolls a little.
    const roll = move === 'fall' ? smooth(span(t, 0.5, 0.86)) : 0;
    const face = beam(166, -84);
    brush.at([face[0] + roll * 34, lerp(face[1], -44, roll)], p.pitch + roll * 1.1, () => { ramSkull(brush, move === 'attack' ? bump(t, 0.1, 0.6) : 0); }, 1.02);
  });
  if (move === 'attack') splinters(brush, span(t, STRIKE, 0.72), [276, -84]);
  if (move === 'fall') { landing(brush, span(t, 0.3, 0.6), 130); landing(brush, span(t, 0.56, 0.95), 170); embers(brush, span(t, 0.56, 1), 12, [0, -40], 260, 120); }
}

// ---------- The first drafts, to compare ----------

export const DRAFTS = [
  { id: 'healer1', name: 'Healer, first draft', draw: healer, stride: 150, seconds: { idle: 2, attack: 2 }, room: [170, 350, 190, 50], ring: 1.1 },
  { id: 'ram1', name: 'Ram Bearers, first draft', draw: ramBearers, stride: 120, seconds: { idle: 2, attack: 1.9 }, room: [290, 250, 400, 100], ring: 2.3 },
];
export { hound, spiral, ramSkull, TRIBE as TRIBE_CLOTH };
