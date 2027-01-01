import { TICK_RATE } from './constants';
import type { Rules } from './data/rules';
import { GIFTS, type Trick } from './data/tricks';
import { isGiant } from './data/units';
import { isDevoted } from './powers';
import type { ChampionStrength, DeepReadonly, Unit } from './state';

type ReadonlyRules = DeepReadonly<Rules>;

/** The level at which units learn the great trick of their type. */
export const GREAT_LEVEL = 3;

/** Whether a unit has a trick: the gift of its infusion or True Nature, or the great trick of its type. */
export function hasTrick(
  { type, level, infusion }: DeepReadonly<Pick<Unit, 'type' | 'level' | 'infusion'>>,
  /** Of its owner. */
  strength: DeepReadonly<ChampionStrength>,
  trick: Trick,
  rules: ReadonlyRules,
): boolean {
  if (isGiant(type)) return false;
  if (infusion !== null && GIFTS[infusion] === trick) return true;
  const { element, greatTrick } = rules.units[type];
  if (GIFTS[element] === trick && isDevoted(strength, 'trueNature', element)) return true;
  return level >= GREAT_LEVEL && greatTrick === trick;
}

/** Depends only on its level, so nothing about its owner matters. */
function isWall({ type, level }: DeepReadonly<Unit>, rules: ReadonlyRules): boolean {
  return !isGiant(type) && level >= GREAT_LEVEL && rules.units[type].greatTrick === 'livingWall';
}

/** Whether another of these units stands close enough to protect this one. */
export function isWalled(
  unit: DeepReadonly<Unit>,
  units: readonly DeepReadonly<Unit>[],
  rules: ReadonlyRules,
): boolean {
  return units.some(
    (other) =>
      other.id !== unit.id &&
      isWall(other, rules) &&
      Math.abs(other.progress - unit.progress) <= rules.tricks.nearby,
  );
}

/** Sets a unit on fire after a hit that did this damage. A stronger fire keeps burning instead. */
export function ignite(unit: Unit, hit: number, rules: ReadonlyRules): void {
  const { kindlePercent, kindleTicks } = rules.tricks;
  const seconds = kindleTicks / TICK_RATE;
  const damage = Math.max(1, Math.round((hit * kindlePercent) / 100 / seconds));
  const { burning } = unit;
  if (burning === null) unit.burning = { damage, ticksLeft: kindleTicks };
  else if (damage >= burning.damage) {
    // Keeps its rhythm, or quick attacks would always put off the next damage.
    const untilNext = ((burning.ticksLeft - 1) % TICK_RATE) + 1;
    unit.burning = { damage, ticksLeft: kindleTicks - TICK_RATE + untilNext };
  }
}

/** One tick of burning. Returns the damage, which comes once a second. */
export function burn(unit: Unit): number {
  const { burning } = unit;
  if (burning === null) return 0;
  burning.ticksLeft -= 1;
  const damage = burning.ticksLeft % TICK_RATE === 0 ? burning.damage : 0;
  if (burning.ticksLeft <= 0) unit.burning = null;
  return damage;
}
