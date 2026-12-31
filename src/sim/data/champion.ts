import type { CombatStats, Resources } from './units';

export const CHAMPION_PATHS = ['fighter', 'commander'] as const;

export type ChampionPath = (typeof CHAMPION_PATHS)[number];

export type ChampionLevels = Record<ChampionPath, number>;

export interface ChampionRules {
  /** Without upgrades. */
  stats: CombatStats;
  /** Time before it first appears, and before it returns after dying. */
  returnTicks: number;
  /** One entry per level. Both paths cost the same. */
  upgradeCosts: Resources[];
  /** Added per fighter level, as a percentage of the starting stats. */
  fighterHealthPercent: number;
  fighterAttackPercent: number;
  /** Per commander level, for units within range of the champion: extra damage dealt, and how much
   *  more damage they can take. 50 means a unit survives 50% more damage. */
  commanderDamagePercent: number;
  commanderToughnessPercent: number;
  commanderRange: number;
}

export const CHAMPION: ChampionRules = {
  stats: { health: 600, attack: 20, attackInterval: 20, range: 6_000, speed: 120 },
  returnTicks: 400,
  upgradeCosts: [
    { food: 50, iron: 25 },
    { food: 75, iron: 50 },
    { food: 100, iron: 75 },
  ],
  fighterHealthPercent: 100,
  fighterAttackPercent: 100,
  commanderDamagePercent: 30,
  commanderToughnessPercent: 50,
  commanderRange: 15_000,
};
