import type { DeepReadonly, Rules, Trick } from '../sim';

export const TRICK_NAMES: Record<Trick, string> = {
  embers: 'Kindle',
  lastBlaze: 'Last Blaze',
  wellspring: 'Wellspring',
  gust: 'Twin Blades',
  whirlwind: 'Whirlwind',
  rooted: 'Stone Skin',
  livingWall: 'Living Wall',
  riptide: 'Riptide',
};

/** What a trick does, short enough for one line of a card. */
export function trickEffect(trick: Trick, { tricks }: DeepReadonly<Rules>): string {
  switch (trick) {
    case 'embers':
      return 'Hits burn';
    case 'lastBlaze':
      return 'Dies exploding';
    case 'wellspring':
      return `Heals ${tricks.wellspringPercent}% a second`;
    case 'gust':
      return `Hits ${tricks.twinBladesExtra} more`;
    case 'whirlwind':
      return 'Pushes back';
    case 'rooted':
      return `${tricks.stoneSkinPercent}% less damage`;
    case 'livingWall':
      return 'Shields others';
    case 'riptide':
      return `Hits ${tricks.riptideTargets} enemies`;
  }
}
