import type { ElementType } from './elements';

/**
 * Everything that can open on the Spirit Tree. To add a bud, give it an entry in `BUDS`, its
 * numbers in `TREE` if it has any, and one small piece of rules that asks for it with `hasBud`. Its
 * name and words for the screen are in `src/render/budInfo.ts`.
 */
export const BUD_IDS = [
  'frenzy',
  'spoils',
  'calmBlood',
  'flowingWisdom',
  'thickHides',
  'longArms',
  'tailwind',
  'eaglesEye',
  'bloodlust',
  'burningDrums',
  'returnOfTheTide',
  'highTide',
  'walkingMountain',
  'wallOfAncestors',
  'thunder',
  'echo',
] as const;

export type BudId = (typeof BUD_IDS)[number];

/** Great buds on which a fruit ripens again and again. Using it does something for a moment. */
export const FRUIT_IDS = ['burningDrums', 'highTide', 'wallOfAncestors'] as const;

export type FruitId = (typeof FRUIT_IDS)[number];

/** What a full ring becomes: one element, or Fire and Air together. */
export type Seed = ElementType | 'storm';

/** The two elements of a storm seed. */
export const STORM_ELEMENTS = ['fire', 'air'] as const satisfies readonly ElementType[];

/** What a tree can have: open buds, and what a seed of two elements unlocks. */
export type Growth = BudId | 'stormcaller';

export interface Bud {
  /** The bough it is on, and the seed it needs. */
  element: ElementType;
  /** Each bough has two twigs. */
  twig: 'army' | 'village';
  /**
   * The small one of a twig opens before the great one. Each bough opens only one of its two great
   * ones, and the other closes.
   */
  size: 'small' | 'great';
  /** Whether everyone on the road can see it work. The enemy then sees it too, once it does. */
  seen: boolean;
}

export const BUDS: Readonly<Record<BudId, Bud>> = {
  frenzy: { element: 'fire', twig: 'army', size: 'small', seen: true },
  spoils: { element: 'fire', twig: 'village', size: 'small', seen: true },
  calmBlood: { element: 'water', twig: 'army', size: 'small', seen: true },
  flowingWisdom: { element: 'water', twig: 'village', size: 'small', seen: false },
  thickHides: { element: 'earth', twig: 'army', size: 'small', seen: true },
  longArms: { element: 'earth', twig: 'village', size: 'small', seen: false },
  tailwind: { element: 'air', twig: 'army', size: 'small', seen: true },
  eaglesEye: { element: 'air', twig: 'village', size: 'small', seen: false },
  // What the other great ones do is seen without this: on the units, or while a fruit works.
  bloodlust: { element: 'fire', twig: 'army', size: 'great', seen: true },
  burningDrums: { element: 'fire', twig: 'village', size: 'great', seen: false },
  returnOfTheTide: { element: 'water', twig: 'army', size: 'great', seen: false },
  highTide: { element: 'water', twig: 'village', size: 'great', seen: false },
  walkingMountain: { element: 'earth', twig: 'army', size: 'great', seen: false },
  wallOfAncestors: { element: 'earth', twig: 'village', size: 'great', seen: false },
  thunder: { element: 'air', twig: 'army', size: 'great', seen: false },
  echo: { element: 'air', twig: 'village', size: 'great', seen: true },
};

/** "Your units" never includes champions, beasts or copies. */
export interface TreeRules {
  /** How long the tree grows after a seed before it takes the next one. */
  growTicks: number;
  /** More damage for each other unit of yours nearby, and the most that can add up to. */
  frenzyPercent: number;
  frenzyMostPercent: number;
  /** Comes in for each enemy that falls. */
  spoilsAmount: number;
  /** Your units heal this share of their health each second while they don't fight. */
  calmBloodPercent: number;
  /** Your gatherers learn faster. */
  flowingWisdomPercent: number;
  /** Your units have more health. */
  thickHidesPercent: number;
  /** Your defences reach further. */
  longArmsPercent: number;
  /** Your units run faster until their first attack. */
  tailwindPercent: number;
  /** A full ring with this share of both Fire and Air is a storm seed. At most half. */
  stormPercent: number;
  /** Each enemy that falls brings the next units of your lodges this much closer. */
  bloodlustTicks: number;
  /** One of so many units from your lodges is a giant, with this many times the health. */
  mountainEvery: number;
  mountainHealth: number;
  /** One of so many that fall rises again with this share of its health. */
  returnEvery: number;
  returnPercent: number;
  /** One of so many hits calls lightning, which strikes up to this many enemies as hard. */
  thunderEvery: number;
  thunderTargets: number;
  /** More spots for each Command, and when it is ready again. */
  echoSpots: number;
  echoCooldownTicks: number;
  /** How long a fruit ripens, and how long a ripe one waits before it is used by itself. */
  fruitTicks: number;
  fruitWaitTicks: number;
  sandboxFruitTicks: number;
  /** Fruit for a fight waits until an enemy is this close to your army. */
  fruitNear: number;
  /** Burning Drums: for how long, and how many times as fast lodges work. */
  drumsTicks: number;
  drumsPace: number;
  /** High Tide: how long none of your units can fall. */
  highTideTicks: number;
  /**
   * Wall of Ancestors: how long it stands, how far in front of your foremost unit, and how far beyond
   * it lands whoever stood there.
   */
  wallTicks: number;
  wallAhead: number;
  wallThrow: number;
  /** How much of the health they have left those who are thrown back lose. */
  wallHitPercent: number;
}

export const TREE: TreeRules = {
  growTicks: 900,
  frenzyPercent: 7,
  frenzyMostPercent: 40,
  spoilsAmount: 8,
  calmBloodPercent: 5,
  flowingWisdomPercent: 50,
  thickHidesPercent: 20,
  longArmsPercent: 50,
  tailwindPercent: 100,
  stormPercent: 40,
  bloodlustTicks: 40,
  mountainEvery: 5,
  mountainHealth: 3,
  returnEvery: 3,
  returnPercent: 50,
  thunderEvery: 10,
  thunderTargets: 3,
  echoSpots: 1,
  echoCooldownTicks: 800,
  fruitTicks: 1_200,
  fruitWaitTicks: 600,
  sandboxFruitTicks: 100,
  fruitNear: 25_000,
  drumsTicks: 200,
  drumsPace: 3,
  highTideTicks: 160,
  wallTicks: 160,
  wallAhead: 3_500,
  wallThrow: 4_000,
  wallHitPercent: 60,
};
