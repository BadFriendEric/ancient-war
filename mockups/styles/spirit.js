/* global Path2D */
// A: today's characters after dark. A1 is a natural night, A2 a night in the world of spirits.
import { drawLevelLodge } from '../../src/render/drawings/levelLodges.ts';
import { canvas, crescent, embers, GROUND, H, HIT, ghost, light, lit, out, part, poly, rnd, smooth, sparks, streak, TARGET, TAU, tongue, W } from './stage.js';

const FIRE = ['#fff1c0', '#ffb02c', '#ff5a14', '#c21f0c'];

function sky(g, colors, stars) {
  const s = g.createLinearGradient(0, 0, 0, GROUND - 40);
  colors.forEach((c, i) => s.addColorStop(i / (colors.length - 1), c));
  g.fillStyle = s; g.fillRect(0, 0, W, H);
  for (let i = 0; i < stars; i++) { g.globalAlpha = 0.25 + 0.6 * rnd(i, 9); g.fillStyle = '#eaf2ff'; g.fillRect(rnd(i, 7) * W, rnd(i, 8) * 210, rnd(i, 2) > 0.85 ? 2.2 : 1.2, 1.4); }
  g.globalAlpha = 1;
}
function hills(g, y, high, color, seed, step = 40) {
  g.fillStyle = color; g.beginPath(); g.moveTo(-20, H);
  for (let x = -20; x <= W + 40; x += step) g.quadraticCurveTo(x - step / 2, y - high * rnd(x, seed), x, y - high * 0.6 * rnd(x, seed + 1));
  g.lineTo(W + 40, H); g.fill();
}
function trees(g, y, color, seed, count, size) {
  g.fillStyle = color;
  for (let i = 0; i < count; i++) {
    const x = (i + rnd(i, seed)) * (W / count);
    const h = size * (0.6 + 0.6 * rnd(i, seed + 1));
    for (let k = 0; k < 3; k++) g.fill(poly([[x - h * (0.32 - k * 0.07), y - h * k * 0.27], [x, y - h * (0.5 + k * 0.27)], [x + h * (0.32 - k * 0.07), y - h * k * 0.27]]));
  }
}
function lodge(g, x, y, scale, type, shade) {
  const c = canvas(340, 340);
  const l = c.getContext('2d');
  l.translate(170, 300); l.scale(0.8, 0.8); drawLevelLodge(l, type, 1, 0.3);
  l.setTransform(1, 0, 0, 1, 0, 0);
  const copy = canvas(340, 340); copy.getContext('2d').drawImage(c, 0, 0);
  l.globalCompositeOperation = 'multiply'; l.fillStyle = shade; l.fillRect(0, 0, 340, 340);
  l.globalCompositeOperation = 'destination-in'; l.drawImage(copy, 0, 0);
  g.drawImage(c, x - 170 * scale, y - 300 * scale, 340 * scale, 340 * scale);
}
export function blast(g, s, { colors, width, height, count }) {
  const b = s.blast;
  if (b < 0) return;
  const rise = out(part(b, 0, 0.28));
  const fade = 1 - smooth(part(b, 0.55, 1.35));
  const dense = s.calm ? 0.5 : 1;
  light(g, TARGET, GROUND - 60, 250 * rise, colors[2], 0.85 * fade, 210 * rise);
  g.save(); g.globalCompositeOperation = 'lighter';
  // The column: tongues that race upwards, deep outside and white hot inside.
  [[1, 3], [0.74, 2], [0.48, 1], [0.24, 0]].forEach(([size, c]) => {
    for (let i = 0; i < 5; i++) {
      const x = TARGET + (i - 2) * width * 0.24 * size;
      const h = height * rise * size ** 0.6 * (1 - Math.abs(i - 2) * 0.2) * (0.35 + 0.65 * fade);
      g.globalAlpha = 0.62 * fade; g.fillStyle = colors[c]; g.fill(tongue(x, GROUND + 6, width * 0.44 * size, h, s.t * 1.6, i + c * 5));
    }
  });
  g.restore();
  for (let i = 0; i < count * dense; i++) {
    const age = b - rnd(i, 31) * 0.45;
    const k = age / (0.5 + 0.7 * rnd(i, 32));
    if (age < 0 || k > 1) continue;
    const x = TARGET + (rnd(i, 33) - 0.5) * width * (0.7 + k) + Math.sin(k * 6 + i) * 8;
    light(g, x, GROUND - out(k) * height * (0.7 + 0.6 * rnd(i, 34)), 16 * (1 - k) + 4, colors[1 + (i % 2)], 1 - k);
  }
  sparks(g, TARGET, GROUND - 8, 34 * dense, b, 1.3, 40, (x, y, a, k, i) => { light(g, x, y, 9 * (1 - k), colors[2], 1); streak(g, x, y, a, 11 * (1 - k * 0.5), 2.6, colors[i % 2], 1 - k); }, { speed: 620, fall: 420, from: -2.7, to: -0.44 });
}
function cracks(g, power, colors) {
  if (power <= 0) return;
  g.save(); g.lineCap = 'round'; g.globalAlpha = Math.min(1, power);
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * TAU + 0.2;
    let [x, y] = [TARGET, GROUND + 4];
    const p = new Path2D(); p.moveTo(x, y);
    for (let k = 1; k <= 3; k++) { const r = (k / 3) * (74 + 30 * rnd(i, 60)) * Math.min(1, power * 1.2); const b = a + (rnd(i * 3 + k, 61) - 0.5) * 0.7; [x, y] = [TARGET + Math.cos(b) * r, GROUND + 4 + Math.sin(b) * r * 0.24]; p.lineTo(x, y); }
    for (const [w, c] of [[7, colors[2]], [2.6, colors[0]]]) { g.lineWidth = w; g.strokeStyle = c; g.stroke(p); }
  }
  g.restore();
  light(g, TARGET, GROUND, 110, colors[2], power * 0.8, 40);
}
export function slash(g, s, colors, extra = 0) {
  const k = part(s.hit, -0.06, 0.3);
  if (k <= 0 || k >= 1) return;
  const [x, y] = [372, GROUND - 82];
  const turn = -2.3 + out(k) * 1.5;
  light(g, x + 58, y, 120, colors[2], (1 - k) * 0.9);
  g.save(); g.globalCompositeOperation = 'lighter';
  for (const [r, w, c, al] of [[104, 44, 3, 0.8], [100, 30, 2, 0.9], [96, 16, 1, 1], [93, 6, 0, 1]]) { g.globalAlpha = al * (1 - k ** 2); g.fillStyle = colors[c]; g.fill(crescent(x, y, r + extra, turn - 0.5, turn + 1.9, w * (1 - k * 0.6))); }
  g.restore();
  sparks(g, 432, y - 4, s.calm ? 10 : 26, s.hit, 0.65, 11, (px, py, a, q, i) => { light(g, px, py, 8 * (1 - q), colors[2], 1); streak(g, px, py, a, 10, 2.2, colors[i % 2], 1 - q); }, { speed: 520, fall: 300, from: -1.4, to: 0.5 });
}

