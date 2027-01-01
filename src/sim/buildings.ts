import type { Building, Hut, Lodge, DeepReadonly, Economy, Gatherer, PlayerState } from './state';
import type { Rules } from './data/rules';
import { eachElement, ELEMENTS, type Elements, type ElementType } from './data/elements';
import { HUT_TYPES, type HutType } from './data/huts';
import type { UnitType } from './data/units';
import { hasBud, type Owner } from './tree';

export type BuildingType = UnitType | HutType;

export function isHutType(type: BuildingType): type is HutType {
  return (HUT_TYPES as readonly string[]).includes(type);
}

/** Whether a building sends out units. Only lodges have levels and a unit. */
export function isLodge<B extends DeepReadonly<Building>>(
  building: B,
): building is Extract<B, { readonly type: UnitType }> {
  return !isHutType(building.type);
}

export function isSandbox({ sandbox }: DeepReadonly<Pick<Rules, 'sandbox'>>): boolean {
  return sandbox === 1;
}

export interface BuildingStats {
  cost: Elements;
  /** Ticks between one unit, or one time it acts, and the next. 0 for a hut that always works. */
  interval: number;
}

/** Match time at which this can be built. 0 is from the start. */
export function opensAt(type: BuildingType, rules: DeepReadonly<Rules>): number {
  const { chapter } = isHutType(type) ? rules.huts[type] : rules.units[type];
  return chapter === 0 || isSandbox(rules) ? 0 : (rules.ascensions.times[chapter - 1] ?? 0);
}

/** Whether its tree lets a player build this at all. It may still have to open. */
export function isUnlocked(type: BuildingType, owner: Owner, rules: DeepReadonly<Rules>): boolean {
  if (isHutType(type) || isSandbox(rules)) return true;
  const { needs } = rules.units[type];
  return needs === null || hasBud(owner, needs);
}

/** Whoever helps in the building on this slot, or is on the way there. */
export function fortifierOf<G extends DeepReadonly<Gatherer>>(
  { gatherers }: { readonly gatherers: readonly G[] },
  slot: number,
): G | undefined {
  return gatherers.find(({ fortifying }) => fortifying?.slot === slot);
}

export function isFortified(owner: DeepReadonly<Pick<Economy, 'gatherers'>>, slot: number) {
  return fortifierOf(owner, slot)?.fortifying?.arrived === true;
}

/**
 * Marks that the helper of a building has arrived or is leaving, and changes its pace. The next
 * unit keeps its progress. Rounded up, so that coming and going can never save time.
 */
export function setHelp(
  player: PlayerState,
  gatherer: Gatherer,
  helps: boolean,
  rules: DeepReadonly<Rules>,
): void {
  const { fortifying } = gatherer;
  if (fortifying === null || fortifying.arrived === helps) return;
  const { slot } = fortifying;
  const building = player.buildings[slot];
  const interval = () => {
    if (!building) return 1;
    return buildingStats(building.type, rules, isFortified(player, slot)).interval;
  };
  const before = interval();
  fortifying.arrived = helps;
  if (building && before > 0) {
    building.ticksUntilDone = Math.ceil((building.ticksUntilDone * interval()) / before);
  }
}

/** The one place that knows what a building costs and how fast it works. */
export function buildingStats(
  type: BuildingType,
  rules: DeepReadonly<Rules>,
  fortified = false,
): DeepReadonly<BuildingStats> {
  const helped = (ticks: number) =>
    fortified ? Math.floor((ticks * 100) / (100 + rules.fortifyPercent)) : ticks;
  if (isHutType(type)) {
    const { element, price, interval: usual, fortify, sandboxTicks } = rules.huts[type];
    const interval = isSandbox(rules) ? (sandboxTicks ?? usual) : usual;
    const cost = eachElement((one) => (one === element ? price : 0));
    const ticks = interval ?? 0;
    return {
      cost: priceOf(cost, rules),
      interval: fortify === 'pace' ? helped(ticks) : ticks,
    };
  }
  const { element, specialCost, spawnInterval } = rules.units[type];
  const interval = helped(spawnInterval);
  const cost = specialCost === null ? priceIn([element], 100, rules) : priceOf(specialCost, rules);
  return { cost, interval };
}

const total = (amounts: DeepReadonly<Elements>) =>
  ELEMENTS.reduce((sum, element) => sum + amounts[element], 0);

