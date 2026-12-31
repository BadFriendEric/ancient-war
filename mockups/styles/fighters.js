/* global Path2D, DOMMatrix */
// One skeleton for new fighters, with two skins: inked anime warriors, and carved stone statues.
import { blob, reach, tube } from '../../src/render/drawings/draw.ts';
import { clamp, GROUND, lerp, light, poly, rnd, smooth, TAU, tongue } from './stage.js';

// Hands are in arm lengths from the chest, feet in pixels, and the weapon's angle is 0 straight ahead.
const REST = { hip: [-4, -92], lean: 0.12, head: 0, near: [-0.35, 0.62], far: [0.5, 0.42], blade: -2.75, feet: [[-34, 0], [30, 0]] };
const with_ = (p) => ({ ...REST, ...p });
const HERO = {
  idle: with_({}),
  wind: with_({ hip: [-24, -74], lean: -0.22, head: 0.1, near: [-0.8, -0.5], far: [0.75, -0.05], blade: -2.5, feet: [[-56, 0], [30, 0]] }),
  strike: with_({ hip: [28, -66], lean: 0.66, head: -0.35, near: [0.98, 0.12], far: [-0.75, 0.3], blade: 0.25, feet: [[-74, 0], [66, 0]] }),
  follow: with_({ hip: [26, -68], lean: 0.58, head: -0.3, near: [0.62, 0.72], far: [-0.8, 0.1], blade: 1.15, feet: [[-74, 0], [66, 0]] }),
  cast: with_({ hip: [-6, -94], lean: -0.1, head: -0.12, near: [-0.6, 0.6], far: [0.5, -1.05], blade: -2.95, feet: [[-42, 0], [28, 0]] }),
};
const HULK = with_({ hip: [0, -80], lean: 0.16, near: [-0.7, 0.68], far: [0.75, 0.6], blade: 0, feet: [[-44, 0], [42, 0]] });
const FOE = {
  idle: HULK,
  hurt: { ...HULK, hip: [-18, -76], lean: -0.36, head: -0.3, near: [-0.95, -0.1], far: [0.8, -0.3], feet: [[-52, 0], [30, 0]] },
  air: { ...HULK, hip: [-6, -84], lean: -0.5, head: -0.5, near: [-0.8, -0.65], far: [0.6, -0.8], feet: [[-40, -34], [34, -50]] },
  land: { ...HULK, hip: [0, -56], lean: 0.5, head: 0.2, near: [-0.3, 0.9], far: [0.75, 0.75], feet: [[-52, 0], [46, 0]] },
};
const KEYS = {
  hero: [[0, 'idle'], [0.85, 'idle'], [1.12, 'wind'], [1.28, 'wind'], [1.36, 'strike'], [1.62, 'follow'], [1.85, 'follow'], [2.25, 'idle'], [2.45, 'cast'], [3.6, 'cast'], [4.1, 'idle'], [9, 'idle']],
  foe: [[0, 'idle'], [1.33, 'idle'], [1.42, 'hurt'], [1.6, 'hurt'], [2.1, 'idle'], [2.95, 'idle'], [3.1, 'air'], [3.62, 'air'], [3.84, 'land'], [4.1, 'land'], [4.5, 'idle'], [9, 'idle']],
};
function poseAt(who, t) {
  const keys = KEYS[who];
  const i = keys.findLastIndex(([at]) => at <= t);
  const [[a, from], [b, to]] = [keys[i], keys[i + 1]];
  const set = who === 'hero' ? HERO : FOE;
  const [p, q, k] = [set[from], set[to], smooth(clamp((t - a) / (b - a)))];
  const mixed = (x, y) => (Array.isArray(x) ? x.map((v, n) => mixed(v, y[n])) : lerp(x, y, k));
  const pose = Object.fromEntries(Object.keys(p).map((key) => [key, mixed(p[key], q[key])]));
  const breath = Math.sin(t * 3.1) * 1.6;
  pose.hip = [pose.hip[0], pose.hip[1] + breath];
  return pose;
}
/** Where every joint is. */
function bones(pose, { torso, arm, leg, shoulders, hips }) {
  const { hip, lean } = pose;
  const local = (x, y) => [hip[0] + x * Math.cos(lean) - y * Math.sin(lean), hip[1] + x * Math.sin(lean) + y * Math.cos(lean)];
  const chest = local(0, -torso);
  const hand = (side, [x, y], bend) => reach(local(side * shoulders, -torso + 4), [chest[0] + x * arm, chest[1] + y * arm], arm / 2, bend);
  const foot = (side, [x, y]) => reach(local(side * hips, 0), [x, y - 6], leg / 2, -1);
  return { local, chest, hip, lean, near: hand(-1, pose.near, pose.near[1] < -0.2 ? -1 : 1), far: hand(1, pose.far, pose.far[1] < -0.2 ? 1 : -1), nearFoot: foot(-1, pose.feet[0]), farFoot: foot(1, pose.feet[1]), headAt: local(4, -torso - 24), headTurn: lean * 0.45 + pose.head };
}
const SIZES = { hero: { torso: 50, arm: 66, leg: 100, shoulders: 15, hips: 8 }, foe: { torso: 60, arm: 74, leg: 92, shoulders: 32, hips: 17 } };

