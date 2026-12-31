/* global Path2D */
// The spirit night of A2 in four hands, and its effects in the colours of each element.
import { blast, runes, slash } from '../styles/spirit.js';
import { canvas, crescent, embers, GROUND, H, light, out, part, poly, rnd, smooth, sparks, streak, TARGET, TAU, W } from '../styles/stage.js';
import { LIGHT } from './people.js';

function gradient(g, colors, end = 300) { const s = g.createLinearGradient(0, 0, 0, end); colors.forEach((c, i) => s.addColorStop(i / (colors.length - 1), c)); g.fillStyle = s; g.fillRect(-20, -20, W + 40, H + 40); }
function stars(g, count, big = 1) { for (let i = 0; i < count; i++) { g.globalAlpha = 0.25 + 0.7 * rnd(i, 9); g.fillStyle = '#eef4ff'; g.beginPath(); g.arc(rnd(i, 7) * W, rnd(i, 8) * 230, (0.5 + rnd(i, 2) * 0.9) * big, 0, TAU); g.fill(); } g.globalAlpha = 1; }
function moon(g, x, y, r, color, halo) { light(g, x, y, r * 3.4, halo, 0.8); g.fillStyle = color; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); }
function clouds(g, list, colors, line) {
  for (const [x, y, size, seed] of list) {
    const puffs = Array.from({ length: 12 }, (_, i) => [x + (rnd(i, seed) - 0.5) * size * 2, y - rnd(i, seed + 1) * size * 0.8 * (1 - Math.abs(rnd(i, seed) - 0.5) * 1.6), size * (0.22 + 0.2 * rnd(i, seed + 2))]);
    const draw = (color, dx, dy, k) => { g.fillStyle = color; for (const [a, b, r] of puffs) { g.beginPath(); g.arc(a + dx, b + dy, r * k, 0, TAU); g.fill(); } };
    if (line) draw(line, 0, -1, 1.06);
    colors.forEach((c, i) => draw(c, i * 5, -i * 8, 1 - i * 0.17));
  }
}
function ridge(g, y, high, color, seed, step, line) { const p = new Path2D(); p.moveTo(-20, H + 20); for (let x = -20; x <= W + 60; x += step) p.lineTo(x, y - high * rnd(x, seed)); p.lineTo(W + 60, H + 20); g.fillStyle = color; g.fill(p); if (line) { g.strokeStyle = line; g.lineWidth = 3; g.lineJoin = 'round'; g.stroke(p); } }
function road(g, land, path, line) { g.fillStyle = land; g.fillRect(-20, 284, W + 40, 160); g.fillStyle = path; g.fill(poly([[-20, 306], [W + 20, 301], [W + 20, 356], [-20, 362]])); if (line) { g.strokeStyle = line; g.lineWidth = 3; g.beginPath(); g.moveTo(-20, 284); g.lineTo(W + 20, 284); g.stroke(); } }
function aurora(g, t, bands, alpha = '40') {
  g.save(); g.globalCompositeOperation = 'lighter';
  bands.forEach(([c, y, k]) => { for (let x = -20; x < W + 20; x += 10) { const top = y + Math.sin(x * 0.012 + t * 0.35 + k) * 26 + Math.sin(x * 0.03 - t * 0.5 + k) * 9; const h = 78 + 34 * Math.sin(x * 0.05 + t * 0.9 + k); const l = g.createLinearGradient(0, top, 0, top + h); l.addColorStop(0, `${c}00`); l.addColorStop(0.25, `${c}${alpha}`); l.addColorStop(1, `${c}00`); g.fillStyle = l; g.fillRect(x, top, 11, h); } });
  g.restore();
}
const BANDS = [['#2affc0', 60, 0], ['#5a8aff', 96, 2], ['#d04aff', 40, 4]];

