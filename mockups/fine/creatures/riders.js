// Hawk Riders in three directions. Each one draws a movement at a moment from 0 to 1, standing at 0,0. While it flies,
// the page moves it up by `height`, so that its ring and its shadow can stay on the ground.
import { blob, BONE, CLOTHS, curve, disc, LEATHER, OLD_BONE, tube, WOOD } from '../../../src/render/drawings/fine/brush.ts';
import { bump, calm, clamp, embers, falling, hawk, hunter, keyed, lance, landing, lerp, mixPoint, pennant, rake, smooth, span, TAU, wing, wingsOf } from './parts.js';

const { fire: FIRE } = CLOTHS;
/** When a blow lands, as in the game. */
export const STRIKE = 0.46;
const foot = (p, wide, lift) => (p < 0.5 ? [lerp(wide, -wide, p * 2), 0] : [lerp(-wide, wide, smooth(p * 2 - 1)), -lift * Math.sin((p * 2 - 1) * Math.PI)]);

// ---------- A: the Great Hawk ----------

const STAND = { at: [-12, -90], pitch: -0.12, beat: 0.2, open: 0.06, nearFoot: [-14, 0, 0], farFoot: [16, 0, 0], turn: 0.05, gape: 0, tail: 0, shift: [0, 0], aim: -1.02, hand: [24, -74], lean: -0.04, seat: 0 };
const grip3 = (list) => list.map(([t, pose, how]) => [t, { ...STAND, ...pose }, how]);
/** Feet have a third number for how far they are open, which is mixed by itself. */
const posed = (list, t) => {
  const split = list.map(([when, p, how]) => [when, { ...p, nearFoot: p.nearFoot.slice(0, 2), farFoot: p.farFoot.slice(0, 2), nearGrip: p.nearFoot[2] ?? 0, farGrip: p.farFoot[2] ?? 0 }, how]);
  const p = keyed(split, t);
  return { ...p, nearFoot: [...p.nearFoot, p.nearGrip], farFoot: [...p.farFoot, p.farGrip] };
};
const TUCKED = (x, y) => ({ nearFoot: [x - 52, y + 52, 0], farFoot: [x - 34, y + 50, 0] });
const A_FLY = grip3([
  [0, { at: [-16, -62], beat: 1, open: 0.9, pitch: -0.3, aim: -0.7 }],
  [0.14, { at: [0, -110], beat: -1, open: 1, pitch: -0.7, nearFoot: [-50, -22, 0], farFoot: [-28, -18, 0], aim: -0.75, shift: [0, -8] }, 'fast'],
  [0.28, { at: [0, -100], beat: 1, open: 1, pitch: -0.42, ...TUCKED(0, -100), aim: -0.5 }],
  [0.4, { at: [0, -100], beat: -0.8, open: 1, pitch: -0.1, ...TUCKED(0, -100), aim: -0.25, tail: 0.6 }],
  [0.52, { at: [0, -100], beat: 0.12, open: 1, pitch: 0.06, ...TUCKED(0, -100), aim: 0, tail: 1 }],
  [0.72, { at: [0, -100], beat: 0.05, open: 1, pitch: 0.16, ...TUCKED(0, -100), aim: 0.16, tail: 1, shift: [4, 4] }],
  [0.88, { at: [0, -104], beat: 1, open: 1, pitch: -0.34, nearFoot: [58, -32, 1], farFoot: [76, -42, 1], aim: 0.3, gape: 6, tail: 1 }],
  [1, { at: [-8, -76], beat: 1, open: 1, pitch: -0.3, nearFoot: [14, 0, 0.6], farFoot: [44, 0, 0.6], aim: 0.2, gape: 7, tail: 1 }],
]);
const A_LAND = grip3([
  [0, { at: [-8, -76], beat: 1, open: 1, pitch: -0.3, nearFoot: [14, 0, 0.6], farFoot: [44, 0, 0.6], aim: 0.2, gape: 7, tail: 1 }],
  [0.3, { at: [4, -60], beat: -0.1, open: 1, pitch: 0.14, nearFoot: [0, 0, 0.3], farFoot: [34, 0, 0.3], aim: 0.1, gape: 8, tail: 0.8 }],
  [0.62, { at: [-6, -84], beat: 0.5, open: 0.6, pitch: -0.1, nearFoot: [-8, 0, 0], farFoot: [20, 0, 0], aim: -0.4, gape: 4 }],
  [1, {}],
]);
const A_ATTACK = grip3([
  [0, {}],
  [0.32, { at: [-34, -112], pitch: -0.78, beat: 1, open: 1, nearFoot: [40, -76, 1], farFoot: [-8, 0, 0], gape: 5, aim: -0.9, lean: -0.2, turn: 0.34, tail: 0.6 }],
  [STRIKE, { at: [36, -76], pitch: 0.26, beat: -0.75, open: 1, nearFoot: [104, -6, 1], farFoot: [22, 0, 0], gape: 9, aim: 0.24, hand: [74, -52], lean: 0.6, shift: [14, 20], tail: 1 }, 'fast'],
  [0.64, { at: [34, -74], pitch: 0.28, beat: -0.4, open: 1, nearFoot: [102, 0, 1], farFoot: [22, 0, 0], gape: 5, aim: 0.22, hand: [66, -52], lean: 0.56, shift: [10, 22], tail: 1 }],
  [1, {}],
]);
const A_FALL = grip3([
  [0, { gape: 7 }],
  [0.2, { at: [-26, -124], pitch: -0.7, beat: 1, open: 1, nearFoot: [-30, -34, 1], farFoot: [0, -28, 1], gape: 9, aim: -1.5, lean: -0.3, tail: 1 }],
  [0.34, { at: [-22, -150], pitch: -0.5, beat: -0.4, open: 1, nearFoot: [-40, -74, 0], farFoot: [-20, -70, 0], gape: 9, aim: -1.9, lean: -0.5, tail: 1 }],
  [0.58, { at: [6, -32], pitch: 0.34, beat: 0.16, open: 0.95, nearFoot: [-56, -4, 0], farFoot: [-40, -2, 0], gape: 3, aim: 0.5, lean: 0.9, shift: [2, 40], turn: 0.3, tail: 0.4 }, 'fast'],
  [1, { at: [8, -24], pitch: 0.3, beat: -0.1, open: 0.9, nearFoot: [-58, -2, 0], farFoot: [-42, 0, 0], aim: 0.6, lean: 1, shift: [2, 44], turn: 0.36 }],
]);

