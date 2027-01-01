import {
  type BudId,
  BUDS,
  canPlant,
  type DeepReadonly,
  type ElementType,
  type Gatherer,
  openBuds,
  planterOf,
  type PlayerView,
  type Rules,
  seedOf,
  TICK_RATE,
} from '../sim';
import { ELEMENT_NAMES } from './names';
import type { Bud } from './treePlan';

export const BUD_NAMES: Record<BudId, string> = {
  frenzy: 'Frenzy',
  spoils: 'Spoils',
  calmBlood: 'Calm Blood',
  flowingWisdom: 'Flowing Wisdom',
  thickHides: 'Thick Hides',
  longArms: 'Long Arms',
  tailwind: 'Tailwind',
  eaglesEye: 'Eagle’s Eye',
};

/** What a bud does, in two lines of at most 24 letters. */
export function budLines(id: BudId, { tree }: DeepReadonly<Rules>): [string, string] {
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
  }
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
): BudId[] | null {
  if (countdown > 0 || !canPlant(gatherer, own, rules)) return null;
  const seed = seedOf(gatherer, own, rules);
  return seed === null ? null : openBuds(own, seed);
}

/** What the seed of a gatherer waits for, or what to do with it. At most 28 letters. */
export function seedStatus(own: PlayerView['own']): string {
  if (planterOf(own) !== undefined) return 'Another seed is on its way';
  const { ticksUntilReady } = own.tree;
  if (ticksUntilReady === 0) return 'Tap the tree to plant it';
  return `The tree is ready in ${Math.ceil(ticksUntilReady / TICK_RATE)} s`;
}

/** Such as "an Earth seed". */
export function seedName(element: ElementType): string {
  const name = ELEMENT_NAMES[element];
  return `${/^[AEIOU]/.test(name) ? 'an' : 'a'} ${name} seed`;
}
