import { TICK_RATE } from './constants';
import type { Rules } from './data/rules';
import { ELEMENTS, type ElementType } from './data/elements';
import { type Gift, GIFTS, type Trick } from './data/tricks';
import { isGiant } from './data/units';
import { isDevoted } from './powers';
import type { ChampionStrength, DeepReadonly, Unit } from './state';

type ReadonlyRules = DeepReadonly<Rules>;

const isGift = (trick: Trick): trick is Gift => (Object.values(GIFTS) as Trick[]).includes(trick);

/** The level at which units learn the great trick of their type. */
export const GREAT_LEVEL = 3;

/** What decides the gifts of a unit, besides its owner. */
export type GiftHolder = DeepReadonly<
  Pick<Unit, 'type' | 'infusion'> & Partial<Pick<Unit, 'second' | 'lent'>>
>;

/** The elements whose gifts a unit has for good. Champions never have any, and beasts only a second one. */
export function lastingGifts(
  { type, infusion, second = null }: GiftHolder,
  /** Of its owner. */
  strength: DeepReadonly<ChampionStrength>,
  rules: ReadonlyRules,
): ElementType[] {
  if (type === 'champion') return [];
  const own = isGiant(type) ? null : rules.units[type].element;
  return ELEMENTS.filter(
    (element) =>
      element === second ||
      element === infusion ||
      (element === own && isDevoted(strength, 'trueNature', element)),
  );
}

/** All gifts a unit has now, each once. Rules, pictures and texts all ask this. */
export function giftsOf(
  unit: GiftHolder,
  strength: DeepReadonly<ChampionStrength>,
  rules: ReadonlyRules,
): Gift[] {
  if (unit.type === 'champion') return [];
  const lasting = lastingGifts(unit, strength, rules);
  return ELEMENTS.filter((one) => lasting.includes(one) || (unit.lent?.[one] ?? 0) > 0).map(
    (one) => GIFTS[one],
  );
}

/** Whether a unit has a trick: one of its gifts, or the great trick of its type. */
export function hasTrick(
  unit: GiftHolder & { readonly level: number },
  /** Of its owner. */
  strength: DeepReadonly<ChampionStrength>,
  trick: Trick,
  rules: ReadonlyRules,
): boolean {
  if (isGift(trick)) return giftsOf(unit, strength, rules).includes(trick);
  const { type, level } = unit;
  return !isGiant(type) && level >= GREAT_LEVEL && rules.units[type].greatTrick === trick;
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
