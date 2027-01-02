// The colours and strokes of everything that is made of an element and not of matter: a dark stroke behind, the colour of
// the element on it, and a hot heart.
import type { ElementType } from '../../../sim';
import { brushed, type Color, css, type G, oval, type Point, ribbon } from './paint';

/** From the outside in: ink, the shade, the colour, its light and its heart. */
export type Tones = readonly [Color, Color, Color, Color, Color];
export const TONES: Record<ElementType, Tones> = {
  fire: ['#1c0810', '#a3131f', '#ff5014', '#ffc04a', '#fffbe6'],
  water: ['#071634', '#14489a', '#2b8fe6', '#7fdcff', '#f2fdff'],
  earth: ['#141a12', '#3b5a22', '#7fb534', '#cdf067', '#fbffe2'],
  air: ['#123545', '#2c8792', '#7fe0d2', '#d2fff4', '#ffffff'],
};
const WIDTHS = [1.35, 1, 0.72, 0.42, 0.18] as const;

/** One stroke of the brush in every tone, each narrower than the one before. */
export function layered(g: G, line: readonly Point[], width: number, tones: Tones, { from = 0, taper = 0.7 }: { from?: number; taper?: number } = {}): void {
  tones.forEach((tone, i) => { if (i >= from) brushed(g, line, css(tone), width * (WIDTHS[i] ?? 0.2), taper); });
}
export const arc = (r: number, from: number, to: number, flat = 1, n = 9): Point[] => Array.from({ length: n }, (_, i): Point => { const a = from + ((to - from) * i) / (n - 1); return [Math.cos(a) * r, Math.sin(a) * r * flat]; });

/** Something that streams away from its root: fire, water, leaves of light or wind. `bend` is how far its end turns. */
export interface Tongue { root: Point; turn: number; long: number; wide: number; bend?: number; sway?: number }
/** All of one tone at once, so that they flow into each other. */
export function tongues(g: G, list: readonly Tongue[], tones: Tones): void {
  const LONG = [1.05, 1, 0.85, 0.64, 0.42] as const;
  for (const [i, tone] of tones.entries()) for (const { root: [x, y], turn, long, wide, bend = 0, sway = 0 } of list) {
    const far = long * (LONG[i] ?? 0.4);
    let at: Point = [x, y];
    const line = Array.from({ length: 9 }, (_, s): Point => {
      const q = s / 8; const a = turn + bend * q + Math.sin(q * 5 + sway) * 0.34 * q;
      const here = at; at = [at[0] + (Math.cos(a) * far) / 8, at[1] + (Math.sin(a) * far) / 8];
      return here;
    });
    g.fillStyle = css(tone);
    g.fill(ribbon(line, line.map((_, s) => wide * (WIDTHS[i] ?? 0.2) * Math.sin(Math.PI * (0.3 + 0.7 * (s / 8)) ** 0.95) + 0.1), 3).path);
    // Round where it begins, in case nothing covers that.
    g.fill(oval(x, y, wide * (WIDTHS[i] ?? 0.2) * 0.42).path);
  }
}
