/* global document, Path2D */
// What all styles share: the moment that is played, light, and today's characters as pictures.
import { drawUnit } from '../../src/render/drawings/levelUnits.ts';

export const [W, H] = [640, 400];
export const GROUND = 326;
/** Seconds: the blow lands, the spell is called, and the ground erupts. */
export const [HIT, CAST, BLAST, LOOP] = [1.35, 2.3, 2.95, 5.4];
export const TARGET = 452;
const HOME = 178;
export const TAU = Math.PI * 2;

export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const part = (t, a, b) => clamp((t - a) / (b - a));
export const smooth = (t) => t * t * (3 - 2 * t);
export const out = (t) => 1 - (1 - t) ** 3;
export const rnd = (i, k = 0) => { const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return v - Math.floor(v); };
export function canvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
export function at(g, x, y, s, paint, turn = 0) { g.save(); g.translate(x, y); g.rotate(turn); if (Array.isArray(s)) g.scale(...s); else g.scale(s, s); paint(g); g.restore(); }
export function poly(points) { const p = new Path2D(); for (const q of points) p.lineTo(...q); p.closePath(); return p; }

/** Where everyone is at this time. */
export function moment(t, calm) {
  const dash = part(t, 1.02, HIT) ** 2;
  const back = part(t, 1.85, 2.25);
  const hit = t - HIT;
  const blast = t - BLAST;
  const air = Math.sin(part(blast, 0.02, 0.85) * Math.PI);
  const shove = hit > 0 ? 30 * out(part(hit, 0, 0.18)) * (1 - smooth(part(hit, 0.5, 1))) : 0;
  const shake = calm ? 0 : 5 * (hit > 0 ? Math.exp(-hit * 9) : 0) + 9 * (blast > 0 ? Math.exp(-blast * 4) : 0);
  return {
    t, calm, hit, blast,
    call: part(t, CAST, BLAST),
    /** How strongly the spell lights everything. */
    heat: blast > 0 ? part(blast, 0, 0.08) * (1 - smooth(part(blast, 0.5, 1.7))) : 0.25 * part(t, CAST, BLAST),
    hero: { x: lerp(lerp(HOME, 348, dash), HOME, smooth(back)), y: -Math.sin(back * Math.PI) * 34, action: t > 0.8 && t < 1.95 ? 'attack' : 'idle', phase: t > 0.8 && t < 1.95 ? clamp(0.46 + hit / 1.15) : (t / 2) % 1, dash: dash > 0 && dash < 1 },
    foe: { x: TARGET + shove, y: calm ? -air * 30 : -air * 92, turn: (hit > 0 ? 0.2 * Math.exp(-hit * 5) : 0) + (calm ? 0 : Math.sin(part(blast, 0, 0.85) * Math.PI) * 0.5), phase: (t / 2 + 0.4) % 1 },
    shakeX: Math.sin(t * 91) * shake, shakeY: Math.cos(t * 77) * shake * 0.7,
  };
}

