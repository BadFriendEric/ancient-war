import type { Rules } from './data/rules';
import { UPGRADE_IDS, type UpgradeId, UPGRADES } from './data/upgrades';
import type { DeepReadonly, Economy, Gatherer } from './state';

/** The part of a player that upgrades depend on. Both states and views have it. */
export type Owner = DeepReadonly<Pick<Economy, 'upgrades'>>;

type Village = DeepReadonly<Pick<Economy, 'upgrades' | 'gatherers'>>;

/** The strength of an upgrade in percent, or 0 without it. */
export function bonus({ upgrades }: Owner, id: UpgradeId, rules: DeepReadonly<Rules>): number {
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
 * The upgrades a gatherer is offered, including taken ones: those of its site if it has learned
 * that element, and otherwise those of the element it learned last. Each one evolves only once.
 */
export function offeredUpgrades({
  at,
  learned,
  evolving,
  evolved,
}: DeepReadonly<Gatherer>): UpgradeId[] {
  if (evolving !== null || evolved !== null) return [];
  const element = learned.includes(at) ? at : learned.at(-1);
  return UPGRADE_IDS.filter((id) => UPGRADES[id].element === element);
}

/** Whether a gatherer has an upgrade left to choose. */
export function isReady(gatherer: DeepReadonly<Gatherer>, village: Village): boolean {
  return offeredUpgrades(gatherer).some((id) => !isTaken(village, id));
}
