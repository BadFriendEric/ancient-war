import type { HutType } from '../sim';

interface HutInfo {
  name: string;
  /** One short sentence in two lines, for its card. */
  lines: readonly [string, string];
}

export const HUT_INFO: Record<HutType, HutInfo> = {
  watchfire: { name: 'Watchfire', lines: ['Burns the closest', 'enemy nearby'] },
  healingPool: { name: 'Healing Pool', lines: ['Heals your units', 'nearby'] },
  warDrums: { name: 'War Drums', lines: ['Neighbours send', 'an extra unit'] },
  beastNest: { name: 'Beast Nest', lines: ['An egg hatches', 'a giant beast'] },
  windMarket: { name: 'Wind Market', lines: ['Turns your most', 'into your least'] },
};
