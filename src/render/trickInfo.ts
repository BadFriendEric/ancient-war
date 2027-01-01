import { type DeepReadonly, type Rules, TICK_RATE, type Trick } from '../sim';

export const TRICK_NAMES: Record<Trick, string> = {
  embers: 'Embers',
  lastBlaze: 'Last Blaze',
  wellspring: 'Wellspring',
  gust: 'Gust',
  whirlwind: 'Whirlwind',
  rooted: 'Rooted',
  livingWall: 'Living Wall',
  riptide: 'Riptide',
};

/** What a trick does, short enough for one line of a card. */
export function trickEffect(trick: Trick, { tricks }: DeepReadonly<Rules>): string {
  switch (trick) {
    case 'embers':
      return 'Hits leave embers';
    case 'lastBlaze':
      return 'Dies exploding';
    case 'wellspring':
      return `Heals ${tricks.wellspringPercent}% a second`;
    case 'gust':
      return `Quick for ${tricks.gustTicks / TICK_RATE} s`;
    case 'whirlwind':
      return 'Pushes back';
    case 'rooted':
      return 'Tougher in place';
    case 'livingWall':
      return 'Shields others';
    case 'riptide':
      return `Hits ${tricks.riptideTargets} enemies`;
  }
}