// ---------- A1 ----------
export const moonlit = {
  name: 'A1: Moonlit',
  note: 'A natural night. Cold moonlight draws the edges, and warm fire does the rest. The closest to today, and the cheapest.',
  paint(g) {
    sky(g, ['#070d24', '#14264e', '#35558a'], 90);
    light(g, 492, 86, 190, '#7fa6e8', 0.7); light(g, 492, 86, 90, '#dfeaff', 0.6);
    g.fillStyle = '#f1f0e2'; g.beginPath(); g.arc(492, 86, 46, 0, TAU); g.fill();
    g.fillStyle = '#d3d6d6'; for (const [x, y, r] of [[478, 74, 10], [506, 96, 13], [500, 66, 6], [474, 102, 6]]) { g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); }
    hills(g, 226, 70, '#1c335c', 1, 80); hills(g, 252, 40, '#15274a', 4, 60);
    trees(g, 282, '#0f1f3b', 5, 26, 58);
    lodge(g, 92, 300, 0.66, 'melee', '#4a5c94');
    const ground = g.createLinearGradient(0, 270, 0, H); ground.addColorStop(0, '#1d3a44'); ground.addColorStop(1, '#0c1a26');
    g.fillStyle = ground; g.fillRect(0, 280, W, H);
    g.fillStyle = '#3b4a5e'; g.beginPath(); g.moveTo(0, 306); g.quadraticCurveTo(320, 290, W, 304); g.lineTo(W, 354); g.quadraticCurveTo(320, 344, 0, 358); g.fill();
    g.fillStyle = '#4b5d74'; for (let i = 0; i < 22; i++) { g.beginPath(); g.ellipse(rnd(i, 70) * W, 312 + rnd(i, 71) * 34, 6 + rnd(i, 72) * 12, 2, 0, 0, TAU); g.fill(); }
    trees(g, 408, '#081222', 15, 9, 64);
  },
  back(g, s) {
    light(g, 92, 292, 90, '#ff9a3c', 0.55 + 0.08 * Math.sin(s.t * 9));
    for (let i = 0; i < 3; i++) { g.globalAlpha = 0.1; g.fillStyle = '#b8ccf0'; g.beginPath(); g.ellipse(((i * 260 + s.t * 14) % 900) - 130, 286 + i * 14, 170, 13, 0, 0, TAU); g.fill(); }
    g.globalAlpha = 1;
    for (let i = 0; i < 9; i++) light(g, rnd(i, 80) * W + Math.sin(s.t + i) * 14, 240 + rnd(i, 81) * 90 + Math.cos(s.t * 1.3 + i) * 8, 7, '#d8ff8a', 0.5 + 0.5 * Math.sin(s.t * 2 + i * 2));
  },
  under(g, s) { cracks(g, s.blast < 0 ? s.call : 1 - part(s.blast, 0.7, 2), FIRE); light(g, TARGET, GROUND, 300, '#ff7a24', s.heat * 0.8, 70); },
  actor(g, unit, s) {
    light(g, unit.x, GROUND, 60, unit.type === 'melee' ? '#ff7a24' : '#4aa8ff', 0.3, 16);
    const near = unit.type === 'melee' ? 0.55 : 1;
    lit(g, unit, { shade: '#6b7cba', rim: '#cfe0ff', warm: Math.max(s.heat * near, unit.type === 'armored' && s.hit > 0 ? Math.exp(-s.hit * 7) : 0), warmSide: unit.type === 'melee' ? 1 : -1 });
  },
  over(g, s) { slash(g, s, FIRE); blast(g, s, { colors: FIRE, width: 120, height: 235, count: 46 }); embers(g, TARGET, GROUND, 190, 220, 16, s.t, FIRE.slice(1, 3), part(s.blast, 0.1, 0.5) * (1 - part(s.blast, 1.3, 2.3))); },
};