function greatHawk(brush, move, t, time, tribe) {
  let p = STAND;
  if (move === 'idle') p = { ...STAND, at: [-12, -90 + Math.sin(time * Math.PI) * 2], turn: 0.05 + Math.sin(time * Math.PI) * 0.06, shift: [0, Math.sin(time * Math.PI + 1) * 2] };
  if (move === 'walk') {
    const half = (t * 2) % 1;
    // The body glides on while the head stays where it is, and then darts ahead.
    const bob = half < 0.68 ? lerp(13, -15, half / 0.68) : lerp(-15, 13, smooth((half - 0.68) / 0.32));
    p = { ...STAND, at: [-12, -86 - Math.sin(half * Math.PI) * 7], pitch: -0.06, open: 0.16 + 0.06 * Math.sin(t * TAU * 2), nearFoot: [...foot(t, 46, 34), 0], farFoot: [...foot((t + 0.5) % 1, 46, 34), 0], shift: [bob, 4] };
  }
  if (move === 'fly') p = posed(A_FLY, t);
  if (move === 'land') p = posed(A_LAND, t);
  if (move === 'attack') p = posed(A_ATTACK, t);
  if (move === 'fall') p = posed(A_FALL, t);
  const gone = move === 'fall' ? span(t, 0.66, 0.98) : 0;
  if (move === 'land') landing(brush, t * 1.15, 120);
  brush.faint(1 - gone, () => {
    brush.at([0, 0], 0, () => {
      const nearWing = hawk(brush, { ...p, drag: move === 'fly' ? 0.8 : 0 }, {
        time, crested: false, ragged: move === 'fall' ? span(t, 0.1, 0.6) : 0,
        rider: (on) => {
          const k = 0.72;
          const q = (x, y) => { const [a, b] = on(x, y); return [a / k, b / k]; };
          const body = brush.g;
          body.save();
          pennant(brush, on(-14, -44), p.pitch + 0.12, 92, tribe, time);
          // The saddle.
          brush.fill(tube([on(-18, -32), on(4, -48), on(28, -40)], [14, 20, 13]), LEATHER, { size: 0.5 });
          hunter(brush, { hip: q(4, -52 + p.seat), lean: p.lean + p.pitch * 0.5, head: -0.1, near: q(...p.hand), far: q(48, -56), nearFoot: q(20, -2), farFoot: q(36, -6) }, {
            time, size: k, knees: -1, elbows: [1, -1], angry: move === 'attack' && t > 0.2 && t < 0.8,
            weapon: () => { lance(brush, p.aim + p.pitch * 0.4, 205); },
          });
          body.restore();
        },
      });
      nearWing();
    }, 0.94);
  });
  if (move === 'attack') rake(brush, span(t, STRIKE - 0.04, 0.74), [128, -70], 1.2, 0.1);
  if (move === 'fly' && t < 0.3) landing(brush, t / 0.3, 70);
  if (move === 'fall') { landing(brush, span(t, 0.56, 0.86), 90); falling(brush, span(t, 0.12, 1), 20, [0, -130], 300, 150); embers(brush, span(t, 0.6, 1), 12, [0, -40], 170, 150); }
}

