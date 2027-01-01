// Rolled-up ferns, water lilies and drops of living water.
import { blob, type Brush, type Color, CLOTHS, disc, type Point, poly, TAU } from '../brush';

const { water: WATER } = CLOTHS;

/** Points from the outside of a roll to its middle. */
export const spiral = ([x, y]: Point, r: number, turns: number, from: number, dir: number, n = 12): Point[] => Array.from({ length: n + 1 }, (_, i) => { const k = i / n; const a = from + dir * k * turns * TAU; const s = r * (1 - k * 0.82); return [x + Math.cos(a) * s, y + Math.sin(a) * s]; });
const petal = (brush: Brush, a: number, long: number, wide: number, color: Color, to: Color) => { brush.at([0, 0], a, () => { brush.fill(blob([[0, 0], [long * 0.45, -wide], [long, 0], [long * 0.45, wide]], 7), color, { to, axis: [0, 0, long, 0], size: 0.35 }); }); };
/** A water lily that opens from 0 to 1. */
export function lily(brush: Brush, [x, y]: Point, size: number, open: number): void {
  brush.at([x, y], 0, () => {
    for (const [n, long, lift, color] of [[6, 30, 0.1, '#bfe6f2'], [5, 24, 0.5, '#eafaff'], [3, 16, 0.9, '#ffffff']] as const) for (let i = 0; i < n; i++) { const q = i / (n - 1) - 0.5; petal(brush, -Math.PI / 2 + q * Math.PI * open * (1.05 - lift * 0.5), long, 7, color, '#ffb7c8'); }
    brush.light(disc(0, -5, 5, 4), '#ffd76a');
  }, size);
}

/** A drop of living water. A small fish of light swims in it. */
export function drop(brush: Brush, [x, y]: Point, r: number, time: number, stretch = 0): void {
  if (r < 1) return;
  const w = Math.sin(time * TAU) * 0.05;
  brush.halo(x, y, r * 2.3, 0.6, WATER.halo);
  const shape = blob([[-r * (1 + w), 0], [-r * 0.7, -r * 0.76], [0, -r * (1.06 - w + stretch)], [r * 0.7, -r * 0.76], [r * (1 + w), 0], [r * 0.7, r * 0.74], [0, r * (1 - w)], [-r * 0.7, r * 0.74]].map(([a = 0, b = 0]): Point => [a + x, b + y]), 6);
  brush.fill(shape, '#8be6ff', {
    to: '#1f7ff0', axis: [x - r * 0.5, y - r, x + r * 0.4, y + r], shade: 0.22, size: 0.5,
    inside: () => {
      const a = time * Math.PI;
      const [fx, fy]: Point = [x + Math.cos(a) * r * 0.42, y + Math.sin(a) * r * 0.3];
      brush.at([fx, fy], a + Math.PI / 2, () => { brush.light(blob([[-r * 0.3, 0], [0, -r * 0.15], [r * 0.3, 0], [0, r * 0.15]]), '#ffffff'); brush.light(poly([[-r * 0.24, 0], [-r * 0.48, -r * 0.15], [-r * 0.48, r * 0.15]]), '#eafcff'); });
    },
  });
  brush.light(disc(x - r * 0.38, y - r * 0.46, r * 0.24, r * 0.15), '#ffffff');
}
