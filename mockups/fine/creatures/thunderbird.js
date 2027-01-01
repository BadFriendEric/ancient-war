// The Thunderbird in three steps: spears of lightning, a cloak of feathers, and the giant bird.
import { boltPoints } from '../../../src/render/drawings/evolving.ts';
import { between, BONE, CLOTHS, disc, mix, OLD_BONE, poly, TAU, tube } from '../../../src/render/drawings/fine/brush.ts';
import { champion, championHead, Dyed, footOf, HIDE } from './champion.js';
import { bump, calm, falling, hawk, keyed, landing, lerp, luck, mixPoint, pennant, PLUME, smooth, span, wing } from './parts.js';
import { STRIKE } from './riders.js';

const { air: AIR, fire: FIRE } = CLOTHS;
/** White, with violet at its edges. Nobody else has lightning like this: the Stormcaller's is orange. */
export const SPARK = ['#ffffff', '#e2dcff', '#9a7bff'];
const SPARK_HALO = '#a98cff';
/** Feathers like a dark sky, with light at their tips. */
const STORM = { light: '#c9f2ea', main: '#6f86c4', mid: '#46549a', dark: '#2f3672', deep: '#1b1d47', tip: '#d9f4ff', hot: '#ffffff', coal: '#a890ff', leg: '#a79fd0', talon: '#efeaff' };
/** Everything that glows like coal on a Hawk Rider glows like lightning here. */
const DYES = { [FIRE.main]: '#7a68d8', [FIRE.dark]: '#3b2f86', [FIRE.halo]: SPARK_HALO };
/** Draws with the wings and the hawk of the Hawk Riders, in other colours. */
function stormy(brush, paint) {
  const before = { ...PLUME };
  Object.assign(PLUME, STORM);
  try { paint(new Dyed(brush.g, DYES)); } finally { Object.assign(PLUME, before); }
}

/** A flash of lightning from one point to another. The calm version doesn't flicker. */
export function lightning(brush, from, to, width, seed) {
  const points = boltPoints(from, to, seed);
  brush.stroke(points, SPARK[2], width * 1.9, 0.35);
  brush.stroke(points, SPARK[2], width);
  brush.stroke(points, SPARK[1], width * 0.62);
  brush.stroke(points, SPARK[0], width * 0.3);
}
const flicker = (time, k = 0) => (calm.on ? k : Math.floor(time * 6) + k * 7);
/** A spear made of lightning, held in its middle. `grown` from 0 to 1. */
export function spear(brush, at, turn, long, time, grown = 1) {
  if (grown <= 0) return;
  brush.at(at, turn, () => {
    const l = long * grown;
    brush.halo(l * 0.3, 0, 74 * grown, 0.55, SPARK_HALO);
    const s = flicker(time) % 2 ? 1 : -1;
    const shaft = [[-l * 0.5, 0], [-l * 0.34, 7 * s], [-l * 0.18, -7 * s], [0, 0], [l * 0.12, 8 * s], [l * 0.24, -7 * s], [l * 0.36, 0]];
    for (const [w, color] of [[17, SPARK[2]], [10, SPARK[1]], [4.6, SPARK[0]]]) brush.stroke(shaft, color, w * (0.5 + grown * 0.5));
    const head = (k) => poly([[l * 0.32, -5 * k], [l * 0.37, -17 * k], [l * 0.37 + 48 * k, 0], [l * 0.37, 17 * k], [l * 0.32, 5 * k]]);
    brush.light(head(1.15), SPARK[2]);
    brush.light(head(0.86), SPARK[1]);
    brush.light(head(0.46), SPARK[0]);
  });
}
/** Small sparks that jump between two points of its body. */
const crackle = (brush, a, b, time, k) => { if (!calm.on && (Math.floor(time * 4) + k) % 4 === 0) lightning(brush, a, b, 4.5, flicker(time, k)); };

// ---------- Steps 1 and 2: still the champion ----------

