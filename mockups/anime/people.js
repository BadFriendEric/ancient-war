/* global Path2D, DOMMatrix */
// Four warriors on one skeleton. A style changes proportions, lines, shading, eyes and hair, never who they are.
import { blob, disc, poly, reach, tube } from '../../src/render/drawings/draw.ts';
import { canvas, clamp, GROUND, lerp, light, part, smooth } from '../styles/stage.js';

/** From white hot to deep: the light of each element. */
export const LIGHT = {
  fire: ['#fff3c4', '#ffb32c', '#ff5414', '#b81a24'],
  water: ['#effcff', '#6fdcff', '#1f8cff', '#2438c8'],
  earth: ['#f6ffd0', '#b8f04e', '#4fae34', '#1f6a4a'],
  air: ['#ffffff', '#c8fff0', '#5fe0d0', '#6a6ae0'],
};
const channel = (c, i) => parseInt(c.slice(1 + i * 2, 3 + i * 2), 16);
const mixes = new Map();
export function mix(a, b, k) {
  const key = a + b + k;
  if (!mixes.has(key)) mixes.set(key, `#${[0, 1, 2].map((i) => Math.round(lerp(channel(a, i), channel(b, i), k)).toString(16).padStart(2, '0')).join('')}`);
  return mixes.get(key);
}
function grey(c, k) { const v = Math.round(channel(c, 0) * 0.35 + channel(c, 1) * 0.5 + channel(c, 2) * 0.15).toString(16).padStart(2, '0'); return mix(c, `#${v}${v}${v}`, k); }

// ---------- Poses ----------
// Hands are in arm lengths from the chest. Feet and hips are in pixels of a person with legs of 100.
const REST = { hip: [-4, -93], lean: 0.06, head: 0, near: [-0.3, 0.75], far: [0.42, 0.6], blade: -2.75, feet: [[-28, 0], [26, 0]] };
const pose = (p) => ({ ...REST, ...p });
const MOVES = {
  wind: pose({ hip: [-24, -76], lean: -0.2, head: 0.1, near: [-0.85, -0.35], far: [0.8, 0.05], blade: -2.5, feet: [[-58, 0], [30, 0]] }),
  strike: pose({ hip: [28, -68], lean: 0.6, head: -0.38, near: [0.98, 0.1], far: [-0.75, 0.35], blade: 0.2, feet: [[-76, 0], [66, 0]] }),
  follow: pose({ hip: [26, -70], lean: 0.52, head: -0.32, near: [0.65, 0.72], far: [-0.8, 0.15], blade: 1.1, feet: [[-76, 0], [66, 0]] }),
  cast: pose({ hip: [-6, -95], lean: -0.1, head: -0.1, near: [-0.62, 0.62], far: [0.62, -0.85], blade: -2.95, feet: [[-42, 0], [26, 0]] }),
  hurt: pose({ hip: [-18, -80], lean: -0.36, head: -0.25, near: [-0.95, -0.05], far: [0.8, -0.3], feet: [[-50, 0], [30, 0]] }),
  air: pose({ hip: [-6, -90], lean: -0.5, head: -0.4, near: [-0.8, -0.65], far: [0.6, -0.8], feet: [[-36, -30], [32, -48]] }),
  land: pose({ hip: [0, -58], lean: 0.5, head: -0.1, near: [-0.3, 0.95], far: [0.7, 0.8], feet: [[-50, 0], [44, 0]] }),
};
const HERO = [[0, 'own'], [0.85, 'own'], [1.12, 'wind'], [1.28, 'wind'], [1.36, 'strike'], [1.62, 'follow'], [1.85, 'follow'], [2.25, 'own'], [2.45, 'cast'], [3.6, 'cast'], [4.1, 'own'], [9, 'own']];
const FOE = [[0, 'own'], [1.33, 'own'], [1.42, 'hurt'], [1.6, 'hurt'], [2.1, 'own'], [2.95, 'own'], [3.1, 'air'], [3.62, 'air'], [3.84, 'land'], [4.1, 'land'], [4.5, 'own'], [9, 'own']];
function poseAt(who, role, t) {
  const get = (name) => ({ ...(name === 'own' ? who.stand : MOVES[name]), ...(who.blades?.[name] === undefined ? {} : { blade: who.blades[name] }) });
  if (role === 'stand') return get('own');
  const keys = role === 'hero' ? HERO : FOE;
  const i = keys.findLastIndex(([at]) => at <= t);
  const [[a, from], [b, to]] = [keys[i], keys[i + 1]];
  const [p, q, k] = [get(from), get(to), smooth(clamp((t - a) / (b - a)))];
  const mixed = (x, y) => (Array.isArray(x) ? x.map((v, n) => mixed(v, y[n])) : lerp(x, y, k));
  return Object.fromEntries(Object.keys(p).map((key) => [key, mixed(p[key], q[key])]));
}

// ---------- Styles ----------
export const LOOKS = {
  shonen: { line: 4.4, ink: () => '#170b20', shade: 'cel', shift: [6, -5], head: 0.96, legs: 1, torso: 50, thick: 1.12, eye: 'sharp', lock: 'spike', rim: 0.95 },
  fantasy: { line: 1.9, ink: (c) => mix(c, '#1c0c3a', 0.68), shade: 'soft', shift: [0.95, -0.65], head: 0.8, legs: 1.2, torso: 52, thick: 0.84, eye: 'deep', lock: 'flow', rim: 0.85 },
  chibi: { line: 4.6, ink: (c) => mix(c, '#1a0b34', 0.8), shade: 'cel', shift: [4, -4], head: 1.95, legs: 0.42, torso: 27, thick: 0.86, eye: 'huge', lock: 'puff', rim: 0.7, whole: 1.06 },
  ink: { line: 3.4, ink: () => '#07060c', shade: 'black', shift: [11, -5], head: 0.85, legs: 1.06, torso: 52, thick: 0.96, eye: 'glow', lock: 'brush', rim: 1 },
};
const shifted = (path, [x, y]) => { const o = new Path2D(); o.rect(-900, -900, 1800, 1800); o.addPath(path, new DOMMatrix([1, 0, 0, 1, x, y])); return o; };

