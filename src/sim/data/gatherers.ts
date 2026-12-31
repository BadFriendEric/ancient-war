export interface GathererRules {
  /** The most a player can have. */
  most: number;
  /** A gatherer at work gains 1 experience in its element each time this many ticks pass. */
  experienceInterval: number;
  /** From this experience on, it gathers that element faster. */
  skilledAt: number;
  skilledPercent: number;
  /** With this much it has learned the element. Its experience in it stops here. */
  learnedAt: number;
  learnedPercent: number;
}

export const GATHERERS: GathererRules = {
  most: 5,
  experienceInterval: 20,
  skilledAt: 50,
  skilledPercent: 10,
  learnedAt: 100,
  learnedPercent: 20,
};
