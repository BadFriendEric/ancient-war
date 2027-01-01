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
] as const;

export type BudId = (typeof BUD_IDS)[number];

/** What a tree can have: open buds, and what a seed of two elements unlocks. */
export type Growth = BudId | 'stormcaller';

export interface Bud {
  /** The bough it is on, and the seed it needs. */
  element: ElementType;
  /** Each bough has two twigs. */
  twig: 'army' | 'village';
  /** The small one of a twig opens before the great one. */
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
}

export const TREE: TreeRules = {
  growTicks: 900,
  frenzyPercent: 4,
  frenzyMostPercent: 40,
  spoilsAmount: 4,
  calmBloodPercent: 5,
  flowingWisdomPercent: 50,
  thickHidesPercent: 20,
  longArmsPercent: 50,
  tailwindPercent: 100,
};