/** Fills shapes the way a style does. */
function penOf(g, look, glow) {
  const pen = (path, color, { line = 1, rim = false, flat = false, bright = false, less = 1 } = {}) => {
    const base = look.shade === 'black' && !bright ? grey(color, 0.72) : color;
    g.lineJoin = 'round'; g.lineCap = 'round';
    if (line) { g.strokeStyle = look.ink(base); g.lineWidth = look.line * line; g.stroke(path); }
    g.fillStyle = base; g.fill(path);
    if (flat) return;
    g.save(); g.clip(path);
    const [sx, sy] = look.shift.map((v) => v * less);
    if (look.shade === 'cel') { g.fillStyle = mix(base, '#2c1258', 0.42); g.fill(shifted(path, [sx, sy]), 'evenodd'); }
    if (look.shade === 'black') { g.fillStyle = '#0a0913'; g.fill(shifted(path, [sx, sy]), 'evenodd'); }
    if (look.shade === 'soft') {
      g.fillStyle = mix(base, '#3a1a7a', 0.6); g.globalAlpha = 0.1; for (let i = 1; i <= 13; i++) g.fill(shifted(path, [sx * i, sy * i]), 'evenodd');
      g.fillStyle = mix(base, '#fff4e0', 0.45); g.globalAlpha = 0.09; for (let i = 1; i <= 6; i++) g.fill(shifted(path, [-0.6 * i, 0.6 * i]), 'evenodd'); g.globalAlpha = 1;
    }
    if (rim) { g.globalAlpha = look.rim; g.fillStyle = glow[1]; g.fill(shifted(path, look.shade === 'soft' ? [1.7, 0.5] : [2.6, 0.8]), 'evenodd'); }
    g.restore();
  };
  pen.line = (points, color, wide = 1.6) => { g.strokeStyle = color; g.lineWidth = wide; g.lineJoin = 'round'; g.lineCap = 'round'; g.beginPath(); for (const p of points) g.lineTo(...p); g.stroke(); };
  pen.glow = (points, wide = 2.4, power = 1) => { g.save(); g.globalCompositeOperation = 'lighter'; for (const [w, c, a] of [[wide * 3.2, glow[2], 0.4], [wide, glow[1], 1]]) { g.globalAlpha = a * power; pen.line(points, c, w); } g.restore(); };
  return pen;
}
/** One lock of hair from its root to its tip. */
function lock(look, [ax, ay], [bx, by], wide, bend = 0) {
  const [dx, dy] = [bx - ax, by - ay]; const d = Math.hypot(dx, dy) || 1; const [nx, ny] = [-dy / d, dx / d];
  const kind = look.lock;
  if (kind === 'puff') { const k = 0.72; return tube([[ax, ay], [ax + dx * 0.45 * k + nx * bend, ay + dy * 0.45 * k + ny * bend], [ax + dx * k, ay + dy * k]], [wide * 1.15, wide * 1.35, wide * 0.55]); }
  const far = { flow: 1.2, spike: 1.08 }[kind] ?? 1; if (kind === 'spike') wide *= 1.25;
  const [tx, ty] = [ax + dx * far, ay + dy * far];
  const c = kind === 'flow' ? bend * 1.7 + wide * 0.3 : bend;
  const p = new Path2D(); p.moveTo(ax + (nx * wide) / 2, ay + (ny * wide) / 2);
  const swell = kind === 'brush' ? 0.5 : 0.72;
  p.quadraticCurveTo(ax + dx * 0.5 + nx * (wide * swell + c), ay + dy * 0.5 + ny * (wide * swell + c), tx, ty);
  p.quadraticCurveTo(ax + dx * 0.45 + nx * (c - wide * swell * 0.7), ay + dy * 0.45 + ny * (c - wide * swell * 0.7), ax - (nx * wide) / 2, ay - (ny * wide) / 2);
  p.closePath(); return p;
}
const svg = (d) => new Path2D(d);

