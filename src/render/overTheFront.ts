import {
  type DeepReadonly,
  isSwooping,
  LANE_LENGTH,
  type PlayerView,
  type Rules,
  targetsOf,
} from '../sim';
import { clamp } from './drawings/draw';
import { flightOf } from './specialMoves';

type Unit = PlayerView['own']['units'][number];

/** How high units fly over the enemy, in pixels. */
const HEIGHT = 110;

/** Whether a unit fights someone behind it, so that it should look back. */
export function looksBack(
  unit: Unit,
  enemies: readonly Unit[],
  /** How far this unit reaches. */
  range: number,
): boolean {
  if (isSwooping(unit)) return false;
  const [closest] = targetsOf(unit, { range, targets: 1 }, enemies);
  return closest !== undefined && LANE_LENGTH - closest.progress < unit.progress;
}

/**
 * How high above the road a unit is drawn while it flies over the enemy's front line, in pixels.
 * `alpha` is how far time is between the last tick and the next.
 */
export function flightHeight(unit: Unit, rules: DeepReadonly<Rules>, alpha: number): number {
  const t = flightOf(unit, rules, alpha);
  if (t === null) return 0;
  const up = clamp((t - 0.06) / 0.34);
  const down = clamp((t - 0.6) / 0.35);
  // Takes off gently, and comes down faster and faster, as its pictures do.
  return HEIGHT * up * up * (3 - 2 * up) * (1 - down * down);
}
