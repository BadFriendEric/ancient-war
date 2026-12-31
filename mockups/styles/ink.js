/* global Path2D */
// B: anime. B1 has new fighters, B2 today's characters. Both share the painted sky and the effects:
// hard shapes with ink around them, speed lines, and a moment where everything stands still.
import { anime } from './fighters.js';
import { clamp, crescent, embers, GROUND, H, light, lit, out, part, poly, rnd, shadow, smooth, sparks, streak, TARGET, TAU, tongue, W } from './stage.js';

const INK = '#150b1e';
const FIRE = ['#fffbe0', '#ffc62e', '#ff5a1e', '#b5122a'];

function cloud(g, x, y, size, seed, [top, mid, low]) {
  // Heaps of round shapes: dark below, bright above.
  const puffs = Array.from({ length: 11 }, (_, i) => [x + (rnd(i, seed) - 0.5) * size * 1.9, y - rnd(i, seed + 1) * size * 0.75 * (1 - Math.abs(rnd(i, seed) - 0.5) * 1.5), size * (0.24 + 0.2 * rnd(i, seed + 2))]);
  for (const [color, dx, dy, k] of [[low, 0, 0, 1], [mid, 4, -7, 0.88], [top, 9, -14, 0.62]]) { g.fillStyle = color; for (const [px, py, r] of puffs) { g.beginPath(); g.arc(px + dx, py + dy, r * k, 0, TAU); g.fill(); } }
}
function scenery(g, { sky, moon, clouds, hill, ground, path }) {
  const s = g.createLinearGradient(0, 0, 0, 300); sky.forEach((c, i) => s.addColorStop(i / (sky.length - 1), c)); g.fillStyle = s; g.fillRect(0, 0, W, H);
  for (let i = 0; i < 60; i++) { g.fillStyle = '#ffffff'; g.globalAlpha = rnd(i, 5) * 0.8; g.beginPath(); g.arc(rnd(i, 3) * W, rnd(i, 4) * 150, 0.6 + rnd(i, 6) * 1.2, 0, TAU); g.fill(); } g.globalAlpha = 1;
  g.fillStyle = moon; g.beginPath(); g.arc(150, 92, 58, 0, TAU); g.fill(); light(g, 150, 92, 150, moon, 0.45);
  cloud(g, 560, 262, 130, 3, clouds); cloud(g, 330, 286, 92, 12, clouds); cloud(g, 40, 278, 110, 22, clouds);
  g.lineWidth = 3.5; g.strokeStyle = INK; g.lineJoin = 'round';
  const ridge = (y, high, color, seed, step) => { const p = new Path2D(); p.moveTo(-20, H); for (let x = -20; x <= W + 40; x += step) p.lineTo(x, y - high * rnd(x, seed)); p.lineTo(W + 40, H); g.fillStyle = color; g.fill(p); g.stroke(p); };
  ridge(288, 46, hill, 31, 34);
  g.fillStyle = ground; g.fillRect(-10, 288, W + 20, 130); g.strokeRect(-10, 288, W + 20, 140);
  g.fillStyle = path; g.fill(poly([[0, 306], [W, 302], [W, 356], [0, 362]]));
  // Hatching instead of soft shadows.
  g.lineWidth = 2; g.globalAlpha = 0.5; for (let i = 0; i < 46; i++) { const [x, y] = [rnd(i, 41) * W, 296 + rnd(i, 42) * 100]; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 10 + rnd(i, 43) * 26, y); g.stroke(); } g.globalAlpha = 1;
  for (let i = 0; i < 16; i++) { const x = rnd(i, 44) * W; const y = i % 2 ? 300 : 388; g.fillStyle = hill; const p = poly([[x - 7, y], [x - 17, y - 13], [x - 4, y - 7], [x - 5, y - 27], [x + 2, y - 8], [x + 13, y - 20], [x + 8, y]]); g.fill(p); g.lineWidth = 2.4; g.stroke(p); }
}
function burst(g, x, y, colors, alpha, seed, spin = 0) {
  g.save(); g.globalAlpha = alpha; g.fillStyle = colors[0]; g.fillRect(-20, -20, W + 40, H + 40);
  for (let i = 0; i < 44; i++) { const a = (i / 44) * TAU + rnd(i, seed) * 0.12 + spin; const w = 0.02 + rnd(i, seed + 1) * 0.055; const near = 70 + rnd(i, seed + 2) * 80; g.fillStyle = colors[1 + (i % (colors.length - 1))]; g.fill(poly([[x + Math.cos(a) * near, y + Math.sin(a) * near], [x + Math.cos(a - w) * 800, y + Math.sin(a - w) * 800], [x + Math.cos(a + w) * 800, y + Math.sin(a + w) * 800]])); }
  g.restore();
}
function inked(g, path, color, line = 5) { g.lineJoin = 'round'; g.strokeStyle = INK; g.lineWidth = line; g.stroke(path); g.fillStyle = color; g.fill(path); }
function speedLines(g, s) {
  const k = part(s.t, 1.05, 1.3) * (1 - part(s.hit, 0.05, 0.22));
  if (k <= 0 || s.calm) return;
  for (let i = 0; i < 26; i++) { const y = 60 + rnd(i, 51) * 280; const x = ((rnd(i, 52) * 900 - s.t * 2600) % 900 + 900) % 900 - 130; g.globalAlpha = k * (0.35 + 0.5 * rnd(i, 53)); g.fillStyle = i % 3 ? '#ffffff' : '#ffc62e'; g.fill(poly([[x, y], [x + 70 + rnd(i, 54) * 150, y - 1.4 - rnd(i, 55) * 2], [x + 70 + rnd(i, 54) * 150, y + 1.4]])); }
  g.globalAlpha = 1;
}
function impact(g, x, y, size, k, seed) {
  if (k <= 0 || k >= 1) return;
  const star = (r, n, inner) => poly(Array.from({ length: n * 2 }, (_, i) => { const a = (i / (n * 2)) * TAU + seed; const q = i % 2 ? r * inner : r * (0.65 + 0.5 * rnd(i, seed)); return [x + Math.cos(a) * q, y + Math.sin(a) * q]; }));
  const r = size * (0.5 + 0.6 * out(k)) * (1 - k * k);
  inked(g, star(r, 11, 0.42), FIRE[2], 6); g.fillStyle = FIRE[1]; g.fill(star(r * 0.74, 11, 0.42)); g.fillStyle = FIRE[0]; g.fill(star(r * 0.46, 9, 0.5));
}
function slash(g, s, y = GROUND - 88) {
  const k = part(s.hit, -0.05, 0.34);
  if (k <= 0 || k >= 1) return;
  const turn = -2.5 + out(k) * 1.55;
  const thin = 1 - k * k;
  light(g, 420, y, 150, '#ff6a1e', 0.7 * thin);
  g.save(); g.translate(368, y); g.rotate(-0.12);
  inked(g, crescent(0, 0, 122, turn - 0.6, turn + 2.1, 46 * thin), FIRE[3], 7);
  for (const [r, w, c] of [[121, 40, 2], [119, 26, 1], [117, 13, 0]]) { g.fillStyle = FIRE[c]; g.fill(crescent(0, 0, r, turn - 0.5, turn + 2.05, w * thin)); }
  // Broken ends, as if painted with a dry brush.
  for (let i = 0; i < 5; i++) { g.fillStyle = FIRE[i % 2 ? 0 : 2]; g.fill(crescent(0, 0, 130 + i * 6, turn - 0.4 + i * 0.12, turn + 0.9 + i * 0.13, 4 * thin)); }
  g.restore();
  impact(g, 446, y + 4, 74, part(s.hit, 0, 0.3), 4);
  sparks(g, 440, y, s.calm ? 8 : 20, s.hit, 0.6, 14, (px, py, a, q, i) => streak(g, px, py, a, 22 * (1 - q), 4, FIRE[i % 3], 1), { speed: 760, fall: 260, from: -1.5, to: 0.6 });
}
function aura(g, x, power, t, color, size = 1) {
  if (power <= 0) return;
  g.save(); g.globalAlpha = 0.85 * Math.min(1, power);
  // Licks of flame that leave the body and tear off, pointed at both ends.
  for (const [k, c] of [[1, color[3]], [0.72, color[2]], [0.4, color[1]]]) for (let i = 0; i < 15; i++) {
    const q = (t * 1.5 + rnd(i, 21)) % 1; const side = (i % 2 ? 1 : -1) * (0.35 + 0.65 * rnd(i, 22));
    const [cx, cy] = [x + side * 58 * size * (1 - q * 0.45), GROUND - 14 - q * 175 * size * (1.1 - Math.abs(side) * 0.4)];
    const [w, h] = [17 * Math.sin(q * Math.PI) * k * size, (36 + 26 * rnd(i, 23)) * Math.sin(q * Math.PI) * k * size]; const lean = -side * 14 + Math.sin(t * 9 + i) * 5;
    const p = new Path2D(); p.moveTo(cx + lean, cy - h); p.quadraticCurveTo(cx + w * 1.5, cy - h * 0.1, cx, cy + h * 0.6); p.quadraticCurveTo(cx - w * 1.5, cy - h * 0.1, cx + lean, cy - h); g.fillStyle = c; g.fill(p);
  }
  g.restore();
  light(g, x, GROUND - 70, 150 * size, color[2], 0.5 * power);
}
function pillar(g, s) {
  const b = s.blast;
  if (b < 0) {
    if (s.call > 0) { g.save(); g.translate(TARGET, GROUND + 4); g.scale(1, 0.26); g.strokeStyle = INK; g.lineWidth = 13; g.beginPath(); g.arc(0, 0, 96 * out(s.call), 0, TAU); g.stroke(); g.strokeStyle = FIRE[1]; g.lineWidth = 7; g.stroke(); g.rotate(s.t * 3); for (let i = 0; i < 8; i++) { g.rotate(TAU / 8); g.fillStyle = FIRE[2]; g.fill(poly([[60 * s.call, -8], [90 * s.call, 0], [60 * s.call, 8]])); } g.restore(); }
    return;
  }
  const rise = out(part(b, 0, 0.2));
  const fade = 1 - smooth(part(b, 0.75, 1.25));
  if (fade > 0) {
    light(g, TARGET, 210, 300 * rise, '#ff5a1e', 0.8 * fade);
    const layer = (size, color, line) => {
      const path = new Path2D();
      for (let i = 0; i < 7; i++) path.addPath(tongue(TARGET + (i - 3) * 27 * size * (0.5 + 0.5 * fade), GROUND + 8, 62 * size * (0.35 + 0.65 * fade), (330 - Math.abs(i - 3) * 62) * rise * size ** 0.5 * (0.2 + 0.8 * fade), s.t * 2.6, i));
      if (line) { g.strokeStyle = INK; g.lineWidth = line; g.lineJoin = 'round'; g.stroke(path); }
      g.fillStyle = color; g.fill(path);
    };
    layer(1, FIRE[3], 9); layer(0.88, FIRE[2]); layer(0.62, FIRE[1]); layer(0.36, FIRE[0]);
  }
  const ring = part(b, 0, 0.55);
  if (ring < 1) { g.save(); g.translate(TARGET, GROUND + 4); g.scale(1, 0.24); for (const [w, c] of [[34, INK], [24, FIRE[2]], [10, FIRE[0]]]) { g.strokeStyle = c; g.lineWidth = w * (1 - ring); g.beginPath(); g.arc(0, 0, 60 + 230 * out(ring), 0, TAU); g.stroke(); } g.restore(); }
  sparks(g, TARGET, GROUND - 10, s.calm ? 8 : 18, b, 1.3, 77, (x, y, a, q, i) => { const r = (7 + rnd(i, 78) * 11) * (1 - q * 0.5); g.save(); g.translate(x + (rnd(i, 79) - 0.5) * 190, y); g.rotate(a * 2 + q * 5); inked(g, poly([[-r, r * 0.4], [-r * 0.4, -r], [r * 0.9, -r * 0.6], [r, r * 0.6], [0, r]]), i % 2 ? '#4a3654' : '#7a5a78', 4); g.restore(); }, { speed: 820, fall: 900, from: -2.6, to: -0.5 });
}
/** The frames in which everything stands still. */
const frozen = (s) => !s.calm && ((s.hit > 0 && s.hit < 0.05) || (s.blast > 0 && s.blast < 0.05));

