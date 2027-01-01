// The tools of version 2 of Beast Cloaks. Still flat shapes without outlines, but with a soft turn from light to
// shadow, details that stay inside their shape, and light in the air.
import { blob, type Color, css, disc, line, mix, type Point, poly, tube } from '../draw';
import { type Glow, PALETTES } from '../drawFigure';
import type { ElementType } from '../../../sim';

export { blob, type Color, css, disc, type Glow, mix, type Point, poly, tube };
export const TAU = Math.PI * 2;
export const DARK = '#0b0713';
export const BONE = '#fdf3dc';
export const OLD_BONE = '#d9b483';
export const LEATHER = '#8a5638';
export const WOOD = '#8f5a34';
export const GROUND = '#1a1626';

/** The colours of one element, from light to dark. */
export interface Cloth {
  light: string;
  main: string;
  mid: string;
  dark: string;
  deep: string;
  glow: Glow;
  /** Its light in the air. */
  halo: string;
}

export const CLOTHS: Record<ElementType, Cloth> = {
  fire: { light: '#ff8a4a', main: '#e4482a', mid: '#b5341f', dark: '#8a2527', deep: '#5c1a26', glow: PALETTES.fire.glow, halo: '#ff7a1c' },
  water: { light: '#6fc0f5', main: '#2f86dc', mid: '#2467b6', dark: '#1d4888', deep: '#14295a', glow: PALETTES.water.glow, halo: '#4fc0ff' },
  earth: { light: '#a9d45a', main: '#7da63f', mid: '#5f8636', dark: '#456434', deep: '#2b4029', glow: PALETTES.earth.glow, halo: '#b4e84e' },
  air: { light: '#f2fffa', main: '#bfe9de', mid: '#8fcdc8', dark: '#5a9aa0', deep: '#2f5f68', glow: PALETTES.air.glow, halo: '#c8fff2' },
};

/** Back and forth once in two seconds. */
export const wave = (time: number, k = 0): number => Math.sin(time * Math.PI + k);
/** From 0 to 1, over and over, once a second. */
export const cycle = (time: number, k = 0): number => (((time + k) % 1) + 1) % 1;
/** The same "random" number from 0 to 1 every time. */
export const luck = (i: number): number => Math.abs(Math.sin(i * 127.1 + 3.7) * 43758.5453) % 1;
export const both = (paint: (side: -1 | 1) => void): void => { paint(-1); paint(1); };
export const between = ([ax, ay]: Point, [bx, by]: Point, k: number): Point => [ax + (bx - ax) * k, ay + (by - ay) * k];

/** Points along a smooth line, closed or open. */
export function curve(points: readonly Point[], steps = 6, closed = false): Point[] {
  const n = points.length;
  const at = (i: number) => points[closed ? (i + n) % n : Math.max(0, Math.min(n - 1, i))] as Point;
  const out: Point[] = [];
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const [p, a, b, q] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    for (let k = 0; k < steps; k++) {
      const t = k / steps;
      const one = (d: 0 | 1) => 0.5 * (2 * a[d] + (b[d] - p[d]) * t + (2 * p[d] - 5 * a[d] + 4 * b[d] - q[d]) * t * t + (3 * a[d] - p[d] - 3 * b[d] + q[d]) * t * t * t);
      out.push([one(0), one(1)]);
    }
  }
  if (!closed) out.push(at(n - 1));
  return out;
}

/** A smooth closed shape whose edge is made of tufts, swept by `sweep`. Give the points clockwise. */
export function furry(points: readonly Point[], long: number, sweep: Point = [0, 0.5], steps = 3): Path2D {
  const edge = curve(points, steps, true);
  const n = edge.length;
  const path = new Path2D();
  path.moveTo(...(edge[0] as Point));
  for (let i = 0; i < n; i++) {
    const [a, b] = [edge[i] as Point, edge[(i + 1) % n] as Point];
    const [dx, dy] = [b[0] - a[0], b[1] - a[1]];
    const far = Math.hypot(dx, dy) || 1;
    const size = long * (0.65 + 0.6 * luck(i));
    const tip: Point = [(a[0] + b[0]) / 2 + (dy / far + sweep[0]) * size, (a[1] + b[1]) / 2 + (-dx / far + sweep[1]) * size];
    path.quadraticCurveTo(a[0] + (tip[0] - a[0]) * 0.4 + dy * 0.12, a[1] + (tip[1] - a[1]) * 0.4 - dx * 0.12, ...tip);
    path.quadraticCurveTo(b[0] + (tip[0] - b[0]) * 0.25, b[1] + (tip[1] - b[1]) * 0.25, ...b);
  }
  path.closePath();
  return path;
}