// ---------- Anime ----------
const INK = '#150b1e';
/** Two flat tones with a hard edge, and an ink line around everything. */
function inker(g, shadeBy = [7, -5]) {
  const part_ = (path, color, dark, line = 5) => {
    g.lineJoin = 'round'; g.strokeStyle = INK; g.lineWidth = line; g.stroke(path);
    g.fillStyle = color; g.fill(path);
    if (dark) {
      g.save(); g.clip(path);
      const o = new Path2D(); o.rect(-900, -900, 1800, 1800); o.addPath(path, new DOMMatrix([1, 0, 0, 1, ...shadeBy]));
      g.fillStyle = dark; g.fill(o, 'evenodd'); g.restore();
    }
  };
  part_.line = (points, w = 2.5, c = INK) => { g.strokeStyle = c; g.lineWidth = w; g.lineCap = 'round'; g.beginPath(); for (const p of points) g.lineTo(...p); g.stroke(); };
  return part_;
}
function turned(g, [x, y], a, paint) { g.save(); g.translate(x, y); g.rotate(a); paint(); g.restore(); }
const limb = ({ from, joint, end }, widths) => tube([from, joint, end], widths);

function animeHero(g, t, wind) {
  const pose = poseAt('hero', t);
  const b = bones(pose, SIZES.hero);
  const ink = inker(g);
  const w = (k, big = 1) => Math.sin(t * 6 + k) * 6 * big;
  const [skin, skinDark] = ['#c98a5e', '#8f5540'];
  const [red, redDark] = ['#d8322e', '#7c1430'];
  // Hair and scarf stream behind it.
  const [hx, hy] = b.headAt;
  for (const [dy, long, k] of [[-14, 86, 0], [0, 104, 1], [12, 78, 2]]) ink(tube([[hx - 4, hy + dy], [hx - 34 - wind * 14, hy + dy - 6 + w(k)], [hx - long - wind * 40, hy + dy + 16 - wind * 14 + w(k + 1.4, 1.6)]], [22, 19, 1]), '#e8472a', '#8c1830');
  const neck = b.local(-2, -52);
  for (const k of [0, 1]) ink(tube([neck, [neck[0] - 40 - wind * 20, neck[1] + 6 + k * 9 + w(k + 3)], [neck[0] - 92 - wind * 46, neck[1] + 22 + k * 20 - wind * 18 + w(k + 4.5, 1.8)]], [13, 14, 3]), '#ffb12e', '#c4631c', 4);
  const legOf = (l, far) => {
    ink(tube([l.from, l.joint, [lerp(l.joint[0], l.end[0], 0.62), lerp(l.joint[1], l.end[1], 0.62)]], [25, 28, 24]), far ? '#3a1c3a' : '#54264a', '#26122e');
    ink(tube([[lerp(l.joint[0], l.end[0], 0.6), lerp(l.joint[1], l.end[1], 0.6)], l.end], [12, 11]), far ? '#a8825e' : '#e6cda0', '#94705a', 4);
    ink(blob([[l.end[0] - 9, l.end[1] + 6], [l.end[0] - 8, l.end[1] - 6], [l.end[0] + 6, l.end[1] - 5], [l.end[0] + 21, l.end[1] + 6]], 6), '#3a2230', null, 4);
  };
  const armOf = (l, far) => {
    ink(limb(l, [15, 14, 11]), far ? skinDark : skin, far ? '#6a3a38' : skinDark, 4);
    const m = (k) => [lerp(l.joint[0], l.end[0], k), lerp(l.joint[1], l.end[1], k)];
    ink(tube([m(0.25), m(0.88)], [15, 13]), '#e6cda0', '#a07a5c', 4);
    ink(blob([[l.end[0] - 7, l.end[1] - 6], [l.end[0] + 7, l.end[1] - 6], [l.end[0] + 8, l.end[1] + 6], [l.end[0] - 6, l.end[1] + 7]], 6), far ? skinDark : skin, null, 4);
  };
  armOf(b.far, true); legOf(b.farFoot, true); legOf(b.nearFoot, false);
  // Body: bare arms, a short coat with a torn hem, a rope belt.
  const L = b.local;
  ink(poly([L(-15, 2), L(-21, -50), L(-8, -57), L(13, -55), L(20, -42), L(14, 2)]), red, redDark);
  ink(poly([L(-17, -4), L(16, -4), [L(24, 26)[0], L(24, 30)[1]], L(12, 20), L(6, 38), L(-4, 22), [L(-16, 40)[0] - wind * 8, L(-16, 40)[1]], L(-20, 18), [L(-32, 32)[0] - wind * 12, L(-32, 30)[1]]]), red, redDark);
  ink(poly([L(-17, -10), L(16, -10), L(17, 0), L(-18, 0)]), '#ffb12e', '#c4631c', 4);
  ink.line([L(2, -54), L(8, -34), L(4, -12)], 3);
  // Head: a face under a mask of bone.
  turned(g, b.headAt, b.headTurn, () => {
    ink(blob([[-15, -18], [8, -22], [18, -8], [16, 8], [7, 19], [-6, 14], [-16, 2]], 7), skin, skinDark, 4);
    ink.line([[7, 11], [13, 9]], 2.6);
    ink(poly([[-20, 4], [-24, -14], [-14, -30], [-20, -44], [-4, -33], [10, -34], [22, -22], [16, -18], [20, -8], [10, -14], [8, -4], [0, -14], [-6, 2], [-12, -8]]), '#e8472a', '#8c1830');
    ink(poly([[-12, -18], [-2, -30], [14, -28], [26, -16], [46, -8], [48, -1], [30, 4], [14, 2], [6, -2], [-4, -4]]), '#f6ead0', '#b59a9a', 4);
    ink(poly([[-6, -26], [-15, -50], [5, -31]]), '#f6ead0', '#b59a9a', 4);
    for (const x of [22, 31, 40]) ink(poly([[x - 3.5, 1], [x + 3.5, 1], [x, 10]]), '#f6ead0', null, 3);
    ink(poly([[8, -17], [23, -13], [18, -6], [10, -8]]), INK, null, 2);
    g.fillStyle = '#ffd23e'; g.fill(poly([[11, -14.5], [21, -12], [17, -8], [12, -9.5]]));
    ink.line([[0, -22], [9, -20], [22, -17]], 4, '#d8322e');
  });
  light(g, hx + 16, hy - 11, 20, '#ffb02c', 0.7);
  // The blade, curved like a fang.
  turned(g, b.near.end, pose.blade, () => {
    ink(tube([[-20, 0], [18, 0]], [8, 8]), '#5a3028', '#38182a', 4);
    ink(poly([[16, -9], [23, -10], [23, 10], [16, 9]]), '#ffb12e', null, 4);
    ink(blob([[22, -5], [60, -12], [104, -30], [84, -2], [56, 9], [22, 7]], 7), '#f6f2ff', '#a8a0d0', 5);
    ink.line([[30, 0], [58, -4], [84, -14]], 3, '#ff6a2c');
  });
  armOf(b.near, false);
  // The spell burns in its raised hand.
  const call = smooth(clamp((t - 2.35) / 0.3)) * (1 - smooth(clamp((t - 3.3) / 0.4)));
  if (call > 0) { const [px, py] = b.far.end; light(g, px, py - 20, 70, '#ff7a1e', call); for (const [k, c] of [[1, '#ff5a1e'], [0.66, '#ffc62e'], [0.34, '#fffbe0']]) { const p = tongue(px, py + 2, 40 * k * call, 74 * k * call, t * 3, 3); if (k === 1) { g.strokeStyle = INK; g.lineWidth = 6; g.stroke(p); } g.fillStyle = c; g.fill(p); } }
}

