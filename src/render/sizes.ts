import type { Shape } from './championShape';

/**
 * How large things are shown, compared with their pictures. What fights and what you move is large,
 * and everything quiet makes room for it. Areas to tap are in `map.ts` and don't depend on this.
 */
export const SIZES = { lodge: 0.78, site: 0.88, castle: 0.9, tree: 0.86, gatherer: 1.18 } as const;

/** Special units are large pictures, but one of them isn't more important than others. */
const SPECIAL = 0.86;

const USUAL: readonly Shape[] = [
  ...(['melee', 'ranged', 'armored', 'antiArmor'] as const),
  ...([
    'champion',
    'awakened',
    'tideStaff',
    'burningFists',
    'greatLance',
    'lightningSpears',
    'beast',
  ] as const),
];

/** Creatures from the ritual circle, and what a champion becomes. The tree of a Grove Giant has to stay below the top of the screen. */
const LARGE: Partial<Record<Shape, number>> = {
  frostSpirit: 0.95,
  sandWorm: 1.15,
  groveGiant: 0.74,
  tideShaman: 0.9,
  magmaGolem: 1,
  mammothRider: 0.74,
  thunderbird: 0.95,
  smallGolem: 0.5,
};

export const unitSize = (type: Shape): number =>
  LARGE[type] ?? (USUAL.includes(type) ? 1 : SPECIAL);
