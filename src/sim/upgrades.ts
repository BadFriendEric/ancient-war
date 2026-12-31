import type { Rules } from './data/rules';
import { type Strength, UPGRADE_IDS, type UpgradeId, UPGRADES } from './data/upgrades';
import type { DeepReadonly, Economy, Gatherer } from './state';

/** The part of a player that upgrades depend on. Both states and views have it. */
export type Owner = DeepReadonly<Pick<Economy, 'upgrades'>>;

type Village = DeepReadonly<Pick<Economy, 'upgrades' | 'gatherers'>>;

/** The strength of an upgrade in percent, or 0 without it. */
export function bonus({ upgrades }: Owner, id: Strength, rules: DeepReadonly<Rules>): number {
  return upgrades.includes(id) ? rules.evolving.percent[id] : 0;
}

/** Whoever is evolving now, or on the way to the great lodge. */
export function lodgeGuest<G extends DeepReadonly<Gatherer>>({
  gatherers,
}: {
  readonly gatherers: readonly G[];
}): G | undefined {
  return gatherers.find(({ evolving }) => evolving !== null);
}

/** Whether a player has an upgrade or is getting it now, so that nobody else can choose it. */
export function isTaken(village: Village, id: UpgradeId): boolean {
  return village.upgrades.includes(id) || lodgeGuest(village)?.evolving?.upgrade === id;
}

/**
 * The upgrades a gatherer is offered, including taken ones. Whoever knows both elements of a mixed
 * upgrade is offered those, until none is left. Otherwise it is offered those of its site if it has
 * learned that element, or else of the element it learned last. Each one evolves only once.
 */
export function offeredUpgrades(
  { at, learned, evolving, evolved }: DeepReadonly<Gatherer>,
  village: Village,
): UpgradeId[] {
  if (evolving !== null || evolved !== null) return [];
  const mixed = UPGRADE_IDS.filter((id) => {
    const { elements } = UPGRADES[id];
    return elements.length > 1 && elements.every((element) => learned.includes(element));
  });
  if (mixed.some((id) => !isTaken(village, id))) return mixed;
  const main = at !== null && learned.includes(at) ? at : learned.at(-1);
  return UPGRADE_IDS.filter((id) => {
    const [element, second] = UPGRADES[id].elements;
    return element === main && second === undefined;
  });
}

/** Whether a gatherer has an upgrade left to choose. */
export function isReady(gatherer: DeepReadonly<Gatherer>, village: Village): boolean {
  return offeredUpgrades(gatherer, village).some((id) => !isTaken(village, id));
}