// ---------- B: the Wing Cloak ----------

/** Wings that stand up behind it like two sails. */
const SAILS = { nearSpan: [-78, -118], nearBack: [-58, 92], farSpan: [-26, -140], farBack: [-58, 78] };
const SPREAD = { nearSpan: [16, 148], nearBack: [-78, -16], farSpan: [34, -170], farBack: [-80, 8] };
const RAISED = { nearSpan: [-92, -150], nearBack: [-88, 30], farSpan: [44, -172], farBack: [-78, 16] };
const SWEPT = { nearSpan: [-130, -34], nearBack: [-66, 62], farSpan: [-96, -96], farBack: [-76, 22] };
const READY = { hip: [-8, -58], lean: 0.34, head: -0.2, nearFoot: [-26, -5], farFoot: [26, -5], ...SAILS };
const cloak = (list) => list.map(([t, pose, how]) => [t, { ...READY, ...pose }, how]);
const B_WALK = cloak([
  [0, { hip: [-4, -40], lean: 0.6, nearFoot: [-40, -5], farFoot: [22, -5] }],
  [0.14, { hip: [4, -56], lean: 0.7, nearFoot: [-58, -12], farFoot: [40, -34], ...SWEPT }, 'fast'],
  [0.45, { hip: [0, -92], lean: 0.86, nearFoot: [-64, -66], farFoot: [26, -56], ...SPREAD, nearSpan: [-50, 52] }],
  [0.78, { hip: [0, -72], lean: 0.56, nearFoot: [-30, -34], farFoot: [44, -18], ...RAISED }],
  [0.9, { hip: [-4, -42], lean: 0.46, nearFoot: [-18, -22], farFoot: [30, -5], ...RAISED, nearSpan: [-62, -100] }, 'fast'],
  [1, { hip: [-4, -40], lean: 0.6, nearFoot: [-40, -5], farFoot: [22, -5] }],
]);
const B_FLY = cloak([
  [0, { hip: [-10, -32], lean: 0.5, ...RAISED }],
  [0.1, { hip: [6, -74], lean: 0.2, nearFoot: [-22, -14], farFoot: [12, -24], nearSpan: [-10, 112], nearBack: [-68, 10], farSpan: [44, 50], farBack: [-60, 0] }, 'fast'],
  [0.28, { hip: [-12, -92], lean: 1.12, head: -0.7, nearFoot: [-70, -74], farFoot: [-66, -100], ...SPREAD }],
  [0.7, { hip: [-16, -92], lean: 1.28, head: -0.8, nearFoot: [-78, -82], farFoot: [-76, -106], ...SPREAD, nearSpan: [22, 154], farSpan: [40, -176] }],
  [0.88, { hip: [-10, -76], lean: 0.1, head: 0.1, nearFoot: [30, -30], farFoot: [56, -46], ...RAISED }],
  [1, { hip: [-10, -40], lean: 0.5, nearFoot: [-34, -5], farFoot: [30, -5], ...RAISED }, 'fast'],
]);
const B_LAND = cloak([
  [0, { hip: [-10, -40], lean: 0.5, nearFoot: [-34, -5], farFoot: [30, -5], ...RAISED }],
  [0.22, { hip: [-6, -26], lean: 0.86, head: -0.5, nearFoot: [-46, -5], farFoot: [30, -5], ...RAISED }],
  [0.6, { hip: [-6, -28], lean: 0.8, head: -0.5, nearFoot: [-46, -5], farFoot: [30, -5], ...RAISED, nearSpan: [-74, -106] }],
  [1, {}],
]);
const B_ATTACK = cloak([
  [0, {}],
  [0.3, { hip: [-22, -106], lean: -0.3, head: 0.2, nearFoot: [10, -92], farFoot: [-20, -58], ...RAISED }],
  [STRIKE, { hip: [26, -92], lean: -0.95, head: 0.75, nearFoot: [112, -84], farFoot: [62, -44], ...SWEPT }, 'fast'],
  [0.64, { hip: [30, -56], lean: 0.1, head: 0, nearFoot: [84, -10], farFoot: [14, -5], ...SWEPT, nearSpan: [-84, -60] }],
  [1, {}],
]);
const B_FALL = cloak([
  [0, { lean: -0.2 }],
  [0.2, { hip: [-14, -96], lean: -0.4, head: -0.3, nearFoot: [-20, -50], farFoot: [12, -56], ...RAISED }],
  [0.6, { hip: [0, -40], lean: 0.3, nearFoot: [-22, -8], farFoot: [20, -6], ...RAISED, nearSpan: [-70, -90] }],
  [0.74, { hip: [-4, -20], lean: 1, head: 0.4, nearFoot: [-40, -5], farFoot: [24, -5], nearSpan: [34, 2], nearBack: [-92, 20], farSpan: [70, -6], farBack: [-70, 10] }],
  [1, { hip: [-4, -18], lean: 1.05, head: 0.4, nearFoot: [-40, -5], farFoot: [24, -5], nearSpan: [34, 4], nearBack: [-92, 18], farSpan: [70, 0], farBack: [-70, 10] }],
]);

