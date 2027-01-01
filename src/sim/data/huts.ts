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
  'thunderhead',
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
  /** Opens together with this Ascension, counted from 1. 0 is open from the start. */
  chapter: number;
  /** Ticks between one time it acts and the next, or `null` if it always works. */
  interval: number | null;
  /** How far it reaches along the road, both ways, or `null` for a village hut. */
  reach: number | null;
  /** It can act as soon as it is built, without waiting for its first interval. */
  startsReady?: true;
  /** Whether it only helps the plots beside it. The screen then marks them. */
  neighbours?: true;
  /** What a helper improves: how much it does, how often it acts, or `null` for nothing. */
  fortify: 'power' | 'pace' | null;
  /** Whether the enemy sees it. */
  seen: boolean;
  /** Its interval in the sandbox. Without one, it only acts at once the first time. */
  sandboxTicks?: number;
}

export interface HutRules {
  watchfire: HutStats & {
    /** Damage each second, as a percentage of the target's full health. */
    percent: number;
    /** How much of that champions and beasts take, as a percentage. */
    giantPercent: number;
    /** With Water, it also heals this share of full health each second. */
    healPercent: number;
    /** With Earth, enemies it burns walk slower by this percentage. */
    slowPercent: number;
    /** With Air, how often a gust throws enemies nearby back, and how far. */
    gustInterval: number;
    gustPush: number;
  };
  healingPool: HutStats & {
    /** Healing each second, as a percentage of full health. */
    percent: number;
  };
  warDrums: HutStats & {
    /** Units that each neighbouring lodge sends out with every beat. */
    units: number;
  };
  /** `interval` is how long a cloud grows until it breaks loose by itself. */
  thunderhead: HutStats & {
    sandboxTicks: number;
    /** How far it has grown, in percent, when its owner can release it. */
    readyPercent: number;
    /** How long the storm takes from your castle to the enemy's. */
    crossTicks: number;
    /** Damage of its lightning, as a percentage of full health. It strikes every enemy once. */
    percent: number;
    /** How much of that champions and beasts take, as a percentage. */
    giantPercent: number;
    /** With Fire, each enemy it strikes gets this many embers. */
    embers: number;
    /** With Water, it heals each of your units that it passes by this share of full health. */
    healPercent: number;
    /** With Earth, whoever it strikes walks slower by this percentage, for so long. */
    slowPercent: number;
    slowTicks: number;
  };
  /** `interval` is how long an egg grows until it hatches by itself, as the largest beast. */
  beastNest: HutStats & {
    sandboxTicks: number;
    /** How far an egg has grown, in percent, when it can hatch as the first and second size. */
    grownPercents: readonly [number, number];
    /** For each size, compared with the champion at that moment, in percent. */
    healthPercents: readonly [number, number, number];
    attackPercents: readonly [number, number, number];
    /** From how far away it bites. Each bite hits everyone within this distance. */
    biteReach: number;
    /** How far its roar throws all enemies back when it hatches. */
    roarPush: number;
    /** The largest one breathes fire this often, this far ahead. */
    breathInterval: number;
    breathReach: number;
    /** Damage of its fire, as a percentage of full health. */
    breathPercent: number;
    /** How much of that champions and beasts take, as a percentage. */
    giantPercent: number;
  };
  sleepingGiant: HutStats & {
    /** It wakes by itself for this many enemies nearby, or for a champion or beast. */
    wakesFor: number;
    /** Its first blow lands this long after it wakes, and the others this far apart. */
    firstBlowTicks: number;
    blowInterval: number;
    blows: number;
    /** Damage of each blow to every enemy nearby, as a percentage of its full health. */
    percent: number;
    /** How far each blow throws them back. */
    push: number;
    /** How much of that champions and beasts take, as a percentage. */
    giantPercent: number;
    /** With Fire, each enemy hit by a blow gets this many embers. */
    embers: number;
    /** With Water, each blow heals your units nearby by this share of full health. */
    healPercent: number;
    /** With Air, how far a blow throws enemies back, compared with others, in percent. */
    airPushPercent: number;
  };
  mirrorPool: HutStats & {
    /** How far in front of the foremost enemy a copy climbs out, if they have passed the pool. */
    gap: number;
  };
  skySling: HutStats & {
    /** How long someone it throws is in the air. */
    flightTicks: number;
    /** Whoever lands strikes every enemy this close, both ways. */
    landReach: number;
    /** Damage of that, as a percentage of the unit's own. */
    landPercent: number;
    /** How long they have the gift of an infused sling after that. */
    lentTicks: number;
  };
}