/**
 * What it costs to replace a building with another type. All that was paid counts: first for the
 * same elements, and the rest for the others. Nothing is ever given back.
 */
export function swapCost(
  { paid }: DeepReadonly<Building>,
  to: BuildingType,
  rules: DeepReadonly<Rules>,
): Elements {
  const { cost } = buildingStats(to, rules);
  const missing = eachElement((element) => Math.max(0, cost[element] - paid[element]));
  const rest = total(missing);
  const credit = total(paid) - (total(cost) - rest);
  if (credit >= rest) return eachElement(() => 0);
  return eachElement(
    (element) => missing[element] - Math.floor((credit * missing[element]) / rest),
  );
}

/** Only lodges that cost the usual price can turn into each other. */
export function canBeReforged(type: UnitType, rules: DeepReadonly<Rules>): boolean {
  const { needs, specialCost } = rules.units[type];
  return needs === null && specialCost === null;
}

/**
 * Turns a lodge into another type. It keeps its level and its progress. If it was infused with its
 * new element, the two swap places.
 */
export function reforge(
  building: Lodge,
  to: UnitType,
  fortified: boolean,
  rules: DeepReadonly<Rules>,
): void {
  const interval = () => buildingStats(building.type, rules, fortified).interval;
  const before = interval();
  const { element } = rules.units[building.type];
  building.type = to;
  if (building.infusion === rules.units[to].element) building.infusion = element;
  building.ticksUntilDone = Math.ceil((building.ticksUntilDone * interval()) / before);
}

/** The elements a building can be infused with: all but its own, if it can be infused at all. */
export function infusionsFor(type: BuildingType, rules: DeepReadonly<Rules>): ElementType[] {
  if (!isHutType(type) && topLevel(type, rules) === 1) return [];
  const { element: own } = isHutType(type) ? rules.huts[type] : rules.units[type];
  return ELEMENTS.filter((element) => element !== own);
}

/** What it costs to infuse a hut with this element, or `null` if it is not possible. */
export function infusionCost(
  { type, infusion }: DeepReadonly<Pick<Hut, 'type' | 'infusion'>>,
  element: ElementType,
  rules: DeepReadonly<Rules>,
): Elements | null {
  if (infusion !== null || !infusionsFor(type, rules).includes(element)) return null;
  return priceIn([element], rules.levels.costPercents[0] ?? 0, rules);
}

/**
 * What the next level of a lodge costs, or `null` if it is not possible. The infusion
 * pays for level 2, and must be chosen then and only then. Both elements pay for level 3.
 */
export function levelCost(
  { type, level, infusion }: DeepReadonly<Pick<Lodge, 'type' | 'level' | 'infusion'>>,
  chosen: ElementType | null,
  rules: DeepReadonly<Rules>,
): Elements | null {
  const percent = level < topLevel(type, rules) ? rules.levels.costPercents[level - 1] : undefined;
  if (percent === undefined) return null;
  if (infusion === null) {
    if (chosen === null || !infusionsFor(type, rules).includes(chosen)) return null;
    return priceIn([chosen], percent, rules);
  }
  if (chosen !== null) return null;
  return priceIn([rules.units[type].element, infusion], percent, rules);
}

/** Whether someone can help in a building at all. */
export function canBeFortified(
  { type }: DeepReadonly<Building>,
  rules: DeepReadonly<Rules>,
): boolean {
  return !isHutType(type) || rules.huts[type].fortify !== null;
}

/**
 * The highest level a lodge can reach. Without a great trick, there is only the infusion. Those that
 * have to be unlocked don't even have that.
 */
export function topLevel(type: UnitType, rules: DeepReadonly<Rules>): number {
  const { greatTrick, needs } = rules.units[type];
  if (needs !== null) return 1;
  return greatTrick === null ? 2 : rules.levels.costPercents.length + 1;
}

/** A share of the usual price of a lodge, in each of these elements. */
function priceIn(
  elements: readonly ElementType[],
  percent: number,
  rules: DeepReadonly<Rules>,
): Elements {
  const price = Math.floor((rules.lodgePrice * percent) / 100);
  return priceOf(
    eachElement((element) => (elements.includes(element) ? price : 0)),
    rules,
  );
}

/** Everything is free in the sandbox. */
function priceOf(price: DeepReadonly<Elements>, rules: DeepReadonly<Rules>): Elements {
  return eachElement((element) => (isSandbox(rules) ? 0 : price[element]));
}