function wingCloak(brush, move, t, time, tribe) {
  let p = READY;
  if (move === 'idle') { const b = Math.sin(time * Math.PI); p = { ...READY, hip: [-8, -58 + b * 2], nearSpan: [SAILS.nearSpan[0] - b * 4, SAILS.nearSpan[1] + b * 4], farSpan: [SAILS.farSpan[0] - b * 4, SAILS.farSpan[1] + b * 4] }; }
  const lists = { walk: B_WALK, fly: B_FLY, land: B_LAND, attack: B_ATTACK, fall: B_FALL };
  if (lists[move]) p = keyed(lists[move], t);
  if (move === 'fly' && t > 0.28 && t < 0.7) { const b = Math.sin(time * TAU) * 4; p = { ...p, nearSpan: [p.nearSpan[0], p.nearSpan[1] + b], farSpan: [p.farSpan[0], p.farSpan[1] - b] }; }
  const gone = move === 'fall' ? span(t, 0.74, 0.98) : 0;
  if (move === 'land') landing(brush, t * 1.2, 90);
  // Turns around itself on its way down, like the seed of a maple.
  const spin = move === 'fall' && !calm.on ? span(t, 0.16, 0.6) : 0;
  const face = Math.cos(smooth(spin) * TAU * 2);
  brush.faint(1 - gone, () => {
    brush.at([0, 0], 0, () => {
      const shoulder = (side) => { const x = side * 15; const y = -40; return [p.hip[0] + x * Math.cos(p.lean) - y * Math.sin(p.lean), p.hip[1] + x * Math.sin(p.lean) + y * Math.cos(p.lean)]; };
      const [s, f] = [shoulder(-1), shoulder(1)];
      const ragged = move === 'fall' ? t : 0;
      const hand = (from, v, c, k = 0.34) => [from[0] + v[0] * k + c[0] * 0.04, from[1] + v[1] * k + c[1] * 0.04];
      // Wings that stand up are behind its head, and wings that hang down in front of its body.
      const isUp = p.nearSpan[1] < 20;
      wing(brush, f, p.farSpan, p.farBack, { far: true, wide: 25, ragged, count: 9 });
      if (isUp) wing(brush, s, p.nearSpan, p.nearBack, { wide: 27, ragged, count: 9 });
      hunter(brush, { ...p, near: hand(s, p.nearSpan, p.nearBack), far: hand(f, p.farSpan, p.farBack) }, {
        time, skull: true, clawed: true, build: { leg: 62, torso: 50 }, angry: move === 'attack' && t > 0.15 && t < 0.8, elbows: [-1, -1],
        behind: (local) => { pennant(brush, local(-6, -34), p.lean * 0.5 + 0.1, 84, tribe, time); },
      });
      if (!isUp) wing(brush, s, p.nearSpan, p.nearBack, { wide: 27, ragged, count: 9 });
    }, [1.06 * (Math.abs(face) < 0.16 ? 0.16 * Math.sign(face || 1) : face), 1.06]);
  });
  if (move === 'attack') {
    const k = span(t, 0.36, 0.66);
    if (k > 0 && k < 1) {
      // The path of its foot: a half moon from above.
      const arc = Array.from({ length: 11 }, (_, i) => { const a = lerp(2.1, -0.12, smooth(k * 1.5) * (i / 10)); return [30 + Math.cos(a) * 94, -92 + Math.sin(a) * 82]; });
      for (const [w, color] of [[26, FIRE.glow[2]], [15, FIRE.glow[1]], [6, '#ffffff']]) brush.light(tube(arc, arc.map((_, i) => Math.max(0.5, w * Math.sin(k * Math.PI) * (i / 10)))), color);
    }
    rake(brush, span(t, STRIKE, 0.76), [136, -74], 0.95, -0.5);
  }
  if (move === 'walk' && t < 0.2) landing(brush, span(t, 0.02, 0.3), 40);
  if (move === 'fall') { falling(brush, span(t, 0.1, 1), 16, [0, -120], 230, 130); embers(brush, span(t, 0.72, 1), 10, [0, -20], 110, 130); }
}