function style({ name, note, scene, figures }) {
  return {
    name, note, stop: 0.13,
    paint: (g) => scenery(g, scene),
    back(g, s) {
      const b = part(s.blast, 0.02, 0.08) * (1 - smooth(part(s.blast, 0.75, 1.15)));
      if (b > 0) burst(g, TARGET, 240, ['#5c0f3a', '#8a1a3e', '#c22e30', '#e8622a'], b * (s.calm ? 0.45 : 0.95), 61, s.t * 0.12);
      if (frozen(s)) burst(g, 430, s.blast > 0 ? 260 : 238, ['#2a0a2e', '#5c1440', '#a82040'], 1, 65);
      speedLines(g, s);
      embers(g, W / 2, GROUND, W, 260, 12, s.t * 0.5, ['#ffc62e', '#ff7ad8'], 0.6);
    },
    under(g, s) { const hold = Math.max(part(s.t, 0.75, 1.1) * (1 - part(s.hit, 0.1, 0.45)), part(s.t, CASTS, CASTS + 0.25) * (1 - part(s.blast, 0.2, 0.6))); aura(g, s.hero.x, s.calm ? hold * 0.6 : hold, s.t, FIRE, 0.95); },
    actor(g, unit, s) { figures(g, unit, s); },
    over(g, s) { slash(g, s); pillar(g, s); },
  };
}
const CASTS = 2.3;

