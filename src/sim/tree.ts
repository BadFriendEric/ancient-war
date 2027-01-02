import { ELEMENTS, type ElementType } from './data/elements';
import type { Rules } from './data/rules';
import {
  BUD_IDS,
  type BudId,
  BUDS,
  FRUIT_IDS,
  type FruitId,
  type Growth,
  type Seed,
  STORM_ELEMENTS,
} from './data/tree';
import { isGiant } from './data/units';
import { hasWildCard } from './powers';
import type { DeepReadonly, Economy, Gatherer, Tree, Unit } from './state';

type ReadonlyRules = DeepReadonly<Rules>;

/** The part of a player that buds depend on. Both states and views have it. */
export type Owner = DeepReadonly<{ tree: Pick<Tree, 'grown'> }>;

type Village = Owner & DeepReadonly<Pick<Economy, 'gatherers' | 'champion'>>;

export function hasBud({ tree }: Owner, id: Growth): boolean {
  return tree.grown.includes(id);
}

/** Whom buds mean by "your units": everyone your lodges sent out. */
export function isFollower({ type, copy }: DeepReadonly<Pick<Unit, 'type' | 'copy'>>): boolean {
  return !isGiant(type) && !copy;
}

/** Whoever carries a seed to the tree now. */
export function planterOf<G extends DeepReadonly<Gatherer>>({
  gatherers,
}: {
  readonly gatherers: readonly G[];
}): G | undefined {
  return gatherers.find(({ planting }) => planting !== null);
}

export function isFruit(id: Growth): id is FruitId {
  return FRUIT_IDS.some((fruit) => fruit === id);
}

/** Open, or about to be, because a seed is on its way there. */
function isTaken(village: Village, id: Growth): boolean {
  return hasBud(village, id) || planterOf(village)?.planting?.bud === id;
}

/** The other great bud of the same bough, which closes once this one opens. `null` for small ones. */
export function rivalOf(id: BudId): BudId | null {
  const { element, size } = BUDS[id];
  if (size === 'small') return null;
  const rival = BUD_IDS.find(
    (other) => other !== id && BUDS[other].element === element && BUDS[other].size === 'great',
  );
  return rival ?? null;
}

/** Whether a bud can never open any more, because its rival did. */
export function isClosed(village: Village, id: BudId): boolean {
  const rival = rivalOf(id);
  return rival !== null && !hasBud(village, id) && isTaken(village, rival);
}

/** The small bud that must be open first. `null` for small ones. */
export function firstOf(id: BudId): BudId | null {
  const { element, twig, size } = BUDS[id];
  if (size === 'small') return null;
  const small = BUD_IDS.find((other) => {
    const bud = BUDS[other];
    return bud.element === element && bud.twig === twig && bud.size === 'small';
  });
  return small ?? null;
}

/** The buds of an element that a seed could open next. Never more than two. */
export function openBuds(village: Village, element: ElementType): BudId[] {
  return BUD_IDS.filter((id) => {
    if (BUDS[id].element !== element || isTaken(village, id) || isClosed(village, id)) return false;
    // It would do nothing without a Command.
    if (id === 'echo' && !village.champion.powers.some(({ kind }) => kind === 'order'))
      return false;
    const first = firstOf(id);
    return first === null || hasBud(village, first);
  });
}

/** Everything that this seed could open next. */
export function offeredBy(village: Village, seed: Seed): Growth[] {
  if (seed !== 'storm') return openBuds(village, seed);
  return isTaken(village, 'stormcaller') ? [] : ['stormcaller'];
}

/** Whether a bough has both small buds and a great one. Work on its element then teaches nothing. */
export function isFinished(village: Village, element: ElementType): boolean {
  const taken = BUD_IDS.filter((id) => BUDS[id].element === element && isTaken(village, id));
  const great = taken.filter((id) => BUDS[id].size === 'great').length;
  return great > 0 && taken.length - great === 2;
}

/** How many buds are open on each bough. That is all the enemy sees. */
export function budsOn({ tree }: Owner, element: ElementType): number {
  return tree.grown.filter((id) => id !== 'stormcaller' && BUDS[id].element === element).length;
}

/** Everything a gatherer has learned, in hundredths. */
export function ringOf({ experience }: DeepReadonly<Gatherer>): number {
  return ELEMENTS.reduce((sum, element) => sum + experience[element], 0);
}

/** What of a ring still counts for a seed. The rest is grey: what belongs to a finished bough. */
export function countedOf(gatherer: DeepReadonly<Gatherer>, village: Village): number {
  return ringOf(gatherer) - greyOf(gatherer, village);
}

/** The part of a ring that no longer counts, in hundredths. New work replaces it first. */
export function greyOf({ experience }: DeepReadonly<Gatherer>, village: Village): number {
  return ELEMENTS.reduce(
    (sum, element) => sum + (isFinished(village, element) ? experience[element] : 0),
    0,
  );
}

/**
 * The seed a gatherer carries, or `null`. It takes a full ring of work that counts, and has the
 * element of the largest part. Of equal parts, it is the one gathered last. With enough Fire and Air,
 * it is a storm seed, until the Stormcaller is unlocked.
 */
