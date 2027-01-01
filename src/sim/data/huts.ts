import type { ElementType } from './elements';

/**
 * Huts are the buildings that don't send out units of their own.
 *
 * To add one: a name here, an entry in `HUTS`, its limits in `tunables.ts`, what it does in
 * `src/sim/hutRules.ts`, its texts in `src/render/hutInfo.ts` and its picture in
 * `src/render/hutArt.ts`. To drop one, delete those. The compiler points at each place.
 */
export const HUT_TYPES = [
  'watchfire',
  'healingPool',
  'warDrums',
  'windMarket',
  'beastNest',
  'sleepingGiant',
  'mirrorPool',
  'skySling',
] as const;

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
  /** In the sandbox, ticks until it acts for the first time. Otherwise, it does at once. */
  sandboxTicks?: number;
}

export interface HutRules {
  watchfire: HutStats & {
    /** Damage each second, as a percentage of the target's full health. */
    percent: number;
    /** How much of that champions and beasts take, as a percentage. */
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
  beastNest: HutStats & { sandboxTicks: number };
  sleepingGiant: HutStats & {
    awakeTicks: number;
    /** Damage each second to every enemy nearby, as a percentage of its full health. */
    percent: number;
    /** How much of that champions and beasts take, as a percentage. */
    giantPercent: number;
  };
  mirrorPool: HutStats & {
    /** How far in front of the foremost enemy a copy climbs out, if they have passed the pool. */
    gap: number;
  };
  skySling: HutStats;
}

/** Ticks left at which an egg shows the next crack, which everyone can see. */
const EGG_CRACKS = [1_800, 1_200, 600, 200] as const;

/** From 0, a quiet egg, to 4, when it is about to hatch. */
export function eggStage(ticksLeft: number): number {
  return EGG_CRACKS.filter((crack) => ticksLeft <= crack).length;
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
  beastNest: {
    kind: 'village',
    element: 'fire',
    price: 100,
    interval: 2_400,
    reach: null,
    fortify: 'pace',
    seen: true,
    sandboxTicks: 200,
  },
  sleepingGiant: {
    kind: 'defence',
    element: 'earth',
    price: 100,
    // From one waking to the next: 15 seconds awake, then a minute of sleep.
    interval: 1_500,
    reach: 12_000,
    fortify: 'power',
    seen: true,
    awakeTicks: 300,
    percent: 8,
    giantPercent: 20,
  },
  mirrorPool: {
    kind: 'defence',
    element: 'water',
    price: 100,
    interval: 600,
    reach: 12_000,
    fortify: 'pace',
    seen: true,
    gap: 3_000,
  },
  skySling: {
    kind: 'village',
    element: 'air',
    price: 100,
    interval: null,
    reach: null,
    fortify: null,
    seen: false,
  },
};
