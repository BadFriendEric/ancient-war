import {
  type BudId,
  BUDS,
  canPlant,
  type DeepReadonly,
  type ElementType,
  type Gatherer,
  type Growth,
  isClosed,
  offeredBy,
  planterOf,
  type PlayerView,
  rivalOf,
  type Rules,
  type Seed,
  seedOf,
  TICK_RATE,
} from '../sim';
import { ELEMENT_NAMES } from './names';
import type { Bud } from './treePlan';

/** All buds, and what the storm seed brings. */
export const BUD_NAMES: Record<Growth, string> = {
  frenzy: 'Frenzy',
  spoils: 'Spoils',
  calmBlood: 'Calm Blood',
  flowingWisdom: 'Flowing Wisdom',
  thickHides: 'Thick Hides',
  longArms: 'Long Arms',
  tailwind: 'Tailwind',
  eaglesEye: 'Eagle’s Eye',
  bloodlust: 'Bloodlust',
  burningDrums: 'Burning Drums',
  returnOfTheTide: 'Return of the Tide',
  highTide: 'High Tide',
  walkingMountain: 'Walking Mountain',
  wallOfAncestors: 'Wall of Ancestors',
  thunder: 'Thunder',
  echo: 'Echo',
  stormcaller: 'Stormcaller',
};

/** What a bud does, in two lines of at most 24 letters. */
export function budLines(id: Growth, { tree }: DeepReadonly<Rules>): [string, string] {
  const seconds = (ticks: number) => `${Number((ticks / TICK_RATE).toFixed(1))} s`;
  switch (id) {
    case 'frenzy':
      return ['Stronger in a crowd:', `up to +${tree.frenzyMostPercent}% damage`];
    case 'spoils':
      return [
        'Each fallen enemy',
        `brings you ${tree.spoilsAmount} ${ELEMENT_NAMES[BUDS[id].element]}`,
      ];
    case 'calmBlood':
      return [`Units heal ${tree.calmBloodPercent}% a second`, 'while they don’t fight'];
    case 'flowingWisdom':
      return ['Your gatherers learn', `${tree.flowingWisdomPercent}% faster`];
    case 'thickHides':
      return ['Your units have', `${tree.thickHidesPercent}% more health`];
    case 'longArms':
      return ['Your defences reach', `${tree.longArmsPercent}% further`];
    case 'tailwind':
      return [`Units run ${tree.tailwindPercent}% faster`, 'until they fight'];
    case 'eaglesEye':
      return ['You see all buildings', 'of the enemy'];
    case 'bloodlust':
      return ['Each fallen enemy', `hurries lodges by ${seconds(tree.bloodlustTicks)}`];
    case 'burningDrums':
      return [
        'Fruit: your lodges work',
        `${tree.drumsPace}x as fast for ${seconds(tree.drumsTicks)}`,
      ];
    case 'returnOfTheTide':
      return [
        `Every ${ordinal(tree.returnEvery)} fallen unit`,
        `rises with ${tree.returnPercent}% health`,
      ];
    case 'highTide':
      return ['Fruit: none of yours', `can fall for ${seconds(tree.highTideTicks)}`];
    case 'walkingMountain':
      return [
        `Every ${ordinal(tree.mountainEvery)} unit is a`,
        `giant: ${tree.mountainHealth}x the health`,
      ];
    case 'wallOfAncestors':
      return ['Fruit: a wall hits, and', `stops enemies for ${seconds(tree.wallTicks)}`];
    case 'thunder':
      return [
        `Each ${ordinal(tree.thunderEvery)} hit: lightning`,
        `strikes ${tree.thunderTargets} more enemies`,
      ];
    case 'echo':
      return [
        `Commands: ${tree.echoSpots} more spot`,
        `and rest only ${seconds(tree.echoCooldownTicks)}`,
      ];
    case 'stormcaller':
      return ['You can build the', 'Stormcaller now'];
  }
}

function ordinal(count: number): string {
  const ending = count % 100 > 10 && count % 100 < 14 ? 'th' : ['th', 'st', 'nd', 'rd'][count % 10];
  return `${count}${ending ?? 'th'}`;
}

/** What you give up with a great bud, as long as you still could have it. */
export function closesWhat(id: BudId, own: PlayerView['own']): string | null {
  const rival = rivalOf(id);
  return rival === null || isClosed(own, id) ? null : `closes ${BUD_NAMES[rival]}`;
}

/** Where a bud is on the tree that you see. */
export function budOnTree(id: BudId): Bud {
  const { element, twig, size } = BUDS[id];
  return { element, twig, great: size === 'great' };
}

/** What a gatherer could plant now, or `null`. */
export function plantable(
  gatherer: DeepReadonly<Gatherer>,
  { own, countdown }: PlayerView,
  rules: DeepReadonly<Rules>,
): Growth[] | null {
  if (countdown > 0 || !canPlant(gatherer, own, rules)) return null;
  const seed = seedOf(gatherer, own, rules);
  return seed === null ? null : offeredBy(own, seed);
}

/** What the seed of a gatherer waits for, or what to do with it. At most 28 letters. */
export function seedStatus(own: PlayerView['own']): string {
  if (planterOf(own) !== undefined) return 'Another seed is on its way';
  const { ticksUntilReady } = own.tree;
  if (ticksUntilReady === 0) return 'Tap the tree to plant it';
  return `The tree is ready in ${Math.ceil(ticksUntilReady / TICK_RATE)} s`;
}

/** The element whose colours and place a seed has on the way to the tree. */
export const colorsOf = (id: Growth): ElementType =>
  id === 'stormcaller' ? 'air' : BUDS[id].element;

export const SEED_NAMES: Record<Seed, string> = { ...ELEMENT_NAMES, storm: 'Storm' };

/** Such as "an Earth seed". */
export function seedName(seed: Seed): string {
  const name = SEED_NAMES[seed];
  return `${/^[AEIOU]/.test(name) ? 'an' : 'a'} ${name} seed`;
}
