import type { ElementType } from './elements';

/** What an element always gives, whichever building was infused with it. */
export type Gift = 'embers' | 'wellspring' | 'gust' | 'rooted';

/** What units learn at level 3. `data/units.ts` says who learns which. */
export type GreatTrick = 'lastBlaze' | 'whirlwind' | 'livingWall' | 'riptide';

export type Trick = Gift | GreatTrick;

/** The same for every unit. */
export const GIFTS: Readonly<Record<ElementType, Gift>> = {
  fire: 'embers',
  water: 'wellspring',
  earth: 'rooted',
  air: 'gust',
};

export interface TrickRules {
  /** How far "nearby" reaches along the road, in both directions. */
  nearby: number;
  /** Damage a second of everything that burns on one enemy, for 1 to 5 embers. */
  emberDamage: readonly [number, number, number, number, number];
  /** They go out this long after the last one. Whole seconds, because they hurt once a second. */
  emberTicks: number;
  /** How hot an ember from level 3 is, compared with others, in percent. */
  emberHeatPercent: number;
  /** Damage of the explosion, as a percentage of the unit's own. */
  lastBlazePercent: number;
  /** Healing each second, as a percentage of full health. */
  wellspringPercent: number;
  /** How much of that beasts get, in percent. */
  wellspringGiantPercent: number;
  /** How long a Gust lasts from the first attack of a fight, and how fast its attacks are, in percent. */
  gustTicks: number;
  gustPercent: number;
  /** A new fight begins once nobody has been within reach for this long. */
  gustRestTicks: number;
  /** How long a gift lasts that a healer passes on. */
  passedTicks: number;
  /** The most enemies hit at once. */
  riptideTargets: number;
  /** Every so many attacks, the targets are pushed back. */
  whirlwindEvery: number;
  whirlwindPush: number;
  /** Less damage for each step of standing and fighting, how long a step takes, and how many count. */
  rootedPercent: number;
  rootedTicks: number;
  rootedSteps: number;
  /** Less damage for other units nearby. */
  livingWallPercent: number;
}

export const TRICKS: TrickRules = {
  nearby: 9_000,
  emberDamage: [2, 5, 9, 14, 20],
  emberTicks: 80,
  emberHeatPercent: 140,
  lastBlazePercent: 150,
  wellspringPercent: 4,
  wellspringGiantPercent: 20,
  gustTicks: 60,
  gustPercent: 180,
  gustRestTicks: 60,
  passedTicks: 80,
  riptideTargets: 3,
  whirlwindEvery: 4,
  whirlwindPush: 2_000,
  rootedPercent: 8,
  rootedTicks: 20,
  rootedSteps: 6,
  livingWallPercent: 25,
};
