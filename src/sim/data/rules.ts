import {
  ASCENSION_RULES,
  type AscensionRules,
  type DevotionRules,
  DEVOTIONS,
  ORDER_RULES,
  type OrderRules,
  WILD_CARD_RULES,
  type WildCardRules,
} from './ascensions';
import { CHAMPION, type ChampionRules } from './champion';
import { FORM_RULES, type FormRules } from './forms';
import { HUTS, type HutRules } from './huts';
import { GATHERERS, type GathererRules } from './gatherers';
import { TREE, type TreeRules } from './tree';
import { LINE_RULES, type LineRules } from './lines';
import { RITUAL, type RitualRules } from './ritual';
import { LEVELS, type LevelRules } from './levels';
import { TRICKS, type TrickRules } from './tricks';
import { UNITS, type UnitStats, type UnitType } from './units';

export interface Rules {
  units: Record<UnitType, UnitStats>;
  /** Buildings that don't send out units. */
  huts: HutRules;
  champion: ChampionRules;
  /** What a champion can become. */
  forms: FormRules;
  ascensions: AscensionRules;
  devotions: DevotionRules;
  orders: OrderRules;
  wildCards: WildCardRules;
  gatherers: GathererRules;
  tree: TreeRules;
  levels: LevelRules;
  lines: LineRules;
  tricks: TrickRules;
  /** The circle where gatherers dance, and the creatures that answer. */
  ritual: RitualRules;
  /** Price of a lodge, in its own element. One number, so that no element is a cheaper start. */
  lodgePrice: number;
  /** A new lodge sends out its first unit after this share of its usual time, in percent. */
  firstUnitPercent: number;
  /** Damage against a unit of an element that the attacker's beats, as a percentage of normal damage. */
  counterPercent: number;
  /** Luck: each hit does its damage plus or minus up to this percentage. */
  damageVariancePercent: number;
  baseHealth: number;
  /** Match length in ticks of match time, so pauses do not count. */
  matchTicks: number;
  /** Before match time begins, while players choose where their first gatherers start. */
  countdownTicks: number;
  /** Of each element. */
  startingAmount: number;
  /** Like all others, they wait at the Spirit Tree until they are sent to a site. */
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
  /** Paid in each element for the first extra gatherer, and how much each purchase adds to it. */
  gathererPrice: number;
  gathererPriceIncrease: number;
  /** Share of what was paid for a building that is returned when it is sold. */
  refundPercent: number;
  buildingSlots: number;
  /** How much faster or stronger a building works while a gatherer helps there. */
  fortifyPercent: number;
  /** 1 in the sandbox of testing mode: for both players, everything is free and works at once. */
  sandbox: number;
}

export const DEFAULT_RULES: Rules = {
  units: UNITS,
  huts: HUTS,
  champion: CHAMPION,
  forms: FORM_RULES,
  ascensions: ASCENSION_RULES,
  devotions: DEVOTIONS,
  orders: ORDER_RULES,
  wildCards: WILD_CARD_RULES,
  gatherers: GATHERERS,
  tree: TREE,
  levels: LEVELS,
  lines: LINE_RULES,
  tricks: TRICKS,
  ritual: RITUAL,
  lodgePrice: 100,
  firstUnitPercent: 33,
  counterPercent: 200,
  damageVariancePercent: 10,
  baseHealth: 28_000,
  matchTicks: 12_000,
  countdownTicks: 100,
  startingAmount: 60,
  startingGatherers: 1,
  freeIncomePercent: 25,
  gatherInterval: 10,
  gathererWalkTicks: 40,
  gathererPrice: 75,
  gathererPriceIncrease: 15,
  refundPercent: 50,
  buildingSlots: 8,
  fortifyPercent: 50,
  sandbox: 0,
};