export const WORLDS = {
  shonen: {
    name: '1: Battle anime', note: 'Bold ink, two hard tones and sharp hair, like an action series. The closest to B1.',
    paint(g) {
      gradient(g, ['#0d0a3a', '#3a1a7a', '#8a3a9a', '#e8708a']); stars(g, 110); moon(g, 500, 88, 50, '#fff4d8', '#ff9ad0');
      clouds(g, [[90, 290, 110, 3], [330, 300, 80, 12], [580, 286, 120, 22]], ['#4a2a86', '#8a4aa8', '#e08ab8'], '#1a0c30');
      ridge(g, 290, 52, '#2a1458', 31, 34, '#170b20'); road(g, '#261650', '#4a3080', '#170b20');
      g.strokeStyle = '#170b20'; g.lineWidth = 2; g.globalAlpha = 0.5; for (let i = 0; i < 40; i++) { const [x, y] = [rnd(i, 41) * W, 296 + rnd(i, 42) * 96]; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 10 + rnd(i, 43) * 24, y); g.stroke(); } g.globalAlpha = 1;
    },
    back(g, s) { aurora(g, s.t, BANDS.slice(1), '34'); },
  },
  fantasy: {
    name: '2: Painted fantasy', note: 'Fine coloured lines, soft shading, long flowing hair and jewel eyes, like the art of a modern fantasy game.',
    paint(g) {
      gradient(g, ['#060a2c', '#1a2468', '#4a4aa8', '#c88ad0']); stars(g, 170); moon(g, 330, 122, 82, '#cfcaf0', '#6a84e8');
      g.globalAlpha = 0.25; g.fillStyle = '#9aa4e0'; for (const [x, y, r] of [[300, 100, 20], [356, 140, 26], [340, 86, 11]]) { g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); } g.globalAlpha = 1;
      // Islands that float, with water falling from them.
      for (const [x, y, k] of [[104, 168, 1], [548, 146, 1.2], [462, 214, 0.55]]) {
        const l = g.createLinearGradient(0, y, 0, y + 80 * k); l.addColorStop(0, '#5a5ab0'); l.addColorStop(1, '#2a2a6e'); g.fillStyle = l; g.fill(poly([[x - 62 * k, y], [x + 62 * k, y], [x + 30 * k, y + 30 * k], [x + 6 * k, y + 78 * k], [x - 20 * k, y + 36 * k]]));
        g.fillStyle = '#4a8a9a'; g.beginPath(); g.ellipse(x, y, 64 * k, 9 * k, 0, 0, TAU); g.fill(); g.fillStyle = '#8ad0c0'; g.beginPath(); g.ellipse(x + 8 * k, y - 3 * k, 42 * k, 4 * k, 0, 0, TAU); g.fill();
        const f = g.createLinearGradient(0, y, 0, y + 150 * k); f.addColorStop(0, '#dff4ffb0'); f.addColorStop(1, '#dff4ff00'); g.fillStyle = f; g.fillRect(x + 32 * k, y, 9 * k, 150 * k);
      }
      for (let i = 0; i < 7; i++) light(g, i * 110, 286, 130, '#8a8af0', 0.42, 46);
      const w = g.createLinearGradient(0, 286, 0, H); w.addColorStop(0, '#7a7ad0'); w.addColorStop(0.35, '#34347e'); w.addColorStop(1, '#0f1038'); g.fillStyle = w; g.fillRect(-20, 288, W + 40, 140);
      for (let i = 0; i < 60; i++) { g.globalAlpha = 0.12 + 0.3 * rnd(i, 3); g.fillStyle = '#e4e8ff'; const near = rnd(i, 4); g.beginPath(); g.ellipse(i % 2 ? 330 + (rnd(i, 5) - 0.5) * 170 : rnd(i, 6) * W, 292 + near * 104, 8 + near * 26, 0.8 + near, 0, 0, TAU); g.fill(); } g.globalAlpha = 1;
    },
    back(g, s) { aurora(g, s.t, BANDS, '24'); embers(g, W / 2, 380, W, 320, 22, s.t * 0.35, ['#ffffff', '#ffc8f0', '#a8d8ff'], 0.8); },
  },
  chibi: {
    name: '3: Small heroes', note: 'Big heads and huge eyes on small bodies. Faces and headgear stay clear at game size, but it is the cutest.',
    paint(g) {
      gradient(g, ['#1a1060', '#3a2a9a', '#6a5ad0', '#8ad0e0']); stars(g, 60, 1.7); moon(g, 128, 86, 44, '#fff8d0', '#ffe08a');
      const mound = (x, y, r, c) => { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, r, r * 0.62, 0, Math.PI, 0); g.fill(); };
      for (const [x, r] of [[60, 130], [300, 170], [560, 150]]) mound(x, 290, r, '#4a3aa8'); for (const [x, r] of [[180, 90], [430, 110], [640, 90]]) mound(x, 292, r, '#3a2a8a');
      for (const [x, k, c] of [[44, 1.5, '#ff7ac0'], [596, 1.8, '#5ae0d0'], [540, 0.9, '#ffb05a'], [318, 0.8, '#5ae0d0']]) { light(g, x, 290 - 44 * k, 60 * k, c, 0.6); g.fillStyle = '#e4dcff'; g.fillRect(x - 6 * k, 288 - 40 * k, 12 * k, 42 * k); g.fillStyle = c; g.beginPath(); g.ellipse(x, 292 - 40 * k, 32 * k, 26 * k, 0, Math.PI, 0); g.fill(); g.fillStyle = '#ffffffaa'; for (const [a, b, r] of [[-14, -10, 5], [4, -17, 6], [18, -7, 4]]) { g.beginPath(); g.arc(x + a * k, 292 - 40 * k + b * k, r * k, 0, TAU); g.fill(); } }
      road(g, '#2f7a80', '#7a6ac8'); g.fillStyle = '#3f9a94'; for (let i = 0; i < 26; i++) { g.beginPath(); g.ellipse(rnd(i, 5) * W, i % 2 ? 302 : 366, 16, 8, 0, Math.PI, 0); g.fill(); }
    },
    back(g, s) { aurora(g, s.t, BANDS.slice(0, 2), '2c'); embers(g, W / 2, 380, W, 300, 14, s.t * 0.4, ['#fff0a0', '#ff9ad0', '#8affe0'], 0.9); },
  },
  ink: {
    name: '4: Dark ink', note: 'Heavy black shadows and almost no colour, except for the magic. The grimmest, and the one where the elements stand out most.',
    paint(g) {
      gradient(g, ['#0b0b14', '#1c1c2c', '#4a4a60', '#8a8aa0']); moon(g, 320, 128, 96, '#e8e6ee', '#8a8aa8');
      // Washes of ink, and bare trees.
      for (let i = 0; i < 26; i++) { g.globalAlpha = 0.1; g.fillStyle = '#0a0a12'; g.beginPath(); g.ellipse(rnd(i, 11) * W, 60 + rnd(i, 12) * 210, 60 + rnd(i, 13) * 120, 6 + rnd(i, 14) * 16, 0, 0, TAU); g.fill(); } g.globalAlpha = 1;
      ridge(g, 276, 66, '#2e2e40', 51, 46); ridge(g, 292, 34, '#16161f', 57, 26);
      const branch = (x, y, a, long, wide) => { if (long < 9) return; const [bx, by] = [x + Math.cos(a) * long, y + Math.sin(a) * long]; g.strokeStyle = '#0a0a12'; g.lineCap = 'round'; g.lineWidth = wide; g.beginPath(); g.moveTo(x, y); g.lineTo(bx, by); g.stroke(); const r = rnd(x + y, long); branch(bx, by, a - 0.25 - r * 0.5, long * 0.74, wide * 0.66); branch(bx, by, a + 0.2 + r * 0.5, long * 0.68, wide * 0.6); };
      branch(44, 312, -1.4, 58, 15); branch(606, 312, -1.75, 64, 17);
      road(g, '#101018', '#3a3a4c'); for (let i = 0; i < 70; i++) { g.globalAlpha = 0.5; g.strokeStyle = '#0a0a12'; g.lineWidth = 1 + rnd(i, 23) * 2; const [x, y] = [rnd(i, 21) * W, 304 + rnd(i, 22) * 56]; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 20 + rnd(i, 24) * 50, y - 1); g.stroke(); } g.globalAlpha = 1;
    },
    back(g, s) { for (let i = 0; i < 24; i++) { const k = (s.t * 0.09 + rnd(i, 3)) % 1; g.globalAlpha = 0.7 * Math.sin(k * Math.PI); g.fillStyle = '#0a0a12'; g.save(); g.translate(rnd(i, 5) * W - k * 70, 60 + k * 290); g.rotate(s.t + i); g.fillRect(-3, -1, 6, 2.4); g.restore(); } g.globalAlpha = 1; },
  },
};

