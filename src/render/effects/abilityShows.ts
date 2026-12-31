import type { ElementType } from '../../sim';
import type { Mix } from './recipes';

/**
 * How an ability of the champion looks, put together from parts. A new ability only needs an entry
 * in `SHOWS`. Without one, the road just shows its name and reach.
 */
export interface AbilityShow {
  /** The champion's beast: roaring in all four elements, or gentle and green. */
  spirit: 'spirit-strike' | 'spirit-rally';
  /** The land behind the fighters changes colour for a moment, so that a rare power feels rare. */
  mood: { color: number; alpha: number; ms: number };
  /** Waves on the ground around the champion, one after another. */
  rings: readonly ElementType[];
  /** What comes out of the road, from the champion to the end of the ability's reach. */
  wave: 'elements' | 'leaves';
  /** Whether everything starts with a blow: a bright star, flying pieces and dust. */
  blow: boolean;
  /** Who it reaches. */
  touches: 'enemies' | 'allies';
  /** Lights in these elements that fly from the champion into everyone it reaches. */
  lights: Mix | null;
  /** Everyone it reaches jumps, or is thrown, this high. */
  leap: { height: number; ms: number };
}

const SHOWS: Readonly<Partial<Record<string, AbilityShow>>> = {
  heavyStrike: {
    spirit: 'spirit-strike',
    mood: { color: 0x150c2a, alpha: 0.55, ms: 1300 },
    rings: ['fire', 'water', 'air'],
    wave: 'elements',
    blow: true,
    touches: 'enemies',
    lights: null,
    leap: { height: 46, ms: 480 },
  },
  rally: {
    spirit: 'spirit-rally',
    mood: { color: 0xffe08a, alpha: 0.28, ms: 1500 },
    rings: ['earth', 'air', 'earth'],
    wave: 'leaves',
    blow: false,
    touches: 'allies',
    lights: [
      { element: 'earth', share: 0.6 },
      { element: 'air', share: 0.4 },
    ],
    leap: { height: 16, ms: 360 },
  },
};

export function showOf(ability: string): AbilityShow | undefined {
  return SHOWS[ability];
}