/** A beast hatches in one of three sizes, from 1 up. */
export const LARGEST_BEAST = 3;

/**
 * What everyone can see of an egg: two cracks on the way to its first size, then 3 for a Beast and 4
 * for a Great Beast, and 5 when it is about to hatch by itself.
 */
export function eggStage(
  ticksLeft: number,
  interval: number,
  [first, second]: readonly [number, number],
): number {
  const grown = interval === 0 ? 100 : (100 * (interval - ticksLeft)) / interval;
  return [first / 2, (first * 4) / 5, first, second, 95].filter((percent) => grown >= percent)
    .length;
}

/** How large a beast would hatch from an egg at this stage. 0 if none would yet. */
export function beastSize(stage: number): number {
  return Math.max(0, Math.min(stage, 4) - 2);
}

/** The stages of a Thunderhead: 0 to 2 while it grows, and then these. */
export const CLOUD = { ready: 3, crossing: 4 } as const;

/** What everyone can see of a cloud over its village. */
export function cloudStage(ticksLeft: number, interval: number, readyPercent: number): number {
  const grown = interval === 0 ? 100 : (100 * (interval - ticksLeft)) / interval;
  return Math.min(CLOUD.ready, Math.floor((CLOUD.ready * grown) / readyPercent));
}

/** How long a Sleeping Giant stays awake. After its last blow, it needs as long as before its first. */
export function giantAwakeTicks({
  firstBlowTicks,
  blowInterval,
  blows,
}: Pick<HutRules['sleepingGiant'], 'firstBlowTicks' | 'blowInterval' | 'blows'>): number {
  return 2 * firstBlowTicks + (blows - 1) * blowInterval;
}

export const HUTS: HutRules = {
  watchfire: {
    kind: 'defence',
    element: 'fire',
    price: 100,
    chapter: 0,
    interval: null,
    reach: 12_000,
    fortify: 'power',
    seen: true,
    percent: 5,
    giantPercent: 20,
    healPercent: 1,
    slowPercent: 40,
    gustInterval: 100,
    gustPush: 3_000,
  },
  healingPool: {
    kind: 'defence',
    element: 'water',
    price: 100,
    chapter: 0,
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
    chapter: 0,
    interval: 1_200,
    reach: null,
    neighbours: true,
    fortify: 'pace',
    seen: false,
    units: 1,
  },
  thunderhead: {
    kind: 'village',
    element: 'air',
    price: 100,
    chapter: 2,
    interval: 2_400,
    reach: null,
    fortify: 'pace',
    seen: true,
    sandboxTicks: 400,
    readyPercent: 75,
    crossTicks: 80,
    percent: 40,
    giantPercent: 20,
    embers: 3,
    healPercent: 20,
    slowPercent: 50,
    slowTicks: 120,
  },
  beastNest: {
    kind: 'village',
    element: 'fire',
    price: 100,
    chapter: 0,
    interval: 4_800,
    reach: null,
    fortify: 'pace',
    seen: true,
    sandboxTicks: 600,
    grownPercents: [50, 75],
    healthPercents: [200, 300, 400],
    attackPercents: [100, 150, 200],
    biteReach: 8_000,
    roarPush: 5_000,
    breathInterval: 120,
    breathReach: 10_000,
    breathPercent: 30,
    giantPercent: 20,
  },
  sleepingGiant: {
    kind: 'defence',
    element: 'earth',
    price: 100,
    chapter: 2,
    // From one waking to the next: 9 seconds awake, then a minute of sleep.
    interval: 1_380,
    startsReady: true,
    reach: 12_000,
    fortify: 'power',
    seen: true,
    wakesFor: 3,
    firstBlowTicks: 30,
    blowInterval: 60,
    blows: 3,
    percent: 35,
    push: 3_000,
    giantPercent: 20,
    embers: 3,
    healPercent: 10,
    airPushPercent: 200,
  },
  mirrorPool: {
    kind: 'defence',
    element: 'water',
    price: 100,
    chapter: 2,
    interval: 1_200,
    reach: 12_000,
    fortify: 'pace',
    seen: true,
    gap: 3_000,
  },
  skySling: {
    kind: 'village',
    element: 'air',
    price: 100,
    chapter: 2,
    interval: null,
    reach: null,
    fortify: null,
    seen: false,
    flightTicks: 17,
    landReach: 8_000,
    landPercent: 300,
    lentTicks: 200,
  },
};