// ---------- A2 ----------
const SOUL = ['#fff4d8', '#ff9ad0', '#ff4a6a', '#8a1fd0'];
/** A huge skull of light with branching antlers, facing us. Drawn for this page. */
const beast = canvas(900, 800);
{
  const b = beast.getContext('2d'); b.translate(450, 470); b.lineCap = 'round'; b.lineJoin = 'round';
  const both = (paint) => { for (const k of [-1, 1]) { b.save(); b.scale(k, 1); paint(); b.restore(); } };
  const shape = (points, c) => { b.fillStyle = c; b.fill(poly(points)); };
  const antler = (wide, c) => { b.strokeStyle = c; for (const [w, d] of [[30, 'M60 -120 C120 -190 250 -170 290 -300'], [22, 'M150 -176 C160 -240 150 -300 190 -380'], [18, 'M232 -210 C290 -220 340 -240 380 -300'], [16, 'M92 -152 C92 -210 80 -250 96 -300']]) { b.lineWidth = w * wide; b.stroke(new Path2D(d)); } };
  both(() => { antler(1, '#8a2cd8'); antler(0.62, '#e070ff'); antler(0.22, '#ffe4ff'); });
  both(() => {
    shape([[0, -150], [70, -140], [128, -84], [142, -10], [104, 40], [84, 120], [58, 210], [0, 236]], '#a838e8');
    shape([[0, -138], [58, -130], [104, -84], [60, -52], [34, 40], [46, 190], [0, 214]], '#ea8cff');
    shape([[0, -128], [26, -118], [16, 60], [0, 150]], '#ffe0ff');
    shape([[132, -90], [214, -120], [236, -84], [150, -30]], '#8a2cd8');
    shape([[34, -36], [112, -76], [120, -30], [86, 6], [48, 4]], '#1c0638');
    shape([[52, -26], [104, -56], [98, -26], [76, -8]], '#ffffff');
    shape([[4, 118], [30, 96], [34, 140], [10, 158]], '#1c0638');
    for (const [x, y, h] of [[70, 150, 74], [48, 206, 96], [20, 226, 44]]) shape([[x - 12, y], [x + 12, y - 6], [x + 2, y + h]], '#ffe8ff');
  });
  // It dissolves towards the bottom.
  b.setTransform(1, 0, 0, 1, 0, 0); b.globalCompositeOperation = 'destination-in'; const f = b.createLinearGradient(0, 800, 0, 560); f.addColorStop(0, '#0000'); f.addColorStop(1, '#000'); b.fillStyle = f; b.fillRect(0, 0, 900, 800);
}

