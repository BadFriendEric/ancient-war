import type { HutType } from '../sim';

interface HutInfo {
  name: string;
  /** One short sentence in two lines, for its card. */
  lines: readonly [string, string];
  /** What it waits for once its timer has run out. */
  waits?: string;
}

export const HUT_INFO: Record<HutType, HutInfo> = {
  watchfire: { name: 'Watchfire', lines: ['Burns the closest', 'enemy nearby'] },
  healingPool: { name: 'Healing Pool', lines: ['Heals your units', 'nearby'] },
  warDrums: {
    name: 'War Drums',
    lines: ['Neighbours send', 'an extra unit'],
    waits: 'for a lodge',
  },
  beastNest: { name: 'Beast Nest', lines: ['An egg hatches', 'a giant beast'] },
  sleepingGiant: {
    name: 'Sleeping Giant',
    lines: ['Wakes and hits all', 'enemies nearby'],
    waits: 'for an enemy',
  },
  mirrorPool: {
    name: 'Mirror Pool',
    lines: ['Copies the strongest', 'enemy nearby'],
    waits: 'for an enemy',
  },
  skySling: { name: 'Sky Sling', lines: ['Throws neighbours’', 'units to the front'] },
  windMarket: {
    name: 'Wind Market',
    lines: ['Turns your most', 'into your least'],
    waits: 'for a difference',
  },
};