// ---------- C: the Carried ----------

const C_SIZE = 0.98;
const HANG = { hip: [4, -62], lean: 0.1, head: 0, far: [50, -76], nearFoot: [-16, -14], farFoot: [22, -24], blade: -0.5, bird: [-16, -262], pitch: -0.05, beat: 0, held: 1, turn: 0, gape: 0, near: [-40, -170], claw: 0 };
const FREE = { ...HANG, hip: [-4, -46], lean: 0.2, near: [-34, -56], nearFoot: [-28, -5], farFoot: [26, -5], far: [52, -84], blade: -0.9, bird: [-44, -232], held: 0 };
const held = (base, list) => list.map(([t, pose, how]) => [t, { ...base, ...pose }, how]);
const C_FLY = held(HANG, [
  [0, { bird: [-6, -256], hip: [0, -44], nearFoot: [-24, -5], farFoot: [20, -5] }],
  [0.14, { bird: [2, -278], pitch: -0.4, hip: [-14, -66], lean: 0.34, nearFoot: [-50, -22], farFoot: [-30, -12] }],
  [0.4, { pitch: 0.05, hip: [-22, -70], lean: 0.5, nearFoot: [-72, -46], farFoot: [-56, -28], near: [-44, -176], far: [40, -88], blade: 0.2 }],
  [0.68, { pitch: 0.1, hip: [-22, -70], lean: 0.46, nearFoot: [-70, -48], farFoot: [-54, -28], near: [-44, -176], far: [26, -72], blade: -0.5 }],
  // Lets go early, and drops the rest of the way with its blade raised.
  [0.82, { bird: [-16, -290], pitch: -0.3, hip: [14, -80], lean: -0.1, nearFoot: [2, -56], farFoot: [38, -48], near: [-44, -120], far: [58, -150], blade: -1.9, held: 0 }],
  [1, { bird: [-40, -256], hip: [2, -36], lean: 0.6, nearFoot: [-36, -5], farFoot: [34, -5], near: [-30, -20], far: [62, -26], blade: 0.4, held: 0 }, 'fast'],
]);
const C_LAND = held(FREE, [
  [0, { bird: [-40, -256], hip: [2, -36], lean: 0.6, nearFoot: [-36, -5], farFoot: [34, -5], near: [-30, -20], far: [62, -26], blade: 0.4 }],
  [0.35, { bird: [-54, -246], hip: [0, -28], lean: 0.8, nearFoot: [-42, -5], farFoot: [34, -5], near: [-22, -10], far: [64, -20], blade: 0.45 }],
  [1, {}],
]);
const C_ATTACK = held(FREE, [
  [0, {}],
  [0.3, { bird: [-60, -272], pitch: -0.5, hip: [-20, -44], lean: -0.1, near: [-52, -74], far: [30, -46], blade: 1.5, claw: 0.4 }],
  // Both at once: claws from above, and the blade from below.
  [STRIKE, { bird: [92, -218], pitch: 0.3, hip: [22, -42], lean: 0.5, nearFoot: [-44, -5], farFoot: [52, -5], near: [-46, -50], far: [84, -84], blade: -0.5, gape: 9, claw: 1 }, 'fast'],
  [0.64, { bird: [94, -226], pitch: 0.06, hip: [24, -44], lean: 0.36, nearFoot: [-44, -5], farFoot: [52, -5], near: [-44, -54], far: [72, -128], blade: -1.4, gape: 6, claw: 0.9 }],
  [1, {}],
]);
const C_FALL = held(FREE, [
  [0, { lean: -0.2 }],
  [0.3, { hip: [-8, -24], lean: 0.5, head: 0.3, nearFoot: [-42, -5], farFoot: [22, -5], near: [-10, -14], far: [48, -30], blade: 0.7, bird: [-30, -206], pitch: 0.2, gape: 5 }],
  [0.55, { hip: [-10, -20], lean: 1.05, head: 0.5, nearFoot: [-44, -5], farFoot: [18, -5], near: [14, -8], far: [50, -12], blade: 0.2, bird: [-20, -210], pitch: -0.1, gape: 8 }],
  [1, { hip: [-10, -18], lean: 1.15, head: 0.5, nearFoot: [-44, -5], farFoot: [18, -5], near: [18, -6], far: [50, -8], blade: 0.05, bird: [-130, -420], pitch: -0.8, gape: 8 }],
]);

