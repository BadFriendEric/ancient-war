import { ABILITY_RULES, type AbilityRules } from './abilities';
import { CHAMPION, type ChampionRules } from './champion';
import { FAVOR, type FavorRules } from './shrine';
import { type Resources, UNITS, type UnitStats, type UnitType } from './units';

export interface Rules {
  units: Record<UnitType, UnitStats>;
  champion: ChampionRules;
  abilities: AbilityRules;
  favor: FavorRules;
  /** Damage against a countered unit type, as a percentage of normal damage. */
  counterPercent: number;
  /** Luck: each hit does its damage plus or minus up to this percentage. */
  damageVariancePercent: number;
  baseHealth: number;
  /** Match length in ticks of match time, so pauses do not count. */
  matchTicks: number;
  startingResources: Resources;
  startingHarvesters: Resources;
  /** Every harvester brings in 1 resource each time this many ticks pass. */
  harvestInterval: number;
  /** Food price of the first extra harvester, and how much each purchase adds to it. */
  harvesterPrice: number;
  harvesterPriceIncrease: number;
  /** Share of a building's cost returned when it is sold. */
  refundPercent: number;
  buildingSlots: number;
}

export const DEFAULT_RULES: Rules = {
  units: UNITS,
  champion: CHAMPION,
  abilities: ABILITY_RULES,
  favor: FAVOR,
  counterPercent: 200,
  damageVariancePercent: 10,
  baseHealth: 2_000,
  matchTicks: 6_000,
  startingResources: { food: 100, iron: 0 },
  startingHarvesters: { food: 3, iron: 1 },
  harvestInterval: 20,
  harvesterPrice: 40,
  harvesterPriceIncrease: 5,
  refundPercent: 50,
  buildingSlots: 6,
};