// ---------- The beasts of light ----------
const beasts = new Map();
/** Fire calls a horned wolf with a burning mane, Water a dragon of the deep with fins. */
function beastOf(element, style) {
  const id = element + style;
  if (beasts.has(id)) return beasts.get(id);
  const [hot, warm, main, deep] = LIGHT[element]; const dark = style === 'ink';
  const c = canvas(900, 800); const b = c.getContext('2d'); b.translate(450, 470); b.lineJoin = 'round'; b.lineCap = 'round';
  const both = (paint) => { for (const k of [-1, 1]) { b.save(); b.scale(k, 1); paint(); b.restore(); } };
  const shape = (points, color, line = 9) => { const p = poly(points); if (style !== 'fantasy') { b.strokeStyle = dark ? main : style === 'shonen' ? '#170b20' : deep; b.lineWidth = line; b.stroke(p); } b.fillStyle = dark ? '#0b0a14' : color; b.fill(p); if (dark) { b.strokeStyle = warm; b.lineWidth = 4; b.stroke(p); } };
  /** Both halves in one shape, so that no line runs down the middle. */
  const whole = (points, color, line) => shape([...points, ...points.map(([x, y]) => [-x, y]).reverse()], color, line);
  const spike = (x, y, tx, ty, w, color) => { const p = new Path2D(); const [dx, dy] = [tx - x, ty - y]; const d = Math.hypot(dx, dy); const [nx, ny] = [(-dy / d) * w, (dx / d) * w]; p.moveTo(x + nx, y + ny); p.quadraticCurveTo(x + dx * 0.55 + nx * 1.7, y + dy * 0.4 + ny * 1.7, tx, ty); p.quadraticCurveTo(x + dx * 0.4 - nx * 0.2, y + dy * 0.6 - ny * 0.2, x - nx, y - ny); p.closePath(); if (style !== 'fantasy') { b.strokeStyle = dark ? main : style === 'shonen' ? '#170b20' : deep; b.lineWidth = 9; b.stroke(p); } b.fillStyle = dark ? '#0b0a14' : color; b.fill(p); if (dark) { b.strokeStyle = warm; b.lineWidth = 3; b.stroke(p); } };
  both(() => {
    if (element === 'water') {
      for (const [y, tx, ty] of [[60, 330, 150], [10, 390, 30], [-50, 400, -110], [-100, 330, -250]]) { shape([[90, y - 34], [tx, ty], [tx - 90, ty + 50], [100, y + 44]], deep); shape([[96, y - 20], [tx - 34, ty + 8], [100, y + 14]], main, 3); }
      spike(60, -120, 150, -335, 24, warm); spike(24, -130, 40, -300, 15, hot);
    } else {
      for (const [y, tx, ty, w] of [[120, 260, 260, 40], [50, 350, 110, 46], [-20, 390, -60, 46], [-80, 330, -220, 42], [-120, 190, -330, 36]]) { spike(80, y, tx, ty, w, deep); spike(84, y, tx * 0.8, ty * 0.8, w * 0.6, main); }
      spike(76, -120, 240, -350, 27, hot);
    }
  });
    whole([[0, -150], [70, -140], [128, -84], [142, -10], [104, 40], [84, 120], [58, 210], [0, 236]], main);
    whole([[0, -138], [58, -130], [104, -84], [60, -52], [34, 40], [46, 190], [0, 214]], warm, 1);
    if (!dark) whole([[0, -128], [26, -118], [16, 60], [0, 150]], hot, 0.1);
  both(() => {
    b.fillStyle = '#140822'; b.fill(poly([[34, -36], [112, -76], [120, -30], [86, 6], [48, 4]])); b.fillStyle = '#ffffff'; b.fill(poly([[50, -26], [106, -58], [100, -26], [76, -6]]));
    b.fillStyle = '#140822'; b.fill(poly([[4, 118], [30, 96], [34, 140], [10, 158]]));
    for (const [x, y, h] of [[70, 150, 74], [48, 206, 96], [20, 226, 44]]) { b.fillStyle = hot; b.fill(poly([[x - 12, y], [x + 12, y - 6], [x + 2, y + h]])); }
    if (dark) { b.strokeStyle = hot; b.lineWidth = 5; b.stroke(new Path2D('M20 -120L44 -92L24 -60L30 0L14 70M96 -96L124 -40L96 24')); }
  });
  b.setTransform(1, 0, 0, 1, 0, 0); b.globalCompositeOperation = 'destination-in'; const f = b.createLinearGradient(0, 800, 0, 560); f.addColorStop(0, '#0000'); f.addColorStop(1, '#000'); b.fillStyle = f; b.fillRect(0, 0, 900, 800);
  beasts.set(id, c); return c;
}

