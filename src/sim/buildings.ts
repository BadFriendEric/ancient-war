import type { DeepReadonly } from './state';
import type { Rules } from './data/rules';
import { eachElement, type Elements } from './data/elements';
import { UNIT_TYPES, type UnitType } from './data/units';
import { bonus, type Owner } from './upgrades';

export const BUILDING_TYPES = [...UNIT_TYPES, 'shrine'] as const;

/** A building is named after the unit it produces. A shrine produces Favor instead. */
export type BuildingType = UnitType | 'shrine';

export interface BuildingStats {
  cost: Elements;
  /** Ticks between one unit, or one Favor, and the next. */
  interval: number;
}

/** The one place that knows what any building costs its owner and how fast it works. */
export function buildingStats(
  type: BuildingType,
  owner: Owner,
  rules: DeepReadonly<Rules>,
): DeepReadonly<BuildingStats> {
  const { units, favor } = rules;
  const stats =
    type === 'shrine'
      ? { cost: favor.shrineCost, interval: favor.shrineInterval }
      : { cost: units[type].buildingCost, interval: units[type].spawnInterval };
  const discount = bonus(owner, 'building', rules);
  if (discount === 0) return stats;
  const cost = eachElement((element) => Math.floor((stats.cost[element] * (100 - discount)) / 100));
  return { ...stats, cost };
}
