import type { HutType } from '../sim';

interface HutInfo {
  name: string;
  /** One short sentence in two lines, for its card. */
  lines: readonly [string, string];
  /** What it waits for once its timer has run out. */
  waits?: string;
}

/** By size, from 1 up. */
export const BEAST_NAMES = ['Beast', 'Great Beast', 'Ancient One'] as const;

/** What stands below a building that acts when you tap it. */
export const READY_WORDS: Partial<Record<HutType, string>> = {
  beastNest: 'Hatch!',
  sleepingGiant: 'Wake!',
  thunderhead: 'Release!',
};

/** The card that lets a building act now, also if it was infused to heal. Eggs have their own. */
export const UNLEASH_CARDS: Partial<
  Record<HutType, { name: string; lines: string[]; healing: string[] }>
> = {
  sleepingGiant: {
    name: 'Wake it now!',
    lines: ['Then it sleeps', 'for a minute'],
    healing: ['Its blows heal', 'your units nearby'],
  },
  thunderhead: {
    name: 'Release it!',
    lines: ['Lightning strikes', 'every enemy once'],
    healing: ['Strikes enemies and', 'heals your army'],
  },
};

export const HUT_INFO: Record<HutType, HutInfo> = {
  watchfire: { name: 'Watchfire', lines: ['Burns the closest', 'enemy nearby'] },
  healingPool: { name: 'Healing Pool', lines: ['Heals your units', 'nearby'] },
  warDrums: {
    name: 'War Drums',
    lines: ['Neighbours send', 'an extra unit'],
    waits: 'for a lodge',
  },
  beastNest: { name: 'Beast Nest', lines: ['The longer it grows,', 'the larger the beast'] },
  sleepingGiant: {
    name: 'Sleeping Giant',
    lines: ['Wakes for a crowd:', '3 mighty blows'],
    waits: 'for a crowd',
  },
  mirrorPool: {
    name: 'Mirror Pool',
    lines: ['Copies strongest', 'enemy nearby'],
    waits: 'for an enemy',
  },
  skySling: { name: 'Sky Sling', lines: ['Throws all units', 'hard at the front'] },
  thunderhead: {
    name: 'Thunderhead',
    lines: ['Grows a storm that', 'strikes all enemies'],
    waits: 'for an enemy',
  },
};