function star(g, x, y, r, color, alpha) { g.save(); g.globalAlpha = alpha; g.fillStyle = color; g.beginPath(); for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU - Math.PI / 2; const q = i % 2 ? r * 0.28 : r; g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } g.fill(); g.restore(); }

export function under(g, s, element, style) {
  const C = LIGHT[element];
  const on = s.blast < 0 ? smooth(s.call) : 1 - part(s.blast, 1.1, 1.9);
  if (on > 0) { runes(g, TARGET, GROUND + 4, 70 + 50 * on, s.t, C[1], on); light(g, TARGET, GROUND, 170, C[2], on * 0.7, 46); }
  if (style === 'shonen' && !s.calm) { const k = part(s.t, 1.05, 1.3) * (1 - part(s.hit, 0.05, 0.3)); for (let i = 0; i < 24; i++) { const y = 60 + rnd(i, 51) * 260; const x = ((rnd(i, 52) * 900 - s.t * 2600) % 900 + 900) % 900 - 130; g.globalAlpha = k * 0.7; g.fillStyle = i % 3 ? '#ffffff' : C[1]; g.fill(poly([[x, y], [x + 90 + rnd(i, 54) * 130, y - 1.8], [x + 90 + rnd(i, 54) * 130, y + 1.4]])); } g.globalAlpha = 1; }
  if (s.blast <= 0) return;
  const up = out(part(s.blast, 0, 0.6)); const fade = 1 - smooth(part(s.blast, 0.9, 1.7));
  const size = 0.34 + 0.13 * up; const [x, y] = [308, GROUND - 60 - 96 * up];
  light(g, x, y, 260 * up, C[3], 0.9 * fade); light(g, x, y, 190 * up, C[2], 0.4 * fade);
  const beast = beastOf(element, style);
  g.save(); g.translate(x, y); g.rotate(Math.sin(s.t * 1.6) * 0.03);
  for (const [k, a, mode] of [[1, 0.88, 'source-over'], [1.05 + 0.02 * Math.sin(s.t * 5), 0.22, 'lighter']]) { g.globalCompositeOperation = mode; g.globalAlpha = a * fade * part(s.blast, 0, 0.15); g.drawImage(beast, -450 * size * k, -470 * size * k, 900 * size * k, 800 * size * k); }
  g.restore();
  for (const k of [-1, 1]) light(g, x + k * 78 * size, y - 30 * size, 40, C[1], fade * up);
}
export function feet(g, x, t, element, wide) { runes(g, x, GROUND + 3, wide, t, LIGHT[element][1], 0.6); }

