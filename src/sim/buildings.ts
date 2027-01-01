import type { Building, Lodge, DeepReadonly, Economy, Gatherer, PlayerState } from './state';
import type { Rules } from './data/rules';
import { eachElement, ELEMENTS, type Elements, type ElementType } from './data/elements';
import { HUT_TYPES, type HutType } from './data/huts';
import type { UnitType } from './data/units';
import { bonus, type Owner } from './upgrades';

export type BuildingType = UnitType | HutType;

export function isHutType(type: BuildingType): type is HutType {
  return (HUT_TYPES as readonly string[]).includes(type);
}

/** Whether a building sends out units. Only lodges have levels, infusions and a unit. */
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

/** Whether a player may build this at all. */
export function isUnlocked(
  type: BuildingType,
  { upgrades }: Owner,
  rules: DeepReadonly<Rules>,
): boolean {
  if (isHutType(type) || isSandbox(rules)) return true;
  const { needs } = rules.units[type];
  return needs === null || upgrades.includes(needs);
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
    return buildingStats(building.type, player, rules, isFortified(player, slot)).interval;
  };
  const before = interval();
  fortifying.arrived = helps;
  if (building && before > 0) {
    building.ticksUntilDone = Math.ceil((building.ticksUntilDone * interval()) / before);
  }
}

/** The one place that knows what a building costs its owner and how fast it works. */
export function buildingStats(
  type: BuildingType,
  owner: Owner,
  rules: DeepReadonly<Rules>,
  fortified = false,
): DeepReadonly<BuildingStats> {
  const helped = (ticks: number) =>
    fortified ? Math.floor((ticks * 100) / (100 + rules.evolving.fortifyPercent)) : ticks;
  if (isHutType(type)) {
    const { element, price, interval: usual, fortify, sandboxTicks } = rules.huts[type];
    const interval = isSandbox(rules) ? (sandboxTicks ?? usual) : usual;
    const cost = eachElement((one) => (one === element ? price : 0));
    const ticks = interval ?? 0;
    return {
      cost: reduced(cost, owner, rules),
      interval: fortify === 'pace' ? helped(ticks) : ticks,
    };
  }
  const { element, specialCost, spawnInterval } = rules.units[type];
  const interval = helped(spawnInterval);
  const cost =
    specialCost === null
      ? priceIn([element], 100, owner, rules)
      : reduced(specialCost, owner, rules);
  return { cost, interval };
}

/**
 * Turns a lodge into another type. It keeps its level and its progress. If it was infused with its
 * new element, the two swap places.
 */
export function reforge(
  building: Lodge,
  to: UnitType,
  owner: Owner,
  fortified: boolean,
  rules: DeepReadonly<Rules>,
): void {
  const interval = () => buildingStats(building.type, owner, rules, fortified).interval;
  const before = interval();
  const { element } = rules.units[building.type];
  building.type = to;
  if (building.infusion === rules.units[to].element) building.infusion = element;
  building.ticksUntilDone = Math.ceil((building.ticksUntilDone * interval()) / before);
}

/** The elements a lodge can be infused with at level 2: all but its own, if it has levels. */
export function infusionsFor(type: UnitType, rules: DeepReadonly<Rules>): ElementType[] {
  if (topLevel(type, rules) === 1) return [];
  return ELEMENTS.filter((element) => element !== rules.units[type].element);
}

/**
 * What the next level of a lodge costs its owner, or `null` if it is not possible. The infusion
 * pays for level 2, and must be chosen then and only then. Both elements pay for level 3.
 */
export function levelCost(
  { type, level, infusion }: DeepReadonly<Pick<Lodge, 'type' | 'level' | 'infusion'>>,
  chosen: ElementType | null,
  owner: Owner,
  rules: DeepReadonly<Rules>,
): Elements | null {
  const percent = level < topLevel(type, rules) ? rules.levels.costPercents[level - 1] : undefined;
  if (percent === undefined) return null;
  if (infusion === null) {
    if (chosen === null || !infusionsFor(type, rules).includes(chosen)) return null;
    return priceIn([chosen], percent, owner, rules);
  }
  if (chosen !== null) return null;
  return priceIn([rules.units[type].element, infusion], percent, owner, rules);
}

/** Whether someone can help in a building at all. */
export function canBeFortified(
  { type }: DeepReadonly<Building>,
  rules: DeepReadonly<Rules>,
): boolean {
  return !isHutType(type) || rules.huts[type].fortify !== null;
}

/** The highest level a lodge can reach. */
export function topLevel(type: UnitType, rules: DeepReadonly<Rules>): number {
  return rules.units[type].greatTrick === null ? 1 : rules.levels.costPercents.length + 1;
}

/** A share of the usual price of a lodge, in each of these elements. */
function priceIn(
  elements: readonly ElementType[],
  percent: number,
  owner: Owner,
  rules: DeepReadonly<Rules>,
): Elements {
  const price = Math.floor((rules.lodgePrice * percent) / 100);
  return reduced(
    eachElement((element) => (elements.includes(element) ? price : 0)),
    owner,
    rules,
  );
}

/** A price with what the owner's upgrades take off. */
function reduced(
  price: DeepReadonly<Elements>,
  owner: Owner,
  rules: DeepReadonly<Rules>,
): Elements {
  if (isSandbox(rules)) return eachElement(() => 0);
  const discount = bonus(owner, 'building', rules);
  return eachElement((element) => Math.floor((price[element] * (100 - discount)) / 100));
}
