import type { CombatantType } from '../sim';

/**
 * How large things are shown, compared with their pictures. What fights and what you move is large,
 * and everything quiet makes room for it. Areas to tap are in `map.ts` and don't depend on this.
 */
export const SIZES = { lodge: 0.78, site: 0.88, castle: 0.9, tree: 0.86, gatherer: 1.18 } as const;

/** Special units are large pictures, but one of them isn't more important than others. */
const SPECIAL = 0.86;

const USUAL: readonly CombatantType[] = [
  ...(['melee', 'ranged', 'armored', 'antiArmor'] as const),
  ...(['champion', 'beast'] as const),
];

export const unitSize = (type: CombatantType): number => (USUAL.includes(type) ? 1 : SPECIAL);