export function over(g, s, element, style) {
  const C = LIGHT[element]; const y = GROUND - 82;
  const k = part(s.hit, -0.06, 0.32);
  if (k > 0 && k < 1) {
    const turn = -2.3 + out(k) * 1.5;
    if (style === 'shonen' || style === 'ink') { g.fillStyle = '#0d0716'; g.globalAlpha = 0.9 * (1 - k * k); g.fill(crescent(372, y, 119, turn - 0.6, turn + 2, 62 * (1 - k * 0.5))); g.globalAlpha = 1; }
    if (style === 'ink') for (let i = 0; i < 16; i++) { const a = turn + 1.6 + (rnd(i, 7) - 0.5) * 1.6; const r = 120 + rnd(i, 8) * 70 * out(k); g.globalAlpha = 1 - k; g.fillStyle = '#0d0716'; g.beginPath(); g.ellipse(372 + Math.cos(a) * r, y + Math.sin(a) * r, 3 + rnd(i, 9) * 9, 2 + rnd(i, 9) * 4, a, 0, TAU); g.fill(); } g.globalAlpha = 1;
  }
  slash(g, s, C, 8);
  if (style === 'chibi') for (let i = 0; i < 8; i++) { const q = part(s.hit, 0, 0.6); if (q > 0 && q < 1) { const a = i * 0.8; star(g, 440 + Math.cos(a) * 90 * out(q), y + Math.sin(a) * 70 * out(q), 15 * (1 - q), C[i % 2], 1); } }
  if (style === 'shonen') { const q = part(s.hit, 0, 0.28); if (q > 0 && q < 1) for (const [r, c] of [[72, '#170b20'], [62, C[2]], [44, C[1]], [26, C[0]]]) { const o = []; for (let i = 0; i < 22; i++) { const a = (i / 22) * TAU + 0.3; const d = r * (i % 2 ? 0.42 : 0.7 + 0.5 * rnd(i, 4)) * (0.5 + 0.6 * out(q)) * (1 - q * q); o.push([446 + Math.cos(a) * d, y + 4 + Math.sin(a) * d]); } g.fillStyle = c; g.fill(poly(o)); } }
  const b = s.blast;
  if (b <= 0) return;
  const fade = 1 - smooth(part(b, 0.85, 1.6));
  light(g, TARGET, 190, 250, C[3], 0.4 * fade);
  blast(g, s, { colors: C, width: 60, height: 100, count: 34 });
  if (element === 'water') for (const r of [0, 0.16, 0.32]) { const q = part(b - r, 0, 0.8); if (q > 0 && q < 1) { g.save(); g.globalCompositeOperation = 'lighter'; g.globalAlpha = 1 - q; g.strokeStyle = C[1]; g.lineWidth = 7 * (1 - q); g.beginPath(); g.ellipse(TARGET, GROUND + 4, 170 * out(q), 42 * out(q), 0, 0, TAU); g.stroke(); g.restore(); } }
  // Souls wind around it.
  for (let r = 0; r < 3; r++) for (let i = 0; i < 24; i++) { const q = i / 24; const a = s.t * 5 + r * 2.1 - q * 3; const h = GROUND - out(part(b, 0, 0.9)) * 270 * (1 - q * 0.55); light(g, TARGET + Math.cos(a) * (84 - q * 20), h + Math.sin(a) * 14 + q * 40, 12 * (1 - q) + 2, C[r], fade * (1 - q)); }
  if (style === 'fantasy') sparks(g, TARGET, GROUND - 90, s.calm ? 10 : 30, b, 2.2, 61, (px, py, a, q, i) => { streak(g, px, py, a + Math.sin(q * 9 + i), 9, 5, C[i % 2], 1 - q); light(g, px, py, 14, C[1], 0.6 * (1 - q)); }, { speed: 560, fall: 60 });
  if (style === 'chibi') sparks(g, TARGET, GROUND - 60, s.calm ? 6 : 16, b, 1.6, 63, (px, py, a, q, i) => star(g, px, py, 15 * (1 - q), C[i % 2], 1), { speed: 620, fall: 260 });
  if (style === 'ink' || style === 'shonen') sparks(g, TARGET, GROUND - 10, s.calm ? 5 : 14, b, 1.3, 77, (px, py, a, q, i) => { const r = (5 + rnd(i, 78) * 9) * (1 - q * 0.5); g.save(); g.translate(px + (rnd(i, 79) - 0.5) * 150, py); g.rotate(a + q * 5); g.fillStyle = '#0d0716'; g.fill(poly([[-r, r * 0.4], [-r * 0.4, -r], [r * 0.9, -r * 0.6], [r, r * 0.6], [0, r]])); g.strokeStyle = C[1]; g.lineWidth = 1.5; g.stroke(); g.restore(); }, { speed: 780, fall: 860, from: -2.6, to: -0.5 });
}