// ---------- Light ----------
const lights = new Map();
function lightOf(color) {
  if (!lights.has(color)) {
    const c = canvas(128, 128);
    const g = c.getContext('2d');
    const l = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    l.addColorStop(0, color); l.addColorStop(0.3, `${color}88`); l.addColorStop(0.65, `${color}22`); l.addColorStop(1, `${color}00`);
    g.fillStyle = l; g.fillRect(0, 0, 128, 128);
    lights.set(color, c);
  }
  return lights.get(color);
}
/** Real light: it adds up. */
export function light(g, x, y, r, color, alpha = 1, ry = r) {
  if (alpha <= 0.004) return;
  g.save(); g.globalCompositeOperation = 'lighter'; g.globalAlpha *= Math.min(1, alpha);
  g.drawImage(lightOf(color), x - r, y - ry, r * 2, ry * 2);
  g.restore();
}
/** A drop that is long in the direction it flies. */
export function streak(g, x, y, angle, long, wide, color, alpha = 1) {
  if (alpha <= 0) return;
  g.save(); g.translate(x, y); g.rotate(angle); g.globalAlpha *= Math.min(1, alpha); g.fillStyle = color;
  g.beginPath(); g.moveTo(long, 0); g.quadraticCurveTo(0, wide, -long * 0.4, 0); g.quadraticCurveTo(0, -wide, long, 0); g.fill(); g.restore();
}
/** A blade of light, thin at both ends. Angles run from `from` to `to`. */
export function crescent(cx, cy, r, from, to, wide, flat = 1) {
  const [a, b] = [[], []];
  for (let i = 0; i <= 20; i++) {
    const k = i / 20;
    const angle = lerp(from, to, k);
    const w = wide * Math.sin(k ** 1.6 * Math.PI);
    a.push([cx + Math.cos(angle) * r, cy + Math.sin(angle) * r * flat]);
    b.unshift([cx + Math.cos(angle) * (r - w), cy + Math.sin(angle) * (r - w) * flat]);
  }
  return poly([...a, ...b]);
}
/** A tongue of flame with its foot at x, y. `t` moves it. */
export function tongue(x, y, w, h, t, seed) {
  const s = (k) => Math.sin(t * (5 + k) + seed * 3 + k * 2.1);
  const p = new Path2D();
  p.moveTo(x - w * 0.5, y);
  p.bezierCurveTo(x - w * 0.75, y - h * 0.35, x - w * (0.2 + 0.15 * s(1)), y - h * 0.5, x + w * 0.16 * s(2), y - h * (1 + 0.08 * s(3)));
  p.bezierCurveTo(x + w * (0.12 + 0.1 * s(4)), y - h * 0.62, x + w * 0.78, y - h * 0.35, x + w * 0.5, y);
  p.quadraticCurveTo(x, y + w * 0.2, x - w * 0.5, y);
  return p;
}
/** Sparks thrown out from a point, which fall. */
export function sparks(g, x, y, count, age, life, seed, paint, { from = -Math.PI, to = 0, speed = 200, fall = 260 } = {}) {
  for (let i = 0; i < count; i++) {
    const own = life * (0.5 + 0.5 * rnd(i, seed));
    if (age < 0 || age > own) continue;
    const a = lerp(from, to, rnd(i, seed + 1));
    const v = speed * (0.35 + 0.65 * rnd(i, seed + 2));
    const slow = (1 - Math.exp(-age * 3)) / 3;
    const [vx, vy] = [Math.cos(a) * v * Math.exp(-age * 3), Math.sin(a) * v * Math.exp(-age * 3) + fall * age];
    paint(x + Math.cos(a) * v * slow, y + Math.sin(a) * v * slow + (fall * age * age) / 2, Math.atan2(vy, vx), age / own, i);
  }
}
/** Embers that rise without end. */
export function embers(g, x, y, wide, high, count, t, colors, alpha) {
  for (let i = 0; i < count; i++) {
    const k = (t * (0.25 + 0.3 * rnd(i)) + rnd(i, 3)) % 1;
    const px = x + (rnd(i, 5) - 0.5) * wide + Math.sin(t * 2 + i) * 9;
    light(g, px, y - k * high, 7 * (1 - k) + 2, colors[i % colors.length], alpha * Math.sin(k * Math.PI) * 1.4);
  }
}

// ---------- Today's characters, as pictures ----------
const S = 1.3;
const BOX = { w: 420, h: 380, x: 205, y: 335 };
const pictures = new Map();
/** The body, what shines by itself, and a small blurred copy of that. */
function pictureOf(type, action, phase) {
  const count = action === 'attack' ? 24 : 12;
  const i = Math.floor(clamp(phase, 0, 0.999) * count);
  const key = `${type}${action}${i}`;
  if (!pictures.has(key)) {
    const body = canvas(BOX.w * S, BOX.h * S);
    const b = body.getContext('2d', { willReadFrequently: true });
    b.setTransform(S, 0, 0, S, BOX.x * S, BOX.y * S);
    drawUnit(b, type, 2, action, i / count, (i / count) * 2);
    const data = b.getImageData(0, 0, body.width, body.height);
    const d = data.data;
    for (let p = 0; p < d.length; p += 4) {
      const [hi, lo] = [Math.max(d[p], d[p + 1], d[p + 2]), Math.min(d[p], d[p + 1], d[p + 2])];
      if (hi < 214 || hi - lo < 95) d[p + 3] = 0;
    }
    const shine = canvas(body.width, body.height);
    shine.getContext('2d').putImageData(data, 0, 0);
    const blur = canvas(body.width / 9, body.height / 9);
    blur.getContext('2d').drawImage(shine, 0, 0, blur.width, blur.height);
    pictures.set(key, { body, shine, blur });
  }
  return pictures.get(key);
}
const [one, two] = [canvas(BOX.w * S, BOX.h * S), canvas(BOX.w * S, BOX.h * S)];
function reset(c) { const g = c.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; g.clearRect(0, 0, c.width, c.height); return g; }

