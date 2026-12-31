import { eachElement, type Elements } from './elements';

export interface FavorRules {
  /** Everyone gains 1 Favor each time this many ticks pass. */
  trickleInterval: number;
  shrineCost: Elements;
  /** Each shrine adds 1 more Favor each time this many ticks pass. */
  shrineInterval: number;
}

export const FAVOR: FavorRules = {
  trickleInterval: 80,
  shrineCost: eachElement(() => 60),
  shrineInterval: 60,
};
