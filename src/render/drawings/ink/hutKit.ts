// What the buildings without units share. They have the outlines and the timing of version 2, so that the game finds
// everything where it was: the doorstep is at 0,0, and `idle` repeats every two seconds.
import { clamp } from '../draw';
import { banner, bound, type Now, post, sign, TRIBE, type Tribe } from './home';
import { brushed, css, type G, luck, oval, type Point } from './paint';
import type { Tones } from './tones';

export const SIDES = [-1, 1] as const;
export const mirrored = (k: number, points: readonly Point[]): Point[] => points.map(([x, y]) => [x * k, y]);
/** Grows from 0 to 1 between two moments. */
export const span = (t: number, from: number, to: number): number => clamp((t - from) / (to - from));
/** Up and down again between two moments. */
export const bump = (t: number, from: number, to: number): number => Math.sin(span(t, from, to) * Math.PI);

/** A ring that grows and fades, flat on the ground. */
export function ripple(g: G, [x, y]: Point, r: number, color: string, width: number, alpha: number, flat = 0.27): void {
  if (alpha <= 0 || r <= 0) return;
  const ring = oval(x, y, r, r * flat).path;
  for (const [tone, wide, a] of [['#05060f', 1.7, 0.5], [color, 1, 1], ['#ffffff', 0.35, 0.9]] as const) { g.lineWidth = width * wide; g.strokeStyle = css(tone, a * alpha); g.stroke(ring); }
}
/** Strokes that fly away from a point, and get shorter. `k` runs from 0 to 1. */
export function spray(g: G, [x, y]: Point, k: number, r: number, size: number, tones: Tones, from = -2.9, to = -0.25, many = 11): void {
  if (k <= 0 || k >= 1) return;
  for (const [n, tone] of tones.entries()) for (let i = 0; i < many; i++) {
    const a = from + ((to - from) * i) / (many - 1) + (luck(i) - 0.5) * 0.2;
    const far = r * (0.3 + 0.7 * Math.sqrt(k)) * (0.7 + luck(i + 20) * 0.6);
    const long = size * 3.6 * (1 - k);
    const on = (d: number): Point => [x + Math.cos(a) * d, y + Math.sin(a) * d * 0.85 + k * k * 30];
    brushed(g, [on(Math.max(0, far - long)), on(far - long * 0.4), on(far)], css(tone), size * ([1.5, 1.1, 0.8, 0.45, 0.2][n] ?? 0.2) * (1 - k * 0.7), 0.7);
  }
}
/** A pole with the cloth of whoever owns it. */
export function standard(g: G, now: Now, x: number, tribe: Tribe, high = 104, long = 64): void {
  post(g, [[x + 1, 14], [x - 1, -high * 0.5], [x, -high - 8]], [9, 8, 7]);
  banner(g, [x, -high], 18, long, TRIBE[tribe].cloth, now.wave(0.5) * 5, (shift) => { sign(g, [x + shift, -high + long * 0.45], 11, tribe); });
  bound(g, [x, -high - 1], Math.PI / 2, 7, 2);
}
