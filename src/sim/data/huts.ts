import type { ElementType } from './elements';

/**
 * Huts are the buildings that don't send out units of their own.
 *
 * To add one: a name here, an entry in `HUTS`, its limits in `tunables.ts`, what it does in
 * `src/sim/hutRules.ts`, its texts in `src/render/hutInfo.ts` and its picture in
 * `src/render/hutArt.ts`. To drop one, delete those. The compiler points at each place.
 */
export const HUT_TYPES = ['watchfire', 'healingPool', 'warDrums', 'windMarket'] as const;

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
  healingPool: HutStats & {
    /** Healing each second, as a percentage of full health. */
    percent: number;
  };
  warDrums: HutStats & {
    /** Units that each neighbouring lodge sends out with every beat. */
    units: number;
  };
  windMarket: HutStats & {
    /** Of the element you have most of. */
    gives: number;
    /** Of the one you have least of. */
    gets: number;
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
  healingPool: {
    kind: 'defence',
    element: 'water',
    price: 100,
    interval: null,
    reach: 12_000,
    fortify: 'power',
    seen: true,
    percent: 5,
  },
  warDrums: {
    kind: 'village',
    element: 'earth',
    price: 100,
    interval: 600,
    reach: null,
    fortify: 'pace',
    seen: false,
    units: 1,
  },
  windMarket: {
    kind: 'village',
    element: 'air',
    price: 100,
    interval: 200,
    reach: null,
    fortify: 'pace',
    seen: false,
    gives: 30,
    gets: 25,
  },
};
