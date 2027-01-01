import type { CombatStats } from './units';

export interface ChampionRules {
  /** When it arrives, at the first Ascension. */
  stats: CombatStats;
  /** Time before it returns after dying. */
  returnTicks: number;
  /** Added at every Ascension after the first, as a percentage of the stats it arrives with. */
  growthHealthPercent: number;
  growthAttackPercent: number;
}

export const CHAMPION: ChampionRules = {
  stats: { health: 1_200, attack: 40, attackInterval: 20, range: 6_000, speed: 120, targets: 1 },
  returnTicks: 400,
  growthHealthPercent: 100,
  growthAttackPercent: 100,
};