type Axis = readonly [x0: number, y0: number, x1: number, y1: number];

interface Fill {
  /** Turns the colour into this one along `axis`. */
  to?: Color;
  axis?: Axis;
  /** Light of its own: no shading. */
  glow?: boolean;
  /** Paints details that can't leave the shape. */
  inside?: () => void;
  shade?: number;
  /** Makes the edges of light and shadow wider or thinner. */
  size?: number;
}

const [SHADOW, LIGHT] = ['#2a1c48', '#fff3cf'];
const flat = { glow: true } as const;

export class Brush {
  readonly g: CanvasRenderingContext2D;

  constructor(g: CanvasRenderingContext2D) {
    this.g = g;
    g.lineJoin = g.lineCap = 'round';
  }

  fill(path: Path2D, color: Color, { to, axis, glow = false, inside, shade = 0.42, size = 1 }: Fill = {}): void {
    const { g } = this;
    if (to !== undefined && axis !== undefined) {
      const made = g.createLinearGradient(...axis);
      made.addColorStop(0, css(color));
      made.addColorStop(1, css(to));
      g.fillStyle = made;
    } else g.fillStyle = css(color);
    g.fill(path);
    if (glow && inside === undefined) return;
    g.save();
    g.clip(path);
    inside?.();
    if (!glow) {
      // What a shifted copy of the shape leaves uncovered is a crescent along one side.
      const crescent = (dx: number, dy: number, fill: string) => {
        const outside = new Path2D();
        outside.rect(-3000, -3000, 6000, 6000);
        outside.addPath(path, new DOMMatrix([1, 0, 0, 1, dx * size, dy * size]));
        g.fillStyle = fill;
        g.fill(outside, 'evenodd');
      };
      // Two steps, so that round things look round.
      crescent(12, -9, css(SHADOW, shade * 0.55));
      crescent(6, -5, css(SHADOW, shade * 0.8));
      crescent(-2.2, 2, css(mix(color, LIGHT, 0.5), 0.7));
    }
    g.restore();
  }

  /** The same without shading. */
  light(path: Path2D, color: Color, to?: Color, axis?: Axis): void {
    this.fill(path, color, to !== undefined && axis !== undefined ? { ...flat, to, axis } : flat);
  }

  stroke(points: readonly Point[], color: Color, width: number, alpha = 1): void {
    const { g } = this;
    g.lineWidth = width;
    g.strokeStyle = css(color, alpha);
    g.stroke(line(points));
  }

  at([x, y]: Point, turn: number, paint: () => void, scale: number | Point = 1): void {
    const { g } = this;
    g.save();
    g.translate(x, y);
    g.rotate(turn);
    if (typeof scale === 'number') g.scale(scale, scale);
    else g.scale(...scale);
    paint();
    g.restore();
  }

  /** Everything painted here lets this much through. */
  faint(alpha: number, paint: () => void): void {
    const { g } = this;
    const before = g.globalAlpha;
    g.globalAlpha = before * alpha;
    paint();
    g.globalAlpha = before;
  }

  /** Light in the air around something that glows. */
  halo(x: number, y: number, r: number, alpha: number, color: Color): void {
    const { g } = this;
    const made = g.createRadialGradient(x, y, 0, x, y, r);
    made.addColorStop(0, css(color, alpha));
    made.addColorStop(0.5, css(color, alpha * 0.35));
    made.addColorStop(1, css(color, 0));
    g.fillStyle = made;
    g.fillRect(x - r, y - r, r * 2, r * 2);
  }