export const fighters = style({
  name: 'B1: Anime fighters',
  note: 'Newly drawn warriors: tall, inked, with two hard tones, streaming hair and the skull as a mask. The boldest change, and every unit must be drawn again.',
  scene: { sky: ['#12124a', '#4a2a86', '#c04a8a', '#ff9a6a'], moon: '#fff0c8', clouds: ['#ffc8b8', '#b8609a', '#54307c'], hill: '#2c1c54', ground: '#2f2a5e', path: '#5a4486' },
  figures(g, unit, s) {
    const wind = s.calm ? 0.2 : unit.main ? clamp(part(s.t, 1.02, 1.3) * (1 - part(s.hit, 0.1, 0.5)) + 0.8 * part(s.blast, 0, 0.1) * (1 - part(s.blast, 0.6, 1.2)) + 0.15) : 0.15;
    anime(g, { ...unit, turn: (unit.turn ?? 0) * 0.6 }, unit.main ? s.t : (s.t + unit.late) % 0.8, wind);
  },
});
export const effects = style({
  name: 'B2: Anime effects',
  note: 'Today\u2019s characters with an ink line around them, in an anime world: slashes, speed lines, a freeze on impact and a painted burst. Most of the energy, for much less work.',
  scene: { sky: ['#071a4a', '#12489a', '#3a92cc', '#a8e0dc'], moon: '#fdfbe6', clouds: ['#e6f6ff', '#7ab0dc', '#2f5ea2'], hill: '#123a66', ground: '#1d4a5e', path: '#3f7488' },
  figures(g, unit, s) { lit(g, unit, { shade: '#cfd4ff', rim: '#fff4d8', rimWide: 3, warm: s.heat, warmSide: unit.type === 'melee' ? 1 : -1, shine: 0.7, ink: 3.6, inkColor: INK }); },
});
export { shadow };
