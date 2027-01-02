import { TICK_RATE } from './constants';
import type { Rules } from './data/rules';
import { ELEMENTS, type ElementType } from './data/elements';
import { type Gift, GIFTS, type Trick } from './data/tricks';
import { SUMMON_ELEMENTS } from './data/ritual';
import { isGiant, isSummon } from './data/units';
import { isDevoted } from './powers';
import type { ChampionStrength, DeepReadonly, Embers, Unit } from './state';

type ReadonlyRules = DeepReadonly<Rules>;

const isGift = (trick: Trick): trick is Gift => (Object.values(GIFTS) as Trick[]).includes(trick);

/** The level at which units learn the great trick of their type. */
export const GREAT_LEVEL = 3;

/** What decides the gifts of a unit, besides its owner. */
export type GiftHolder = DeepReadonly<
  Pick<Unit, 'type' | 'infusion'> & Partial<Pick<Unit, 'second' | 'lent'>>
>;

/**
 * The elements whose gifts a unit has for good. Champions never have any, beasts only a second one,
 * and summons those of both their elements.
 */
export function lastingGifts(
  { type, infusion, second = null }: GiftHolder,
  /** Of its owner. */
  strength: DeepReadonly<ChampionStrength>,
  rules: ReadonlyRules,
): ElementType[] {
  if (type === 'champion' || type === 'smallGolem') return [];
  if (isSummon(type)) return ELEMENTS.filter((element) => SUMMON_ELEMENTS[type].includes(element));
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
  if (unit.type === 'champion' || unit.type === 'smallGolem') return [];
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

/** Embers that land on someone at once. */
export type NewEmbers = Pick<Embers, 'count' | 'heat'>;

/** What each hit of a unit leaves behind. `null` without the gift. */
export function emberOf(
  unit: DeepReadonly<Unit>,
  strength: DeepReadonly<ChampionStrength>,
  rules: ReadonlyRules,
): NewEmbers | null {
  // A Magma Golem throws them without a gift, and so does everyone who only has its relic.
  const isChampion = unit.type === 'champion' || unit.type === 'smallGolem';
  if (isChampion) return strength.form?.type === 'magmaGolem' ? { count: 1, heat: 100 } : null;
  if (!hasTrick(unit, strength, 'embers', rules)) return null;
  const isGreat = !isGiant(unit.type) && unit.level >= GREAT_LEVEL;
  return { count: 1, heat: isGreat ? rules.tricks.emberHeatPercent : 100 };
}

/** Two piles that land together. */
export function joinEmbers(a: NewEmbers | undefined, b: NewEmbers): NewEmbers {
  return a === undefined ? b : { count: a.count + b.count, heat: Math.max(a.heat, b.heat) };
}

/** Adds embers to what burns already, and keeps all of it burning for the full time again. */
export function addEmbers(old: Embers | null, added: NewEmbers, rules: ReadonlyRules): Embers {
  const { emberDamage, emberTicks } = rules.tricks;
  const { count, heat } = joinEmbers(old ?? undefined, added);
  // Keeps its rhythm, or quick attacks would always put off the next damage.
  const untilNext = old === null ? TICK_RATE : ((old.ticksLeft - 1) % TICK_RATE) + 1;
  return {
    count: Math.min(emberDamage.length, count),
    heat,
    ticksLeft: emberTicks - TICK_RATE + untilNext,
  };
}

/** One tick of burning: what is left of it, and its damage, which comes once a second. */
export function burn(
  { count, heat, ticksLeft }: Embers,
  rules: ReadonlyRules,
): { left: Embers | null; damage: number } {
  const left = ticksLeft - 1;
  const hot = rules.tricks.emberDamage[count - 1] ?? 0;
  return {
    left: left > 0 ? { count, heat, ticksLeft: left } : null,
    damage: left % TICK_RATE === 0 ? Math.floor((hot * heat) / 100) : 0,
  };
}

/** How many steps of Rooted a unit has reached. It only counts for those with the gift. */
export function rootedSteps({ stood }: DeepReadonly<Pick<Unit, 'stood'>>, rules: ReadonlyRules) {
  const { rootedTicks, rootedSteps: most } = rules.tricks;
  return Math.min(most, Math.floor(stood / rootedTicks));
}

/** How much less damage a unit takes from being Rooted, in percent. Never all of it. */
export function rootedPercent(
  unit: DeepReadonly<Unit>,
  strength: DeepReadonly<ChampionStrength>,
  rules: ReadonlyRules,
): number {
  if (!hasTrick(unit, strength, 'rooted', rules)) return 0;
  return Math.min(95, rootedSteps(unit, rules) * rules.tricks.rootedPercent);
}

/** Throws a unit back along the road, which ends Rooted. */
export function pushBack(unit: Unit, distance: number): void {
  if (distance === 0) return;
  unit.progress = Math.max(0, unit.progress - distance);
  unit.stood = 0;
}

/** One more tick in the same place, with an enemy or their castle within reach. */
export function stand(unit: Unit, rules: ReadonlyRules): void {
  const { rootedTicks, rootedSteps: most, gustRestTicks } = rules.tricks;
  unit.stood = Math.min(rootedTicks * most, unit.stood + 1);
  // Whoever has rested enough keeps that until their first attack.
  if (unit.rested < gustRestTicks) unit.rested = 0;
}

/** One more tick without anyone within reach. */
export function rest(unit: Unit, rules: ReadonlyRules): void {
  unit.rested = Math.min(rules.tricks.gustRestTicks, unit.rested + 1);
}

/** Lends a gift for at least this long. */
export function lend({ lent }: Unit, element: ElementType, ticks: number): void {
  lent[element] = Math.max(lent[element], ticks);
}

/** Makes a unit walk slower for a while. The strongest of several counts. */
export function slowDown(unit: Unit, percent: number, ticks: number): void {
  const old = unit.slowed;
  if (isGiant(unit.type) || percent === 0 || (old !== null && old.percent > percent)) return;
  const before = old?.percent === percent ? old.ticksLeft : 0;
  unit.slowed = { percent, ticksLeft: Math.max(before, ticks) };
}

/** Time passes for what was borrowed, and for whatever slows or freezes a unit. */
export function wearOff(unit: Unit): void {
  for (const element of ELEMENTS) {
    if (unit.lent[element] > 0) unit.lent[element] -= 1;
  }
  if (unit.frozen > 0) unit.frozen -= 1;
  if (unit.transforming > 0) unit.transforming -= 1;
  const { slowed } = unit;
  if (slowed === null) return;
  unit.slowed = slowed.ticksLeft > 1 ? { ...slowed, ticksLeft: slowed.ticksLeft - 1 } : null;
}

/** Call with every attack. The first one of a fight starts a Gust, and returns how long until the next. */
export function nextAttack(
  unit: Unit,
  interval: number,
  strength: DeepReadonly<ChampionStrength>,
  rules: ReadonlyRules,
): number {
  const { gustTicks, gustPercent, gustRestTicks } = rules.tricks;
  if (unit.rested >= gustRestTicks && hasTrick(unit, strength, 'gust', rules)) {
    unit.gust = gustTicks;
  }
  unit.rested = 0;
  return unit.gust > 0 ? Math.ceil((interval * 100) / gustPercent) : interval;
}
