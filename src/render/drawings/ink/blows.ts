// What a blow leaves in the air: water, wind and broken stone. Fire has a file of its own.
import { clamp } from '../draw';
import { ease } from './motion';
import { brushed, css, form, type G, halo, luck, oval, type Point } from './paint';

/** One stroke of a huge brush that carries a spear. It points along x, and `p` runs from 0 to 1. */
export function surge(g: G, p: number, reach: number): void {
  const out = ease(p * 4.5);
  const fade = 1 - ease((p - 0.25) / 0.75);
  const end = reach - 22 + out * 30;
  const COLORS = ['#0b1f4c', '#1f6fc4', '#3fb4ff', '#dff8ff'] as const;
  for (let i = 0; i < 26; i++) {
    const y = (i / 25 - 0.5) * 2;
    const start = reach - 210 + luck(i) * 80 + p * 150 * (0.6 + luck(i * 3) * 0.6);
    const stop = end - 14 - Math.abs(y) ** 1.5 * 88 - luck(i * 7) * 14;
    if (stop - start < 10) continue;
    const line = [0, 0.25, 0.5, 0.75, 1].map((t): Point => [start + (stop - start) * t, y * 27 * (1 - t ** 3 * 0.85) + Math.sin(t * 4 + i) * 1.5]);
    const k = i % 7 === 3 ? 3 : i % 3;
    brushed(g, line, css(COLORS[k] ?? COLORS[0], 0.95 * Math.min(1, fade * 1.4)), (k === 3 ? 3 : 7) * (0.3 + 0.7 * fade), 0.5);
  }
  halo(g, end - 30, 0, 44 * fade + 1, '#58c8ff', 0.85 * fade);
  brushed(g, [[reach - 70, 0], [reach, 0], [end + 4, 0]], css('#ffffff', fade), 6 * fade, 0.8);
  for (let i = 0; i < 30; i++) {
    const a = (luck(i) - 0.5) * 2;
    const far = (24 + luck(i * 3) * 72) * (out * 0.7 + p * 0.5);
    const r = (0.9 + luck(i * 5) ** 2 * 5) * (1 - p * 0.7);
    g.fillStyle = css(i % 3 === 0 ? '#e6fbff' : '#4bbcff', fade);
    g.fill(oval(end - 62 + Math.cos(a) * far, Math.sin(a) * far * 0.8 + p * p * 60, r * 1.6, r, a).path);
  }
}

/** Air that curls around whatever was thrown. */
export function gust(g: G, [x, y]: Point, p: number): void {
  const fade = 1 - ease((p - 0.2) / 0.8);
  const out = ease(p * 3);
  halo(g, x, y, 46 * fade + 1, '#8ff5e2', 0.55 * fade);
  for (let i = 0; i < 9; i++) {
    const r = (16 + i * 4.5) * (0.55 + 0.6 * out);
    const from = -2.3 + i * 0.63 + p * 3.4;
    const line = Array.from({ length: 7 }, (_, n): Point => { const a = from + (n / 6) * (1.5 - p * 0.7); return [x + Math.cos(a) * r * 1.15 + p * 26, y + Math.sin(a) * r * 0.82]; });
    brushed(g, line, css(i % 3 === 0 ? '#1f4f62' : i % 3 === 1 ? '#ffffff' : '#8ff0e0', fade * 0.92), (i % 3 === 0 ? 5 : 3.4) * (0.25 + 0.75 * fade), 0.9);
  }
}

/** The ground breaks: slabs that jump up, dust, and light from below. */
export function breaking(g: G, [x, y]: Point, p: number, size: number): void {
  const out = ease(p * 3.4);
  const fade = 1 - ease((p - 0.4) / 0.6);
  halo(g, x, y - 26, 58 * size * fade + 1, '#b9ff5c', 0.55 * (1 - p) * fade);
  for (let i = 0; i < 9; i++) {
    // Dust rolls away on both sides.
    const side = (i / 8 - 0.5) * 2;
    const r = (8 + luck(i * 3) * 9) * size * (0.4 + out * 0.9);
    g.fillStyle = css(i % 2 === 0 ? '#cdb78c' : '#8f7a5c', 0.6 * fade * (1 - p * 0.5));
    g.fill(oval(x + side * 74 * size * out, y - r * 0.55 - p * 12 * luck(i), r * 1.3, r * 0.8).path);
  }
  for (let i = 0; i < 15; i++) {
    const a = -Math.PI / 2 + (i / 14 - 0.5) * 2.5 + (luck(i * 3) - 0.5) * 0.3;
    const speed = (88 + luck(i * 7) * 120) * size;
    const [sx, sy] = [x + Math.cos(a) * speed * p * 0.95, Math.min(y, y - 4 + Math.sin(a) * speed * p * 1.3 + 230 * size * p * p)];
    const r = (4 + luck(i * 5) * 9) * size * clamp(p * 12) * (0.4 + 0.6 * fade);
    const turn = luck(i) * 6 + p * (i % 2 === 0 ? 5 : -5);
    const corner = (k: number, far: number): readonly [number, number, boolean] => [sx + Math.cos(turn + k) * r * far, sy + Math.sin(turn + k) * r * far, true];
    g.fillStyle = css('#12121f', fade); g.fill(form([corner(0, 1.45), corner(1.4, 1.1), corner(2.7, 1.45), corner(4.3, 1.1)]).path);
    g.fillStyle = css(i % 3 === 0 ? '#88b848' : '#a2a8ae', fade); g.fill(form([corner(0, 1.05), corner(1.4, 0.75), corner(2.7, 1.05), corner(4.3, 0.75)]).path);
    g.fillStyle = css('#eef2ea', fade * 0.9); g.fill(form([corner(0, 1), corner(5, 0.55), corner(4.3, 0.7)]).path);
  }
}
