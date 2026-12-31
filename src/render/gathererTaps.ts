import type { ElementType } from '../sim';
import type { Point } from './map';

/** A gatherer as drawn on screen, by the point at its feet. */
export interface Standing extends Point {
  id: number;
  /** Where it works. `null` while it walks. */
  site: ElementType | null;
}

/** From the feet up to the middle of the body. */
const BODY = 22;
/** Half of a comfortable tap target. */
const REACH = 44;
/** Two taps this close together are meant for the same spot. */
const SAME_SPOT = 16;

/**
 * Who a tap is meant for. A whole site belongs to those who work there, because they stand too
 * close together for a finger: the nearest one is meant. Tapping whoever is selected, or the same
 * spot as before, means the next one, so everyone can be reached. `null` if nobody is, or nobody else.
 */
export function tappedGatherer(
  tap: Point,
  site: ElementType | null,
  standing: readonly Standing[],
  selected: number | null,
  lastTap: Point | null,
): number | null {
  const distance = ({ x, y }: Point) => Math.hypot(tap.x - x, tap.y - (y - BODY));
  const here = standing.filter(
    (one) => (site !== null && one.site === site) || distance(one) <= REACH,
  );
  if (here.length === 0) return null;
  const nearest = here.reduce((best, one) => (distance(one) < distance(best) ? one : best));
  const current = here.find((one) => one.id === selected);
  const again = lastTap !== null && Math.hypot(tap.x - lastTap.x, tap.y - lastTap.y) <= SAME_SPOT;
  if (current === undefined || (nearest !== current && !again)) return nearest.id;
  // From left to right, and then around again.
  const inOrder = [...here].sort((a, b) => a.x - b.x || a.id - b.id);
  const next = inOrder[(inOrder.indexOf(current) + 1) % inOrder.length];
  return next === undefined || next.id === selected ? null : next.id;
}
