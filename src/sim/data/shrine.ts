import type { Resources } from './units';

export interface FavorRules {
  /** Everyone gains 1 Favor each time this many ticks pass. */
  trickleInterval: number;
  shrineCost: Resources;
  /** Each shrine adds 1 more Favor each time this many ticks pass. */
  shrineInterval: number;
}

export const FAVOR: FavorRules = {
  trickleInterval: 80,
  shrineCost: { food: 75, iron: 50 },
  shrineInterval: 60,
};
