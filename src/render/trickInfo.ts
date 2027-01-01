import type { DeepReadonly, Rules, Trick } from '../sim';
import { GIFT_NAMES, times } from './infusionInfo';
import { infusionNumbers } from './infusionNumbers';

export const TRICK_NAMES: Record<Trick, string> = {
  embers: GIFT_NAMES.fire,
  lastBlaze: 'Last Blaze',
  wellspring: GIFT_NAMES.water,
  gust: GIFT_NAMES.air,
  whirlwind: 'Whirlwind',
  rooted: GIFT_NAMES.earth,
  livingWall: 'Living Wall',
  riptide: 'Riptide',
};

/** What a trick does in a few words. Great tricks fit into one line of a card. */
export function trickEffect(trick: Trick, rules: DeepReadonly<Rules>): string {
  const { tricks } = rules;
  const { gustTimes, gustSeconds, rootedPercent, rootedMost } = infusionNumbers(rules);
  switch (trick) {
    case 'embers':
      return 'Hits burn, hotter each time';
    case 'lastBlaze':
      return 'Dies exploding';
    case 'wellspring':
      return `Heals ${tricks.wellspringPercent}% a second`;
    case 'gust':
      return `Attacks ${times(gustTimes)} as fast for ${gustSeconds} s`;
    case 'whirlwind':
      return 'Pushes back';
    case 'rooted':
      return `${rootedPercent}% less damage each second they stand, up to ${rootedMost}%`;
    case 'livingWall':
      return 'Shields others';
    case 'riptide':
      return `Hits ${tricks.riptideTargets} enemies`;
  }
}