function animeFoe(g, t, wind) {
  const pose = poseAt('foe', t);
  const b = bones(pose, SIZES.foe);
  const ink = inker(g);
  const [skin, skinDark] = ['#8a5a48', '#57323c'];
  const w = (k) => Math.sin(t * 4 + k) * 4;
  const L = b.local;
  ink(blob([L(-46, -66), L(0, -80), L(40, -64), L(30, 0), [L(-20, 44)[0] - 14 + w(0) - wind * 20, L(-20, 44)[1]], [L(-56, 34)[0] - 14 + w(1) - wind * 26, L(-56, 34)[1]]], 7), '#3f6b3a', '#1f3a34');
  const fist = (l, far) => turned(g, l.end, Math.atan2(l.end[1] - l.joint[1], l.end[0] - l.joint[0]), () => {
    ink(poly([[-26, -15], [-6, -22], [18, -18], [25, -2], [17, 17], [-8, 20], [-26, 13]]), far ? '#6c6a7c' : '#9a98a8', far ? '#484658' : '#605e74');
    ink.line([[-14, -6], [-2, 2], [6, -7], [15, 3]], 4, '#7dff5a');
  });
  const armOf = (l, far) => { ink(limb(l, [25, 24, 20]), far ? skinDark : skin, far ? '#40222e' : skinDark); fist(l, far); };
  const legOf = (l, far) => { ink(limb(l, [33, 33, 24]), far ? '#2c3a36' : '#3f5248', '#1d2a2c'); ink(poly([[l.end[0] - 17, l.end[1] + 7], [l.end[0] - 16, l.end[1] - 14], [l.end[0] + 13, l.end[1] - 14], [l.end[0] + 28, l.end[1] + 7]]), '#8a8898', '#5a586c'); };
  armOf(b.far, true); legOf(b.farFoot, true); legOf(b.nearFoot, false);
  ink(poly([L(-27, 6), L(-39, -52), L(-22, -70), L(24, -70), L(39, -50), L(27, 6)]), skin, skinDark);
  ink.line([L(3, -52), L(4, -20)], 3); ink.line([L(-17, -42), L(-2, -37), L(20, -43)], 3);
  ink(poly([L(-29, -8), L(29, -8), L(32, 18), L(14, 32), L(0, 22), L(-14, 34), L(-31, 18)]), '#c9a46a', '#805a48');
  ink(poly([L(-7, -10), L(7, -10), L(9, 6), L(0, 14), L(-9, 6)]), '#9a98a8', '#605e74', 4);
  for (const s of [1, -1]) { const p = L(s * 38, -62); ink(poly([[p[0] - 24, p[1] + 9], [p[0] - 21, p[1] - 14], [p[0] - 2, p[1] - 25], [p[0] + 20, p[1] - 14], [p[0] + 24, p[1] + 10]]), '#9a98a8', '#605e74'); }
  turned(g, b.headAt, b.headTurn, () => {
    for (const s of [-1, 1]) ink(tube([[s * 14, -20], [s * 46, -26], [s * 58, -58], [s * 44, -78]], [18, 17, 11, 1]), '#e8d8b8', '#9c8288');
    ink(blob([[-18, -10], [-10, 18], [6, 25], [19, 14], [21, -8]], 7), skinDark, '#40222e');
    ink(poly([[-10, 17], [2, 40], [16, 16], [4, 21]]), '#24402e', null, 4);
    ink(poly([[-23, 0], [-24, -22], [-8, -34], [14, -34], [27, -18], [25, 1], [17, 7], [12, -4], [5, 10], [-2, -4], [-14, 6]]), '#e8d8b8', '#9c8288');
    for (const x of [-9, 15]) { ink(poly([[x - 7, -14], [x + 7, -10], [x + 5, -3], [x - 5, -5]]), INK, null, 2); g.fillStyle = '#9bff6a'; g.fill(poly([[x - 4, -11], [x + 5, -8.5], [x + 2, -5], [x - 3, -6]])); }
    ink.line([[-15, -23], [2, -18], [20, -23]], 4, '#4a9a3a');
  });
  light(g, b.headAt[0] + 2, b.headAt[1] - 7, 26, '#7dff5a', 0.5);
  armOf(b.near, false);
}

