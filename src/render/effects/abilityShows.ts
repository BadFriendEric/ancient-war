import type { ElementType } from '../../sim';
import type { Mix } from './recipes';

/**
 * How a power of the champion looks, put together from parts. A new ability only needs an entry in
 * `SHOWS`. Without one, the road just shows its name and reach.
 */
export interface AbilityShow {
  /** The champion's beast: roaring in all four elements, gentle and green, or a pale ghost. */
  spirit: 'spirit-strike' | 'spirit-rally' | 'spirit-unbroken' | null;
  /** The land behind the fighters changes colour for a moment, so that a rare power feels rare. */
  mood: { color: number; alpha: number; ms: number };
  /** Waves on the ground around the champion, one after another. */
  rings: readonly ElementType[];
  /**
   * What comes out of the road, from the champion to the end of the ability's reach. A herd runs
   * forward over all of it. With `return`, the pieces of the champion fly back together.
   */
  wave: 'elements' | 'leaves' | 'herd' | 'return';
  /** Everything but the mood and the returning pieces waits this long. */
  after: number;
  /** Whether everything starts with a blow: a bright star, flying pieces and dust. */
  blow: boolean;
  /** Who it reaches. A champion that reaches itself falls, and gets back up. */
  touches: 'enemies' | 'allies' | 'itself';
  /** Lights in these elements that fly from the champion into everyone it reaches. */
  lights: Mix | null;
  /** Everyone it reaches jumps, or is thrown, this high. */
  leap: { height: number; ms: number } | null;
}

/** When a champion that gets back up starts to rise, and when it stands, in milliseconds. */
export const RISE = { down: 620, up: 860 };

const SHOWS: Readonly<Partial<Record<string, AbilityShow>>> = {
  eruption: {
    spirit: null,
    mood: { color: 0x150c2a, alpha: 0.55, ms: 1300 },
    rings: ['fire', 'water', 'air'],
    wave: 'elements',
    after: 0,
    blow: true,
    touches: 'enemies',
    lights: null,
    leap: { height: 46, ms: 480 },
  },
  sacredSprings: {
    spirit: null,
    mood: { color: 0xffe08a, alpha: 0.28, ms: 1500 },
    rings: ['earth', 'air', 'earth'],
    wave: 'leaves',
    after: 0,
    blow: false,
    touches: 'allies',
    lights: [
      { element: 'earth', share: 0.6 },
      { element: 'air', share: 0.4 },
    ],
    leap: { height: 16, ms: 360 },
  },
  stampede: {
    spirit: null,
    mood: { color: 0x3a1c08, alpha: 0.5, ms: 1500 },
    rings: ['earth', 'air'],
    wave: 'herd',
    after: 0,
    blow: false,
    touches: 'enemies',
    lights: null,
    leap: { height: 30, ms: 420 },
  },
  skysWrath: {
    spirit: null,
    mood: { color: 0x101a34, alpha: 0.5, ms: 900 },
    rings: ['air', 'air'],
    wave: 'elements',
    after: 0,
    blow: true,
    touches: 'enemies',
    lights: null,
    leap: { height: 20, ms: 320 },
  },
  // Not used for now, but its power may come back.
  unbroken: {
    spirit: 'spirit-unbroken',
    mood: { color: 0x060a24, alpha: 0.62, ms: 1900 },
    rings: ['air', 'water', 'air'],
    wave: 'return',
    after: RISE.down,
    blow: true,
    touches: 'itself',
    lights: null,
    leap: null,
  },
};

export function showOf(ability: string): AbilityShow | undefined {
  return SHOWS[ability];
}
