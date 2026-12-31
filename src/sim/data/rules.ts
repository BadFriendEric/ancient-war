import {
  ABILITY_RULES,
  type AbilityRules,
  ASCENSION_RULES,
  type AscensionRules,
  WILD_CARDS,
  type WildCardRules,
} from './ascensions';
import { CHAMPION, type ChampionRules } from './champion';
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
  /** Price of a lodge, in its own element. One number, so that no element is a cheaper start. */
  lodgePrice: number;
  /** Damage against a unit of an element that the attacker's beats, as a percentage of normal damage. */
  counterPercent: number;
  /** Luck: each hit does its damage plus or minus up to this percentage. */
  damageVariancePercent: number;
  baseHealth: number;
  /** Match length in ticks of match time, so pauses do not count. */
  matchTicks: number;
  /** Of each element. */
  startingAmount: number;
  /** They wait beside the sites until they are sent to one for the first time. */
  startingGatherers: number;
  /**
   * What comes in of each element even if nobody gathers it, as a percentage of what a gatherer
   * without experience brings.
   */
  freeIncomePercent: number;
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
  lodgePrice: 100,
  counterPercent: 200,
  damageVariancePercent: 10,
  baseHealth: 28_000,
  matchTicks: 12_000,
  startingAmount: 60,
  startingGatherers: 1,
  freeIncomePercent: 25,
  gatherInterval: 10,
  gathererWalkTicks: 100,
  gathererPrice: 100,
  gathererPriceIncrease: 50,
  refundPercent: 50,
  buildingSlots: 8,
};