/** A hooked blade of bone with a burning edge. */
function hook(brush, turn) {
  brush.at([0, 0], turn, () => {
    brush.fill(tube([[-16, 0], [34, 0]], [8, 8]), WOOD, { size: 0.4 });
    brush.fill(tube([[24, 0], [32, 0]], [12, 12]), FIRE.main, { size: 0.3 });
    const edge = [[28, 4], [56, 6], [86, -12], [94, -44], [82, -16], [60, -8], [34, -6]];
    brush.fill(blob(edge, 7), BONE, { to: OLD_BONE, axis: [30, 0, 92, -30], size: 0.5 });
    brush.stroke(curve([[46, 5], [66, 4], [86, -12], [93, -38]]), FIRE.glow[2], 5);
    brush.stroke(curve([[50, 4], [68, 3], [85, -13], [92, -34]]), FIRE.glow[0], 2);
  });
}

function carried(brush, move, t, time, tribe) {
  // On its way, its feet touch the ground only now and then.
  let p = HANG;
  let beats = calm.on ? 1 : 2;
  if (move === 'walk') {
    const [a, b] = [foot(t, 52, 30), foot((t + 0.5) % 1, 52, 30)];
    const rise = Math.sin(t * TAU * 2);
    p = { ...HANG, hip: [4, -58 - rise * 6], lean: 0.2, nearFoot: [a[0], a[1] - 5], farFoot: [b[0], b[1] - 5], bird: [2, -262 - rise * 7], pitch: 0.08, far: [46 + Math.sin(t * TAU) * 12, -70] };
  }
  if (move === 'idle') p = { ...FREE, hip: [-4, -46 + Math.sin(time * Math.PI) * 2], bird: [-44 + Math.sin(time * Math.PI) * 10, -232 + Math.cos(time * Math.PI) * 6] };
  const lists = { fly: C_FLY, land: C_LAND, attack: C_ATTACK, fall: C_FALL };
  if (lists[move]) p = keyed(lists[move], t);
  if (move === 'attack') beats = 1;
  const beat = move === 'attack' && t > 0.24 && t < 0.7 ? lerp(1, -0.7, span(t, 0.32, 0.5)) : move === 'fly' && t > 0.36 && t < 0.66 ? 0.1 : Math.sin(time * TAU * beats);
  const gone = move === 'fall' ? span(t, 0.58, 0.95) : 0;
  if (move === 'land') landing(brush, t * 1.2, 70);
  brush.at([0, 0], 0, () => {
    const drop = (x, y) => [p.bird[0] + x, p.bird[1] + y];
    // Where it holds the loop.
    const loop = drop(-22, 72);
    const grab = (x, grip) => (p.claw > 0 ? mixPoint(drop(x, 62), drop(46 + x, 82), p.claw) : mixPoint(drop(x - 34, 52), [loop[0] + (x - 20) * 0.5, loop[1]], p.held)).concat(Math.max(grip, p.claw));
    const strap = (hand) => {
      if (p.held < 0.9) return;
      brush.stroke(curve([[loop[0], loop[1] + 2], [(loop[0] + hand[0]) / 2 + 5, (loop[1] + hand[1]) / 2], hand], 6), '#4a2d2c', 9);
      brush.stroke(curve([[loop[0], loop[1] + 2], [(loop[0] + hand[0]) / 2 + 5, (loop[1] + hand[1]) / 2], hand], 6), '#c98a4a', 5);
    };
    const bird = () => {
      brush.faint(move === 'fall' ? 1 - span(t, 0.78, 1) : 1, () => {
        const near = hawk(brush, { at: p.bird, pitch: p.pitch, beat, open: 1, nearFoot: grab(8, 0.2), farFoot: grab(30, 0.2), gape: p.gape, turn: 0.1, tail: 0.8, drag: 0.5 }, { time, size: 0.8 });
        near();
        pennant(brush, drop(40, -44), -0.1, 62, tribe, time);
      });
    };
    // In a fight the hawk is in front, where its claws are.
    if (p.claw < 0.5) bird();
    brush.faint(1 - gone, () => {
      const hand = p.near;
      hunter(brush, p, { time, angry: move === 'attack' && t > 0.15 && t < 0.8, build: p.held > 0.5 ? { arm: 78 } : { arm: 62 }, elbows: [p.held > 0.5 ? -1 : 1, -1], farWeapon: () => { hook(brush, p.blade); }, weapon: () => { if (p.held > 0.9) brush.fill(tube([[-16, -4], [16, -4]], [9, 9]), WOOD, { size: 0.4 }); } });
      strap(hand);
    });
    if (p.claw >= 0.5) bird();
  }, C_SIZE);
  if (move === 'attack') {
    const k = span(t, 0.38, 0.68);
    if (k > 0 && k < 1) {
      const arc = Array.from({ length: 11 }, (_, i) => { const a = lerp(2.3, -1.1, smooth(k * 1.4) * (i / 10)); return [40 + Math.cos(a) * 104, -76 + Math.sin(a) * 84]; });
      for (const [w, color] of [[22, FIRE.glow[2]], [13, FIRE.glow[1]], [5, '#ffffff']]) brush.light(tube(arc, arc.map((_, i) => Math.max(0.5, w * Math.sin(k * Math.PI) * (i / 10)))), color);
    }
    rake(brush, span(t, STRIKE, 0.76), [158, -112], 1, 0.3);
  }
  if (move === 'fall') {
    embers(brush, span(t, 0.5, 1), 12, [0, -30], 100, 170);
    falling(brush, span(t, 0.3, 1), 9, [-20, -200], 190, 190);
  }
}

