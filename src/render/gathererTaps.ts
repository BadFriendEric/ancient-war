import type { ElementType } from '../sim';
import { type Point, TREE } from './map';

/** A gatherer as drawn on screen, by the point at its feet. */
export interface Standing extends Point {
  id: number;
  /** Where it works. `null` while it walks. */
  site: ElementType | null;
}

/** From the feet up to the middle of the body. */
const BODY = 25;
/** Half of a comfortable tap target. */
const REACH = 44;

/** The first of the four baskets in front of the Spirit Tree, and how far they are apart. */
export const BASKETS = { x: TREE.x - 54, y: 711, apart: 36 } as const;
/** Whoever wants to come to your village waves here, beside the full baskets. */
export const GUEST: Point = { x: TREE.x + 96, y: 711 };
/** The baskets are low, so their tap target reaches further up. */
const AT_BASKETS = { left: BASKETS.x - 18, right: TREE.x + 70, top: 660 };
const HELPER_REACH = 30;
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

/**
 * Whether a tap on a building is meant for the gatherer who helps there. Closer than usual, because
 * the rest of the plot belongs to the building.
 */
export function tapsHelper(tap: Point, helper: Point): boolean {
  return Math.hypot(tap.x - helper.x, tap.y - (helper.y - BODY)) <= HELPER_REACH;
}

/**
 * Whether a tap is meant for what you have saved for the next gatherer, or for whoever waves there
 * once it is enough. Your own gatherers come first if they are closer.
 */
export function tapsOffering(
  tap: Point,
  isFull: boolean,
  standing: readonly Standing[],
): 'baskets' | 'guest' | null {
  const distance = ({ x, y }: Point) => Math.hypot(tap.x - x, tap.y - (y - BODY));
  const nearest = Math.min(Infinity, ...standing.map(distance));
  const toGuest = distance(GUEST);
  if (isFull && toGuest <= REACH && toGuest <= nearest) return 'guest';
  const { left, right, top } = AT_BASKETS;
  const isHere = tap.x >= left && tap.x <= right && tap.y >= top;
  if (!isHere || nearest <= REACH) return null;
  return isFull ? 'guest' : 'baskets';
}