const READY = { hip: [0, -80], lean: 0.02, head: 0, near: [-58, -124], far: [68, -128], nearFoot: [-36, 0], farFoot: [32, 0], gape: 0, drag: [0, 0], aim: -0.32, out: 0, held: 1 };
const list = (base, poses) => poses.map(([t, p, how]) => [t, { ...base, ...p }, how]);
const SPEAR = {
  // Leans far back, and throws with its whole body.
  attack: list(READY, [
    [0, { held: 0.95 }],
    [0.32, { hip: [-22, -76], lean: -0.44, head: 0.24, near: [-112, -168], far: [60, -176], nearFoot: [-50, 0], farFoot: [34, -14], gape: 0.3, aim: -0.3, drag: [20, 0] }],
    [STRIKE, { hip: [28, -74], lean: 0.56, head: -0.3, near: [112, -136], far: [-36, -84], nearFoot: [-58, 0], farFoot: [60, 0], gape: 1, aim: 0.05, drag: [-44, -12] }, 'fast'],
    [0.62, { hip: [28, -70], lean: 0.62, head: -0.3, near: [92, -74], far: [-40, -92], nearFoot: [-58, 0], farFoot: [60, 0], gape: 0.6, aim: -0.2, drag: [-16, 0] }],
    [0.84, { near: [-44, -152], lean: -0.06, aim: -0.4, head: -0.1 }],
    [1, { held: 0.95 }],
  ]),
  fall: list(READY, [
    [0, {}],
    [0.18, { hip: [-14, -84], lean: -0.36, head: -0.4, near: [-52, -168], far: [52, -160], gape: 1, aim: -1.4 }],
    [0.44, { hip: [-6, -44], lean: 0.34, head: 0.1, near: [60, -94], far: [54, -40], nearFoot: [-58, 0], farFoot: [26, 0], gape: 0.3, aim: -1.45 }, 'fast'],
    [0.66, { hip: [-6, -40], lean: 0.5, head: 0.4, near: [60, -84], far: [54, -30], nearFoot: [-60, 0], farFoot: [24, 0], aim: -1.5, out: 0.7 }],
    [1, { hip: [-8, -36], lean: 0.74, head: 0.5, near: [58, -24], far: [50, -20], nearFoot: [-60, 0], farFoot: [22, 0], aim: -1.5, out: 1 }],
  ]),
};
/** The cloak hangs down its back while it is closed. */
const SHUT = { nearSpan: [-62, -18], nearBack: [-46, 124], farSpan: [-20, -44], farBack: [-62, 112] };
const SPREAD = { nearSpan: [-88, 128], nearBack: [-106, -40], farSpan: [-44, -206], farBack: [-116, 6] };
const RAISED = { nearSpan: [-112, -176], nearBack: [-108, 36], farSpan: [56, -208], farBack: [-98, 22] };
const SWEPT = { nearSpan: [-150, -44], nearBack: [-82, 74], farSpan: [-110, -116], farBack: [-94, 26] };
const CLOAKED = { ...READY, ...SHUT };
const CLOAK = {
  fly: list(CLOAKED, [
    [0, { hip: [-8, -48], lean: 0.5, near: [-56, -60], far: [60, -60], ...RAISED }],
    [0.1, { hip: [4, -92], lean: 0.1, near: [-50, -150], far: [62, -160], nearFoot: [-30, -22], farFoot: [14, -34], nearSpan: [0, 140], nearBack: [-84, 10], farSpan: [56, 64], farBack: [-80, 0] }, 'fast'],
    [0.3, { hip: [-10, -112], lean: 0.9, head: -0.5, near: [-4, -104], far: [88, -136], nearFoot: [-84, -76], farFoot: [-76, -104], aim: 0.05, ...SPREAD }],
    [0.68, { hip: [-14, -112], lean: 1, head: -0.55, near: [0, -96], far: [90, -126], nearFoot: [-92, -84], farFoot: [-84, -110], aim: 0.12, ...SPREAD }],
    [0.86, { hip: [-8, -104], lean: 0.1, head: 0.1, near: [-40, -190], far: [62, -170], nearFoot: [22, -40], farFoot: [56, -56], aim: 0.9, gape: 0.7, ...RAISED }],
    [1, { hip: [-6, -50], lean: 0.56, near: [44, -70], far: [70, -84], nearFoot: [-50, 0], farFoot: [40, 0], aim: 1, gape: 1, ...RAISED }, 'fast'],
  ]),
  land: list(CLOAKED, [
    [0, { hip: [-6, -50], lean: 0.56, near: [44, -70], far: [70, -84], nearFoot: [-50, 0], farFoot: [40, 0], aim: 1, gape: 1, ...RAISED }],
    [0.3, { hip: [-6, -44], lean: 0.66, near: [46, -58], far: [72, -70], nearFoot: [-52, 0], farFoot: [40, 0], aim: 1, gape: 0.8, ...RAISED }],
    [1, {}],
  ]),
  // Opens its wings, and stabs down from above.
  attack: list(CLOAKED, [
    [0, {}],
    [0.32, { hip: [-18, -112], lean: -0.2, head: 0.1, near: [-46, -206], far: [56, -180], nearFoot: [-20, -40], farFoot: [26, -50], gape: 0.5, aim: 0.5, ...RAISED }],
    [STRIKE, { hip: [26, -66], lean: 0.58, head: -0.2, near: [104, -96], far: [70, -70], nearFoot: [-52, 0], farFoot: [60, 0], gape: 1, aim: 0.42, ...SWEPT }, 'fast'],
    [0.62, { hip: [24, -66], lean: 0.54, head: -0.2, near: [98, -92], far: [66, -70], nearFoot: [-52, 0], farFoot: [60, 0], gape: 0.5, aim: 0.42, ...SWEPT }],
    [1, {}],
  ]),
  fall: list({ ...SHUT }, SPEAR.fall.map(([t, p, how], i) => [t, { ...p, ...[SHUT, RAISED, SWEPT, { nearSpan: [-120, 10], nearBack: [-70, 44], farSpan: [-60, -34], farBack: [-90, 60] }, { nearSpan: [-130, 24], nearBack: [-60, 12], farSpan: [-80, 0], farBack: [-80, 30] }][i] }, how])),
};

