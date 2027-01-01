import type { HutType } from '../sim';

interface HutWork {
  /** Starts the sentence on its card, such as "Healed 1,240 health so far". */
  verb: string;
  noun: (count: number) => string;
  /** What rises on the land when it did this much. Without it, the land already shows enough. */
  rises?: (amount: number) => string;
}

const plural = (one: string) => (count: number) => (count === 1 ? one : `${one}s`);
const MINUS = '\u2212';

/** Only for buildings that count their work. */
export const HUT_WORK: Partial<Record<HutType, HutWork>> = {
  watchfire: {
    verb: 'Burned',
    noun: () => 'damage',
    rises: (amount) => `${MINUS}${formatCount(amount)}`,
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
    rises: (amount) => `${MINUS}${formatCount(amount)}`,
  },
  thunderhead: {
    verb: 'Struck',
    noun: () => 'damage',
    rises: (amount) => `${MINUS}${formatCount(amount)}`,
  },
  beastNest: { verb: 'Hatched', noun: plural('beast') },
  skySling: { verb: 'Threw', noun: plural('unit') },
  mirrorPool: { verb: 'Copied', noun: plural('unit'), rises: () => 'Copied!' },
};

/** The name and two lines of a card about what a building has done, or `null` if it doesn't count. */
export function workCard(
  type: HutType,
  done: number,
): { name: string; lines: [string, string] } | null {
  const work = HUT_WORK[type];
  if (work === undefined) return null;
  return { name: work.verb, lines: [`${formatCount(done)} ${work.noun(done)}`, 'so far'] };
}

/** For example "1,240". */
function formatCount(count: number): string {
  return String(count).replace(/\B(?=(\d{3})+$)/g, ',');
}
