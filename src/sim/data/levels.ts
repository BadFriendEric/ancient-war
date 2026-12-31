/** How lodges grow, and the units they send out with them. A level is counted from 1. */
export interface LevelRules {
  /** Health and damage of each level, as a percentage of the level before it. */
  strengthPercent: number;
  /**
   * Price of each level after the first, as a percentage of the price of a lodge. Level 2 is paid in
   * the element of the infusion, and level 3 costs this much in both elements.
   */
  costPercents: number[];
}

export const LEVELS: LevelRules = {
  strengthPercent: 140,
  costPercents: [100, 100],
};
