import { type DeepReadonly, type Rules, TICK_RATE } from '../sim';
import type { InfusionNumbers } from './infusionInfo';

/** The numbers that the texts about infusions name. */
export function infusionNumbers({ tricks }: DeepReadonly<Rules>): InfusionNumbers {
  return {
    embers: tricks.emberDamage,
    emberSeconds: tricks.emberTicks / TICK_RATE,
    healPercent: tricks.wellspringPercent,
    gustTimes: tricks.gustPercent / 100,
    gustSeconds: tricks.gustTicks / TICK_RATE,
    restSeconds: tricks.gustRestTicks / TICK_RATE,
    rootedPercent: tricks.rootedPercent,
    rootedSeconds: tricks.rootedTicks / TICK_RATE,
    rootedMost: Math.min(100, tricks.rootedPercent * tricks.rootedSteps),
    giantPercent: tricks.wellspringGiantPercent,
    lent: { healingPool: 1, skySling: 10, spiritHealer: 4 },
    watchfire: { heal: 1, slow: 40, gustEvery: 5, push: 3 },
    sleepingGiant: { embers: 3, heal: 10, pushTimes: 2 },
    thunderhead: { embers: 3, heal: 20, slow: 50, slowSeconds: 6 },
  };
}
