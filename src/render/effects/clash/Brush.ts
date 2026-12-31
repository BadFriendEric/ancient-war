import type { GameObjects } from 'phaser';
import { clamp, lerp, type Point } from '../../drawings/draw';

const numbers = new Map<string, number>();
export function colorOf(css: string): number {
  let color = numbers.get(css);
  if (color === undefined) numbers.set(css, (color = parseInt(css.slice(1), 16)));
  return color;
}

/**
 * Flat shapes of light that change every frame. Bands are cut into a few pieces with straight
 * edges, which costs much less than working out how to fill any outline.
 */
export class Brush {
  readonly graphics: GameObjects.Graphics;
  /** Only draws between these heights. */
  limits: readonly [top: number, bottom: number] | null = null;

  constructor(graphics: GameObjects.Graphics) {
    this.graphics = graphics;
  }

  clear(): void {
    this.graphics.clear();
  }

  /** A shape without dents, or one whose first corner can see all others. */
  shape(corners: readonly Point[], color: string, alpha = 1): void {
    const points = this.limits === null ? corners : cut(corners, this.limits);
    const [first] = points;
    if (first === undefined || alpha <= 0) return;
    this.graphics.fillStyle(colorOf(color), clamp(alpha));
    for (let i = 1; i < points.length - 1; i++) {
      const [b, c] = [points[i] as Point, points[i + 1] as Point];
      this.graphics.fillTriangle(first[0], first[1], b[0], b[1], c[0], c[1]);
    }
  }

  disc(x: number, y: number, rx: number, ry: number, color: string, alpha = 1): void {
    if (rx <= 0 || ry <= 0 || alpha <= 0) return;
    this.graphics.fillStyle(colorOf(color), clamp(alpha)).fillEllipse(x, y, rx * 2, ry * 2);
  }

  /** A band through these points, as wide as `widths` says at each of them. */
  band(points: readonly Point[], widths: readonly number[], color: string, alpha = 1): void {
    if (alpha <= 0) return;
    let before: readonly [Point, Point] | null = null;
    points.forEach(([x, y], i) => {
      const [ax, ay] = points[Math.max(0, i - 1)] as Point;
      const [bx, by] = points[Math.min(points.length - 1, i + 1)] as Point;
      const long = Math.hypot(bx - ax, by - ay) || 1;
      const half = (widths[Math.min(i, widths.length - 1)] ?? 0) / 2;
      const [nx, ny] = [(-(by - ay) / long) * half, ((bx - ax) / long) * half];
      const now = [
        [x + nx, y + ny],
        [x - nx, y - ny],
      ] as const;
      if (before !== null) this.shape([before[0], now[0], now[1], before[1]], color, alpha);
      before = now;
    });
  }

  /** The same with a soft bend, and pointed or cut off at the ends. */
  ribbon(points: readonly Point[], widths: readonly number[], color: string, alpha = 1): void {
    const [bent, wide] = bend(points, widths);
    this.band(bent, wide, color, alpha);
  }

  /** Part of a ring. Angles are in radians. */
  arc(
    x: number,
    y: number,
    [rx, ry]: Point,
    [from, to]: Point,
    width: number,
    color: string,
    alpha = 1,
  ): void {
    if (width <= 0) return;
    const steps = Math.max(6, Math.ceil(Math.abs(to - from) * 8));
    const points = Array.from({ length: steps + 1 }, (_, i): Point => {
      const a = lerp(from, to, i / steps);
      return [x + Math.cos(a) * rx, y + Math.sin(a) * ry];
    });
    this.band(points, [width], color, alpha);
  }
}

const STEPS = 5;
/** Adds points in between, along a soft line. */
function bend(points: readonly Point[], widths: readonly number[]): [Point[], number[]] {
  const [path, wide]: [Point[], number[]] = [[], []];
  const last = points.length - 1;
  const at = (i: number) => points[clamp(i, 0, last)] as Point;
  for (let i = 0; i < last; i++) {
    const [p, a, b, q] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    for (let k = i === 0 ? 0 : 1; k <= STEPS; k++) {
      const t = k / STEPS;
      const on = (d: 0 | 1) =>
        0.5 *
        (2 * a[d] +
          (b[d] - p[d]) * t +
          (2 * p[d] - 5 * a[d] + 4 * b[d] - q[d]) * t * t +
          (3 * a[d] - p[d] - 3 * b[d] + q[d]) * t * t * t);
      path.push([on(0), on(1)]);
      wide.push(lerp(widths[i] ?? 0, widths[i + 1] ?? 0, t));
    }
  }
  return [path, wide];
}

/** What is left of a shape between two heights. */
function cut(corners: readonly Point[], [top, bottom]: readonly [number, number]): Point[] {
  const keep = (points: readonly Point[], edge: number, side: 1 | -1): Point[] =>
    points.flatMap((b, i): Point[] => {
      const a = points.at(i - 1) as Point;
      const [aIn, bIn] = [(a[1] - edge) * side >= 0, (b[1] - edge) * side >= 0];
      if (aIn === bIn) return bIn ? [b] : [];
      const crossing: Point = [lerp(a[0], b[0], (edge - a[1]) / (b[1] - a[1])), edge];
      return bIn ? [crossing, b] : [crossing];
    });
  return keep(keep(corners, top, 1), bottom, -1);
}
