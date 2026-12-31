/** What units learn at higher levels of their lodge. `data/units.ts` says who learns which. */
export type Trick =
  | 'kindle'
  | 'lastBlaze'
  | 'twinBlades'
  | 'whirlwind'
  | 'stoneSkin'
  | 'livingWall'
  | 'undertow'
  | 'riptide';

export interface TrickRules {
  /** How far "nearby" reaches along the road, in both directions. */
  nearby: number;
  /** Burning does this share of the hit again. */
  kindlePercent: number;
  /** Whole seconds, because burning hurts once a second. */
  kindleTicks: number;
  /** Damage of the explosion, as a percentage of the unit's own. */
  lastBlazePercent: number;
  /** The most enemies hit at once. */
  twinBladesTargets: number;
  riptideTargets: number;
  /** Every so many attacks, the targets are pushed back. */
  whirlwindEvery: number;
  whirlwindPush: number;
  /** Less damage from units that count as ranged. */
  stoneSkinPercent: number;
  /** Less damage for other units nearby. */
  livingWallPercent: number;
  /** Share of the target's full health that each hit adds. */
  undertowPercent: number;
}

export const TRICKS: TrickRules = {
  nearby: 5_000,
  kindlePercent: 50,
  kindleTicks: 60,
  lastBlazePercent: 300,
  twinBladesTargets: 2,
  riptideTargets: 3,
  whirlwindEvery: 4,
  whirlwindPush: 2_000,
  stoneSkinPercent: 50,
  livingWallPercent: 25,
  undertowPercent: 4,
};
