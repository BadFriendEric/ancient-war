import {
  type ChampionStrength,
  type DeepReadonly,
  isSwooping,
  LANE_LENGTH,
  type PlayerView,
  reachable,
  type Rules,
  shapeOf,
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
  const [closest] = targetsOf(unit, { range, targets: 1 }, reachable(unit.type, enemies));
  return closest !== undefined && LANE_LENGTH - closest.progress < unit.progress;
}

/** How long a dive takes, in ticks: a flash on the way down, and then back more slowly. */
const DIVE = { ticks: 16, down: 0.18 };

/** How close a Thunderbird is to whom it strikes, from 0 to 1. 0 for everyone else. */
export function diveOf(
  { type, transforming, ticksUntilPower }: Unit,
  strength: DeepReadonly<ChampionStrength>,
  { forms }: DeepReadonly<Rules>,
  alpha: number,
): number {
  if (type !== 'champion' || transforming > 0 || shapeOf(strength) !== 'thunderbird') return 0;
  const since = forms.thunderbird.diveTicks - ticksUntilPower;
  const t = (since + alpha) / DIVE.ticks;
  // Right after the transformation it only waits, and hasn't struck anyone.
  if (ticksUntilPower === 0 || t >= 1) return 0;
  if (t < DIVE.down) return t / DIVE.down;
  const back = (t - DIVE.down) / (1 - DIVE.down);
  return 1 - back * back * (3 - 2 * back);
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
