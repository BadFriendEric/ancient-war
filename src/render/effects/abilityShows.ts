import type { ElementType } from '../../sim';

/**
 * How a power of the champion itself looks, put together from parts. Commands have their own, in
 * `Landings.ts`.
 */
export interface AbilityShow {
  /** The champion's beast: roaring in all four elements, gentle and green, or a pale ghost. */
  spirit: 'spirit-strike' | 'spirit-rally' | 'spirit-unbroken' | null;
  /** The land behind the fighters changes colour for a moment, so that a rare power feels rare. */
  mood: { color: number; alpha: number; ms: number };
  /** Waves on the ground around the champion, one after another. */
  rings: readonly ElementType[];
  /** First, the pieces of the champion fly back together for this long. */
  after: number;
  /** Whether everything starts with a blow: a bright star, flying pieces and dust. */
  blow: boolean;
}

/** When a champion that gets back up starts to rise, and when it stands, in milliseconds. */
export const RISE = { down: 620, up: 860 };

/** Not used for now, but this power may come back. */
export const UNBROKEN: AbilityShow = {
  spirit: 'spirit-unbroken',
  mood: { color: 0x060a24, alpha: 0.62, ms: 1900 },
  rings: ['air', 'water', 'air'],
  after: RISE.down,
  blow: true,
};