/** Today's character in another light. `side` is where the light comes from, -1 for the left. */
export function lit(g, { type, action, phase, x, y, flip = false, turn = 0, scale = 0.92, alpha = 1 }, { shade, rim, rimWide = 4, warm = 0, warmColor = '#ff8a2c', warmSide = 1, shine = 1, ink = 0, inkColor = '#120a1c' }) {
  const { body, shine: bright, blur } = pictureOf(type, action, phase);
  const f = flip ? -1 : 1;
  const a = reset(one);
  a.drawImage(body, 0, 0);
  if (shade) { a.globalCompositeOperation = 'multiply'; a.fillStyle = shade; a.fillRect(0, 0, one.width, one.height); }
  if (warm > 0) {
    // The fire lights the side that faces it.
    a.globalCompositeOperation = 'lighter';
    const l = a.createLinearGradient(one.width * (0.5 - 0.3 * f * warmSide), 0, one.width * (0.5 + 0.3 * f * warmSide), 0);
    l.addColorStop(0, `${warmColor}00`); l.addColorStop(1, warmColor);
    a.globalAlpha = Math.min(1, warm * 0.6); a.fillStyle = l; a.fillRect(0, 0, one.width, one.height); a.globalAlpha = 1;
  }
  a.globalCompositeOperation = 'destination-in';
  a.drawImage(body, 0, 0);
  if (rim) {
    const b = reset(two);
    b.drawImage(body, 0, 0);
    b.globalCompositeOperation = 'source-in'; b.fillStyle = rim; b.fillRect(0, 0, two.width, two.height);
    b.globalCompositeOperation = 'destination-out'; b.drawImage(body, -rimWide * f, rimWide * 0.9);
    a.globalCompositeOperation = 'source-over'; a.drawImage(two, 0, 0);
  }
  g.save();
  g.globalAlpha *= alpha;
  g.translate(x, GROUND + y); g.rotate(turn); g.scale(scale * f, scale);
  const place = (c, dx = 0, dy = 0) => g.drawImage(c, -BOX.x + dx, -BOX.y + dy, BOX.w, BOX.h);
  if (ink > 0) {
    const b = reset(two);
    b.drawImage(body, 0, 0); b.globalCompositeOperation = 'source-in'; b.fillStyle = inkColor; b.fillRect(0, 0, two.width, two.height);
    for (let i = 0; i < 12; i++) place(two, Math.cos((i / 12) * TAU) * ink + 0.8, Math.sin((i / 12) * TAU) * ink + 1.2);
  }
  place(one);
  if (shine > 0) {
    place(bright);
    g.globalCompositeOperation = 'lighter'; g.globalAlpha *= Math.min(1, shine); place(blur); if (shine > 1) place(blur);
  }
  g.restore();
}
/** Only its outline in one colour, for trails. */
export function ghost(g, { type, action, phase, x, y, scale = 0.92, alpha }, color) {
  const b = reset(two);
  b.drawImage(pictureOf(type, action, phase).body, 0, 0); b.globalCompositeOperation = 'source-in'; b.fillStyle = color; b.fillRect(0, 0, two.width, two.height);
  g.save(); g.globalCompositeOperation = 'lighter'; g.globalAlpha *= alpha; g.drawImage(two, x - BOX.x * scale, GROUND + y - BOX.y * scale, BOX.w * scale, BOX.h * scale); g.restore();
}
export function shadow(g, x, w, alpha = 0.45, color = '#04050c') { g.save(); g.globalAlpha *= alpha; g.fillStyle = color; g.beginPath(); g.ellipse(x, GROUND + 2, w, w * 0.2, 0, 0, TAU); g.fill(); g.restore(); }