function thrower(brush, move, t, time, tribe, cloaked) {
  const base = cloaked ? CLOAKED : READY;
  const breath = Math.sin(time * Math.PI);
  let p = { ...base, hip: [0, -80 + breath * 1.6], near: [base.near[0], base.near[1] + breath * 2.5], aim: base.aim + breath * 0.03 };
  if (move === 'walk') {
    const beat = Math.sin(t * TAU);
    // Light on its feet, with its spear ready at its shoulder.
    p = { ...p, hip: [2, -84 - Math.abs(beat) * 6], lean: 0.16, near: [-50 + Math.cos(t * TAU) * -8, -128], far: [62 + Math.cos(t * TAU) * 12, -112], nearFoot: footOf(t, 42, 32), farFoot: footOf(t + 0.5, 42, 32), drag: [-15, 0], ...(cloaked ? { nearSpan: [-74 - Math.abs(beat) * 8, -22], nearBack: [-62 - Math.cos(t * TAU * 2) * 8, 112] } : {}) };
  }
  const moves = cloaked ? CLOAK : SPEAR;
  if (moves[move]) p = keyed(moves[move], t);
  const gone = move === 'fall' ? span(t, 0.8, 1) : 0;
  // Once thrown, the spear is gone. A new one grows out of its hand.
  const grown = move === 'attack' && !cloaked ? (t < STRIKE - 0.02 ? 1 : smooth(span(t, 0.72, 0.94))) : 1 - p.out;
  if (move === 'land') landing(brush, t * 1.15, 130);
  const sail = (far) => { stormy(brush, (b) => { const h = p.hip; const [x, y] = [far ? 16 : -18, -50]; const s = [h[0] + x * Math.cos(p.lean) - y * Math.sin(p.lean), h[1] + x * Math.sin(p.lean) + y * Math.cos(p.lean)]; wing(b, s, far ? p.farSpan : p.nearSpan, far ? p.farBack : p.nearBack, { far, wide: 31, count: 10, glow: 0.5 * (1 - p.out) }); }); };
  const isDown = cloaked && p.nearSpan[1] > 60;
  brush.faint(1 - gone, () => {
    champion(brush, p, {
      time, tribe, moving: move === 'walk',
      behind: (on) => { if (cloaked) { sail(true); if (!isDown) sail(false); } pennant(brush, on(-20, -50), p.lean + 0.15, 70, tribe, time); },
      ...(cloaked ? { cape: (sway) => {
        // Four ribbons are left of its old cloak.
        ['fire', 'air', 'earth', 'water'].forEach((name, i) => { const c = CLOTHS[name]; const x = -24 + i * 9; const path = [[x * 0.6, -50], [x - 20 + sway(i), -14], [x - 32 + sway(i + 1) + p.drag[0], 20 + (i % 2) * 8]]; brush.fill(tube(path, [9, 10, 3]), c.main, { to: c.dark, axis: [...path[0], ...path[2]], size: 0.4 }); });
      } } : {}),
      sleeve: ({ joint, end }, far) => {
        const on = (k) => between(joint, end, k);
        const dim = (color) => (far ? mix(color, '#241035', 0.38) : color);
        // Feathers along its lower arms.
        for (const k of [0.1, 0.34, 0.58]) { const [x, y] = on(k); const a = Math.atan2(end[1] - joint[1], end[0] - joint[0]) + Math.PI * 0.76; brush.feather([x, y], [x + Math.cos(a) * 30, y + Math.sin(a) * 30], 13, dim(k === 0.34 ? AIR.main : STORM.main), dim(STORM.dark), dim(STORM.tip)); }
        brush.fill(tube([on(0.5), on(0.72)], [25, 22]), dim(BONE), { to: dim(OLD_BONE), axis: [...on(0.5), ...on(0.8)], size: 0.4 });
        brush.crack([on(0.54), on(0.68)], 5, SPARK);
      },
      weapon: ({ end }) => { spear(brush, end, p.aim, 172, time, grown); },
      hand: ({ end }, far) => { if (!far && p.out < 0.5) { brush.halo(...end, 32, 0.6, SPARK_HALO); } },
      crown: (sway) => {
        // Feathers behind its antlers, as a chief would wear them.
        const many = cloaked ? 5 : 3;
        for (let i = 0; i < many; i++) { const a = -2.5 - i * 0.24 + sway(i) * 0.012 - p.drag[0] * 0.004; brush.feather([-14 - i * 2, -56 + i * 9], [-14 + Math.cos(a) * (cloaked ? 74 : 62), -56 + i * 9 + Math.sin(a) * (cloaked ? 74 : 62)], 18, i % 2 ? STORM.main : AIR.main, i % 2 ? STORM.dark : AIR.dark, i % 2 ? STORM.tip : STORM.mid); }
        if (p.out < 0.3) { crackle(brush, [-46, -141], [-20, -112], time, 0); crackle(brush, [54, -140], [82, -121], time, 2); }
      },
    });
    if (isDown) brush.at([0, 0], 0, () => { sail(false); }, 1.06);
  });
  if (move === 'attack' && !cloaked) { const k = span(t, STRIKE - 0.02, 0.62); if (k > 0 && k < 1) { brush.halo(140, -150, 80, 0.7 * (1 - k), SPARK_HALO); for (let i = 0; i < 5; i++) { const a = -0.9 + i * 0.45; brush.stroke([[140 + Math.cos(a) * 20, -146 + Math.sin(a) * 20], [140 + Math.cos(a) * (30 + k * 46), -146 + Math.sin(a) * (30 + k * 46)]], i % 2 ? SPARK[2] : SPARK[0], 6 * (1 - k)); } } }
  if (move === 'attack' && cloaked) burst(brush, span(t, STRIKE, 0.74), [214, -42], 1);
  if (move === 'fall') { falling(new Dyed(brush.g, { ...DYES, [PLUME.main]: STORM.main, [PLUME.dark]: STORM.dark, [PLUME.mid]: STORM.mid, [PLUME.tip]: STORM.tip }), span(t, 0.3, 1), cloaked ? 18 : 7, [0, -110], 220, 110); for (const k of [0, 1, 2]) { const q = span(t, 0.5 + k * 0.08, 0.64 + k * 0.08); if (q > 0 && q < 1 && !calm.on) lightning(brush, [20 + k * 20, -140], [-50 + k * 70, -300 - k * 20], 7 * (1 - q), k + 3); } }
}
/** Sparks in all directions where lightning hits. */
export function burst(brush, k, [x, y], size) {
  if (k <= 0 || k >= 1) return;
  brush.halo(x, y, 90 * size, 0.8 * (1 - k), SPARK_HALO);
  const many = calm.on ? 4 : 8;
  for (let i = 0; i < many; i++) { const a = (i / many) * TAU + 0.3; const [from, to] = [6 * size + k * 34 * size, (66 + luck(i) * 52) * size * (0.6 + k * 0.6)]; const at = (r, side) => [x + Math.cos(a) * r * 1.15 - Math.sin(a) * side, y + Math.sin(a) * r * 0.85 + Math.cos(a) * side]; const w = 9 * size * (1 - k); const path = [at(from, 0), at(lerp(from, to, 0.45), (i % 2 ? 6 : -6) * size), at(lerp(from, to, 0.55), (i % 2 ? -4 : 4) * size), at(to, 0)]; brush.stroke(path, SPARK[2], w); brush.stroke(path, SPARK[0], w * 0.45); }
}

