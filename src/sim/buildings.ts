import type { Building, DeepReadonly, Economy, Gatherer, PlayerState } from './state';
import type { Rules } from './data/rules';
import { eachElement, type Elements } from './data/elements';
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
  const { buildingCost, spawnInterval } = rules.units[type];
  const interval = fortified
    ? Math.floor((spawnInterval * 100) / (100 + rules.evolving.fortifyPercent))
    : spawnInterval;
  return { cost: priceOf(buildingCost, 100, owner, rules), interval };
}

/** What the next level of a lodge costs its owner, or `null` if there is none. */
export function levelCost(
  { type, level }: DeepReadonly<Pick<Building, 'type' | 'level'>>,
  owner: Owner,
  rules: DeepReadonly<Rules>,
): Elements | null {
  const { buildingCost, grows } = rules.units[type];
  const percent = grows ? rules.levels.costPercents[level - 1] : undefined;
  return percent === undefined ? null : priceOf(buildingCost, percent, owner, rules);
}

/** The highest level a lodge can reach. */
export function topLevel(type: UnitType, rules: DeepReadonly<Rules>): number {
  return rules.units[type].grows ? rules.levels.costPercents.length + 1 : 1;
}

/** A share of a recipe, with what the owner's upgrades take off. */
function priceOf(
  recipe: DeepReadonly<Elements>,
  percent: number,
  owner: Owner,
  rules: DeepReadonly<Rules>,
): Elements {
  const discount = bonus(owner, 'building', rules);
  return eachElement((element) =>
    Math.floor((recipe[element] * percent * (100 - discount)) / 10_000),
  );
}