// ---------- Carved ----------
function carver(g, color, power, t) {
  const [hot, warm, deep] = color;
  const stone = (points, shade = '#1a1f38') => {
    const p = poly(points);
    g.fillStyle = shade; g.fill(p);
    // Starlight on the upper edges.
    g.save(); g.clip(p); const o = new Path2D(); o.rect(-900, -900, 1800, 1800); o.addPath(p, new DOMMatrix([1, 0, 0, 1, -2.4, 3])); g.fillStyle = '#6476ac'; g.fill(o, 'evenodd'); g.restore();
  };
  const carve = (points, wide = 3) => {
    g.save(); g.globalCompositeOperation = 'lighter'; g.lineCap = 'round'; g.lineJoin = 'round';
    const p = new Path2D(); for (const q of points) p.lineTo(...q);
    for (const [w, c, a] of [[wide * 5, deep, 0.22], [wide * 2.2, deep, 0.55], [wide, warm, 0.9]]) { g.globalAlpha = Math.min(1, a * power); g.lineWidth = w; g.strokeStyle = c; g.stroke(p); }
    // Light that races through the carving.
    g.globalAlpha = Math.min(1, power); g.lineWidth = wide * 0.9; g.strokeStyle = hot; g.setLineDash([12, 40]); g.lineDashOffset = -t * 90; g.stroke(p); g.restore();
  };
  const bone = ([ax, ay], [bx, by], w1, w2) => {
    const a = Math.atan2(by - ay, bx - ax); const [nx, ny] = [-Math.sin(a), Math.cos(a)];
    const m = [lerp(ax, bx, 0.3), lerp(ay, by, 0.3)];
    stone([[ax + nx * w1 * 0.55, ay + ny * w1 * 0.55], [m[0] + nx * w1, m[1] + ny * w1], [bx + nx * w2, by + ny * w2], [bx - nx * w2, by - ny * w2], [m[0] - nx * w1, m[1] - ny * w1], [ax - nx * w1 * 0.55, ay - ny * w1 * 0.55]]);
    carve([[lerp(ax, bx, 0.16), lerp(ay, by, 0.16)], [lerp(ax, bx, 0.45) + nx * w1 * 0.35, lerp(ay, by, 0.45) + ny * w1 * 0.35], [lerp(ax, bx, 0.62) - nx * w1 * 0.3, lerp(ay, by, 0.62) - ny * w1 * 0.3], [lerp(ax, bx, 0.9), lerp(ay, by, 0.9)]], 2.2);
  };
  return { stone, carve, bone };
}
export const CARVED = { hero: ['#fff3c8', '#ffb23e', '#ff4d10'], foe: ['#f2ffd8', '#a6f04a', '#2f9a34'] };
function carvedOne(g, who, t, power) {
  const hero = who === 'hero';
  const pose = poseAt(who, t);
  const b = bones(pose, SIZES[who]);
  const { stone, carve, bone } = carver(g, CARVED[who], power, t);
  const L = b.local;
  const [a1, a2, l1, l2] = hero ? [12, 9, 17, 11] : [19, 16, 23, 18];
  const limbOf = ({ from, joint, end }, w1, w2) => { bone(from, joint, w1, w1 * 0.8); bone(joint, end, w1 * 0.9, w2); };
  const foot = ([x, y]) => stone([[x - l2 * 1.3, y + 7], [x - l2, y - 7], [x + l2, y - 6], [x + l2 * 2.6, y + 7]]);
  limbOf(b.far, a1, a2); limbOf(b.farFoot, l1, l2); foot(b.farFoot.end); limbOf(b.nearFoot, l1, l2); foot(b.nearFoot.end);
  if (hero) {
    stone([L(-13, 6), L(-22, -48), L(-6, -58), L(17, -55), L(21, -40), L(12, 6)]);
    stone([L(-16, -2), L(14, -2), L(22, 26), L(4, 16), L(-6, 40), L(-24, 26)]);
    carve([L(-12, -44), L(0, -32), L(12, -44)], 3); carve([L(0, -32), L(0, -16), L(-7, -8), L(0, 0), L(7, -8), L(0, -16)], 3); carve([L(-4, 8), L(-7, 28)], 2.4);
  } else {
    for (const s of [-1, 1]) stone([L(s * 22, -76), L(s * 52, -84), L(s * 62, -58), L(s * 46, -38), L(s * 24, -44)]);
    stone([L(-24, 10), L(-40, -48), L(-24, -74), L(24, -74), L(40, -48), L(24, 10)]);
    stone([L(-28, -4), L(28, -4), L(32, 22), L(0, 34), L(-32, 22)]);
    for (const s of [-1, 1]) carve([L(s * 54, -72), L(s * 40, -62), L(s * 50, -52)], 3);
    carve([L(-22, -58), L(-10, -40), L(0, -58), L(10, -40), L(22, -58)], 3.4); carve([L(0, -36), L(-12, -24), L(0, -12), L(12, -24), L(0, -36)], 3.4); carve([L(-20, 10), L(0, 20), L(20, 10)], 3);
  }
  turned(g, b.headAt, b.headTurn, () => {
    if (hero) {
      stone([[-16, 12], [-20, -14], [-12, -30], [-18, -56], [0, -36], [8, -56], [14, -30], [26, -18], [52, -6], [50, 2], [26, 8], [10, 18], [-6, 18]]);
      stone([[-14, -24], [-52, -48], [-24, -16]]); stone([[-18, -10], [-60, -20], [-20, 0]]);
      for (const x of [26, 35, 44]) stone([[x - 4, 4], [x + 4, 3], [x, 14]]);
      carve([[8, -13], [22, -10], [13, -6], [8, -13]], 4); carve([[-8, -26], [2, -18], [-6, -8], [4, 2]], 2.4); carve([[-20, -20], [-44, -40]], 2.2);
    } else {
      for (const s of [-1, 1]) { stone([[s * 12, -26], [s * 48, -32], [s * 64, -72], [s * 74, -34], [s * 50, -10], [s * 14, -8]]); carve([[s * 24, -20], [s * 50, -22], [s * 62, -46]], 2.6); }
      stone([[-23, 6], [-26, -22], [-10, -38], [14, -38], [28, -22], [25, 6], [10, 26], [-8, 26]]);
      for (const x of [-9, 14]) carve([[x - 7, -10], [x + 6, -7], [x - 2, -3], [x - 7, -10]], 4);
      carve([[2, -30], [-3, -22], [6, -16], [2, -10]], 2.6); carve([[-10, 12], [-4, 17], [2, 12], [8, 17], [14, 12]], 2.4);
    }
  });
  if (hero) turned(g, b.near.end, pose.blade, () => { stone([[-22, -4], [22, -5], [30, -14], [78, -20], [112, -36], [92, -2], [60, 12], [30, 9], [22, 5], [-22, 4]]); carve([[30, 6], [60, 8], [90, -4], [108, -32]], 3.4); carve([[36, -4], [52, -10], [62, 0], [78, -10]], 2.2); });
  limbOf(b.near, a1, a2);
  if (!hero) for (const { end: [x, y] } of [b.near, b.far]) { stone([[x - 19, y - 12], [x - 4, y - 21], [x + 17, y - 14], [x + 21, y + 8], [x + 4, y + 20], [x - 17, y + 12]]); carve([[x - 9, y], [x, y - 9], [x + 9, y], [x, y + 9], [x - 9, y]], 2.6); }
}

