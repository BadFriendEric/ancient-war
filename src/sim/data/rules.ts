import {
  ABILITY_RULES,
  type AbilityRules,
  ASCENSION_RULES,
  type AscensionRules,
  WILD_CARDS,
  type WildCardRules,
} from './ascensions';
import { CHAMPION, type ChampionRules } from './champion';
import { eachElement, type Elements, recipe } from './elements';
import { GATHERERS, type GathererRules } from './gatherers';
import { EVOLVING, type EvolvingRules } from './upgrades';
import { LEVELS, type LevelRules } from './levels';
import { TRICKS, type TrickRules } from './tricks';
import { UNITS, type UnitStats, type UnitType } from './units';

export interface Rules {
  units: Record<UnitType, UnitStats>;
  champion: ChampionRules;
  ascensions: AscensionRules;
  abilities: AbilityRules;
  wildCards: WildCardRules;
  gatherers: GathererRules;
  evolving: EvolvingRules;
  levels: LevelRules;
  tricks: TrickRules;
  /** Damage against a countered unit type, as a percentage of normal damage. */
  counterPercent: number;
  /** Luck: each hit does its damage plus or minus up to this percentage. */
  damageVariancePercent: number;
  baseHealth: number;
  /** Match length in ticks of match time, so pauses do not count. */
  matchTicks: number;
  startingResources: Elements;
  startingGatherers: Elements;
  /** Every gatherer brings in 1 of its element, or more with experience, each time this many
   *  ticks pass. */
  gatherInterval: number;
  /** Time a gatherer needs to walk to another element. It gathers nothing meanwhile. */
  gathererWalkTicks: number;
  /**
   * Price of the first extra gatherer, and how much each purchase adds to it. Paid in the
   * element it will gather.
   */
  gathererPrice: number;
  gathererPriceIncrease: number;
  /** Share of what was paid for a building that is returned when it is sold. */
  refundPercent: number;
  buildingSlots: number;
}

export const DEFAULT_RULES: Rules = {
  units: UNITS,
  champion: CHAMPION,
  ascensions: ASCENSION_RULES,
  abilities: ABILITY_RULES,
  wildCards: WILD_CARDS,
  gatherers: GATHERERS,
  evolving: EVOLVING,
  levels: LEVELS,
  tricks: TRICKS,
  counterPercent: 200,
  damageVariancePercent: 10,
  baseHealth: 15_000,
  matchTicks: 12_000,
  startingResources: eachElement(() => 60),
  startingGatherers: recipe({ fire: 1 }),
  gatherInterval: 10,
  gathererWalkTicks: 100,
  gathererPrice: 100,
  gathererPriceIncrease: 50,
  refundPercent: 50,
  buildingSlots: 8,
};
