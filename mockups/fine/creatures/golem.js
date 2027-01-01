// The Magma Golem in three steps: burning fists, a skin of black rock, and the golem itself.
import { reach } from '../../../src/render/drawings/draw.ts';
import { TRIBES } from '../../../src/render/drawings/drawFigure.ts';
import { between, blob, BONE, CLOTHS, disc, mix, OLD_BONE, poly, TAU, tube } from '../../../src/render/drawings/fine/brush.ts';
import { champion, championHead, footOf, HIDE } from './champion.js';
import { bump, calm, embers, keyed, landing, lerp, luck, pennant, smooth, span } from './parts.js';
import { STRIKE } from './riders.js';

const { fire: FIRE } = CLOTHS;
/** Black rock. A little violet, like the champion's hide. */
export const ROCK = { light: '#85778a', main: '#4f4456', mid: '#3a3142', dark: '#272030', deep: '#17121f' };
const night = (far, color) => (far ? mix(color, '#120c1c', 0.42) : color);

/** A plate of rock with hard edges. `light` runs from 0, in the shade, to 1. */
function slab(brush, points, light = 0.5, { crack = null, far = false, size = 0.8 } = {}) {
  const [xs, ys] = [points.map(([x]) => x), points.map(([, y]) => y)];
  const [left, top, right, low] = [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
  const color = light > 0.5 ? mix(ROCK.main, ROCK.light, (light - 0.5) * 1.3) : mix(ROCK.dark, ROCK.main, light * 2);
  brush.fill(poly(points), night(far, color), {
    to: night(far, ROCK.deep), axis: [left + (right - left) * 0.3, top, left + (right - left) * 0.6, low + (low - top) * 0.25], shade: 0.5, size,
    inside: () => {
      // One side catches the light.
      const [a, b, c] = [points[0], points[1], points[2]];
      const mid = [(left + right) / 2, (top + low) / 2];
      brush.light(poly([a, b, c, between(c, mid, 0.45), between(b, mid, 0.5), between(a, mid, 0.3)]), night(far, mix(color, '#d8c8d8', 0.2)));
      if (crack) brush.crack(crack, 5, FIRE.glow);
    },
  });
}
/** A long stone between two points, with cut corners. */
function segment(brush, a, b, wa, wb, light, how) {
  const long = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
  const [ux, uy] = [(b[0] - a[0]) / long, (b[1] - a[1]) / long];
  const at = (k, s) => [a[0] + ux * long * k + uy * s, a[1] + uy * long * k - ux * s];
  slab(brush, [at(0.1, -wa * 0.5), at(-0.02, -wa * 0.18), at(0, wa * 0.3), at(0.16, wa * 0.54), at(0.84, wb * 0.52), at(1, wb * 0.2), at(0.97, -wb * 0.34), at(0.8, -wb * 0.54)], light, how);
}
function fist(brush, [x, y], turn, size, { time, far = false, lit = 1, open = false }) {
  brush.faint(lit, () => { brush.fire(x - 4, y + 14 * size, 62 * size, 82 * size, time + (far ? 0.4 : 0), -14 * size, { sparks: calm.on ? 0 : 3, light: far ? 0.2 : 0.45 }); });
  brush.at([x, y], turn, () => {
    brush.light(disc(2, 0, 24, 22), FIRE.glow[2]);
    slab(brush, [[-25, 12], [-27, -12], [-12, -25], [8, -24], [6, -4], [-4, 20], [-16, 23]], 0.6, { far, size: 0.7 });
    // Four knuckles, with light between them.
    [[16, -19], [23, -6], [22, 7], [14, 19]].forEach(([a, b], i) => { const r = 9.6 - Math.abs(i - 1.5) * 0.8; slab(brush, [[a - r, b + r * 0.4], [a - r * 0.8, b - r * 0.8], [a + r * 0.3, b - r], [a + r, b - r * 0.2], [a + r * 0.8, b + r * 0.8], [a - r * 0.3, b + r]], open ? 0.4 : 0.8 - i * 0.1, { far, size: 0.35 }); });
    if (!far) brush.crack([[-20, 4], [-10, -6], [-4, 4], [4, -6]], 4.6, FIRE.glow);
  }, size);
}
/** Flames that stand on the ground, for a path that burns. `high` from 0 to 1. */
export function burning(brush, x, high, time, seed = 0) {
  if (high <= 0.02) return;
  const size = high * (0.7 + luck(seed) * 0.5);
  brush.light(disc(x, 0, 34 * size, 8 * size), '#5a2418');
  brush.light(disc(x, 0, 24 * size, 5 * size), FIRE.glow[2]);
  brush.fire(x, 3, 42 * size, 62 * size, time + luck(seed + 3), -6, { sparks: 0, light: 0.3 });
}
/** Rocks that fly out of one point and land. */
function rubble(brush, k, count, [x, y], wide, high, size = 1) {
  if (k <= 0 || k >= 1) return;
  const many = calm.on ? Math.ceil(count / 2) : count;
  for (let i = 0; i < many; i++) {
    const s = (i / (many - 1)) * 2 - 1;
    const r = (8 + luck(i) * 13) * size * (1 - span(k, 0.75, 1));
    const px = x + s * wide * (0.4 + luck(i + 2) * 0.6) * (1 - (1 - k) ** 2);
    const py = Math.min(-r * 0.4, y - Math.sin(Math.min(1, k * 1.15) * Math.PI) * high * (0.4 + luck(i + 5) * 0.7) + k * k * -y);
    brush.at([px, py], k * 6 * s, () => { slab(brush, [[-r, r * 0.3], [-r * 0.8, -r * 0.7], [r * 0.1, -r], [r, -r * 0.2], [r * 0.5, r * 0.8], [-r * 0.4, r * 0.9]], 0.4 + luck(i) * 0.5, { size: 0.4, crack: i % 2 ? [[-r, 0], [0, r * 0.2], [r, -r * 0.3]] : null }); });
  }
}

/** Its mane has burnt, and hardens. */
const CHARRED = { [HIDE.dark]: ROCK.deep, [HIDE.deep]: '#0f0b15', [HIDE.main]: ROCK.mid, [HIDE.light]: '#8a3324' };

// ---------- Steps 1 and 2: still the champion ----------

const READY = { hip: [0, -78], lean: 0.18, head: 0, near: [-38, -72], far: [66, -84], nearFoot: [-36, 0], farFoot: [36, 0], gape: 0, drag: [0, 0], out: 0 };
const list = (base, poses) => poses.map(([t, p, how]) => [t, { ...base, ...p }, how]);
/** It falls to its knees, holds on to the ground, and its fire leaves it. */
const KNEEL = (base) => list(base, [
  [0, { gape: 0.1 }],
  [0.18, { hip: [-14, -84], lean: -0.34, head: -0.3, near: [-60, -116], far: [40, -128], gape: 1 }],
  [0.42, { hip: [-6, -46], lean: 0.5, head: 0.2, near: [34, -24], far: [72, -22], nearFoot: [-58, 0], farFoot: [24, 0], gape: 0.3 }, 'fast'],
  [0.62, { hip: [-8, -38], lean: 0.74, head: 0.42, near: [38, -18], far: [74, -18], nearFoot: [-62, 0], farFoot: [20, 0], gape: 0.05, out: 0.6 }],
  [1, { hip: [-8, -36], lean: 0.8, head: 0.46, near: [38, -18], far: [74, -18], nearFoot: [-62, 0], farFoot: [20, 0], out: 1 }],
]);
/** A wide hook that leaves a bow of fire. */
const FISTS = {
  attack: list(READY, [
    [0, {}],
    [0.3, { hip: [-16, -74], lean: -0.2, head: 0.1, near: [-86, -132], far: [58, -128], nearFoot: [-46, 0], farFoot: [26, 0], gape: 0.4, drag: [10, 0] }],
    [STRIKE, { hip: [26, -70], lean: 0.5, head: -0.16, near: [110, -116], far: [8, -84], nearFoot: [-52, 0], farFoot: [62, 0], gape: 1, drag: [-34, -8] }, 'fast'],
    [0.6, { hip: [26, -70], lean: 0.46, head: -0.1, near: [100, -88], far: [-2, -92], nearFoot: [-52, 0], farFoot: [62, 0], gape: 0.7, drag: [-14, 0] }],
    [1, {}],
  ]),
  fall: KNEEL(READY),
};
const HEAVY = { ...READY, hip: [0, -72], lean: 0.2, near: [-44, -60], far: [70, -70], nearFoot: [-44, 0], farFoot: [42, 0] };
const ARMOR = {
  // Both fists come down at once.
  attack: list(HEAVY, [
    [0, {}],
    [0.34, { hip: [-14, -80], lean: -0.34, head: -0.06, near: [-30, -196], far: [30, -204], gape: 0.6 }],
    [STRIKE, { hip: [22, -56], lean: 0.66, head: -0.24, near: [88, -28], far: [112, -30], nearFoot: [-54, 0], farFoot: [56, 0], gape: 1, drag: [-20, -16] }, 'fast'],
    [0.66, { hip: [20, -54], lean: 0.66, head: -0.2, near: [86, -24], far: [110, -26], nearFoot: [-54, 0], farFoot: [56, 0], gape: 0.5 }],
    [1, {}],
  ]),
  // Lowers its shoulder, and lets the blow break on its rock.
  guard: list(HEAVY, [
    [0, {}],
    [0.3, { hip: [-4, -62], lean: 0.36, head: 0.3, near: [44, -126], far: [60, -146], nearFoot: [-50, 0], farFoot: [44, 0] }],
    [0.46, { hip: [-4, -62], lean: 0.36, head: 0.3, near: [44, -126], far: [60, -146], nearFoot: [-50, 0], farFoot: [44, 0] }],
    [0.52, { hip: [-14, -60], lean: 0.3, head: 0.34, near: [34, -126], far: [50, -146], nearFoot: [-54, 0], farFoot: [40, 0] }, 'fast'],
    [0.72, { hip: [0, -72], lean: -0.1, head: -0.24, near: [-50, -104], far: [74, -116], gape: 1 }],
    [1, {}],
  ]),
  fall: KNEEL(HEAVY),
};
const marching = (base, t, wide, lift) => {
  const beat = Math.sin(t * TAU);
  return { ...base, hip: [2, base.hip[1] - Math.abs(beat) * 5], lean: base.lean + 0.07, near: [base.near[0] + Math.cos(t * TAU) * -20, base.near[1] - 4], far: [base.far[0] + Math.cos(t * TAU) * 16, base.far[1] - 6], nearFoot: footOf(t, wide, lift), farFoot: footOf(t + 0.5, wide, lift), drag: [-13, 0], head: Math.sin(t * TAU * 2) * 0.05 };
};
/** A bow of fire along the way of its fist. */
function bow(brush, k) {
  if (k <= 0 || k >= 1) return;
  const arc = Array.from({ length: 11 }, (_, i) => { const a = lerp(-2.9, 0, smooth(k * 1.5) * (i / 10)); return [30 + Math.cos(a) * 92, -124 + Math.sin(a) * 62 * (a > -1.5 ? 0.9 : 1)]; });
  for (const [w, color] of [[34, FIRE.glow[2]], [21, FIRE.glow[1]], [8, '#fff6c8']]) brush.light(tube(arc, arc.map((_, i) => Math.max(0.5, w * Math.sin(k * Math.PI) * (i / 10)))), color);
}
const handTurn = ({ joint, end }) => Math.atan2(end[1] - joint[1], end[0] - joint[0]);

function bearer(brush, move, t, time, tribe, armored) {
  const base = armored ? HEAVY : READY;
  const breath = Math.sin(time * Math.PI);
  let p = { ...base, hip: [0, base.hip[1] + breath * 1.6], near: [base.near[0], base.near[1] + breath * 2.5], far: [base.far[0], base.far[1] - breath * 2] };
  if (move === 'walk') p = marching(base, t, armored ? 30 : 36, armored ? 16 : 24);
  const moves = armored ? ARMOR : FISTS;
  if (moves[move]) p = keyed(moves[move], t);
  const gone = move === 'fall' ? span(t, 0.8, 1) : 0;
  const lit = 1 - p.out * 0.95;
  if (move === 'attack' && armored) landing(brush, span(t, STRIKE, 0.9), 130);
  const size = armored ? 1.24 : 1.14;
  brush.faint(1 - gone, () => {
    champion(brush, p, {
      time, tribe, moving: move === 'walk', ...(armored ? { mane: CHARRED } : {}),
      behind: (on) => { pennant(brush, on(-20, -48), p.lean + 0.15, 62, tribe, time); },
      hand: (limb, far) => { const a = handTurn(limb); fist(brush, [limb.end[0] + Math.cos(a) * 9, limb.end[1] + Math.sin(a) * 9], a, size, { time, far, lit }); },
      ...(armored ? {
        // Its cloak has burnt away, and pillars of rock grow out of its back.
        cape: (sway) => {
          for (const [x, name] of [[-27, 'fire'], [-14, 'air'], [0, 'earth'], [13, 'water']]) { const c = CLOTHS[name]; const end = [x - 32 + sway(x) + p.drag[0], 6 + (x % 2) * 9]; brush.fill(tube([[x * 0.6, -54], [x - 20 + p.drag[0] * 0.5, -22], end], [16, 21, 10]), c.main, { to: '#2a1620', axis: [x * 0.6, -50, ...end], size: 0.6 }); if (lit > 0.3) brush.light(disc(...end, 5.4, 4), FIRE.glow[1]); }
          for (const [x, y, w, h, lean] of [[-30, -22, 32, 62, -58], [-26, -44, 36, 92, -64], [-12, -58, 36, 112, -42]]) { const [tx, ty] = [x + lean, y - h]; slab(brush, [[x - w * 0.5, y], [tx - w * 0.36, ty + 8], [tx, ty], [tx + w * 0.4, ty + 12], [x + w * 0.5, y + 6]], 0.5, { crack: lit > 0.3 ? [[x + lean * 0.8, y - h * 0.74], [x + lean * 0.5 - 4, y - h * 0.5], [x + lean * 0.3 + 4, y - h * 0.25]] : null }); }
        },
        sleeve: ({ from, joint, end }, far) => { brush.light(tube([from, joint, end], [22, 18, 20]), night(far, FIRE.glow[2])); segment(brush, from, joint, 31, 26, 0.6, { far, size: 0.6 }); segment(brush, between(joint, end, 0.04), end, 30, 36, 0.75, { far, size: 0.6 }); },
        shin: ({ joint, end }, far) => { segment(brush, between(joint, end, -0.16), between(joint, end, 0.92), 30, 34, 0.6, { far, size: 0.6 }); const [x, y] = end; slab(brush, [[x - 15, y + 6], [x - 12, y - 9], [x + 6, y - 12], [x + 19, y - 1], [x + 21, y + 6]], 0.5, { far, size: 0.5 }); },
        chest: () => {
          brush.light(blob([[-26, -52], [24, -54], [26, -18], [2, -6], [-22, -16]], 7), FIRE.glow[2]);
          brush.halo(2, -34, 42, 0.5 * lit, FIRE.halo);
          for (const [points, light] of [[[[-30, -28], [-32, -54], [-14, -60], [-3, -42], [-12, -26]], 0.5], [[[2, -42], [10, -60], [32, -56], [31, -32], [13, -26]], 0.75], [[[-22, -22], [-8, -24], [0, -33], [10, -22], [24, -25], [18, -8], [0, -3], [-16, -8]], 0.45]]) slab(brush, points, light, { size: 0.6 });
        },
        shoulder: () => { slab(brush, [[-40, 18], [-46, -12], [-20, -35], [14, -32], [31, -9], [24, 16], [-4, 9]], 0.85, { crack: lit > 0.3 ? [[-24, -4], [-10, -14], [-2, -5], [10, -13], [18, -4]] : null }); slab(brush, [[-32, -22], [-42, -56], [-12, -32]], 0.7, { size: 0.4 }); slab(brush, [[-6, -31], [0, -60], [15, -28]], 0.8, { size: 0.4 }); },
        crown: () => { slab(brush, [[-14, -62], [2, -80], [26, -78], [46, -58], [66, -42], [58, -38], [40, -50], [20, -62], [2, -58]], 0.7, { size: 0.5, crack: lit > 0.3 ? [[0, -68], [14, -70], [24, -66], [40, -58]] : null }); },
      } : {}),
    });
  });
  if (move === 'attack' && !armored) bow(brush, span(t, 0.36, 0.68));
  if (move === 'attack' && armored) { const k = span(t, STRIKE, 0.82); for (const [i, x] of [136, 166, 196].entries()) burning(brush, x, bump(k, 0.06 + i * 0.12, 0.8 + i * 0.1) * 0.9, time, i); rubble(brush, k, 7, [104, -10], 90, 80, 0.7); }
  if (move === 'guard') {
    const k = span(t, 0.46, 0.7);
    if (k > 0 && k < 1) for (let i = 0; i < (calm.on ? 4 : 9); i++) { const a = -1.5 + i * 0.34; const d = 20 + smooth(k) * 74; brush.stroke([[76 + Math.cos(a) * d * 0.6, -138 + Math.sin(a) * d * 0.6], [76 + Math.cos(a) * d, -138 + Math.sin(a) * d]], i % 2 ? FIRE.glow[1] : '#fff6d8', 5 * (1 - k)); }
    rubble(brush, k, 5, [70, -136], 70, 40, 0.5);
  }
  if (move === 'fall') { landing(brush, span(t, 0.38, 0.74), 90); embers(brush, span(t, 0.44, 1), 20, [10, -60], 190, 240); }
}

// ---------- Step 3: the golem ----------

const STAND = { at: [-44, -84], pitch: -0.04, head: [72, -206], turn: 0.1, near: [34, 0], far: [136, 0], nearFoot: [-92, 0], farFoot: [-22, 0], gape: 0, heat: 0 };
const GOLEM = {
  attack: list(STAND, [
    [0, {}],
    [0.34, { at: [-40, -112], pitch: -0.5, head: [-2, -262], turn: -0.2, near: [-26, -330], far: [66, -344], gape: 0.7, heat: 0.6 }],
    [0.39, { at: [-38, -114], pitch: -0.54, head: [-6, -266], turn: -0.22, near: [-32, -334], far: [60, -348], gape: 0.9, heat: 0.9 }],
    [STRIKE, { at: [2, -84], pitch: 0.34, head: [124, -152], turn: 0.3, near: [136, 0], far: [184, 0], nearFoot: [-76, 0], farFoot: [-8, 0], gape: 1, heat: 1 }, 'fast'],
    [0.68, { at: [0, -84], pitch: 0.32, head: [120, -156], turn: 0.24, near: [134, 0], far: [182, 0], nearFoot: [-76, 0], farFoot: [-8, 0], gape: 0.6, heat: 0.4 }],
    [1, {}],
  ]),
  fall: list(STAND, [
    [0, {}],
    [0.14, { at: [-44, -108], pitch: -0.3, head: [22, -256], turn: -0.36, near: [10, -110], far: [140, -130], gape: 1, heat: 0.6 }],
    [0.32, { at: [-26, -70], pitch: 0.16, head: [80, -158], turn: 0.3, near: [50, 0], far: [136, 0], nearFoot: [-92, 0], farFoot: [-34, 0], gape: 0.4, heat: 1 }, 'fast'],
    [0.44, { at: [-26, -66], pitch: 0.18, head: [80, -150], turn: 0.34, near: [50, 0], far: [136, 0], nearFoot: [-92, 0], farFoot: [-34, 0], gape: 0.7, heat: 1.6 }],
  ]),
};
const MANE = { [HIDE.dark]: '#a3281f', [HIDE.deep]: '#5c1a26', [HIDE.main]: '#f0602a', [HIDE.light]: '#ffb436' };

function giant(brush, p, time, tribe, moving) {
  const on = (x, y) => [p.at[0] + x * Math.cos(p.pitch) - y * Math.sin(p.pitch), p.at[1] + x * Math.sin(p.pitch) + y * Math.cos(p.pitch)];
  const all = (points) => points.map(([x, y]) => on(x, y));
  const sway = (k) => Math.sin(time * TAU * (moving ? 1 : 0.5) + k) * 4;
  const hot = 0.5 + p.heat * 0.3;
  const arm = (x, y, to, far) => {
    const limb = reach(on(x, y), [to[0], to[1] - 36], 94, far ? 1 : 1);
    brush.light(tube([limb.from, limb.joint, limb.end], [54, 42, 44]), night(far, FIRE.glow[2]));
    segment(brush, limb.from, between(limb.from, limb.joint, 0.93), 80, 58, far ? 0.4 : 0.6, { far });
    const [a, b] = [between(limb.joint, limb.end, 0.02), between(limb.joint, limb.end, 0.9)];
    segment(brush, a, b, 62, 88, far ? 0.5 : 0.8, { far, crack: far ? null : [between(a, b, 0.18), [between(a, b, 0.36)[0] + 11, between(a, b, 0.36)[1]], [between(a, b, 0.5)[0] - 9, between(a, b, 0.5)[1]], between(a, b, 0.78)] });
    const turn = Math.atan2(limb.end[1] - limb.joint[1], limb.end[0] - limb.joint[0]);
    fist(brush, limb.end, turn, 1.75, { time, far, lit: 0.75 });
  };
  const leg = (x, to, far) => {
    const limb = reach(on(x, -2), [to[0], to[1] - 14], 50, -1);
    brush.light(tube([limb.from, limb.joint, limb.end], [46, 36, 34]), night(far, FIRE.glow[2]));
    segment(brush, limb.from, limb.joint, 62, 50, 0.45, { far });
    segment(brush, limb.joint, limb.end, 50, 52, 0.6, { far });
    const [a, b] = limb.end;
    slab(brush, [[a - 30, b + 14], [a - 27, b - 7], [a + 4, b - 16], [a + 33, b - 2], [a + 37, b + 14]], 0.55, { far });
  };
  arm(92, -134, p.far, true);
  slab(brush, all([[62, -128], [58, -166], [86, -190], [122, -178], [132, -140], [112, -112]]), 0.5, { far: true });
  leg(4, p.farFoot, true);
  // Pillars on its back, like a mountain that smokes.
  for (const [x, y, w, h, lean] of [[-70, -66, 46, 76, -54], [-56, -112, 52, 108, -52], [-24, -148, 54, 112, -30]]) {
    const [tx, ty] = [x + lean, y - h];
    slab(brush, all([[x - w * 0.5, y], [tx - w * 0.36, ty + 12], [tx - 2, ty], [tx + w * 0.4, ty + 16], [x + w * 0.5, y + 8]]), 0.55, { crack: all([[x + lean * 0.86, y - h * 0.84], [x + lean * 0.6 - 7, y - h * 0.6], [x + lean * 0.4 + 6, y - h * 0.4], [x, y - h * 0.1]]) });
    brush.light(disc(...on(tx, ty + 9), 12, 5), FIRE.glow[1]);
    if (!calm.on) brush.fire(...on(tx, ty + 12), 24, 42 + p.heat * 20, time + luck(x + 99), -12, { sparks: 1, light: 0.2 });
  }
  // Inside it is nothing but lava. Plates of rock swim on top.
  brush.light(blob(all([[-64, 12], [-76, -58], [-48, -132], [22, -166], [92, -142], [108, -80], [70, -12], [4, 28]]), 7), FIRE.glow[2], FIRE.glow[1], [...on(-60, 0), ...on(70, -110)]);
  brush.halo(...on(24, -76), 130, hot * 0.55, FIRE.halo);
  const gap = 1 - p.heat * 0.05;
  const plate = (points, light, crack) => { const [mx, my] = [points.reduce((s, [x]) => s + x, 0) / points.length, points.reduce((s, [, y]) => s + y, 0) / points.length]; slab(brush, all(points.map(([x, y]) => [mx + (x - mx) * gap, my + (y - my) * gap])), light, { crack: crack ? all(crack) : null }); };
  leg(-46, p.nearFoot, false);
  plate([[-76, -2], [-88, -58], [-54, -76], [-25, -38], [-30, 8], [-52, 20]], 0.45);
  plate([[-88, -66], [-66, -130], [-20, -142], [-18, -88], [-50, -82]], 0.6, [[-74, -84], [-58, -100], [-48, -94], [-34, -112]]);
  plate([[-58, -138], [-12, -178], [56, -180], [84, -146], [26, -122], [-10, -148]], 0.8);
  plate([[-20, 16], [-16, -32], [30, -42], [64, -16], [34, 22], [6, 34]], 0.35);
  plate([[-10, -84], [-10, -136], [26, -114], [50, -100], [44, -50], [2, -40]], 0.55);
  plate([[56, -100], [66, -128], [96, -136], [112, -94], [92, -38], [52, -48]], 0.6);
  // The light of its tribe is its heart.
  const heart = on(53, -74);
  brush.halo(...heart, 40, 0.8, TRIBES[tribe][1]);
  brush.light(disc(...heart, 12), TRIBES[tribe][2]);
  brush.light(disc(...heart, 8), TRIBES[tribe][1]);
  brush.light(disc(...heart, 3.6), '#ffffff');
  pennant(brush, on(-30, -128), p.pitch + 0.25, 92, tribe, time);
  // A neck of glowing rock, and the head of the champion.
  brush.light(tube([on(60, -142), [p.head[0] - 8, p.head[1] - 6]], [70, 60]), FIRE.glow[2]);
  brush.at(p.head, p.turn, () => { championHead(brush, { gape: p.gape, tribe, sway, mane: MANE }); slab(brush, [[-14, -62], [2, -82], [26, -80], [46, -60], [68, -42], [58, -37], [40, -50], [20, -62], [2, -57]], 0.75, { size: 0.5, crack: [[0, -69], [14, -72], [24, -67], [42, -57]] }); }, 1.36);
  arm(-6, -134, p.near, false);
  slab(brush, all([[-62, -108], [-70, -150], [-38, -190], [12, -190], [38, -154], [32, -108], [-12, -120]]), 0.95, { crack: all([[-54, -142], [-32, -158], [-18, -144], [4, -160], [26, -144]]) });
}

/** Where the three small golems come down, seen from the large one. */
export const PIECES = [-130, -4, 124];
const SMALL = 1.25;

/** Each of them carries a piece of the champion: one antler, the jaw, or the other antler. */
export function smallGolem(brush, which, move, t, time, tribe) {
  const beat = Math.sin(t * TAU * 2);
  let p = { at: [0, -50 + Math.sin(time * Math.PI + which) * 1.5], pitch: 0, near: [-22, -14], far: [46, -20], nearFoot: [-20, 0], farFoot: [20, 0], lit: 1, flat: 1 };
  if (move === 'walk') p = { ...p, at: [0, -52 - Math.abs(beat) * 5], pitch: Math.sin(t * TAU) * 0.13, near: [-16 - Math.cos(t * TAU) * 16, -22], far: [44 + Math.cos(t * TAU) * 16, -24], nearFoot: footOf(t, 22, 13), farFoot: footOf(t + 0.5, 22, 13) };
  if (move === 'attack') p = keyed(list(p, [[0, {}], [0.32, { at: [-14, -54], pitch: -0.36, near: [-50, -76], far: [20, -88] }], [STRIKE, { at: [26, -50], pitch: 0.36, near: [70, -46], far: [78, -30] }, 'fast'], [0.62, { at: [22, -48], pitch: 0.28, near: [64, -36], far: [72, -28] }], [1, {}]]), t);
  if (move === 'fall') p = keyed(list(p, [[0, {}], [0.3, { at: [-4, -66], pitch: -0.3, near: [-40, -80], far: [44, -84] }], [0.6, { at: [0, -28], pitch: 0.1, lit: 0.3, near: [-40, -12], far: [46, -12] }, 'fast'], [1, { at: [0, -26], pitch: 0.12, lit: 0, near: [-42, -12], far: [48, -12] }]]), t);
  const on = (x, y) => [p.at[0] + x * Math.cos(p.pitch) - y * Math.sin(p.pitch), p.at[1] + x * Math.sin(p.pitch) + y * Math.cos(p.pitch)];
  const all = (points) => points.map(([x, y]) => on(x, y));
  const limb = (from, [x, y], r, far) => { brush.light(tube([from, [x, y]], [15, 13]), night(far, FIRE.glow[2])); slab(brush, [[x - r, y + r * 0.6], [x - r, y - r * 0.5], [x - r * 0.2, y - r], [x + r * 0.9, y - r * 0.5], [x + r, y + r * 0.6], [x, y + r * 0.9]], far ? 0.4 : 0.75, { far, size: 0.5 }); };
  brush.faint(move === 'fall' ? 1 - span(t, 0.8, 1) : 1, () => {
    limb(on(30, -10), p.far, 17, true);
    limb(on(16, 24), [p.farFoot[0], p.farFoot[1] - 10], 15, true);
    brush.light(disc(...p.at, 43, 41), FIRE.glow[2]);
    brush.halo(...p.at, 66, 0.4 * p.lit, FIRE.halo);
    if (p.lit > 0.3) brush.fire(...on(-10, -30), 40, 54 * p.lit, time + which * 0.3, -14, { sparks: 1, light: 0.25 });
    if (which !== 1) { const s = which === 0 ? 1 : 0.94; brush.horn(all([[2, -34], [-14 * s, -60], [-4, -84], [-18 * s, -106]]), [17, 14, 10, 2], { rings: 2 }); brush.horn(all([[-12, -62], [-32, -70], [-38, -88]]), [10, 8, 2], { rings: 0 }); brush.halo(...on(-18, -106), 18, 0.6 * p.lit, which ? CLOTHS.water.halo : FIRE.halo); brush.light(disc(...on(-18, -107), 7), which ? CLOTHS.water.glow[1] : FIRE.glow[1]); }
    slab(brush, all([[-42, 14], [-47, -18], [-24, -42], [0, -40], [-7, -8], [-18, 26]]), 0.6, { crack: all([[-34, -8], [-26, -18], [-20, -8], [-12, -20]]) });
    slab(brush, all([[2, -12], [8, -41], [32, -36], [46, -12], [30, -9]]), 0.85);
    slab(brush, all([[-12, 32], [-4, -1], [20, 2], [44, -1], [38, 24], [12, 42]]), 0.5);
    // Two eyes in the gap between its stones.
    for (const x of [14, 33]) { brush.halo(...on(x, -6), 16, 0.7 * p.lit, TRIBES[tribe][1]); brush.light(poly(all([[x - 8, -10], [x + 7, -6], [x + 4, 0], [x - 6, -1]])), p.lit > 0.2 ? TRIBES[tribe][1] : ROCK.deep); brush.light(disc(...on(x, -5), 2.6), '#ffffff'); }
    if (which === 1) { brush.fill(blob(all([[-4, 8], [12, 13], [36, 11], [52, 4], [48, 20], [26, 28], [4, 24]]), 7), BONE, { to: OLD_BONE, axis: [...on(0, 6), ...on(0, 28)], size: 0.6 }); for (const x of [10, 24, 40]) brush.fill(poly(all([[x - 5, 12], [x + 1, -2], [x + 6, 12]])), BONE, { size: 0.3 }); }
    limb(on(-10, 26), [p.nearFoot[0], p.nearFoot[1] - 10], 16, false);
    limb(on(-20, -4), p.near, 19, false);
  });
  if (move === 'attack') { const k = span(t, STRIKE, 0.66); if (k > 0 && k < 1) for (let i = 0; i < 5; i++) { const a = -1 + i * 0.5; brush.light(disc(84 + Math.cos(a) * 36 * k, -40 + Math.sin(a) * 36 * k, 6 * (1 - k)), FIRE.glow[i % 2 ? 1 : 2]); } }
  if (move === 'fall') { rubble(brush, span(t, 0.55, 1), 5, [0, -20], 50, 30, 0.6); embers(brush, span(t, 0.5, 1), 8, [0, -20], 80, 110); }
}

function golem(brush, move, t, time, tribe) {
  const { g } = brush;
  let p = { ...STAND, at: [-44, -84 + Math.sin(time * Math.PI) * 3], head: [72, -206 + Math.sin(time * Math.PI - 0.5) * 4], heat: 0.3 + Math.sin(time * Math.PI) * 0.3 };
  if (move === 'walk') {
    // It walks on its knuckles. First one side, then the other.
    const step = (k, x, lift) => { const [a, b] = footOf(t + k, 51, lift, 0.6); return [x + a, b]; };
    const beat = Math.sin(t * TAU * 2);
    p = { ...STAND, at: [-44, -82 - Math.abs(Math.sin(t * TAU)) * 7], pitch: -0.02 + Math.sin(t * TAU) * 0.035, head: [76, -200 + beat * 5], turn: 0.08 + beat * 0.03, near: step(0, 42, 40), far: step(0.5, 128, 34), nearFoot: step(0.56, -88, 22), farFoot: step(0.06, -26, 18), heat: 0.3 };
  }
  if (GOLEM[move]) p = keyed(GOLEM[move], t);
  if (move === 'rise') {
    // The champion strikes the ground. The mountain closes around it, and something else stands up.
    const grown = span(t, 0.62, 0.8);
    if (t < 0.56) { const k = t / 0.56; const pose = k < 0.5 ? k * 0.92 : 0.5; g.save(); const s = 1 + smooth(span(t, 0.3, 0.56)) * 0.2; g.scale(s, s); bearer(brush, 'attack', pose, time, tribe, true); g.restore(); } else if (grown > 0) { const k = smooth(grown); p = keyed(list(STAND, [[0, { at: [-20, -60], pitch: 0.4, head: [70, -126], turn: 0.4, heat: 1.6 }], [0.5, { at: [-44, -116], pitch: -0.34, head: [14, -262], turn: -0.3, near: [-90, -96], far: [170, -130], gape: 1, heat: 1 }], [0.76, { at: [-44, -114], pitch: -0.3, head: [18, -258], turn: -0.28, near: [-94, -90], far: [174, -124], gape: 1, heat: 0.8 }], [1, {}]]), span(t, 0.62, 1)); const s = lerp(0.72, 1, k); g.save(); g.scale(s, s); giant(brush, p, time, tribe, false); g.restore(); }
    const shut = smooth(span(t, 0.3, 0.52)) * (1 - span(t, 0.62, 0.64));
    if (shut > 0) {
      const shake = calm.on ? 0 : Math.sin(t * 190) * 4 * span(t, 0.48, 0.62);
      brush.at([shake, 0], 0, () => {
        brush.halo(0, -100, 210, 0.6 * shut, FIRE.halo);
        [[-104, 74, 150, 26, 0.4], [104, 78, 138, -26, 0.5], [-58, 88, 236, 24, 0.55], [58, 90, 228, -22, 0.7], [0, 100, 268, 0, 0.8], [-34, 76, 128, 4, 0.6], [40, 80, 112, -4, 0.75]].forEach(([x, w, h, lean, light], i) => { const up = smooth(span(t, 0.28 + (i % 4) * 0.035, 0.46 + (i % 4) * 0.03)); const y = h * (1 - up) * 1.02; if (up <= 0) return; g.save(); g.beginPath(); g.rect(-400, -600, 800, 606); g.clip(); slab(brush, [[x - w * 0.5, 4 + y], [x - w * 0.42 + lean * 0.5, -h * 0.6 + y], [x - w * 0.14 + lean, -h + y], [x + w * 0.2 + lean, -h * 0.94 + y], [x + w * 0.5, -h * 0.5 + y], [x + w * 0.52, 4 + y]], light, { crack: [[x + lean * 0.8, -h * 0.84 + y], [x + lean * 0.6 - w * 0.16, -h * 0.64 + y], [x + w * 0.12, -h * 0.46 + y], [x - w * 0.08, -h * 0.24 + y], [x + 4, 4 + y]] }); g.restore(); });
      });
    }
    landing(brush, span(t, 0.24, 0.46), 130);
    landing(brush, span(t, 0.62, 0.86), 230);
    rubble(brush, span(t, 0.62, 0.92), 18, [0, -130], 290, 170, 1.5);
    embers(brush, span(t, 0.6, 1), 24, [0, -110], 420, 260);
    return;
  }
  if (move === 'attack') landing(brush, span(t, STRIKE, 0.9), 220);
  const whole = move === 'fall' ? 1 - span(t, 0.44, 0.48) : 1;
  if (whole > 0) brush.faint(whole, () => { giant(brush, p, time, tribe, move === 'walk'); });
  if (move === 'attack') {
    const k = span(t, STRIKE, 1);
    // A crack runs ahead through the ground, and burns.
    for (let i = 0; i < 6; i++) burning(brush, 206 + i * 31, smooth(span(k, i * 0.05, 0.14 + i * 0.05)) * (1 - span(k, 0.6 + i * 0.04, 1)) * (1.25 - i * 0.1), time, i);
    rubble(brush, span(k, 0, 0.7), 11, [164, -10], 150, 130);
  }
  if (move === 'fall') {
    landing(brush, span(t, 0.28, 0.44), 150);
    landing(brush, span(t, 0.44, 0.7), 240);
    rubble(brush, span(t, 0.44, 0.84), 20, [0, -130], 270, 150, 1.4);
    embers(brush, span(t, 0.44, 0.9), 22, [0, -110], 380, 230);
    // Three pieces get up again.
    PIECES.forEach((x, i) => {
      const k = span(t, 0.45 + i * 0.03, 0.72 + i * 0.03);
      if (k <= 0) return;
      const up = Math.sin(k * Math.PI) * 120 + (1 - k) * 70;
      const turn = (1 - smooth(k)) * (i === 0 ? -5 : 5) * (calm.on ? 0.2 : 1);
      const squash = bump(t, 0.7 + i * 0.03, 0.82 + i * 0.03) * 0.2;
      brush.at([lerp(0, x, k), -up - 50 * SMALL * (1 - squash)], turn, () => { brush.at([0, 50 * SMALL], 0, () => { smallGolem(brush, i, 'idle', 0, time, tribe); }, SMALL); }, [lerp(0.7, 1, k) * (1 + squash), lerp(0.7, 1, k) * (1 - squash)]);
    });
  }
}

export const GOLEMS = [
  { id: 'golem1', name: '1 · Burning Fists', draw: (b, m, t, s, tribe) => { bearer(b, m, t, s, tribe, false); }, stride: 153, seconds: { idle: 2, walk: 1, attack: 1.1, fall: 1.9 }, room: [220, 400, 260, 40], ring: 1.5, moves: { walk: 'Walking', attack: 'Punching', fall: 'Falling' } },
  { id: 'golem2', name: '2 · Black Rock', draw: (b, m, t, s, tribe) => { bearer(b, m, t, s, tribe, true); }, stride: 127, seconds: { idle: 2, walk: 1.15, guard: 1.3, attack: 1.5, fall: 2 }, room: [220, 420, 290, 45], ring: 1.7, moves: { walk: 'Walking', guard: 'Taking a blow', attack: 'Slamming', fall: 'Falling' } },
  { id: 'golem3', name: '3 · The Golem', draw: golem, stride: 170, seconds: { idle: 2, rise: 3, walk: 1.5, attack: 2, fall: 2.4 }, room: [360, 550, 450, 75], ring: 2.4, moves: { rise: 'Transforming', walk: 'Walking', attack: 'Slamming', fall: 'Breaking apart' } },
  ...[0, 1, 2].map((i) => ({ id: `small${i}`, name: 'Small golem', draw: (b, m, t, s, tribe) => { b.at([0, 0], 0, () => { smallGolem(b, i, m, t, s, tribe); }, SMALL); }, stride: 88, seconds: { idle: 2, walk: 0.7, attack: 1, fall: 1.1 }, room: [140, 240, 165, 25], ring: 1, moves: {} })),
];