/** `unit` is as `moment` gives it. Everyone but the first pair only stands there. */
function place(g, unit, paint, scale) {
  g.save(); g.translate(unit.x, GROUND + unit.y); g.rotate(unit.turn ?? 0); g.scale(unit.flip ? -scale : scale, scale); paint(); g.restore();
}
export const anime = (g, unit, t, wind) => place(g, unit, () => (unit.type === 'melee' ? animeHero : animeFoe)(g, t, wind), 0.98);
export const carved = (g, unit, t, power) => place(g, unit, () => carvedOne(g, unit.type === 'melee' ? 'hero' : 'foe', t, power), 0.98);
/** A statue broken into pieces. `k` from 0 to 1 while they fly, and back while they come together. */
export function pieces(g, x, k, colors, alpha) {
  for (let i = 0; i < 26; i++) {
    const [hx, hy] = [(rnd(i, 1) - 0.5) * 78, -20 - rnd(i, 2) * 150];
    const a = Math.atan2(hy + 70, hx) + (rnd(i, 3) - 0.5);
    const far = k * (50 + 110 * rnd(i, 4));
    const [px, py] = [x + hx + Math.cos(a) * far, Math.min(GROUND - 3, GROUND + hy + Math.sin(a) * far * 0.8 + k * k * 120)];
    const r = 8 + rnd(i, 5) * 12;
    g.save(); g.globalAlpha = alpha; g.translate(px, py); g.rotate(rnd(i, 6) * TAU + k * (rnd(i, 7) - 0.5) * 9);
    g.fillStyle = '#141828'; g.fill(poly([[-r, r * 0.3], [-r * 0.4, -r * 0.9], [r * 0.8, -r * 0.6], [r, r * 0.5], [0, r * 0.9]]));
    g.globalCompositeOperation = 'lighter'; g.strokeStyle = colors[1]; g.lineWidth = 2.4; g.beginPath(); g.moveTo(-r * 0.5, 0); g.lineTo(0, -r * 0.4); g.lineTo(r * 0.5, r * 0.2); g.stroke(); g.restore();
    light(g, px, py, r * 1.6, colors[2], 0.6 * alpha);
  }
}