  /** The dark ground under a building. */
  ground(w: number, h = 24, y = 8): void {
    this.light(disc(0, y, w, h), GROUND);
  }

  /** A fire of tongues that rise and curl, with sparks. Repeats every second. */
  fire(x: number, y: number, w: number, h: number, time: number, lean = 0, { sparks = 3, light = 0.4, glow = CLOTHS.fire.glow, halo = '#ff9a2a' }: { sparks?: number; light?: number; glow?: Glow; halo?: string } = {}): void {
    if (light > 0) this.halo(x + lean * 0.4, y - h * 0.4, h * 0.95, light, halo);
    const tongue = (dx: number, size: number, k: number, color: string, tall = 1) => {
      const beat = time * TAU + k;
      const high = h * size * tall * (1 + 0.1 * Math.sin(beat * 2));
      const half = w * size * 0.5;
      const bend = (q: number) => dx * (1 - q * 0.4) + lean * q * q * size + Math.sin(beat - q * 4.2) * w * 0.13 * q;
      const spine = [0, 0.2, 0.45, 0.72, 1].map((q): Point => [x + bend(q), y - high * q]);
      this.light(tube(spine, [0.72, 1.06, 0.84, 0.4, 0].map((k2) => Math.max(0.6, half * 2 * k2))), color);
    };
    const [hot, warm, deep] = glow;
    tongue(-w * 0.3, 0.6, 2, deep, 0.95);
    tongue(w * 0.3, 0.56, 4.2, deep, 0.86);
    tongue(0, 1, 0, deep);
    tongue(-w * 0.2, 0.36, 2.4, warm, 1.05);
    tongue(w * 0.03, 0.68, 0.5, warm);
    tongue(0, 0.38, 1, hot);
    for (let i = 0; i < sparks; i++) {
      const up = cycle(time, i / sparks);
      const r = w * 0.07 * (1 - up);
      const side = (luck(i) - 0.5) * w * 0.9;
      this.light(disc(x + side + lean * up * 1.3, y - h * (0.65 + up * 0.75), r, r * 1.4), warm);
    }
  }

  /** A tooth or claw that bends. */
  fang(x: number, y: number, w: number, long: number, bend = -0.35, color = '#fbf0d8', dark = '#c79d6c'): void {
    const path = new Path2D();
    path.moveTo(x - w, y);
    path.quadraticCurveTo(x - w * 0.9, y + long * 0.6, x + bend * w * 2, y + long);
    path.quadraticCurveTo(x + w * 1.1, y + long * 0.5, x + w, y);
    path.closePath();
    this.fill(path, dark, { to: color, axis: [0, y, 0, y + long * 0.8], shade: 0.3, size: 0.35 });
  }

  /** A horn or rib of bone, with rings where it is thick. */
  horn(points: readonly Point[], widths: readonly number[], { color = BONE, dark = OLD_BONE, rings = 3 }: { color?: Color; dark?: Color; rings?: number } = {}): void {
    const [a, b]: [Point, Point] = [points[0] ?? [0, 0], points.at(-1) ?? [0, 0]];
    this.fill(tube(points, widths), dark, {
      to: color, axis: [...a, ...b], shade: 0.34, size: Math.min(1, (widths[0] ?? 10) / 20),
      inside: () => {
        const spine = curve(points, 6);
        for (let i = 1; i <= rings; i++) {
          const n = Math.floor((i / (rings + 2)) * spine.length);
          const [p, q] = [spine[n] as Point, spine[Math.min(spine.length - 1, n + 1)] as Point];
          const turn = Math.atan2(q[1] - p[1], q[0] - p[0]) + Math.PI / 2;
          const r = widths[0] ?? 10;
          this.stroke([[p[0] - Math.cos(turn) * r, p[1] - Math.sin(turn) * r], [p[0] + Math.cos(turn) * r, p[1] + Math.sin(turn) * r]], '#a87c52', Math.max(1.4, r * 0.1), 0.5);
        }
      },
    });
  }

