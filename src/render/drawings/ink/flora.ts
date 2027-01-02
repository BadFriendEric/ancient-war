// What grows on the special units and their lodges: leaves, water lilies, ferns that are about to open, and living water.
import { spiral } from '../fine/creatures/flora';
import { ink, M, type Material, part, turnedAway } from './kit';
import { at, brushed, css, form, type G, halo, inside, nth, oval, type Point, ribbon, sprite, TAU } from './paint';
import type { Now } from './home';

export { spiral };
const PETAL: Material = { hi: '#fff6fb', base: '#f3c3d6', low: '#b9708f', deep: '#3a1830' };

/** A leaf along x that is 30 long, with a vein. */
export function leaf(g: G, place: Point, turn: number, size: number, tone = 0, far = false): void {
  at(g, place, turn, () => { sprite(g, `leaf-${tone}-${far}`, [-4, -14, 36, 14], (s) => {
    const m = [M.MOSS, M.LEAF, { ...M.MOSS, hi: '#8fbf4a', base: '#477a35', low: '#284a2c' }][tone % 3] ?? M.MOSS;
    part(s, form([[-1, 0, true], [8, -8], [20, -7], [31, 0, true], [20, 7], [8, 8]]), turnedAway(m, far), { drop: 1.5, size: 0.35, turn: 0.3, paint: () => {
      brushed(s, [[0, 0], [16, 0.6], [30, 0]], ink(m.deep, 0.6), 1.9, 0.4);
      for (const x of [8, 14, 20]) for (const d of [-1, 1]) brushed(s, [[x, 0], [x + 5, d * 5]], ink(m.deep, 0.35), 1);
    } });
  }); }, size);
}

/** A water lily that opens from 0 to 1. Its light comes from the middle. */
export function lily(g: G, [x, y]: Point, size: number, open: number): void {
  if (size < 0.02) return;
  at(g, [x, y], 0, () => {
    halo(g, 0, -10, 34, '#ffb0d0', 0.35 * open);
    for (const [n, long, lift] of [[7, 31, 0.1], [6, 25, 0.5], [4, 17, 0.9]] as const) for (let i = 0; i < n; i++) {
      const q = i / (n - 1) - 0.5;
      at(g, [0, 0], -Math.PI / 2 + q * Math.PI * open * (1.08 - lift * 0.5), () => { sprite(g, `petal-${long}`, [-2, -11, long + 4, 11], (s) => { part(s, form([[0, 0, true], [long * 0.4, -7.6], [long * 0.78, -5], [long, 0, true], [long * 0.78, 5], [long * 0.4, 7.6]]), PETAL, { drop: 1.5, size: 0.35, turn: 0, paint: () => { brushed(s, [[0, 0], [long * 0.5, 0], [long * 0.9, 0]], css('#a34f78', 0.5), 2, 0.6); } }); }); });
    }
    if (open > 0.3) { halo(g, 0, -6, 13, '#ffd35a', 0.9); g.fillStyle = '#fff2b0'; g.fill(oval(0, -6, 4.4, 3.4).path); }
  }, size);
}

/** A stem that rolls up at its end, with light inside the roll. */
export function fern(g: G, line: readonly Point[], widths: readonly number[], glow: string, far = false): void {
  const m = turnedAway(M.LEAF, far);
  part(g, ribbon(line, widths, 4), m, { drop: 2, size: 0.4, turn: 0.4 });
  const [x, y] = nth(line, line.length - 1);
  halo(g, x, y, 17, glow, far ? 0.5 : 0.9);
  g.fillStyle = '#f4fff8'; g.fill(oval(x, y, 3.4).path);
}

/** A drop of living water. A small fish of light swims in it. */
export function drop(g: G, [x, y]: Point, r: number, now: Pick<Now, 'wave' | 'phase'>, rounds = 1, stretch = 0): void {
  if (r < 1) return;
  const w = now.wave(1) * 0.05;
  halo(g, x, y, r * 2.6, '#3fa8ff', 0.75);
  const shape = form([[x - r * (1 + w), y], [x - r * 0.7, y - r * 0.76], [x, y - r * (1.1 - w + stretch)], [x + r * 0.7, y - r * 0.76], [x + r * (1 + w), y], [x + r * 0.7, y + r * 0.74], [x, y + r * (1 - w)], [x - r * 0.7, y + r * 0.74]]);
  const fill = g.createRadialGradient(x - r * 0.3, y - r * 0.4, r * 0.1, x, y, r * 1.15);
  for (const [k, c] of [[0, '#eafcff'], [0.3, '#8fe0ff'], [0.65, '#2b8fe6'], [1, '#0c2f74']] as const) fill.addColorStop(k, c);
  g.fillStyle = '#04081c'; g.fill(oval(x, y, r * 1.1, r * 1.12).path);
  g.fillStyle = fill; g.fill(shape.path);
  inside(g, shape, () => {
    // Caustics, and the fish.
    for (let i = 0; i < 5; i++) { const a = i * 1.3 + now.wave(0.5, i) * 0.3; brushed(g, [[x + Math.cos(a) * r * 0.9, y + Math.sin(a) * r * 0.9], [x + Math.cos(a + 0.5) * r * 0.62, y + Math.sin(a + 0.5) * r * 0.62], [x + Math.cos(a + 1) * r * 0.86, y + Math.sin(a + 1) * r * 0.86]], css('#c8f4ff', 0.28), r * 0.1, 0.7); }
    const a = now.phase * TAU * rounds;
    at(g, [x + Math.cos(a) * r * 0.42, y + Math.sin(a) * r * 0.32], a + Math.PI / 2, () => { halo(g, 0, 0, r * 0.5, '#ffffff', 0.5); g.fillStyle = '#ffffff'; g.fill(form([[r * 0.34, 0, true], [0, -r * 0.16], [-r * 0.26, 0], [-r * 0.52, -r * 0.18, true], [-r * 0.42, 0], [-r * 0.52, r * 0.18, true], [-r * 0.26, 0], [0, r * 0.16]]).path); });
  });
  brushed(g, [[x - r * 0.68, y - r * 0.2], [x - r * 0.5, y - r * 0.56], [x - r * 0.14, y - r * 0.76]], '#ffffff', r * 0.2, 0.7);
}
