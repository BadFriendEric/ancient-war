import {
  type DeepReadonly,
  isSwooping,
  LANE_LENGTH,
  type PlayerView,
  type Rules,
  staysInFront,
} from '../sim';
import type { Arrival } from './arrivals';

type Unit = PlayerView['own']['units'][number];

/**
 * What only some units do: fly over the enemy, land, push through an army, and come out of a dance.
 */
export type SpecialMove = 'fly' | 'land' | 'push' | 'arrive';

/** How long a landing takes, in milliseconds of play. */
const LAND_MS = 420;
/** How long a creature needs to appear. */
const SUMMON_MS = 650;
/** A Moss Ram lowers its head this far before the first enemy, and lifts it behind the last one. */
const PUSH = { ahead: 9_000, behind: 7_000 };

/** How far its flight is, from 0 to 1, or `null` for everyone on the ground. */
export function flightOf(
  { type, swoop }: Pick<Unit, 'type' | 'swoop'>,
  rules: DeepReadonly<Rules>,
  /** How far time is between the last tick and the next. */
  alpha: number,
): number | null {
  const ticks = type === 'hawkRider' ? (rules.units.hawkRider.swoop?.ticks ?? 0) : 0;
  if (swoop === null || swoop.ticksLeft === 0 || ticks === 0) return null;
  return Math.min(1, Math.max(0, (ticks - swoop.ticksLeft - 1 + alpha) / ticks));
}

/** Which of these movements a unit shows now, and how far through it, or `null` for the usual ones. */
export function specialMove(
  unit: Unit,
  {
    rules,
    alpha,
    arrival,
    foes,
    walk,
  }: {
    rules: DeepReadonly<Rules>;
    alpha: number;
    arrival: Readonly<Arrival> | undefined;
    foes: readonly Unit[];
    /** How far through its walk it is, or `null` while it stands or fights. */
    walk: number | null;
  },
): { movement: SpecialMove; phase: number } | null {
  const flight = flightOf(unit, rules, alpha);
  if (flight !== null) return { movement: 'fly', phase: Math.min(0.999, flight) };
  if (arrival?.kind === 'land' && arrival.age < LAND_MS) {
    return { movement: 'land', phase: arrival.age / LAND_MS };
  }
  if (arrival?.kind === 'summon' && arrival.age < SUMMON_MS) {
    return { movement: 'arrive', phase: arrival.age / SUMMON_MS };
  }
  if (unit.type !== 'ramBearer' || walk === null) return null;
  const isInTheWay = foes.some((foe) => {
    if (!staysInFront(foe) || isSwooping(foe)) return false;
    const away = LANE_LENGTH - foe.progress - unit.progress;
    return away < PUSH.ahead && away > -PUSH.behind;
  });
  return isInTheWay ? { movement: 'push', phase: walk } : null;
}
