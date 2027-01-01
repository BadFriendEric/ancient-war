export interface GathererRules {
  /** The most a player can have. */
  most: number;
  /** A gatherer at work gains 1 experience each time this many ticks pass. */
  experienceInterval: number;
  /** From this experience on, of all elements together, it gathers faster. */
  skilledAt: number;
  skilledPercent: number;
  /** With this much its ring is full, and it carries a seed. */
  learnedAt: number;
  learnedPercent: number;
  /** A ring fills in this time in the sandbox. */
  sandboxRingTicks: number;
}

export const GATHERERS: GathererRules = {
  most: 5,
  experienceInterval: 20,
  skilledAt: 50,
  skilledPercent: 10,
  learnedAt: 100,
  learnedPercent: 20,
  sandboxRingTicks: 100,
};