// ---------- Faces ----------
function eye(g, look, who, x, y, w, side) {
  const { eyes, woman } = who; const glow = LIGHT[who.element];
  g.save(); g.translate(x, y); g.scale(side, 1);
  const dark = look.eye === 'deep' ? '#2a1238' : '#150a1c';
  if (look.eye === 'glow') {
    g.fillStyle = '#07060c'; g.fill(poly([[-w * 0.75, -5], [w * 0.62, -1.4], [w * 0.5, 3], [-w * 0.5, 3.4]]));
    g.fillStyle = glow[0]; g.fill(poly([[-w * 0.5, -2.4], [w * 0.5, 0.2], [w * 0.24, 1.9], [-w * 0.34, 1.6]]));
    g.restore(); light(g, x, y, 10, glow[2], who.element === 'air' ? 0.5 : 0.95); return;
  }
  const h = { sharp: woman ? 8.4 : 6.4, deep: woman ? 9 : 6.6, huge: woman ? 13.5 : 11.5 }[look.eye];
  const wide = look.eye === 'huge' ? w * 1.02 : w;
  const inner = look.eye === 'huge' ? 0.42 : woman ? 0.24 : 0.12;
  const white = new Path2D(); white.moveTo(-wide * 0.52, -h * 0.16); white.quadraticCurveTo(-wide * 0.1, -h * 0.72, wide * 0.52, -h * inner); white.lineTo(wide * 0.4, h * 0.34); white.quadraticCurveTo(0, h * 0.6, -wide * 0.36, h * 0.36); white.closePath();
  g.fillStyle = '#fbf6f4'; g.fill(white);
  g.save(); g.clip(white);
  g.fillStyle = 'rgba(60,30,90,0.35)'; g.fillRect(-9, -h, 18, h * 0.62);
  const r = wide * (look.eye === 'huge' ? 0.4 : 0.34);
  g.fillStyle = dark; g.fill(disc(0.6, 0, r * 1.14, h * 0.56));
  g.fillStyle = eyes; g.fill(disc(0.6, 0.4, r * 0.92, h * 0.48));
  g.fillStyle = mix(eyes, '#ffffff', 0.55); g.fill(disc(0.6, h * 0.27, r * 0.66, h * 0.2));
  g.fillStyle = dark; g.fill(disc(0.6, -h * 0.04, r * 0.42, h * 0.24));
  g.restore();
  g.fillStyle = '#ffffff'; g.fill(disc(0.6 - r * 0.42 * side, -h * 0.2, r * 0.38, h * 0.13)); if (look.eye !== 'sharp') g.fill(disc(0.6 + r * 0.45 * side, h * 0.2, r * 0.2, h * 0.07));
  // The upper lid is the boldest line in the face.
  const lid = new Path2D(); const thick = (look.eye === 'deep' ? 1.7 : 2.3) * (woman ? 1.15 : 1);
  lid.moveTo(-wide * 0.5 - (woman ? 2.6 : 0.6), -h * (woman ? 0.42 : 0.2)); lid.quadraticCurveTo(-wide * 0.1, -h * 0.78 - thick * 0.5, wide * 0.56, -h * inner - thick * 0.3); lid.quadraticCurveTo(-wide * 0.1, -h * 0.72 + thick * 0.75, -wide * 0.5, h * 0.02); lid.closePath();
  g.fillStyle = dark; g.fill(lid);
  g.restore();
}
function face(g, look, pen, who) {
  const { woman, skin } = who;
  const dark = mix(skin, '#3a1248', 0.5);
  pen(woman ? svg('M-15,-10C-15,-27 17,-27 17.6,-9C18,-5 16.6,-3 17,1C18,5 17.4,9 15.4,13C13.4,17.6 11,21.4 8.4,23C6,24.2 2,21 -4,15.6C-10,11 -15,4 -15,-10Z') : svg('M-15,-10C-15,-27 17,-27 18,-9C18.5,-5 17,-3 17.4,1C18.6,5 18,10 16.6,14.4C15.4,19.4 12.6,24.4 9.4,25.6C5,26.6 -2,23.4 -7,17.6C-12,12 -15,4 -15,-10Z'), skin, { less: look.shade === 'black' ? 0.5 : 1 });
  if (who.paint) pen.glow(who.paint, 1.7, 0.8);
  const y = look.eye === 'huge' ? 4 : 2.4;
  eye(g, look, who, 1.6, y, look.eye === 'huge' ? 9.4 : 9, 1); eye(g, look, who, 13.4, y, look.eye === 'huge' ? 5.6 : 5.4, -1);
  const brow = look.eye === 'huge' ? -6.4 : -5; const wide = woman ? 1.6 : 2.8;
  pen.line([[-4.6, brow + (woman ? -0.4 : 0.6)], [1.6, brow - 1.2], [6.8, brow + 2.3]], who.brow, wide); pen.line([[16.8, brow - 0.4], [14, brow], [11.2, brow + 2.3]], who.brow, wide * 0.9);
  if (look.eye === 'huge') { g.globalAlpha = 0.45; g.fillStyle = '#ff6a6a'; g.fill(disc(-3.4, 12, 3.6, 2)); g.fill(disc(14.4, 12, 2.2, 2)); g.globalAlpha = 1; pen.line([[7.6, 15], [9.4, 16.4], [11.4, 15]], dark, 1.5); }
  else { pen.line([[10.2, 5.4], [11.6, 10], [9.6, 10.8]], dark, 1.1); pen.line([[6.4, 16.6], [9.6, 16.2], [12, 16.8]], mix(dark, '#200814', 0.5), woman ? 1.5 : 1.8); if (woman) pen.line([[8.6, 18.6], [10.6, 18.5]], mix(skin, '#c2304a', 0.5), 1.3); }
}

