import type { DeepReadonly } from './state';
import type { Rules } from './data/rules';
import type { Elements } from './data/elements';
import { UNIT_TYPES, type UnitType } from './data/units';

export const BUILDING_TYPES = [...UNIT_TYPES, 'shrine'] as const;

/** A building is named after the unit it produces. A shrine produces Favor instead. */
export type BuildingType = UnitType | 'shrine';

export interface BuildingStats {
  cost: Elements;
  /** Ticks between one unit, or one Favor, and the next. */
  interval: number;
}

/** The one place that knows what any building costs and how fast it works. */
export function buildingStats(
  type: BuildingType,
  { units, favor }: DeepReadonly<Rules>,
): DeepReadonly<BuildingStats> {
  if (type === 'shrine') return { cost: favor.shrineCost, interval: favor.shrineInterval };
  return { cost: units[type].buildingCost, interval: units[type].spawnInterval };
}
