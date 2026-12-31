// Puts the pictures of the effects into other drawings, such as the cards of an Ascension.
import type { ElementType } from '../../sim';
import { clamp, disc, type Point, poly } from './draw';
import { boltPoints } from './evolving';
import { BLOOM_FRAMES, PICTURES } from './sparks';

export type Colors = readonly [hot: string, warm: string, deep: string];
type Canvas = CanvasRenderingContext2D;

export const TAU = Math.PI * 2;
/** The darkest colour behind everything that glows. */
export const NIGHT = '#140d1e';
/** Lightning of Air alone. The Stormcaller's is made of Fire as well, and would look like Fire. */
export const AIR_BOLT: Colors = ['#ffffff', '#9ff3ff', '#1f7f9a'];
/** Wild cards belong to no element. */
export const WILD: Colors = ['#fbeaff', '#d79bff', '#8a3fe0'];

/** Fast, then slow. */
export const eased = (t: number): number => 1 - (1 - clamp(t)) ** 3;

export function at(g: Canvas, x: number, y: number, scale: number, paint: () => void): void {
  g.save();
  g.translate(x, y);
  g.scale(scale, scale);
  paint();
  g.restore();
}

const pictures = new Map(PICTURES.map(({ name, paint }) => [name, paint]));
/** One of the pictures that effects are made of. */
export function pic(g: Canvas, name: string, x: number, y: number, scale = 1, turn = 0, alpha = 1): void {
  g.save();
  g.translate(x, y);
  g.rotate(turn);
  g.scale(scale, scale);
  g.globalAlpha *= clamp(alpha);
  pictures.get(name)?.(g);
  g.restore();
}

/** An element coming out of the ground. `t` runs from 0 to 1. */
export function bloom(g: Canvas, element: ElementType, x: number, y: number, scale: number, t: number): void {
  if (t < 0 || t >= 1) return;
  if (element === 'earth') pic(g, `rock${Math.abs(Math.round(x)) % 3}`, x, y, scale * Math.min(1, t * 7, (1 - t) * 4));
  else pic(g, `${element}-bloom${Math.floor(t * BLOOM_FRAMES)}`, x, y, scale, 0, (1 - t) * 4);
}

/** Soft light. */
export function shine(g: Canvas, x: number, y: number, r: number, color: string, alpha: number, flat = 1): void {
  g.save();
  g.translate(x, y);
  g.scale(1, flat);
  const light = g.createRadialGradient(0, 0, 0, 0, 0, r);
  light.addColorStop(0, color);
  light.addColorStop(1, `${color}00`);
  g.globalAlpha *= clamp(alpha);
  g.fillStyle = light;
  g.fillRect(-r, -r, r * 2, r * 2);
  g.restore();
}

/** Wedges of light that turn slowly. */
export function rays(g: Canvas, x: number, y: number, r: number, color: string, alpha: number, time: number, n = 12): void {
  g.save();
  g.globalAlpha *= alpha;
  g.fillStyle = color;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU + time * 0.15;
    g.fill(poly([[x, y], [x + Math.cos(a) * r, y + Math.sin(a) * r], [x + Math.cos(a + 0.26) * r, y + Math.sin(a + 0.26) * r]]));
  }
  g.restore();
}

/** Flat, on the ground. */
export function ringAt(g: Canvas, x: number, y: number, r: number, color: string, width = 5, alpha = 1, flat = 0.42): void {
  g.save();
  g.globalAlpha *= clamp(alpha);
  g.strokeStyle = color;
  g.lineWidth = width;
  g.stroke(disc(x, y, r, r * flat));
  g.restore();
}

/** Healing. */
export function plus(g: Canvas, x: number, y: number, r: number, color: string, alpha = 1): void {
  g.save();
  g.globalAlpha *= clamp(alpha);
  g.fillStyle = color;
  g.fillRect(x - r, y - r * 0.32, r * 2, r * 0.64);
  g.fillRect(x - r * 0.32, y - r, r * 0.64, r * 2);
  g.restore();
}

/** Lightning. The same seed gives the same shape. */
export function lightning(g: Canvas, from: Point, to: Point, width: number, seed: number, [hot, warm, deep]: Colors): void {
  const points = boltPoints(from, to, seed);
  g.save();
  g.lineJoin = 'miter';
  g.lineCap = 'round';
  for (const [size, color] of [[1, deep], [0.6, warm], [0.26, hot]] as const) {
    g.lineWidth = width * size;
    g.strokeStyle = color;
    g.beginPath();
    for (const point of points) g.lineTo(...point);
    g.stroke();
  }
  g.restore();
}
