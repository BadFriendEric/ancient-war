// Painting tools of Beast Cloaks 3, "Moonlit ink". Shapes know how far they reach, so that soft shading stays cheap.
import { type Color, css, mix, type Point } from '../draw';

export { type Color, css, mix, type Point };
export type G = CanvasRenderingContext2D;
/** A point of a closed shape. A `true` at the end makes it a corner. */
export type Corner = readonly [x: number, y: number, sharp?: boolean];
export interface Shape { path: Path2D; box: readonly [left: number, top: number, right: number, bottom: number] }

export const TAU = Math.PI * 2;
/** The same "random" number from 0 to 1 every time. */
export const luck = (i: number): number => Math.abs(Math.sin(i * 127.1 + 3.7) * 43758.5453) % 1;
export const between = ([ax, ay]: Point, [bx, by]: Point, k: number): Point => [ax + (bx - ax) * k, ay + (by - ay) * k];
export const angle = (a: Point, b: Point): number => Math.atan2(b[1] - a[1], b[0] - a[0]);
export const plus = ([a, b]: Point, [c, d]: Point): Point => [a + c, b + d];
export const turned = ([x, y]: Point, a: number): Point => [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)];
/** An entry of a list. Beyond its ends, the first or last one. */
export const nth = <T>(list: readonly T[], i: number): T => list[Math.max(0, Math.min(list.length - 1, i))] as T;
export const last = <T>(list: readonly T[]): T => nth(list, list.length - 1);

function boxOf(points: readonly (readonly [number, number, ...unknown[]])[], pad = 0): Shape['box'] {
  let [x0, y0, x1, y1] = [Infinity, Infinity, -Infinity, -Infinity];
  for (const [x, y] of points) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  return [x0 - pad, y0 - pad, x1 + pad, y1 + pad];
}

/** Points along a smooth line. */
export function curve(points: readonly Point[], steps = 8): Point[] {
  const out: Point[] = [];
  for (let i = 0; i < points.length - 1; i++) {
    const [p, a, b, q] = [nth(points, i - 1), nth(points, i), nth(points, i + 1), nth(points, i + 2)];
    for (let k = 0; k < steps; k++) {
      const t = k / steps;
      const one = (d: 0 | 1) => 0.5 * (2 * a[d] + (b[d] - p[d]) * t + (2 * p[d] - 5 * a[d] + 4 * b[d] - q[d]) * t * t + (3 * a[d] - p[d] - 3 * b[d] + q[d]) * t * t * t);
      out.push([one(0), one(1)]);
    }
  }
  out.push(last(points));
  return out;
}

/** A closed shape, smooth through every point that isn't a corner. */
export function form(points: readonly Corner[]): Shape {
  const path = new Path2D();
  const n = points.length;
  const at = (i: number) => points[(i + n) % n] as Corner;
  path.moveTo(at(0)[0], at(0)[1]);
  for (let i = 0; i < n; i++) {
    const [p, a, b, q] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    const out = a[2] === true ? [b[0] - a[0], b[1] - a[1]] as const : [b[0] - p[0], b[1] - p[1]] as const;
    const into = b[2] === true ? [b[0] - a[0], b[1] - a[1]] as const : [q[0] - a[0], q[1] - a[1]] as const;
    path.bezierCurveTo(a[0] + out[0] / 6, a[1] + out[1] / 6, b[0] - into[0] / 6, b[1] - into[1] / 6, b[0], b[1]);
  }
  path.closePath();
  return { path, box: boxOf(points, 8) };
}

export function oval(x: number, y: number, rx: number, ry = rx, turn = 0): Shape {
  const path = new Path2D();
  path.ellipse(x, y, Math.max(0, rx), Math.max(0, ry), turn, 0, TAU);
  const r = Math.max(rx, ry);
  return { path, box: [x - r, y - r, x + r, y + r] };
}

