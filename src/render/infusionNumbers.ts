import { type DeepReadonly, type Rules } from '../sim';
import type { InfusionNumbers } from './infusionInfo';

/** The numbers that the texts about infusions name. */
export function infusionNumbers({ tricks }: DeepReadonly<Rules>): InfusionNumbers {
  return {
    embers: [2, 5, 9, 14, 20],
    emberSeconds: 4,
    healPercent: tricks.wellspringPercent,
    gustTimes: 2,
    gustSeconds: 4,
    restSeconds: 3,
    rootedPercent: 8,
    rootedMost: 48,
    giantPercent: 20,
    lent: { healingPool: 1, skySling: 10, spiritHealer: 4 },
    watchfire: { heal: 1, slow: 40, gustEvery: 5, push: 3 },
    sleepingGiant: { embers: 3, heal: 10, pushTimes: 2 },
    thunderhead: { embers: 3, heal: 20, slow: 50, slowSeconds: 6 },
  };
}
