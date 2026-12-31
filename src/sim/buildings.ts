import type { Building, DeepReadonly, Economy, Gatherer, PlayerState } from './state';
import type { Rules } from './data/rules';
import { eachElement, ELEMENTS, type Elements, type ElementType } from './data/elements';
import type { UnitType } from './data/units';
import { bonus, type Owner } from './upgrades';

export interface BuildingStats {
  cost: Elements;
  /** Ticks between one unit and the next. */
  interval: number;
}

/** Whether a player may build this at all. */
export function isUnlocked(
  type: UnitType,
  { upgrades }: Owner,
  rules: DeepReadonly<Rules>,
): boolean {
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
  if (building) {
    building.ticksUntilDone = Math.ceil((building.ticksUntilDone * interval()) / before);
  }
}

/** The one place that knows what a building costs its owner and how fast it works. */
export function buildingStats(
  type: UnitType,
  owner: Owner,
  rules: DeepReadonly<Rules>,
  fortified = false,
): DeepReadonly<BuildingStats> {
  const { element, specialCost, spawnInterval } = rules.units[type];
  const interval = fortified
    ? Math.floor((spawnInterval * 100) / (100 + rules.evolving.fortifyPercent))
    : spawnInterval;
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
  building: Building,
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
  { type, level, infusion }: DeepReadonly<Pick<Building, 'type' | 'level' | 'infusion'>>,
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
  const discount = bonus(owner, 'building', rules);
  return eachElement((element) => Math.floor((price[element] * (100 - discount)) / 100));
}