/** A strip along a line, with a width at each point. */
export function ribbon(points: readonly Point[], widths: readonly number[], steps = 8): Shape {
  const spine = curve(points, steps);
  const wide = curve(points.map((_, i): Point => [nth(widths, i), 0]), steps);
  const left: Point[] = []; const right: Point[] = [];
  spine.forEach(([x, y], i) => {
    const [a, b] = [nth(spine, i - 1), nth(spine, i + 1)];
    const far = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    const w = Math.max(0, nth(wide, i)[0]) * 0.5;
    const [nx, ny] = [(-(b[1] - a[1]) / far) * w, ((b[0] - a[0]) / far) * w];
    left.push([x + nx, y + ny]); right.push([x - nx, y - ny]);
  });
  const all = left.concat(right.reverse());
  const path = new Path2D();
  for (const [x, y] of all) path.lineTo(x, y);
  path.closePath();
  return { path, box: boxOf(all, 1) };
}

/** A part of a limb from a to b. Rows are the share of the way, and the width on either side. */
export function muscle(a: Point, b: Point, rows: readonly (readonly [number, number, number])[]): Shape {
  const far = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
  const [ux, uy] = [(b[0] - a[0]) / far, (b[1] - a[1]) / far];
  const at = (t: number, off: number): Corner => [a[0] + ux * far * t - uy * off, a[1] + uy * far * t + ux * off];
  return form([...rows.map(([t, w]) => at(t, w)), ...[...rows].reverse().map(([t, , w]) => at(t, -w))]);
}

export function inside(g: G, shape: Shape, paint: () => void): void { g.save(); g.clip(shape.path); paint(); g.restore(); }

/** A linear gradient over colours that are evenly spread. */
export function blendOf(g: G, [x0, y0, x1, y1]: Shape['box'], colors: readonly Color[]): CanvasGradient {
  const made = g.createLinearGradient(x0, y0, x1, y1);
  colors.forEach((c, i) => { made.addColorStop(i / (colors.length - 1), css(c)); });
  return made;
}

/** Shadows ignore every transform, so whatever casts one is moved out of sight, and only its shadow falls on the picture. */
const AWAY = 3000;
function shadowOf(g: G, path: Path2D, dx: number, dy: number, blur: number, color: string, rule: CanvasFillRule): void {
  const m = g.getTransform();
  const k = Math.hypot(m.a, m.b);
  g.save();
  g.shadowColor = color;
  g.shadowBlur = blur * k;
  g.shadowOffsetX = AWAY * m.a + dx * k;
  g.shadowOffsetY = AWAY * m.b + dy * k;
  g.translate(-AWAY, 0);
  g.fillStyle = '#000';
  g.fill(path, rule);
  g.restore();
}

/** Soft shadow along the inner edge, on the side that `dx, dy` points away from. The shape must be the clip. */
export function inner(g: G, { path, box }: Shape, dx: number, dy: number, blur: number, color: string): void {
  const pad = blur * 2 + Math.abs(dx) + Math.abs(dy) + 4;
  const outside = new Path2D();
  outside.rect(box[0] - pad, box[1] - pad, box[2] - box[0] + pad * 2, box[3] - box[1] + pad * 2);
  outside.addPath(path);
  shadowOf(g, outside, dx, dy, blur, color, 'evenodd');
}

/** A shadow that only falls on what has been painted already. */
export function cast(g: G, { path }: Shape, dx: number, dy: number, blur: number, color: string): void {
  g.save(); g.globalCompositeOperation = 'source-atop'; shadowOf(g, path, dx, dy, blur, color, 'nonzero'); g.restore();
}

/** A hard crescent, as if cut with a knife. */
export function crescent(g: G, { path }: Shape, dx: number, dy: number, color: string): void {
  const m = g.getTransform();
  const [x, y] = turned([dx, dy], -Math.atan2(m.b, m.a));
  const outside = new Path2D();
  outside.rect(-900, -900, 1800, 1800);
  outside.addPath(path, new DOMMatrix([1, 0, 0, 1, x, y]));
  g.fillStyle = color;
  g.fill(outside, 'evenodd');
}

export function stroke(g: G, points: readonly Point[], color: string, width: number, smooth = true): void {
  g.beginPath();
  for (const [x, y] of smooth && points.length > 2 ? curve(points, 6) : points) g.lineTo(x, y);
  g.strokeStyle = color;
  g.lineWidth = width;
  g.stroke();
}

