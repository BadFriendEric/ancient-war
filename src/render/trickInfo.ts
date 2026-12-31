import type { DeepReadonly, Rules, Trick } from '../sim';

export const TRICK_NAMES: Record<Trick, string> = {
  kindle: 'Kindle',
  lastBlaze: 'Last Blaze',
  wellspring: 'Wellspring',
  twinBlades: 'Twin Blades',
  whirlwind: 'Whirlwind',
  stoneSkin: 'Stone Skin',
  livingWall: 'Living Wall',
  riptide: 'Riptide',
};

/** What a trick does, short enough for one line of a card. */
export function trickEffect(trick: Trick, { tricks }: DeepReadonly<Rules>): string {
  switch (trick) {
    case 'kindle':
      return 'Hits burn';
    case 'lastBlaze':
      return 'Dies exploding';
    case 'wellspring':
      return `Heals ${tricks.wellspringPercent}% a second`;
    case 'twinBlades':
      return `Hits ${tricks.twinBladesExtra} more`;
    case 'whirlwind':
      return 'Pushes back';
    case 'stoneSkin':
      return `${tricks.stoneSkinPercent}% less damage`;
    case 'livingWall':
      return 'Shields others';
    case 'riptide':
      return `Hits ${tricks.riptideTargets} enemies`;
  }
}
