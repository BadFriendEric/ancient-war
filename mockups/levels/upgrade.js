/* global OffscreenCanvas */
// The moment a lodge is upgraded. `t` is in seconds, and it is over after about 2.2.
import { BUILDS, PALETTES } from '../../src/render/drawings/drawFigure.ts';
import { at, bloom, burst, clamp, disc, ease, lit, pic } from '../evolving/common.js';
import { Pen } from '../../src/render/drawings/draw.ts';
import { drawLevelLodge } from './lodges.js';

export const UPGRADE_SECONDS = 2.2;
/** When the old lodge disappears in the light, and the new one breaks out of it. */
const POP = 0.72;
const SIZE = 560;
let sheet;

/** The same picture in one flat colour, or see-through as a whole when `color` is null. */
function flat(g, paint, color, alpha) {
  sheet ??= new OffscreenCanvas(SIZE, SIZE);
  const s = sheet.getContext('2d');
  s.globalCompositeOperation = 'source-over';
  s.clearRect(0, 0, SIZE, SIZE);
  at(s, SIZE / 2, SIZE - 60, 1, () => paint(s));
  if (color !== null) {
    s.globalCompositeOperation = 'source-in';
    s.fillStyle = color;
    s.fillRect(0, 0, SIZE, SIZE);
  }
  g.save();
  g.globalAlpha *= clamp(alpha);
  g.drawImage(sheet, -SIZE / 2, -SIZE + 60);
  g.restore();
}

export function drawUpgrade(g, type, from, t, time, calm = false) {
  const { main, second } = BUILDS[type];
  const colors = PALETTES[main].glow;
  const lodge = (level) => (canvas) => drawLevelLodge(canvas, type, level, time);
  if (calm) {
    // The new one fades in, and a single ring opens. Nothing flashes or shakes.
    const k = clamp((t - 0.3) / 0.8);
    if (k < 1) lodge(from)(g);
    flat(g, lodge(from + 1), null, k);
    if (t > 0.6) pic(g, `${main}-ring`, 0, 0, 2 + ease((t - 0.6) / 1) * 2.4, 0, 1.4 - t, 0.3);
    return;
  }
  const pen = new Pen(g);
  if (t < POP) {
    const k = t / POP;
    // Its elements rush in from all sides, and it draws a breath.
    for (let i = 0; i < 26; i++) {
      const p = (k * 1.25 - (i % 13) / 26) / 0.62;
      if (p <= 0 || p >= 1) continue;
      const a = i * 2.4 - p * 1.4;
      const r = 340 * (1 - p * p);
      pic(g, `${i % 3 ? main : second}-${i % 2 ? 'shard' : 'streak'}`, Math.cos(a) * r, -90 + Math.sin(a) * r * 0.62, 1.6 + p * 1.4, a + Math.PI - 0.4, Math.min(1, p * 4));
    }
    pic(g, `${main}-ring`, 0, 4, 4.2 * (1 - ease(k)) + 0.8, k * 3, k * 2, 0.3);
    const squash = k < 0.8 ? 1 - ease(k / 0.8) * 0.16 : 0.84 + ((k - 0.8) / 0.2) ** 2 * 0.34;
    const shake = Math.sin(t * 95) * k * k * 7;
    g.save();
    g.translate(shake, 0);
    g.scale(1 + (1 - squash) * 0.6, squash);
    lodge(from)(g);
    flat(g, lodge(from), k > 0.82 ? colors[0] : colors[1], clamp((k - 0.35) * 1.7));
    g.restore();
    return;
  }
  const s = t - POP;
  // Everything bursts out behind the new lodge.
  const a = clamp(1.15 - s * 2.6);
  if (a > 0) for (let i = 0; i < 12; i++) {
    const turn = -Math.PI * (0.02 + (i / 11) * 0.96) + Math.sin(s * 2) * 0.08;
    const long = 170 + ease(s * 2.6) * (i % 2 ? 210 : 150);
    g.save();
    g.globalAlpha *= a * 0.85;
    g.translate(0, -120);
    g.rotate(turn);
    g.fillStyle = i % 3 ? colors[1] : PALETTES[second].glow[1];
    g.beginPath(); g.moveTo(60, -5); g.lineTo(long * 0.62, -20 * a); g.lineTo(long + 50, 0); g.lineTo(long * 0.62, 20 * a); g.lineTo(60, 5); g.fill();
    g.restore();
  }
  for (const [i, e] of [main, second].entries()) pic(g, `${e}-ring`, 0, 6, 1.2 + ease((s - i * 0.1) * 1.6) * (3.6 - i * 0.7), 0, 1.6 - (s - i * 0.1) * 2.4, 0.3);
  for (const [x, late, size, e] of [[-176, 0.02, 1.7, main], [176, 0.02, 1.7, main], [-120, 0.12, 1.3, second], [124, 0.14, 1.3, second], [-214, 0.2, 1.1, main], [216, 0.22, 1.1, main]]) bloom(g, e, x, 0, size, (s - late) / 0.55);
  burst(g, main, 0, -120, 22, 400, s / 0.9);
  burst(g, second, 0, -110, 14, 340, (s - 0.05) / 0.9);
  // Springs up too tall, then settles.
  const spring = 1 + Math.exp(-s * 6.5) * Math.cos(s * 19) * 0.34;
  g.save();
  g.scale(2 - spring, spring);
  lodge(from + 1)(g);
  if (s < 0.22) flat(g, lodge(from + 1), colors[0], 1 - s / 0.22);
  g.restore();
  // What is left drifts down.
  for (let i = 0; i < 9; i++) {
    const p = clamp((s - 0.25 - (i % 4) * 0.08) / 1.05);
    if (p > 0 && p < 1) pen.fill(disc((i - 4) * 48 + Math.sin(p * 6 + i) * 12, -250 + (i % 3) * 40 + p * 170, 7 * (1 - p)), i % 3 ? colors[1] : PALETTES[second].glow[1], lit);
  }
}
