import type { ElementType } from './elements';

/**
 * Huts are the buildings that don't send out units of their own.
 *
 * To add one: a name here, an entry in `HUTS`, its limits in `tunables.ts`, what it does in
 * `src/sim/hutRules.ts`, its texts in `src/render/hutInfo.ts` and its picture in
 * `src/render/hutArt.ts`. To drop one, delete those. The compiler points at each place.
 */
export const HUT_TYPES = ['watchfire'] as const;

export type HutType = (typeof HUT_TYPES)[number];

/** Defences reach the road beside them. Village huts help their neighbours or the whole village. */
export type HutKind = 'defence' | 'village';

export interface HutStats {
  kind: HutKind;
  element: ElementType;
  /** In its own element. */
  price: number;
  /** Ticks between one time it acts and the next, or `null` if it always works. */
  interval: number | null;
  /** How far it reaches along the road, both ways, or `null` for a village hut. */
  reach: number | null;
  /** What a helper improves: how much it does, how often it acts, or `null` for nothing. */
  fortify: 'power' | 'pace' | null;
  /** Whether the enemy sees it. */
  seen: boolean;
}

export interface HutRules {
  watchfire: HutStats & {
    /** Damage each second, as a percentage of the target's full health. */
    percent: number;
    /** How much of that a champion takes, as a percentage. */
    giantPercent: number;
  };
}

export const HUTS: HutRules = {
  watchfire: {
    kind: 'defence',
    element: 'fire',
    price: 100,
    interval: null,
    reach: 12_000,
    fortify: 'power',
    seen: true,
    percent: 5,
    giantPercent: 20,
  },
};