// ---------- The four ----------
const BONE = '#f4e6c8';
const GOLD = '#ffc04a';
export const PEOPLE = {
  fire: {
    name: 'Ember Dancer', element: 'fire', woman: true, skin: '#d08a5e', eyes: '#ffb020', hair: '#ea3a26', brow: '#7c1a1e', build: { shoulders: 12, hips: 7, arm: 62, limb: 0.84 },
    stand: pose({ hip: [-4, -100], lean: 0, near: [-0.4, 0.84], far: [0.4, 0.82], blade: 2.35, feet: [[-22, 0], [16, 0]] }), paint: [[-4, 8], [2, 10], [-2, 13]],
    back(c) {
      const { T, H, w } = c;
      // The long tail of hair, and a sash that burns at its ends.
      for (const [dy, long, wide, k] of [[-16, 112, 24, 0], [-8, 128, 26, 1], [2, 104, 22, 2], [-22, 78, 16, 3]]) c.pen(c.lock(H(-10, dy), c.away(H(-10, dy), long, 34 + dy + w(k)), wide * c.hs, 10 + w(k + 1)), k === 2 ? '#ff7a2c' : this.hair, { rim: k === 3 });
      c.strands(H(-10, -10), 120, 40, this.hair);
      for (const k of [0, 1]) c.pen(tube([T(-8, -2), c.away(T(-8, -2), 40, 24 + k * 14 + w(k)), c.away(T(-8, -2), 74 + k * 12, 34 + k * 30 + w(k + 1.5))], [8, 13, 2]), k ? GOLD : '#ff7a2c', { bright: true });
    },
    legs(c, l, near) { c.leg(l, near ? '#d08a5e' : '#b8744e', near ? 21 : 20); c.wrap(l, 0.1, 0.62, '#5a1f3a', 22); c.shin(l, BONE); c.boot(l, '#4a2030'); if (near) c.band(l.from, l.joint, 0.78, GOLD, 18); },
    body(c) {
      const { T, pen } = c;
      c.torso([[-13, -47], [12, -48], [15, -33], [9, -15], [13, 4], [0, 10], [-13, 4], [-8, -16], [-12, -34]]);
      pen.line([T(2, -20), T(1, -8)], c.dark(this.skin), 1.3); pen.glow([T(4, -22), T(8, -17), T(4, -12)], 1.8);
      pen(poly([T(-13, -42), T(1, -38), T(14, -43), T(16, -30), T(10, -23), T(-10, -24)]), '#c8242e', { rim: true });
      pen(poly([T(-13, -48), T(-7, -49), T(6, -25), T(-1, -25)]), '#8e1a30', { line: 0.7 }); pen(poly([T(-10, -27), T(11, -27), T(10, -22), T(-9.5, -22)]), GOLD, { line: 0.7 });
      pen(poly([T(-14, -4), T(13, -4), c.drop(T(20, 26), 1), T(9, 16), c.drop(T(5, 42), 1), T(-3, 18), c.drop(T(-20, 40), 2), T(-17, 14)]), '#c8242e', { rim: true });
      pen(poly([T(-13.5, -8), T(12.5, -8), T(14, 0), T(-15, 0)]), GOLD, { line: 0.8 }); pen(c.at(disc(0, 0, 4.4), T(7, -4)), BONE, { line: 0.7 });
    },
    arms(c, l, near) { c.arm(l, this.skin, 12.5); c.band(l.from, l.joint, 0.5, GOLD, 13); c.wrap({ from: l.joint, joint: l.joint, end: l.end }, 0.3, 0.9, near ? BONE : '#cdb898', 12.5); },
    hair_(c) { c.cap(this.hair); for (const [a, b, k] of [[[-3, -23], [-3, 2], -3], [[6, -24], [7, -5], 2], [[12, -22], [18, -2], 3]]) c.pen(c.lock(a, b, 10, k), this.hair, { line: 0.8 }); c.pen(c.lock([-12, -10], [-10, 20], 9, -3), this.hair, { line: 0.8 }); },
    crown(c) {
      const { pen } = c;
      // The skull of a wolf, pushed up like a visor.
      for (const x of [-12, 2]) pen(poly([[x - 5, -31], [x - 7, -51], [x + 8, -33]]), '#5a2030');
      pen(poly([[-16, -21], [-13, -33], [0, -39], [13, -35], [20, -29], [35, -27], [36, -20], [21, -18], [8, -21], [-4, -19]]), BONE, { rim: true });
      for (const x of [18, 25, 32]) pen(poly([[x - 2.6, -20], [x + 2.6, -20], [x + 0.4, -13]]), BONE, { line: 0.6 });
      pen(poly([[2, -31], [13, -30], [9, -24], [3, -25]]), '#2a0d18', { line: 0.4, flat: true }); pen.glow([[5, -28.5], [10, -28]], 2.6); pen.line([[-12, -27], [-4, -32]], '#d8322e', 2.4);
    },
    weapon(c) { const { pen } = c; pen(tube([[-16, 0], [16, 0]], [6, 6]), '#6a2c30'); pen(blob([[16, -5], [52, -12], [96, -31], [76, -2], [48, 9], [16, 6]], 7), '#fff0dc', { rim: true }); pen.glow([[24, 0], [50, -3], [76, -13]], 2.6); pen(poly([[13, -9], [19, -9], [19, 9], [13, 9]]), GOLD, { line: 0.8 }); },
  },
  earth: {
    name: 'Stone Bearer', element: 'earth', woman: false, skin: '#7a4c38', eyes: '#8ae04a', hair: '#e8e0d0', brow: '#d8cfc0', build: { shoulders: 28, hips: 14, arm: 74, limb: 1.62 },
    stand: pose({ hip: [0, -95], lean: 0.06, near: [-0.62, 0.74], far: [0.66, 0.66], feet: [[-40, 0], [36, 0]] }), paint: [[-6, 9], [1, 11], [1, 15]],
    back(c) { const { T, w } = c; c.pen(blob([T(-40, -54), T(0, -64), T(34, -54), T(24, 0), c.drop(T(-16, 40), 1), c.away(T(-40, 20), 20, 26 + w(1)), T(-48, -18)], 7), '#3f7a3c', { rim: true }); },
    legs(c, l, near) { c.leg(l, near ? '#4a5a4c' : '#36463e', 31); c.shin(l, '#a8a4b4', 28); c.boot(l, '#8a8698', 1.45); },
    body(c) {
      const { T, pen } = c; const dark = c.dark(this.skin);
      c.torso([[-28, -50], [28, -50], [31, -34], [21, -12], [20, 5], [-20, 5], [-21, -12], [-31, -34]]);
      pen.line([T(-20, -31), T(-6, -27), T(4, -31), T(16, -27), T(25, -32)], dark, 2.2); pen.line([T(4, -44), T(4, -6)], dark, 1.6); for (const y of [-19, -11]) pen.line([T(-7, y), T(15, y)], dark, 1.5);
      pen.glow([T(-22, -41), T(-13, -37), T(-19, -31)], 2.4); pen(poly([T(20, -52), T(28, -48), T(-16, -2), T(-24, -7)]), '#7a5234', { line: 0.8 });
      pen(poly([T(-22, -5), T(22, -5), T(27, 22), T(10, 32), T(0, 20), T(-12, 33), T(-27, 20)]), '#c89a58', { rim: true }); pen(poly([T(-22, -8), T(22, -8), T(23, 2), T(-23, 2)]), '#7a5234', { line: 0.8 });
      pen(poly([T(-6, -10), T(8, -10), T(10, 4), T(1, 11), T(-8, 4)]), '#a8a4b4'); pen.glow([T(-2, -3), T(1, 3), T(5, -3)], 2);
    },
    arms(c, l, near) {
      const { pen } = c; c.arm(l, this.skin, 21);
      const [x, y] = l.end; const a = Math.atan2(y - l.joint[1], x - l.joint[0]);
      c.turn([x, y], a, c.limb, () => { pen(poly([[-34, -13], [-12, -19], [10, -17], [18, -3], [12, 15], [-8, 18], [-34, 12]]), near ? '#aaa6b6' : '#827e90', { rim: near }); pen.glow([[-24, -4], [-12, 3], [-5, -6], [6, 3]], 2.8); });
      const s = l.from; c.turn(s, 0, c.limb, () => pen(poly([[-20, 8], [-18, -10], [-4, -19], [13, -14], [20, 8], [4, 13]]), near ? '#aaa6b6' : '#827e90', { rim: near }));
    },
    hair_(c) { const { pen } = c; pen(svg('M-11,8C-10,20 0,34 9,36C16,34 18,22 17,12C14,14 12,13.4 9.4,13.6C5,13.6 3,15 -1,13Z'), this.hair, { line: 0.8 }); pen.line([[6.4, 18.4], [9.6, 17.8], [12.4, 18.4]], '#5a2a2a', 1.8); pen(c.lock([4, 28], [9, 48], 8, 1), this.hair, { line: 0.8 }); pen(c.lock([-13, -8], [-17, 26], 10, 2), this.hair, { line: 0.8 }); c.cap(this.hair); },
    crown(c) {
      const { pen } = c;
      for (const s of [-1, 1]) pen(tube([[2 + s * 13, -22], [2 + s * 32, -25], [2 + s * 43, -42], [2 + s * 36, -60]], [13, 13, 9, 1]), BONE, { rim: s < 0 });
      pen(poly([[-17, -10], [-18, -25], [-6, -35], [11, -35], [21, -24], [20, -9], [11, -12], [8, -4], [3, -12]]), BONE, { rim: true }); pen.glow([[-9, -24], [1, -20], [6, -26], [14, -21]], 2.2);
    },
  },
  water: {
    name: 'Tide Spear', element: 'water', woman: false, skin: '#b0764e', eyes: '#39b8ff', hair: '#1f3f9a', brow: '#14245a', build: { shoulders: 18, hips: 8, arm: 66, limb: 1.06 }, back_: true,
    stand: pose({ hip: [-2, -100], lean: 0, near: [-0.72, 0.36], far: [0.42, 0.84], blade: -1.62, feet: [[-22, 0], [20, 0]] }), blades: { wind: -0.12, strike: 0.02, follow: 0.12, cast: -1.72, hurt: -1.9, air: -2.2, land: -1 }, paint: [[-5, 7], [0, 9], [-4, 11], [0, 13]],
    back(c) {
      const { T, H, w } = c;
      for (const [long, wide, k, y] of [[84, 19, 0, -22], [100, 17, 1, -18], [70, 14, 2, -26]]) c.pen(c.lock(H(-9, y), c.away(H(-9, y), long, 40 + k * 8 + w(k)), wide * c.hs, 12 + w(k)), k === 1 ? '#3f8ae8' : this.hair, { rim: k === 2 });
      c.strands(H(-9, -20), 92, 50, this.hair);
      for (const k of [0, 1]) c.pen(poly([T(-14, -30), T(6 - k * 10, -4), c.away(T(-4, 0), 6 + k * 34, 62 + w(k)), c.away(T(-14, 0), 30 + k * 32, 52 - k * 14 + w(k + 1))]), k ? '#1f62b8' : '#174a92', { rim: k === 1 });
    },
    legs(c, l, near) { c.leg(l, near ? '#e4eef4' : '#b0c4d8', 29, 21); c.shin(l, '#2a6ac0', 17); c.boot(l, '#1c2e5e'); },
    body(c) {
      const { T, pen } = c; const dark = c.dark(this.skin);
      c.torso([[-19, -48], [19, -49], [19, -34], [13, -14], [12, 4], [-12, 4], [-12, -14], [-18, -34]]);
      pen.line([T(-7, -30), T(4, -28), T(15, -31)], dark, 1.8); pen.line([T(5, -44), T(4, -6)], dark, 1.4); for (const y of [-21, -14]) pen.line([T(-4, y), T(11, y)], dark, 1.2);
      pen(poly([T(-20, -50), T(-5, -51), T(-8, -28), T(-6, -2), T(-14, 4), T(-13, -14), T(-19, -34)]), '#2a78d4', { rim: true }); pen(poly([T(20, -50), T(14, -50), T(16, -30), T(11, -4), T(14, -4), T(20, -34)]), '#2a78d4');
      pen.line([T(-5, -50), T(-8, -28), T(-6, -3)], '#e8f8ff', 2); pen.line([T(-6, -47), T(4, -40), T(14, -47)], '#24305a', 1.6); for (const [x, y] of [[-2, -43], [4, -40], [9, -43]]) pen(poly([T(x - 2.4, y), T(x + 2.4, y), T(x, y + 7)]), BONE, { line: 0.5, flat: true });
      pen(poly([T(-14, -5), T(13, -5), c.drop(T(15, 20), 1), c.drop(T(7, 34), 1), T(0, 14), T(-15, 12)]), '#1f62b8'); pen(poly([T(-14, -7), T(13, -7), T(13.5, 2), T(-14.5, 2)]), '#7fe0ff', { line: 0.8 });
    },
    arms(c, l, near) { c.arm(l, this.skin, 15); c.wrap({ from: l.joint, joint: l.joint, end: l.end }, 0.2, 0.86, near ? '#e4eef4' : '#b0c4d8', 14.5); if (near) c.band(l.from, l.joint, 0.55, '#7fe0ff', 15.5); },
    hair_(c) { c.cap(this.hair); for (const [a, b, k] of [[[-4, -23], [-8, -1], -3], [[4, -25], [3, -5], 3], [[10, -25], [12, -5], 2], [[14, -22], [22, -5], 3]]) c.pen(c.lock(a, b, 9, k), this.hair, { line: 0.8 }); },
    crown(c) {
      const { pen } = c;
      // A crest of fins, held by a band of teeth.
      pen(blob([[-17, -16], [-34, -40], [-20, -36], [-20, -54], [-6, -40], [4, -54], [8, -34], [2, -26]], 9), '#38a8e8', { rim: true }); for (const p of [[[-14, -22], [-27, -37]], [[-10, -26], [-17, -47]], [[-2, -28], [1, -46]]]) pen.line(p, '#d8f8ff', 1.4);
      pen(svg('M-18,-14C-14,-26 10,-32 20,-19L19,-13C8,-25 -10,-20 -16,-8Z'), BONE, { line: 0.8 }); pen.glow([[2, -23], [5, -20], [8, -22]], 2);
    },
    weapon(c) {
      const { pen } = c; pen(tube([[-66, 0], [70, 0]], [4.6, 4.6]), '#7a5a4a'); pen(blob([[66, -5], [84, -15], [118, -1], [84, 12], [66, 5]], 8), '#e0f6ff', { rim: true }); pen(tube([[70, -4], [82, -20], [98, -22]], [6, 6, 1]), '#38a8e8'); pen(tube([[70, 4], [82, 18], [96, 20]], [6, 6, 1]), '#38a8e8');
      pen.glow([[74, 0], [104, -1]], 2.6); pen(poly([[60, -5], [70, -5], [70, 5], [60, 5]]), GOLD, { line: 0.7 });
    },
  },
  air: {
    name: 'Wind Slinger', element: 'air', woman: true, skin: '#f0c4a0', eyes: '#8a6aff', hair: '#e6ecf8', brow: '#8a90b8', build: { shoulders: 12, hips: 7, arm: 62, limb: 0.8 },
    stand: pose({ hip: [-2, -101], lean: 0, near: [-0.4, 0.84], far: [0.4, 0.8], blade: 1.4, feet: [[-16, 0], [16, 0]] }), blades: { wind: -2.2, strike: 0.1, follow: 0.8, cast: -2 }, paint: [[-3, 9], [1, 8]],
    back(c) {
      const { T, H, w } = c;
      for (const [k, long, dy] of [[0, 62, 66], [1, 78, 44], [2, 82, 22], [3, 74, 2]]) c.pen(c.lock(T(-8, -44), c.away(T(-8, -44), long, dy + w(k)), 22, 6), ['#5fb8b0', '#8fdcd0', '#c4f4ea', '#f4fffc'][k], { rim: k === 0 });
      c.pen(c.lock(H(-10, 4), c.away(H(-10, 4), 56, 74 + w(2)), 15 * c.hs, -8 + w(1)), this.hair, { rim: true });
    },
    legs(c, l, near) { c.leg(l, near ? '#4a4a86' : '#3a3a6e', 20); c.wrap(l, 0.66, 0.96, '#e8f4f4', 18, true); c.shin(l, '#e8f4f4', 15); c.boot(l, '#5a5a9a'); },
    body(c) {
      const { T, pen } = c;
      c.torso([[-13, -47], [12, -48], [15, -33], [9, -15], [13, 4], [0, 9], [-13, 4], [-8, -16], [-12, -34]]);
      pen(poly([T(-9, -50), T(8, -51), T(13, -44), T(16, -32), T(10, -15), T(14, 4), c.drop(T(23, 34), 1), T(4, 18), c.drop(T(-22, 28), 2), T(-14, 3), T(-9, -16), T(-13, -34)]), '#7fd8cc', { rim: true });
      pen(poly([T(3, -51), T(8, -51), T(13, -44), T(9, -20), T(11, 16), T(4, 18), T(2, -18)]), '#f0fffc', { line: 0.6 }); pen(poly([T(-10, -18), T(10.5, -18), T(11, -10), T(-10.5, -10)]), '#5a5a9a', { line: 0.8 }); pen(poly([T(-7, -57), T(8, -58), T(9, -48), T(-9, -47)]), '#4a4a86', { line: 0.8 });
      pen.glow([T(5, -42), T(8, -36), T(5, -30)], 1.8);
    },
    arms(c, l, near) { c.arm(l, this.skin, 12); c.wrap({ from: l.joint, joint: l.joint, end: l.end }, -0.02, 0.92, near ? '#4a4a86' : '#3a3a6e', 13); if (near) for (const [k, col] of [[0, '#8fdcd0'], [1, '#f4fffc']]) c.pen(c.lock(l.from, [l.from[0] - 13 + k * 10, l.from[1] + 21 - k * 3], 13, 2), col, { line: 0.7 }); },
    hair_(c) { c.pen(c.lock([-12, -12], [-15, 24], 13, -4), this.hair, { line: 0.8 }); c.cap(this.hair); for (const [a, b, k] of [[[-3, -24], [-6, 0], -4], [[5, -24], [4, -4], 2], [[12, -23], [19, 0], 4]]) c.pen(c.lock(a, b, 11, k), this.hair, { line: 0.8 }); c.pen(c.lock([-9, -6], [-5, 26], 6, 2), this.hair, { line: 0.7 }); },
    crown(c) {
      const { pen } = c;
      // Feathers in a fan behind the skull of a small bird.
      for (const [x, y, k] of [[-34, -30, 0], [-28, -46, 1], [-14, -57, 2]]) pen(c.lock([-7, -23], [x, y], 11, 3), ['#5a5a9a', '#8fdcd0', '#f4fffc'][k], { line: 0.8 });
      pen(blob([[-12, -20], [-8, -33], [6, -34], [17, -27], [30, -14], [15, -20], [2, -20]], 8), BONE, { rim: true }); pen(disc(6, -27, 3.6), '#241a40', { line: 0.4, flat: true }); pen.glow([[5.4, -27], [7, -27]], 2.4);
    },
    weapon(c) { const { pen, t } = c; const y = Math.sin(t * 5) * 5; for (const s of [-1, 1]) pen(tube([[0, 0], [24, y + s * 5], [48, y + s * 4]], [2.4, 2.4, 2.4]), '#5a5a9a', { line: 0.5 }); pen(disc(54, y, 9), '#dffcf6', { rim: true }); pen.glow([[50, y - 2], [54, y + 3], [58, y - 2]], 2); light(c.g, 54, y, 22, '#5fe0d0', 0.7); },
  },
};

