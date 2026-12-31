/** How lodges grow, and the units they send out with them. A level is counted from 1. */
export interface LevelRules {
  /** Health and damage of each level, as a percentage of the level before it. */
  strengthPercent: number;
  /** Price of each level after the first, as a percentage of the recipe. */
  costPercents: number[];
}

export const LEVELS: LevelRules = {
  strengthPercent: 140,
  costPercents: [100, 200],
};