  /** Eyes that glow in the dark of a hood: [x, y, width], where a width below 0 turns it around. */
  eyes(list: readonly (readonly [number, number, number])[], tall: number, size: number, glow: Glow, halo: string): void {
    for (const [x, y, w] of list) {
      this.halo(x, y, 20 * size, 0.55, halo);
      this.at([x, y], Math.sign(w) * 0.32, () => {
        for (const [k, color] of [[1, glow[2]], [0.7, glow[1]], [0.36, glow[0]]] as const) {
          const [a, b] = [w * k * size, tall * k * size];
          this.light(poly([[-a, -b * 0.55], [a, b * 0.1], [a * 0.5, b * 0.8], [-a * 0.75, b * 0.6]]), color);
        }
      });
    }
  }

  /** A crack or a painted mark with light in it. */
  crack(points: readonly Point[], width: number, glow: Glow): void {
    this.stroke(points, glow[2], width);
    this.stroke(points, glow[1], width * 0.5);
  }

  /** A feather from its root to its tip. */
  feather([x, y]: Point, [tx, ty]: Point, w: number, color: Color, to: Color, tip?: Color): void {
    const long = Math.hypot(tx - x, ty - y);
    this.at([x, y], Math.atan2(ty - y, tx - x), () => {
      this.fill(blob([[0, -w * 0.28], [long * 0.35, -w * 0.55], [long * 0.8, -w * 0.42], [long, 0], [long * 0.82, w * 0.3], [long * 0.7, w * 0.5], [long * 0.3, w * 0.42], [0, w * 0.24]], 7), color, {
        to, axis: [0, 0, long, 0], size: Math.min(0.7, w / 26),
        inside: () => {
          if (tip !== undefined) this.light(poly([[long * 0.68, -w], [long * 0.78, 0], [long * 0.64, w], [long * 1.2, w], [long * 1.2, -w]]), tip);
          this.stroke([[0, 0], [long * 0.92, 0]], '#1c2c3c', Math.max(1, w * 0.08), 0.35);
          for (const q of [0.45, 0.66]) this.stroke([[long * q, w * 0.05], [long * (q + 0.08), w * 0.5]], '#1c2c3c', Math.max(1, w * 0.07), 0.3);
        },
      });
    });
  }

  /** Wind with a dark edge and a white core. It is thin at both ends. */
  gust(points: readonly Point[], width: number): void {
    const last = points.length - 1;
    const w = (k: number) => points.map((_, i) => 0.5 + width * k * Math.sin(((i + 0.4) / (last + 0.62)) ** 0.8 * Math.PI));
    this.light(tube(points, w(1)), '#3f7f8a');
    this.light(tube(points, w(0.76)), '#8fd3cf');
    this.light(tube(points, w(0.5)), '#d6fff5');
    this.light(tube(points, w(0.2)), '#ffffff');
  }

  /** Water that runs along a line. Bright drops travel with it. */
  stream(points: readonly Point[], widths: readonly number[], time: number, drops = 3): void {
    const [, , deep] = CLOTHS.water.glow;
    const k = (size: number) => widths.map((w) => Math.max(0.5, w * size));
    this.light(tube(points, k(1)), '#175fc4');
    this.light(tube(points, k(0.82)), deep);
    this.light(tube(points, k(0.46)), '#62d4ff');
    this.light(tube(points, k(0.14)), '#e8feff');
    const spine = curve(points, 8);
    for (let i = 0; i < drops; i++) {
      const run = cycle(time, i / drops);
      const n = Math.min(spine.length - 1, Math.floor(run * spine.length));
      const [x, y] = spine[n] as Point;
      const r = (widths[0] ?? 10) * 0.16 * Math.sin(run * Math.PI);
      this.light(disc(x + (i % 2 ? 1 : -1) * r * 1.6, y, r, r * 1.5), '#ffffff');
    }
  }

  /** Foam: round, white, with a blue belly. */
  foam(list: readonly (readonly [x: number, y: number, r: number])[]): void {
    for (const [x, y, r] of list) this.light(disc(x, y + r * 0.18, r * 1.06), '#7fcbe8');
    for (const [x, y, r] of list) this.light(disc(x, y, r), '#eafcff');
    for (const [x, y, r] of list) this.light(disc(x - r * 0.25, y - r * 0.3, r * 0.45), '#ffffff');
  }
}
