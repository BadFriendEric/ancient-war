import { ELEMENTS, type ElementType } from './data/elements';
import type { Rules } from './data/rules';
import { BUD_IDS, type BudId, BUDS, type Growth } from './data/tree';
import { isGiant } from './data/units';
import { hasWildCard } from './powers';
import type { DeepReadonly, Economy, Gatherer, Unit } from './state';

type ReadonlyRules = DeepReadonly<Rules>;

/** The part of a player that buds depend on. Both states and views have it. */
export type Owner = DeepReadonly<Pick<Economy, 'tree'>>;

type Village = DeepReadonly<Pick<Economy, 'tree' | 'gatherers'>>;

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

/** The buds of an element that a seed could open next. Never more than two. */
export function openBuds(village: Village, element: ElementType): BudId[] {
  const taken = planterOf(village)?.planting?.bud;
  return BUD_IDS.filter((id) => {
    const bud = BUDS[id];
    if (bud.element !== element || id === taken || hasBud(village, id)) return false;
    return BUD_IDS.every((other) => {
      const { twig, size } = BUDS[other];
      const isBefore =
        BUDS[other].element === element &&
        twig === bud.twig &&
        size === 'small' &&
        bud.size === 'great';
      return !isBefore || hasBud(village, other);
    });
  });
}

/** How many buds are open on each bough. That is all the enemy sees. */
export function budsOn({ tree }: Owner, element: ElementType): number {
  return tree.grown.filter((id) => id !== 'stormcaller' && BUDS[id].element === element).length;
}

/** Everything a gatherer has learned, in hundredths, and as a share of a full ring. */
export function ringOf({ experience }: DeepReadonly<Gatherer>): number {
  return ELEMENTS.reduce((sum, element) => sum + experience[element], 0);
}

export function ringShare(gatherer: DeepReadonly<Gatherer>, rules: ReadonlyRules): number {
  return Math.min(1, ringOf(gatherer) / (rules.gatherers.learnedAt * 100));
}

export function isRingFull(gatherer: DeepReadonly<Gatherer>, rules: ReadonlyRules): boolean {
  return ringOf(gatherer) >= rules.gatherers.learnedAt * 100;
}

/**
 * The seed a gatherer carries, or `null`. It has the element of the largest part of a full ring. If
 * the tree has no bud left for that one, the next largest counts. Of equal parts, it is the one
 * gathered last.
 */
export function seedOf(
  gatherer: DeepReadonly<Gatherer>,
  village: Village,
  rules: ReadonlyRules,
): ElementType | null {
  const { experience, lastLearned, planting } = gatherer;
  // It keeps the seed until it is planted.
  if (planting !== null) return BUDS[planting.bud].element;
  if (!isRingFull(gatherer, rules)) return null;
  return ELEMENTS.reduce<ElementType | null>((best, element) => {
    const part = experience[element];
    if (part === 0 || openBuds(village, element).length === 0) return best;
    if (best === null || part > experience[best]) return element;
    return part === experience[best] && element === lastLearned ? element : best;
  }, null);
}

/** How much everyone at work learns each time, in hundredths. */
export function learnedEachTime(
  owner: DeepReadonly<Pick<Economy, 'tree' | 'champion'>>,
  rules: ReadonlyRules,
): number {
  const { learnedAt, experienceInterval, sandboxRingTicks } = rules.gatherers;
  const wisdom = hasBud(owner, 'flowingWisdom') ? rules.tree.flowingWisdomPercent : 0;
  const early = hasWildCard(owner.champion, 'earlyWisdom') ? rules.wildCards.earlyWisdomPercent : 0;
  const quick =
    rules.sandbox === 1 ? Math.ceil((learnedAt * 100 * experienceInterval) / sandboxRingTicks) : 0;
  return Math.max(quick, 100 + wisdom + early);
}

/** One step of learning at the site where this gatherer works. */
export function learn(
  gatherer: Gatherer,
  at: ElementType,
  village: DeepReadonly<Pick<Economy, 'tree' | 'gatherers' | 'champion'>>,
  rules: ReadonlyRules,
): void {
  const { experience } = gatherer;
  const gain = learnedEachTime(village, rules);
  const room = Math.max(0, rules.gatherers.learnedAt * 100 - ringOf(gatherer));
  if (room === 0) {
    // A full ring only changes if its seed has nowhere to go. Then the new replaces the old.
    if (seedOf(gatherer, village, rules) !== null || openBuds(village, at).length === 0) return;
    let left = gain;
    while (left > 0) {
      const from = largestOther(experience, at);
      if (from === null) break;
      const moved = Math.min(left, experience[from]);
      experience[from] -= moved;
      experience[at] += moved;
      left -= moved;
    }
  } else experience[at] += Math.min(gain, room);
  gatherer.lastLearned = at;
}

function largestOther(
  experience: DeepReadonly<Gatherer['experience']>,
  at: ElementType,
): ElementType | null {
  return ELEMENTS.reduce<ElementType | null>((best, element) => {
    if (element === at || experience[element] === 0) return best;
    return best === null || experience[element] > experience[best] ? element : best;
  }, null);
}

/** The seed a gatherer will carry if it stays where it works, and in how many ticks at most. */
export function nextSeed(
  gatherer: DeepReadonly<Gatherer>,
  village: DeepReadonly<Pick<Economy, 'tree' | 'gatherers' | 'champion'>>,
  rules: ReadonlyRules,
): { element: ElementType | null; ticks: number } | null {
  const { at, experience } = gatherer;
  const room = rules.gatherers.learnedAt * 100 - ringOf(gatherer);
  if (at === null || room <= 0) return null;
  const full = {
    ...gatherer,
    experience: { ...experience, [at]: experience[at] + room },
    lastLearned: at,
  };
  const times = Math.ceil(room / learnedEachTime(village, rules));
  return {
    element: seedOf(full, village, rules),
    ticks: times * rules.gatherers.experienceInterval,
  };
}

/** Whether a gatherer carries a seed and the tree takes it now. */
export function canPlant(
  gatherer: DeepReadonly<Gatherer>,
  village: Village,
  rules: ReadonlyRules,
): boolean {
  return (
    gatherer.planting === null &&
    planterOf(village) === undefined &&
    village.tree.ticksUntilReady === 0 &&
    seedOf(gatherer, village, rules) !== null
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
