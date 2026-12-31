import { type DeepReadonly, isHealing, type PlayerView, type Rules, spotTargets } from '../sim';
import { nearestOnRoad, type Point } from './map';

/** Taps this close to the middle of the road aim at it. Wide, because fingers are. */
export const AIM_REACH = 100;
/** Once you aim, you can slide this far away before it is cancelled. */
export const KEEP_REACH = 150;

/** Where on the road a finger points, as whole lane units from your castle, or `null` if nowhere. */
export function aimAt(point: Point, reach = AIM_REACH): number | null {
  const { at, distance } = nearestOnRoad(point);
  return distance <= reach ? Math.round(at) : null;
}

/** How many a spot would reach there now, in words. */
export function aimLabel(
  { own, enemy }: PlayerView,
  at: number,
  rules: DeepReadonly<Rules>,
): string {
  if (own.placing === null) return '';
  const { element } = own.placing;
  const { length } = spotTargets({ element, at }, own.units, enemy.units, rules);
  const healing = isHealing(element);
  return `${length} ${healing ? (length === 1 ? 'unit' : 'units') : length === 1 ? 'enemy' : 'enemies'}`;
}