// ---------- Step 3: the giant bird ----------

const SIZE = 1.5;
const AIRY = { at: [-10, -262], pitch: -0.14, beat: 0, open: 1, near: [-54, -148], far: [-16, -150], grip: 0.5, turn: 0.04, shift: [0, 0], gape: 0, tail: 1, lit: 1 };
const BIRD = {
  // Climbs, folds its wings, and comes down with the lightning.
  attack: list(AIRY, [
    [0, { beat: 0 }],
    [0.16, { at: [-30, -236], beat: -1, pitch: -0.3 }],
    [0.33, { at: [-64, -330], beat: 1, pitch: -0.56, near: [-40, -210], far: [0, -214], gape: 0.5, grip: 1 }],
    [STRIKE, { at: [26, -146], beat: 0.85, pitch: 0.34, near: [112, -12], far: [150, -18], gape: 1, grip: 1, shift: [8, 6], tail: 0.5 }, 'fast'],
    [0.62, { at: [26, -152], beat: 0.3, pitch: 0.16, near: [108, -12], far: [146, -18], gape: 0.8, grip: 1, tail: 1 }],
    [0.76, { at: [0, -220], beat: 1, pitch: -0.3, near: [-10, -100], far: [30, -104], grip: 0.6 }],
    [0.88, { at: [-8, -262], beat: -0.9, pitch: -0.2 }],
    [1, { beat: 0 }],
  ]),
  // Its light goes out in the air, and it comes down like a storm that is over.
  fall: list(AIRY, [
    [0, { beat: 0 }],
    [0.16, { at: [-30, -330], beat: 1, pitch: -0.7, gape: 1, near: [-40, -200], far: [0, -204] }],
    [0.3, { at: [-26, -322], beat: 0.5, pitch: -0.3, gape: 0.8, near: [-60, -210], far: [-20, -214], lit: 0.4 }],
    [0.52, { at: [10, -62], beat: 0.24, pitch: 0.36, gape: 0.2, near: [-120, -14], far: [-90, -12], lit: 0.1, shift: [-6, 46], turn: 0.3, tail: 0.5 }, 'fast'],
    [0.62, { at: [14, -54], beat: 0.02, pitch: 0.26, near: [-120, -10], far: [-90, -8], lit: 0, shift: [-8, 50], turn: 0.34, tail: 0.5 }],
    [1, { at: [14, -48], beat: -0.06, pitch: 0.24, near: [-120, -8], far: [-90, -6], lit: 0, shift: [-8, 52], turn: 0.38, tail: 0.5 }],
  ]),
};
const MANE = { [HIDE.dark]: STORM.dark, [HIDE.deep]: STORM.deep, [HIDE.main]: STORM.main, [HIDE.light]: STORM.light };

