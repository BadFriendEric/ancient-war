import type { CombatStats } from './units';

export interface ChampionRules {
  /** When it arrives, at the first Ascension. */
  stats: CombatStats;
  /** Time before it returns after dying. */
  returnTicks: number;
  /** Added at every Ascension after the first, as a percentage of the stats it arrives with. */
  growthHealthPercent: number;
  growthAttackPercent: number;
  /** Warleader, for units within range of the champion: extra damage dealt, and how much more
   *  damage they can take. 50 means a unit survives 50% more damage. */
  warleaderDamagePercent: number;
  warleaderToughnessPercent: number;
  warleaderRange: number;
  /** Might: added like growth. */
  mightHealthPercent: number;
  mightAttackPercent: number;
  /** Unbroken: health with which it gets back up, as a percentage of its full health. */
  unbrokenHealthPercent: number;
}

export const CHAMPION: ChampionRules = {
  stats: { health: 600, attack: 20, attackInterval: 20, range: 6_000, speed: 120, targets: 1 },
  returnTicks: 400,
  growthHealthPercent: 100,
  growthAttackPercent: 100,
  warleaderDamagePercent: 30,
  warleaderToughnessPercent: 50,
  warleaderRange: 15_000,
  mightHealthPercent: 100,
  mightAttackPercent: 100,
  unbrokenHealthPercent: 50,
};
