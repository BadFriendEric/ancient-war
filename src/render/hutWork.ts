import type { HutType } from '../sim';

interface HutWork {
  /** Starts the sentence above its cards, such as "Healing Pool: healed 1,240 health so far". */
  verb: string;
  noun: (count: number) => string;
  /**
   * What rises on the land when it did this much. Without it, the land already shows enough. Damage
   * has numbers of its own, in `effects/blows.ts`.
   */
  rises?: (amount: number) => string;
}

const plural = (one: string) => (count: number) => (count === 1 ? one : `${one}s`);

/** Only for buildings that count their work. */
export const HUT_WORK: Partial<Record<HutType, HutWork>> = {
  watchfire: {
    verb: 'Burned',
    noun: () => 'damage',
  },
  healingPool: {
    verb: 'Healed',
    noun: () => 'health',
    rises: (amount) => `+${formatCount(amount)}`,
  },
  warDrums: {
    verb: 'Sent',
    noun: plural('extra unit'),
    rises: (amount) => `+${amount} ${plural('unit')(amount)}`,
  },
  sleepingGiant: {
    verb: 'Crushed',
    noun: () => 'damage',
  },
  thunderhead: {
    verb: 'Struck',
    noun: () => 'damage',
  },
  beastNest: { verb: 'Hatched', noun: plural('beast') },
  skySling: { verb: 'Threw', noun: plural('unit') },
  mirrorPool: { verb: 'Copied', noun: plural('unit'), rises: () => 'Copied!' },
};

/**
 * What a building has done, such as "healed 1,240 health so far", or `null` if that is nothing yet.
 * `healed` is what strikes healed besides.
 */
export function workLine(type: HutType, done: number, healed = 0): string | null {
  const work = HUT_WORK[type];
  const health = healed > 0 ? [`healed ${formatCount(healed)} health`] : [];
  const main =
    work !== undefined && done > 0
      ? [`${work.verb.toLowerCase()} ${formatCount(done)} ${work.noun(done)}`]
      : [];
  const all = [...main, ...health];
  if (all.length === 0) return null;
  // Both together would be too long with more words.
  return all.length === 1 ? `${all[0] ?? ''} so far` : all.join(', ');
}

/** For example "1,240". */
function formatCount(count: number): string {
  return String(count).replace(/\B(?=(\d{3})+$)/g, ',');
}