function great(brush, p, time, tribe) {
  const on = (x, y) => [p.at[0] + (x * Math.cos(p.pitch) - y * Math.sin(p.pitch)) * SIZE, p.at[1] + (x * Math.sin(p.pitch) + y * Math.cos(p.pitch)) * SIZE];
  const sway = (k) => Math.sin(time * TAU + k) * 4;
  const wave = (k) => Math.sin(time * TAU - k) * 12 * k * 0.4;
  // Three long feathers trail behind it, and end in light.
  for (const [i, a, long] of [[0, 0.24, 196], [1, 0, 232], [2, -0.24, 188]]) {
    const path = [0, 0.3, 0.6, 0.85, 1].map((k) => on(-50 - long * k, -2 - a * long * k + wave(k * 3 + i)));
    brush.fill(tube(path, [15, 13, 12, 17, 5]), i === 1 ? STORM.main : STORM.mid, { to: STORM.deep, axis: [...path[4], ...path[0]], size: 0.6 });
    const tip = path[3];
    brush.fill(disc(...tip, 17, 14), STORM.main, { to: STORM.dark, axis: [tip[0], tip[1] - 14, tip[0], tip[1] + 14], size: 0.5 });
    brush.halo(...tip, 40, 0.6 * p.lit, SPARK_HALO);
    brush.light(disc(...tip, 9, 8), mix(STORM.deep, SPARK[1], p.lit));
    if (p.lit > 0.5) brush.light(disc(...tip, 4.5), '#ffffff');
  }
  brush.halo(...on(0, -10), 200, 0.28 * p.lit, SPARK_HALO);
  stormy(brush, (b) => {
    const closer = hawk(b, { at: p.at, pitch: p.pitch, beat: lerp(0.3, 0.57 + p.beat * 0.43, span(p.lit, 0.1, 0.5)), open: p.open, nearFoot: [...p.near, p.grip], farFoot: [...p.far, p.grip], gape: 0, turn: p.turn, shift: p.shift, tail: p.tail }, {
      time, size: SIZE, crested: false, ragged: p.lit < 0.3 ? 0.5 : 0,
      face: () => { b.at([-12, 26], 0, () => { championHead(brush, { gape: p.gape, tribe, sway, mane: MANE }); if (p.lit > 0.5) { crackle(brush, [-46, -141], [54, -140], time, 0); crackle(brush, [-73, -121], [-46, -141], time, 2); } }, 0.86); },
      wings: 1.5, feathers: 13,
      rider: () => {
        // The sign of its tribe on its breast, and a cloth around its neck.
        pennant(brush, on(20, -40), p.pitch + 0.1, 120, tribe, time);
        if (p.lit > 0.2) brush.crack([on(-26, -18), on(-6, -8), on(-14, 2), on(12, 12), on(6, 20), on(34, 24)], 7, SPARK);
      },
    });
    closer();
  });
}

