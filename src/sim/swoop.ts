import { LANE_LENGTH } from './constants';
import type { Line } from './data/lines';
import type { Rules } from './data/rules';
import { isGiant, roleOf } from './data/units';
import type { DeepReadonly, Unit } from './state';

/** Where a unit was before anyone moved. */
export type Place = Readonly<Pick<Unit, 'id' | 'progress' | 'high'>> & { readonly line: Line };

type Flier = DeepReadonly<Pick<Unit, 'swoop' | 'high'>>;

/** Whether a unit is in the air right now. It doesn't attack then, but it can be hit. */
export const isSwooping = ({ swoop }: Pick<Flier, 'swoop'>): boolean =>
  swoop !== null && swoop.ticksLeft > 0;

/** Whether a unit can only be in front of the enemy. Not if it flew over them, walks past them, or
 * came out of the ground among them. */
export const staysInFront = ({ type, swoop, high }: Flier & Pick<Unit, 'type'>): boolean =>
  swoop === null && !high && roleOf(type) !== 'breaker' && type !== 'sandWorm';

/** How far an army has come, without those who get past the enemy. 0 if nobody is left. */
export function frontOf(
  units: readonly (Flier & Readonly<Pick<Unit, 'type' | 'progress'>>)[],
): number {
  return Math.max(0, ...units.filter(staysInFront).map(({ progress }) => progress));
}

/**
 * Moves a unit that flies over the enemy's front line, and returns whether it does. It lands right
 * in front of the closest enemy of their middle or back line, wherever that one went in the
 * meantime.
 */
export function swoop(
  unit: Unit,
  range: number,
  enemies: readonly Place[],
  rules: DeepReadonly<Rules>,
): boolean {
  unit.swoop ??= takeOff(unit, range, enemies, rules);
  const flight = unit.swoop;
  if (flight === null || flight.ticksLeft === 0) return false;
  const target = enemies.find(({ id }) => id === flight.target);
  if (target !== undefined) flight.to = LANE_LENGTH - target.progress - range;
  const left = Math.max(0, flight.to - unit.progress);
  unit.progress += Math.ceil(left / flight.ticksLeft);
  flight.ticksLeft -= 1;
  return true;
}

function takeOff(
  { type, progress, landsIn }: DeepReadonly<Unit>,
  range: number,
  enemies: readonly Place[],
  rules: DeepReadonly<Rules>,
): Unit['swoop'] {
  const able = isGiant(type) ? null : rules.units[type].swoop;
  // Whoever a Sky Sling throws lands first.
  if (able === null || landsIn !== null) return null;
  const ahead = (enemy: Place) => LANE_LENGTH - progress - enemy.progress;
  const [target] = enemies
    .filter(({ line }) => line === 'middle' || line === 'back')
    // Someone this close can be attacked without flying.
    .filter((enemy) => ahead(enemy) > range && ahead(enemy) <= able.reach)
    .sort((a, b) => ahead(a) - ahead(b));
  return target === undefined ? null : { target: target.id, to: progress, ticksLeft: able.ticks };
}