export function seedOf(
  gatherer: DeepReadonly<Gatherer>,
  village: Village,
  rules: ReadonlyRules,
): Seed | null {
  const { experience, lastLearned, planting } = gatherer;
  // It keeps the seed until it is planted.
  if (planting !== null) return seedFor(planting.bud);
  const full = rules.gatherers.learnedAt * 100;
  if (countedOf(gatherer, village) < full) return null;
  const isStormy = STORM_ELEMENTS.every(
    (element) =>
      !isFinished(village, element) && experience[element] * 100 >= full * rules.tree.stormPercent,
  );
  if (isStormy && offeredBy(village, 'storm').length > 0) return 'storm';
  return ELEMENTS.reduce<ElementType | null>((best, element) => {
    const part = experience[element];
    if (part === 0 || isFinished(village, element)) return best;
    if (best === null || part > experience[best]) return element;
    return part === experience[best] && element === lastLearned ? element : best;
  }, null);
}

/** The seed that opens this. */
export function seedFor(id: Growth): Seed {
  return id === 'stormcaller' ? 'storm' : BUDS[id].element;
}

/** How much everyone at work learns each time, in hundredths. */
export function learnedEachTime(
  owner: Owner & DeepReadonly<Pick<Economy, 'champion'>>,
  rules: ReadonlyRules,
): number {
  const { learnedAt, experienceInterval, sandboxRingTicks } = rules.gatherers;
  const wisdom = hasBud(owner, 'flowingWisdom') ? rules.tree.flowingWisdomPercent : 0;
  const early = hasWildCard(owner.champion, 'earlyWisdom') ? rules.wildCards.earlyWisdomPercent : 0;
  const quick =
    rules.sandbox === 1 ? Math.ceil((learnedAt * 100 * experienceInterval) / sandboxRingTicks) : 0;
  return Math.max(quick, 100 + wisdom + early);
}

/**
 * One step of learning at the site where this gatherer works. What no longer counts makes room first.
 * A ring that is full of work that counts never changes, so the seed stays the same.
 */
export function learn(
  gatherer: Gatherer,
  at: ElementType,
  village: Village,
  rules: ReadonlyRules,
): void {
  if (isFinished(village, at)) return;
  const { experience } = gatherer;
  const missing = rules.gatherers.learnedAt * 100 - countedOf(gatherer, village);
  const gain = Math.min(learnedEachTime(village, rules), missing);
  if (gain <= 0) return;
  let left = gain;
  for (const element of ELEMENTS) {
    if (!isFinished(village, element)) continue;
    const moved = Math.min(left, experience[element]);
    experience[element] -= moved;
    left -= moved;
  }
  experience[at] += gain;
  gatherer.lastLearned = at;
}

/**
 * The seed a gatherer will carry if it stays where it works, and in how many ticks at most. `null` if it
 * isn't at work or its ring is full. Without a seed if its work teaches nothing any more.
 */
export function nextSeed(
  gatherer: DeepReadonly<Gatherer>,
  village: Village,
  rules: ReadonlyRules,
): { seed: Seed | null; ticks: number } | null {
  const { at, experience } = gatherer;
  const missing = rules.gatherers.learnedAt * 100 - countedOf(gatherer, village);
  if (at === null || missing <= 0) return null;
  if (isFinished(village, at)) return { seed: null, ticks: 0 };
  const full = {
    ...gatherer,
    experience: { ...experience, [at]: experience[at] + missing },
    lastLearned: at,
  };
  const times = Math.ceil(missing / learnedEachTime(village, rules));
  return {
    seed: seedOf(full, village, rules),
    ticks: times * rules.gatherers.experienceInterval,
  };
}

/** Whether a gatherer carries a seed and the tree takes it now. */
export function canPlant(
  gatherer: DeepReadonly<Gatherer>,
  village: Village & DeepReadonly<Pick<Economy, 'tree'>>,
  rules: ReadonlyRules,
): boolean {
  const seed = seedOf(gatherer, village, rules);
  return (
    gatherer.planting === null &&
    gatherer.dancing === null &&
    planterOf(village) === undefined &&
    village.tree.ticksUntilReady === 0 &&
    seed !== null &&
    offeredBy(village, seed).length > 0
  );
}

/** How much more damage a unit does because of others nearby, in percent. */
export function frenzyOf(
  unit: DeepReadonly<Unit>,
  owner: Owner & DeepReadonly<{ units: Unit[] }>,
  rules: ReadonlyRules,
): number {
  if (!hasBud(owner, 'frenzy') || !isFollower(unit)) return 0;
  const others = owner.units.filter(
    (other) =>
      other.id !== unit.id &&
      isFollower(other) &&
      Math.abs(other.progress - unit.progress) <= rules.tricks.nearby,
  ).length;
  return Math.min(rules.tree.frenzyMostPercent, others * rules.tree.frenzyPercent);
}

/** Whether Calm Blood heals a unit now: its last attack is over, and no other one followed. */
export function isCalmBlooded(unit: DeepReadonly<Unit>, owner: Owner): boolean {
  return hasBud(owner, 'calmBlood') && isFollower(unit) && unit.ticksUntilAttack === 0;
}

/** Whether Tailwind carries a unit now. */
export function isCarried(unit: DeepReadonly<Unit>, owner: Owner): boolean {
  return hasBud(owner, 'tailwind') && isFollower(unit) && unit.attacks === 0;
}

/** How many spots a player's Commands have, and how long they rest. Echo changes both. */
export function echoed(
  owner: Owner,
  { orders, tree }: ReadonlyRules,
): { spots: number; cooldownTicks: number } {
  const { spots, cooldownTicks } = orders;
  return hasBud(owner, 'echo')
    ? {
        spots: spots + tree.echoSpots,
        cooldownTicks: Math.min(cooldownTicks, tree.echoCooldownTicks),
      }
    : { spots, cooldownTicks };
}
