import { TICK_RATE } from './constants';
import type { Rules } from './data/rules';
import type { Trick } from './data/tricks';
import type { DeepReadonly, Unit } from './state';

type ReadonlyRules = DeepReadonly<Rules>;

/** Whether a unit has learned a trick. It learns one with each level after the first. */
export function hasTrick(
  { type, level }: DeepReadonly<Pick<Unit, 'type' | 'level'>>,
  trick: Trick,
  rules: ReadonlyRules,
): boolean {
  if (type === 'champion') return false;
  const learned = rules.units[type].tricks.indexOf(trick);
  return learned !== -1 && learned < level - 1;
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
      hasTrick(other, 'livingWall', rules) &&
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
