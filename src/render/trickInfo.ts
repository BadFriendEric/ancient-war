import type { DeepReadonly, Rules, Trick } from '../sim';

export const TRICK_NAMES: Record<Trick, string> = {
  kindle: 'Kindle',
  lastBlaze: 'Last Blaze',
  twinBlades: 'Twin Blades',
  whirlwind: 'Whirlwind',
  stoneSkin: 'Stone Skin',
  livingWall: 'Living Wall',
  undertow: 'Undertow',
  riptide: 'Riptide',
};

/** What a trick does, short enough for one line of a card. */
export function trickEffect(trick: Trick, { tricks }: DeepReadonly<Rules>): string {
  switch (trick) {
    case 'kindle':
      return 'Hits burn';
    case 'lastBlaze':
      return 'Dies exploding';
    case 'twinBlades':
      return `Hits ${tricks.twinBladesTargets} enemies`;
    case 'whirlwind':
      return 'Pushes back';
    case 'stoneSkin':
      return 'Resists ranged';
    case 'livingWall':
      return 'Shields others';
    case 'undertow':
      return `+${tricks.undertowPercent}% of health`;
    case 'riptide':
      return `Hits ${tricks.riptideTargets} enemies`;
  }
}
