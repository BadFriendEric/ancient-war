import {
  type DeepReadonly,
  isGiant,
  isSwooping,
  LANE_LENGTH,
  type PlayerView,
  type Rules,
  targetsOf,
} from '../sim';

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
export function flightHeight(
  { type, swoop }: Unit,
  rules: DeepReadonly<Rules>,
  alpha: number,
): number {
  const ticks = isGiant(type) ? 0 : (rules.units[type].swoop?.ticks ?? 0);
  if (swoop === null || swoop.ticksLeft === 0 || ticks === 0) return 0;
  const t = Math.min(1, Math.max(0, (ticks - swoop.ticksLeft - 1 + alpha) / ticks));
  // Takes off and lands gently.
  return HEIGHT * Math.sin(t * Math.PI) ** 2;
}