function thunderbird(brush, move, t, time, tribe) {
  const { g } = brush;
  let p = { ...AIRY, at: [-10, -262 + Math.sin(t * TAU + 1.4) * 12], beat: Math.sin(t * TAU), near: [-54, -148 + Math.sin(t * TAU + 1) * 10], far: [-16, -150 + Math.sin(t * TAU + 1) * 10] };
  if (move === 'idle') { const k = (t * 2) % 1; p = { ...p, beat: Math.sin(k * TAU), at: [-10, -262 + Math.sin(k * TAU + 1.4) * 10] }; }
  // Two heavy beats, and then it glides.
  if (move === 'walk') { const k = Math.min(1, t / 0.56); const b = t < 0.56 ? Math.sin(k * TAU) : Math.sin(span(t, 0.56, 1) * Math.PI) * 0.16; p = { ...p, beat: b, pitch: 0.02, at: [-10, -262 - Math.sin(t * TAU) * 10], near: [-104, -196], far: [-72, -202], grip: 0.1, shift: [8, 8] }; }
  if (BIRD[move]) p = keyed(BIRD[move], t);
  if (move === 'rise') {
    const leap = span(t, 0.16, 0.48);
    const open = smooth(span(t, 0.5, 0.7));
    if (t < 0.52) { const up = smooth(leap) * 170; g.save(); g.translate(0, -up); if (!calm.on) { const s = 1 - span(t, 0.42, 0.52) * 0.3; g.translate(0, -140); g.scale(s, s); g.translate(0, 140); } thrower(brush, 'fly', leap > 0 ? 0.05 + leap * 0.16 : t * 0.3, time, tribe, true); g.restore(); }
    // Feathers whirl around it, closer and closer.
    const whirl = bump(t, 0.12, 0.72);
    if (whirl > 0) for (let i = 0; i < (calm.on ? 10 : 26); i++) { const a = luck(i) * TAU + t * (calm.on ? 4 : 13) + i; const r = (50 + luck(i + 4) * 150) * (t < 0.5 ? 1.15 - span(t, 0.12, 0.5) * 0.7 : 0.45 + span(t, 0.5, 0.72) * 1.9); const [x, y] = [Math.cos(a) * r, -230 * smooth(span(t, 0.1, 0.44)) - 60 + (luck(i + 8) - 0.5) * 190 + Math.sin(a) * r * 0.3]; brush.faint(Math.min(1, whirl * 2), () => { brush.feather([x, y], [x - Math.sin(a) * 44, y + Math.cos(a) * 16], 17, i % 3 ? STORM.main : AIR.main, STORM.dark, STORM.tip); }); }
    const k = span(t, 0.48, 0.64);
    if (k > 0 && k < 1) { brush.halo(0, -250, 260 * (0.6 + k), 0.9 * (1 - k), SPARK_HALO); lightning(brush, [60, -620], [0, -260], 22 * (1 - k), calm.on ? 1 : flicker(time)); lightning(brush, [0, -250], [-30, 0], 14 * (1 - k), calm.on ? 2 : flicker(time, 1)); }
    if (open > 0) {
      p = keyed(list(AIRY, [[0, { open: 0.1, beat: 0.5, pitch: -0.3, at: [-10, -270] }], [0.36, { beat: 1, pitch: -0.5, at: [-20, -300], gape: 1 }], [0.56, { beat: 0.7, pitch: -0.46, at: [-20, -300], gape: 1 }], [0.78, { beat: -1, pitch: -0.2, at: [-12, -270], gape: 0.4 }, 'fast'], [1, {}]]), span(t, 0.5, 1));
      const s = lerp(0.4, 1, open);
      brush.at([0, -260 * (1 - s)], 0, () => { great(brush, p, time, tribe); }, s);
    }
    burst(brush, span(t, 0.5, 0.72), [0, -260], 2.6);
    landing(brush, span(t, 0.16, 0.4), 120);
    landing(brush, span(t, 0.74, 0.98), 230);
    return;
  }
  const whole = move === 'fall' ? 1 - span(t, 0.82, 1) : 1;
  if (move === 'attack') {
    // The lightning is there first. It shows where the claws come down.
    const k = span(t, STRIKE - 0.05, 0.66);
    if (k > 0 && k < 1) { lightning(brush, mixPoint([40, -560], [150, -300], k), [140, 0], 20 * (1 - k), calm.on ? 2 : flicker(time)); if (!calm.on) lightning(brush, [110, -250], [200, 0], 11 * (1 - k), flicker(time, 2)); }
  }
  brush.faint(whole, () => { great(brush, p, time, tribe); });
  if (move === 'attack') { landing(brush, span(t, STRIKE, 0.84), 220); burst(brush, span(t, STRIKE, 0.72), [140, -24], 1.7); }
  if (move === 'fall') {
    landing(brush, span(t, 0.5, 0.8), 220);
    falling(new Dyed(brush.g, { ...DYES, [PLUME.main]: STORM.main, [PLUME.dark]: STORM.dark, [PLUME.mid]: STORM.mid, [PLUME.tip]: STORM.tip }), span(t, 0.18, 1), 26, [0, -220], 460, 210);
    if (!calm.on) for (const k of [0, 1, 2]) { const q = span(t, 0.2 + k * 0.09, 0.32 + k * 0.09); if (q > 0 && q < 1) lightning(brush, [-20 + k * 30, -290 + k * 60], [-170 + k * 170, -460 + k * 30], 10 * (1 - q), k + 5); }
  }
}

