import type { DeepReadonly } from './state';
import type { Rules } from './data/rules';
import { eachElement, type Elements } from './data/elements';
import type { UnitType } from './data/units';
import { bonus, type Owner } from './upgrades';

export interface BuildingStats {
  cost: Elements;
  /** Ticks between one unit and the next. */
  interval: number;
}

/** The one place that knows what a building costs its owner and how fast it works. */
export function buildingStats(
  type: UnitType,
  owner: Owner,
  rules: DeepReadonly<Rules>,
): DeepReadonly<BuildingStats> {
  const { buildingCost, spawnInterval: interval } = rules.units[type];
  const discount = bonus(owner, 'building', rules);
  if (discount === 0) return { cost: buildingCost, interval };
  const cost = eachElement((element) =>
    Math.floor((buildingCost[element] * (100 - discount)) / 100),
  );
  return { cost, interval };
}
