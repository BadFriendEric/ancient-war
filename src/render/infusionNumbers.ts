import { type DeepReadonly, LANE_LENGTH, type Rules, TICK_RATE } from '../sim';
import type { InfusionNumbers } from './infusionInfo';

/** The numbers that the texts about infusions name. */
export function infusionNumbers({ tricks, huts }: DeepReadonly<Rules>): InfusionNumbers {
  const { watchfire, sleepingGiant, thunderhead, skySling } = huts;
  return {
    embers: tricks.emberDamage,
    emberSeconds: tricks.emberTicks / TICK_RATE,
    healPercent: tricks.wellspringPercent,
    gustFaster: tricks.gustPercent - 100,
    gustSeconds: tricks.gustTicks / TICK_RATE,
    restSeconds: tricks.gustRestTicks / TICK_RATE,
    rootedPercent: tricks.rootedPercent,
    rootedSeconds: tricks.rootedTicks / TICK_RATE,
    rootedMost: Math.min(100, tricks.rootedPercent * tricks.rootedSteps),
    giantPercent: tricks.wellspringGiantPercent,
    lent: {
      // It lends again every second.
      healingPool: 1,
      skySling: skySling.lentTicks / TICK_RATE,
      spiritHealer: tricks.passedTicks / TICK_RATE,
    },
    watchfire: {
      heal: watchfire.healPercent,
      slow: watchfire.slowPercent,
      gustEvery: watchfire.gustInterval / TICK_RATE,
      push: (100 * watchfire.gustPush) / LANE_LENGTH,
    },
    sleepingGiant: {
      embers: sleepingGiant.embers,
      heal: sleepingGiant.healPercent,
      pushTimes: sleepingGiant.airPushPercent / 100,
    },
    thunderhead: {
      embers: thunderhead.embers,
      heal: thunderhead.healPercent,
      slow: thunderhead.slowPercent,
      slowSeconds: thunderhead.slowTicks / TICK_RATE,
    },
  };
}