/** A circle of signs on the ground, slowly turning. */
export function runes(g, x, y, r, t, color, alpha) {
  g.save(); g.globalCompositeOperation = 'lighter'; g.globalAlpha = alpha; g.translate(x, y); g.scale(1, 0.25); g.strokeStyle = color; g.lineWidth = Math.max(2, r * 0.035);
  for (const k of [1, 0.72]) { g.beginPath(); g.arc(0, 0, r * k, 0, TAU); g.stroke(); }
  g.rotate(t * 0.5); g.beginPath(); for (let i = 0; i <= 7; i++) { const a = ((i * 3) / 7) * TAU; g.lineTo(Math.cos(a) * r * 0.72, Math.sin(a) * r * 0.72); } g.stroke();
  for (let i = 0; i < 9; i++) { g.save(); g.rotate((i / 9) * TAU); g.beginPath(); g.moveTo(r * 0.79, -r * 0.05); g.lineTo(r * 0.93, r * 0.05 * ((i % 3) - 1)); g.lineTo(r * 0.79, r * 0.06); g.stroke(); g.restore(); }
  g.restore();
}

export const spirits = {
  name: 'A2: Spirit World',
  note: 'The night belongs to the spirits: an aurora, plants that glow, runes in the ground, and a huge beast of light that the spell calls up. More magic, less nature.',
  paint(g) {
    sky(g, ['#0c0628', '#2a1258', '#5a2a86'], 130);
    hills(g, 236, 90, '#2b1558', 21, 90); hills(g, 262, 46, '#1f0f45', 24, 50);
    trees(g, 284, '#170a36', 25, 20, 66);
    const ground = g.createLinearGradient(0, 270, 0, H); ground.addColorStop(0, '#2a1a5c'); ground.addColorStop(1, '#0d0726');
    g.fillStyle = ground; g.fillRect(0, 280, W, H);
    g.fillStyle = '#3d2a78'; g.beginPath(); g.moveTo(0, 306); g.quadraticCurveTo(320, 292, W, 304); g.lineTo(W, 354); g.quadraticCurveTo(320, 346, 0, 358); g.fill();
    // Ribs of something enormous.
    g.lineCap = 'round';
    for (let i = 0; i < 5; i++) { const x = 40 + i * 46; for (const [w, c] of [[11 - i, '#4a3590'], [4, '#7f6bd0']]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(x, 302); g.quadraticCurveTo(x - 34, 210 + i * 12, x + 34, 176 + i * 20); g.stroke(); } }
  },
  back(g, s) {
    // The aurora.
    g.save(); g.globalCompositeOperation = 'lighter';
    [['#2affc0', 60, 0], ['#5a8aff', 96, 2], ['#d04aff', 40, 4]].forEach(([c, y, k]) => {
      for (let x = -20; x < W + 20; x += 8) {
        const top = y + Math.sin(x * 0.012 + s.t * 0.35 + k) * 26 + Math.sin(x * 0.03 - s.t * 0.5 + k) * 9;
        const h = 78 + 34 * Math.sin(x * 0.05 + s.t * 0.9 + k);
        const l = g.createLinearGradient(0, top, 0, top + h); l.addColorStop(0, `${c}00`); l.addColorStop(0.25, `${c}40`); l.addColorStop(1, `${c}00`);
        g.fillStyle = l; g.fillRect(x, top, 9, h);
      }
    });
    g.restore();
    for (let i = 0; i < 13; i++) {
      const [x, y] = [rnd(i, 90) * W, rnd(i, 91) > 0.5 ? 300 - rnd(i, 92) * 8 : 372 + rnd(i, 92) * 16];
      const [h, c] = [12 + rnd(i, 93) * 16, ['#3affd0', '#6ab4ff', '#ff7ad8'][i % 3]];
      const sway = Math.sin(s.t * 1.4 + i) * 3;
      g.strokeStyle = '#5a4aa8'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x, y - h / 2, x + sway, y - h); g.stroke();
      light(g, x + sway, y - h, 20, c, 0.7 + 0.2 * Math.sin(s.t * 2 + i)); g.fillStyle = c; g.beginPath(); g.ellipse(x + sway, y - h, 6, 3.6, 0, Math.PI, 0); g.fill();
    }
    embers(g, W / 2, 380, W, 300, 20, s.t * 0.4, ['#3affd0', '#ff7ad8', '#8ab4ff'], 0.8);
  },
  under(g, s) {
    const on = s.blast < 0 ? smooth(s.call) : 1 - part(s.blast, 1.1, 1.9);
    if (on > 0) { runes(g, TARGET, GROUND + 4, 70 + 50 * on, s.t, SOUL[1], on); light(g, TARGET, GROUND, 170, SOUL[2], on * 0.7, 46); }
    if (s.blast <= 0) return;
    // The beast rises behind everyone.
    const up = out(part(s.blast, 0, 0.6)); const fade = 1 - smooth(part(s.blast, 0.9, 1.7));
    const size = 0.34 + 0.12 * up; const [x, y] = [306, GROUND - 60 - 92 * up];
    light(g, x, y, 250 * up, SOUL[3], 0.8 * fade);
    g.save(); g.translate(x, y); g.rotate(Math.sin(s.t * 1.6) * 0.03);
    for (const [k, a, mode] of [[1, 0.8, 'source-over'], [1.05 + 0.02 * Math.sin(s.t * 5), 0.22, 'lighter']]) { g.globalCompositeOperation = mode; g.globalAlpha = a * fade * part(s.blast, 0, 0.15); g.drawImage(beast, -450 * size * k, -470 * size * k, 900 * size * k, 800 * size * k); }
    g.restore();
    for (const k of [-1, 1]) light(g, x + k * 78 * size, y - 30 * size, 40, '#ffb0ff', fade * up);
  },
  actor(g, unit, s) {
    const hero = unit.type === 'melee';
    if (hero && s.t > 1.05 && s.hit < 0.25 && !s.calm && unit.main) for (let i = 1; i < 5; i++) ghost(g, { ...unit, x: unit.x - i * 26 * part(s.t, 1.05, 1.3), alpha: 0.4 * (1 - i / 5) * (1 - part(s.hit, 0, 0.25)) }, SOUL[2]);
    runes(g, unit.x, GROUND + 3, 38, s.t, hero ? '#ff7a4a' : '#3affa0', 0.55);
    lit(g, unit, { shade: '#7a62c0', rim: hero ? '#ff9ae0' : '#5affd8', rimWide: 5, warm: s.heat * (hero ? 0.5 : 0.9), warmColor: '#ff4a8a', warmSide: hero ? 1 : -1, shine: 1.6 });
  },
  over(g, s) {
    slash(g, s, SOUL, 8);
    const b = s.blast;
    if (b > 0) {
      const fade = 1 - smooth(part(b, 0.85, 1.6));
      light(g, TARGET, 190, 260, SOUL[3], 0.7 * fade);
      blast(g, s, { colors: SOUL, width: 60, height: 84, count: 34 });
      // Ribbons of souls wind around it.
      for (let r = 0; r < 3; r++) {
        for (let i = 0; i < 26; i++) { const k = i / 26; const a = s.t * 5 + r * 2.1 - k * 3; const y = GROUND - (out(part(b, 0, 0.9)) * 270 * (1 - k * 0.55)); light(g, TARGET + Math.cos(a) * (84 - k * 20), y + Math.sin(a) * 14 + k * 40, 12 * (1 - k) + 2, ['#ffd9f0', '#ff7ad8', '#b48aff'][r], fade * (1 - k)); }
      }
    }
  },
};
export { FIRE, HIT };