export const BIRDS = [
  { id: 'bird1', name: '1 · Spears of Lightning', draw: (b, m, t, s, tribe) => { thrower(b, m, t, s, tribe, false); }, stride: 178, seconds: { idle: 2, walk: 1, attack: 1.3, fall: 1.9 }, room: [240, 420, 290, 40], ring: 1.5, moves: { walk: 'Walking', attack: 'Throwing', fall: 'Falling' } },
  { id: 'bird2', name: '2 · Cloak of Feathers', draw: (b, m, t, s, tribe) => { thrower(b, m, t, s, tribe, true); }, stride: 178, seconds: { idle: 2, walk: 1, fly: 1.7, land: 0.7, attack: 1.3, fall: 2 }, height: (t) => 190 * smooth(span(t, 0.05, 0.36)) * (1 - span(t, 0.52, 1) ** 2.1), along: (t) => smooth(span(t, 0.05, 0.98)), room: [300, 490, 360, 75], ring: 1.6, moves: { walk: 'Walking', fly: 'Leaping over', attack: 'Stabbing', fall: 'Falling' } },
  { id: 'bird3', name: '3 · The Thunderbird', draw: (b, m, t, s, tribe) => { b.at([0, 0], 0, () => { thunderbird(b, m, t, s, tribe); }, 0.84); }, stride: 360, seconds: { idle: 2, rise: 2.8, walk: 1.5, attack: 1.9, fall: 2.3 }, room: [520, 745, 345, 125], ring: 2, aloft: true, moves: { rise: 'Transforming', walk: 'Flying', attack: 'Diving', fall: 'Falling' } },
];

