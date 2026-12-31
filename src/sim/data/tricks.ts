import type { ElementType } from './elements';

/** What units get from the element their lodge was infused with at level 2. */
export type Gift = 'kindle' | 'wellspring' | 'stoneSkin' | 'twinBlades';

/** What units learn at level 3. `data/units.ts` says who learns which. */
export type GreatTrick = 'lastBlaze' | 'whirlwind' | 'livingWall' | 'riptide';

export type Trick = Gift | GreatTrick;

/** The same for every unit. */
export const GIFTS: Readonly<Record<ElementType, Gift>> = {
  fire: 'kindle',
  water: 'wellspring',
  earth: 'stoneSkin',
  air: 'twinBlades',
};

export interface TrickRules {
  /** How far "nearby" reaches along the road, in both directions. */
  nearby: number;
  /** Burning does this share of the hit again. */
  kindlePercent: number;
  /** Whole seconds, because burning hurts once a second. */
  kindleTicks: number;
  /** Damage of the explosion, as a percentage of the unit's own. */
  lastBlazePercent: number;
  /** Healing each second, as a percentage of full health. */
  wellspringPercent: number;
  /** How many more enemies each attack hits. */
  twinBladesExtra: number;
  /** The most enemies hit at once, before Twin Blades. */
  riptideTargets: number;
  /** Every so many attacks, the targets are pushed back. */
  whirlwindEvery: number;
  whirlwindPush: number;
  /** Less damage from everything. */
  stoneSkinPercent: number;
  /** Less damage for other units nearby. */
  livingWallPercent: number;
}

export const TRICKS: TrickRules = {
  nearby: 5_000,
  kindlePercent: 50,
  kindleTicks: 60,
  lastBlazePercent: 150,
  wellspringPercent: 3,
  twinBladesExtra: 1,
  riptideTargets: 3,
  whirlwindEvery: 4,
  whirlwindPush: 2_000,
  stoneSkinPercent: 25,
  livingWallPercent: 25,
};