/** A stroke of a brush: thin, thick, and thin again. */
export function brushed(g: G, points: readonly Point[], color: string, width: number, taper = 0.5): void {
  const n = points.length - 1;
  g.fillStyle = color;
  g.fill(ribbon(points, points.map((_, i) => width * Math.sin(Math.PI * Math.min(1, (i + 0.12) / (n + 0.24))) ** taper), 5).path);
}

export function halo(g: G, x: number, y: number, r: number, color: Color, alpha = 1): void {
  const made = g.createRadialGradient(x, y, 0, x, y, r);
  for (const [k, a] of [[0, 1], [0.25, 0.56], [0.55, 0.18], [1, 0]] as const) made.addColorStop(k, css(color, a * alpha));
  g.fillStyle = made;
  g.fillRect(x - r, y - r, r * 2, r * 2);
}

/** Something that shines by itself, with light around it. */
export function shine(g: G, shape: Shape, color: string, glow: string, blur: number): void {
  const m = g.getTransform();
  g.save();
  g.shadowColor = glow;
  g.shadowBlur = blur * Math.hypot(m.a, m.b);
  g.fillStyle = color;
  g.fill(shape.path);
  g.restore();
}

export function at(g: G, [x, y]: Point, turn: number, paint: () => void, sx = 1, sy = sx): void {
  g.save(); g.translate(x, y); g.rotate(turn); g.scale(sx, sy); paint(); g.restore();
}

/** Nothing to paint on means that the browser has no memory left. Then the picture stays empty. */
export function canvas(width: number, height: number): G | null {
  const made = document.createElement('canvas');
  made.width = Math.ceil(width); made.height = Math.ceil(height);
  return made.getContext('2d');
}

const sprites = new Map<string, HTMLCanvasElement | null>();
/** Parts that never bend are painted once for each size, about twice as sharp as they are shown, and then only moved. */
export function sprite(g: G, name: string, [x0, y0, x1, y1]: Shape['box'], paint: (s: G) => void): void {
  const { a, b } = g.getTransform();
  const sharp = Math.max(1, Math.min(6, Math.round(Math.hypot(a, b) * 4) / 2));
  const key = `${name}@${sharp}`;
  let made = sprites.get(key);
  if (made === undefined) {
    const s = canvas((x1 - x0) * sharp, (y1 - y0) * sharp);
    if (s !== null) { s.lineJoin = s.lineCap = 'round'; s.scale(sharp, sharp); s.translate(-x0, -y0); paint(s); }
    made = s?.canvas ?? null;
    sprites.set(key, made);
  }
  if (made === null) return;
  g.imageSmoothingQuality = 'high';
  g.drawImage(made, x0, y0, x1 - x0, y1 - y0);
}

let tile: HTMLCanvasElement | null | undefined;
/** Lays strokes of a dry brush over the clip. They move with `origin`, so that they stick to cloth. */
export function bristles(g: G, box: Shape['box'], origin: Point, turn: number, alpha: number): void {
  if (tile === undefined) {
    const s = canvas(256, 256);
    for (let i = 0; i < 700 && s !== null; i++) {
      const [x, y, a] = [luck(i * 3 + 9) * 256, luck(i * 3 + 10) * 256, (luck(i * 3 + 11) - 0.5) * 0.35];
      const long = 60 * (0.4 + luck(i + 63));
      s.lineCap = 'round';
      s.strokeStyle = luck(i * 5 + 9) > 0.5 ? 'rgba(255,255,255,0.3)' : 'rgba(0,0,0,0.3)';
      s.lineWidth = 2 * (0.3 + luck(i * 7 + 9));
      for (const ox of [0, -256]) for (const oy of [0, -256]) { s.beginPath(); s.moveTo(x + ox, y + oy); s.lineTo(x + ox + Math.cos(a) * long, y + oy + Math.sin(a) * long); s.stroke(); }
    }
    tile = s?.canvas ?? null;
  }
  const pattern = tile === null ? null : g.createPattern(tile, 'repeat');
  if (pattern === null) return;
  pattern.setTransform(new DOMMatrix().translate(...origin).rotate((turn * 180) / Math.PI).scale(0.35));
  g.save();
  g.globalCompositeOperation = 'overlay';
  g.globalAlpha *= alpha;
  g.fillStyle = pattern;
  g.fillRect(box[0], box[1], box[2] - box[0], box[3] - box[1]);
  g.restore();
}
