import {
  type DeepReadonly,
  type ElementType,
  LANE_LENGTH,
  type PlayerId,
  type Rules,
} from '../../sim';
import type { Point as Pair } from '../drawings/draw';
import { PALETTES, TRIBES } from '../drawings/drawFigure';
import { NIGHT, TAU } from '../drawings/pieces';
import { type Point, ROAD_LENGTH } from '../map';
import type { Brush } from './clash/Brush';

/** Circles on the ground are half as high as they are wide. */
export const FLAT = 0.5;
const SPIKES = 18;

/** How far a spot reaches to each side, in pixels. */
export const reachOf = ({ orders }: DeepReadonly<Rules>): number =>
  (orders.reach / LANE_LENGTH) * ROAD_LENGTH;

/** Shows whose it is, like the rings of units: smooth for you, jagged and red for the enemy. */
export function drawRim(
  brush: Brush,
  { x, y }: Point,
  rx: number,
  ry: number,
  player: PlayerId,
  color: string,
  alpha: number,
): void {
  if (rx <= 0) return;
  const points = Array.from({ length: SPIKES * 2 + 1 }, (_, i): Pair => {
    const a = (i / (SPIKES * 2)) * TAU;
    const size = player === 0 ? 1 : i % 2 === 0 ? 1.07 : 0.95;
    return [x + Math.cos(a) * rx * size, y + Math.sin(a) * ry * size];
  });
  brush.band(points, [10], NIGHT, alpha * 0.7);
  brush.band(points, [5], player === 0 ? color : TRIBES[1][1], alpha);
}

/** Exactly how far a spot of a Command reaches. `size` is 1 once it lies still. */
export function drawMark(
  brush: Brush,
  at: Point,
  reach: number,
  element: ElementType,
  player: PlayerId,
  size: number,
  alpha: number,
): void {
  const [hot, , deep] = PALETTES[element].glow;
  brush.disc(at.x, at.y, reach, reach * FLAT, deep, alpha * 0.4);
  drawRim(brush, at, reach * size, reach * FLAT * size, player, hot, alpha);
}