/** Paints one warrior with their feet at 0, 0. `role` is hero, foe or stand. `power` lights them up. */
export function paintPerson(g, key, style, { role = 'stand', t = 0, wind = 0.15 } = {}) {
  const who = PEOPLE[key]; const look = LOOKS[style]; const glow = LIGHT[who.element];
  const pen = penOf(g, look, glow);
  const p = poseAt(who, role, t); const { build } = who; const chibi = style === 'chibi';
  const legs = look.legs; const u = look.torso / 50;
  const wide = chibi ? 0.74 : 1; const [torso, arm, leg] = [look.torso, build.arm * (chibi ? 0.6 : 1), 100 * legs];
  const hip = [p.hip[0] * wide, p.hip[1] * legs + Math.sin(t * 3.1) * 1.4];
  const L = (x, y) => [hip[0] + x * Math.cos(p.lean) - y * Math.sin(p.lean), hip[1] + x * Math.sin(p.lean) + y * Math.cos(p.lean)];
  const T = (x, y) => L(x * wide, y * u);
  const chest = L(0, -torso * 0.92);
  const hand = (side, [x, y], bend) => reach(L(side * build.shoulders * wide, -torso * 0.88), [chest[0] + x * arm, chest[1] + y * arm], arm / 2, bend);
  const foot = (side, [x, y]) => reach(L(side * build.hips * wide, 0), [x * wide, y * legs - 6], leg / 2, -1);
  const [near, far, nearFoot, farFoot] = [hand(-1, p.near, p.near[1] < -0.2 ? -1 : 1), hand(1, p.far, p.far[1] < -0.2 ? 1 : -1), foot(-1, p.feet[0]), foot(1, p.feet[1])];
  const hs = look.head * (who.woman ? 0.96 : 1); const headAt = L(3 * wide, -torso - (chibi ? 30 : 7) - 19 * hs * (chibi ? 0.55 : 1)); const headTurn = p.lean * 0.4 + p.head;
  const H = (x, y) => [headAt[0] + hs * (x * Math.cos(headTurn) - y * Math.sin(headTurn)), headAt[1] + hs * (x * Math.sin(headTurn) + y * Math.cos(headTurn))];
  const k = look.thick * (chibi ? 1 : 1);
  const mid = (a, b, q) => [lerp(a[0], b[0], q), lerp(a[1], b[1], q)];
  const c = {
    g, pen, look, t, T, H, hs, limb: chibi ? 0.72 : 1,
    w: (n) => Math.sin(t * 5 + n * 1.3) * (4 + wind * 7),
    dark: (color) => mix(color, '#3a1248', 0.45),
    lock: (a, b, wide_, bend) => lock(look, a, b, wide_, bend),
    /** Where cloth or hair goes that hangs down when still and streams back in the wind. */
    away: ([x, y], long, down) => { const q = chibi ? 0.62 : 1; return [x - long * q * (0.62 + wind * 0.6), y + down * q * (1 - wind * 0.75) + (1 - wind) * long * 0.18 * q]; },
    drop: ([x, y], n) => [x - wind * 16 + Math.sin(t * 4 + n * 2) * 2, y],
    strands: ([x, y], long, down, color) => { if (look.lock !== 'flow') return; for (let i = 0; i < 9; i++) { const [ex, ey] = c.away([x, y], long * (1 + (i % 4) * 0.12), down + (i - 4) * 7 + c.w(i * 0.6)); const q = new Path2D(); q.moveTo(x, y + (i - 4) * 1.6); q.quadraticCurveTo(lerp(x, ex, 0.5), lerp(y, ey, 0.5) - 9 + i * 1.6, ex, ey); g.strokeStyle = mix(color, i % 3 ? '#fff0d8' : '#30104a', 0.42); g.lineWidth = i % 3 ? 1.1 : 1.6; g.lineCap = 'round'; g.stroke(q); } },
    at: (path, [x, y]) => { const o = new Path2D(); o.addPath(path, new DOMMatrix([1, 0, 0, 1, x, y])); return o; },
    turn: ([x, y], a, s, paint) => { g.save(); g.translate(x, y); g.rotate(a); g.scale(s, s); paint(); g.restore(); },
    torso: (points) => pen(blob(points.map(([x, y]) => T(x, y)), 7), who.skin, { rim: true }),
    leg: (l, color, thigh, knee = thigh * 0.74) => pen(tube([l.from, l.joint, l.end], [thigh * k, knee * 1.08 * k, thigh * 0.5 * k]), color, { rim: true }),
    arm: (l, color, w_) => { pen(tube([l.from, mid(l.from, l.joint, 0.5), l.joint, l.end], [w_ * k * 1.08, w_ * k * 1.06, w_ * k * 0.86, w_ * k * 0.7]), color, { rim: true }); const a = Math.atan2(l.end[1] - l.joint[1], l.end[0] - l.joint[0]); c.turn(l.end, a, (0.62 + w_ * 0.028) * (chibi ? 1.05 : 0.92), () => { pen(blob([[-5, -4.6], [4, -5.6], [9.5, -3], [9.5, 3.4], [3, 5.6], [-5, 4]], 6), color); pen.line([[3, 0], [9, 0.4]], c.dark(color), 1); }); },
    shin: (l, color, w_ = 16) => pen(tube([mid(l.joint, l.end, 0.22), mid(l.joint, l.end, 0.5), l.end], [w_ * k * 1.05, w_ * k * 1.02, w_ * k * 0.76]), color, { rim: true }),
    boot: (l, color, s = 1) => c.turn(l.end, 0, s * (chibi ? 0.8 : 0.9), () => pen(blob([[-9, 7 / s], [-9, -5], [3, -7], [10, -1], [22, 3], [22, 7 / s]], 8), color)),
    band: (a, b, q, color, w_) => { const [m, n] = [mid(a, b, q - 0.035), mid(a, b, q + 0.035)]; pen(tube([m, n], [w_ * k * 1.06, w_ * k * 1.06]), color, { line: 0.8 }); },
    /** Cloth around the upper leg, or the lower arm. */
    wrap: (l, a, b, color, w_, low = false) => { const [from, to] = low ? [l.joint, l.end] : l.from === l.joint ? [l.joint, l.end] : [l.from, l.joint]; pen(tube([mid(from, to, low ? 0 : a), mid(from, to, low ? 0.4 : b)], [w_ * k * 1.06, w_ * k * 0.92]), color, { line: 0.8 }); },
    cap: (color) => { pen(svg('M-13,14C-26,-10 -14,-32 4,-31C19,-31 23,-15 19,-5C16,-15 9,-19 2,-18C-6,-17 -9,-8 -10,3Z'), color, { line: 0.9, rim: true }); if (look.shade !== 'black') { g.save(); g.globalAlpha = 0.5; pen.line([[-14, -13], [-8, -20], [0, -22.5]], mix(color, '#ffffff', 0.7), 2.4); g.restore(); } else pen.line([[-12, -16], [-5, -23], [4, -25]], '#e8e8f4', 1.4); },
  };
  g.save(); if (look.whole) g.scale(look.whole, look.whole);
  // The light of the element behind the body.
  light(g, hip[0], hip[1] - 30, 105, glow[2], 0.26 + 0.35 * wind);
  who.back(c);
  who.arms(c, far, false); who.legs(c, farFoot, false); who.legs(c, nearFoot, true);
  pen(tube([L(0, -torso * 0.9), H(-2, 12)], [(who.woman ? 9.5 : 12) * build.limb ** 0.5 * k, (who.woman ? 9 : 12) * build.limb ** 0.5 * k]), mix(who.skin, '#3a1248', 0.22), { line: 0.8 });
  who.body(c);
  g.save(); g.translate(...headAt); g.rotate(headTurn); g.scale(hs, hs); face(g, look, pen, who); who.hair_(c); who.crown(c); g.restore();
  if (who.weapon) { g.save(); g.translate(...near.end); g.rotate(p.blade); if (chibi) g.scale(0.74, 0.74); who.weapon(c); g.restore(); }
  who.arms(c, near, true);
  // The spell gathers in the raised hand.
  if (role === 'hero') { const call = smooth(part(t, 2.35, 2.7)) * (1 - smooth(part(t, 3.3, 3.8))); if (call > 0) { const [x, y] = far.end; light(g, x, y, 54 * call, glow[2], 1); light(g, x, y, 26 * call, glow[0], 1); } }
  g.restore();
  return { headAt: headAt.map((v) => v * (look.whole ?? 1)) };
}

// Pictures of people who only stand, for crowds and trails.
const kept = new Map();
export function still(key, style, { role = 'stand', t = 0, wind = 0.15 }, color) {
  const id = [key, style, role, t.toFixed(2), wind, color ?? ''].join();
  if (!kept.has(id)) {
    const c = canvas(520, 480); const g = c.getContext('2d'); g.setTransform(1.4, 0, 0, 1.4, 280, 440); paintPerson(g, key, style, { role, t, wind });
    if (color) { g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = color; g.fillRect(0, 0, 520, 480); }
    kept.set(id, c);
  }
  return kept.get(id);
}
export const drawStill = (g, picture, x, y, flip, scale = 1) => { g.save(); g.translate(x, GROUND + y); g.scale(flip ? -scale : scale, scale); g.drawImage(picture, -200, -440 / 1.4, 520 / 1.4, 480 / 1.4); g.restore(); };