// ---------- All three ----------

const rise = (up, down) => (t) => smooth(span(t, 0.02, up)) * (1 - smooth(span(t, down, 1)) ** 1);
/** `stride`: how far one round of its walk goes. `height` is how high it is during its flight, and `along` how far. */
export const RIDERS = [
  { id: 'hawk', name: 'A · The Great Hawk', draw: greatHawk, stride: 150, top: 215, height: (t) => 215 * smooth(span(t, 0.06, 0.4)) * (1 - span(t, 0.66, 1) ** 2), along: (t) => smooth(span(t, 0.04, 0.98)), seconds: { idle: 2, walk: 0.9, fly: 1.7, land: 0.7, attack: 1.2, fall: 1.5 }, room: [290, 345, 240, 76] },
  { id: 'cloak', name: 'B · The Wing Cloak', draw: wingCloak, stride: 250, top: 200, height: (t) => 205 * smooth(span(t, 0.04, 0.3)) * (1 - span(t, 0.34, 1) ** 2.2), along: (t) => span(t, 0.06, 0.99) ** 0.9, seconds: { idle: 2, walk: 0.95, fly: 1.6, land: 0.8, attack: 1.2, fall: 1.6 }, room: [262, 424, 220, 108] },
  { id: 'carried', name: 'C · The Carried', draw: carried, stride: 200, top: 205, height: (t) => 210 * rise(0.34, 0.66)(t), along: (t) => smooth(span(t, 0.06, 0.94)), seconds: { idle: 2, walk: 1.2, fly: 1.8, land: 0.7, attack: 1.2, fall: 1.8 }, room: [322, 548, 240, 52] },
];
export const MOVES = ['walk', 'fly', 'land', 'attack', 'fall'];
export { disc, clamp, bump, wingsOf };
