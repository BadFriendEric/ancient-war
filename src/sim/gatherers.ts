import { eachElement, ELEMENTS, type Elements, type ElementType } from './data/elements';
import type { Rules } from './data/rules';
import type { DeepReadonly, Economy, Gatherer, PlayerState } from './state';

type ReadonlyRules = DeepReadonly<Rules>;

/** One without any experience, already at work. */
export function createGatherer(id: number, at: ElementType): Gatherer {
  return { id, at, walking: null, experience: eachElement(() => 0), learned: [] };
}

/** One gatherer for each of these numbers, already at work. */
export function createGatherers(counts: DeepReadonly<Elements>): Gatherer[] {
  const sites = ELEMENTS.flatMap((element) =>
    Array.from({ length: counts[element] }, () => element),
  );
  return sites.map((at, id) => createGatherer(id, at));
}

/** Those at work on an element, whoever has been there longest first. */
export function workersAt<G extends DeepReadonly<Gatherer>>(
  gatherers: readonly G[],
  element: ElementType,
): G[] {
  return gatherers.filter(({ at, walking }) => at === element && walking === null);
}

/** Those on their way to an element. */
export function walkersTo<G extends DeepReadonly<Gatherer>>(
  gatherers: readonly G[],
  element: ElementType,
): G[] {
  return gatherers.filter(({ at, walking }) => at === element && walking !== null);
}

/** Gatherers start work once they have walked for the full time. */
export function walkGatherers({ gatherers }: Economy): void {
  for (const gatherer of [...gatherers]) {
    const { walking } = gatherer;
    if (walking === null) continue;
    if (walking.ticksLeft > 0) {
      walking.ticksLeft -= 1;
      continue;
    }
    gatherer.walking = null;
    moveToEnd(gatherers, gatherer);
  }
}

/** Keeps the list in the order in which gatherers left or arrived. */
export function moveToEnd(gatherers: Gatherer[], gatherer: Gatherer): void {
  gatherers.splice(gatherers.indexOf(gatherer), 1);
  gatherers.push(gatherer);
}

/** Whole experience in an element. */
export function experienceIn({ experience }: DeepReadonly<Gatherer>, element: ElementType): number {
  return Math.floor(experience[element] / 100);
}

/** What a gatherer brings in each time, as a percentage of 1. */
export function gatherPercent(gatherer: DeepReadonly<Gatherer>, rules: ReadonlyRules): number {
  const { skilledAt, skilledPercent, learnedPercent } = rules.gatherers;
  if (gatherer.learned.includes(gatherer.at)) return 100 + learnedPercent;
  return experienceIn(gatherer, gatherer.at) >= skilledAt ? 100 + skilledPercent : 100;
}

export function collectIncome(player: PlayerState, rules: ReadonlyRules): void {
  const { resources, gatherers, fractions } = player;
  for (const gatherer of gatherers) {
    if (gatherer.walking === null) fractions[gatherer.at] += gatherPercent(gatherer, rules);
  }
  for (const element of ELEMENTS) {
    resources[element] += Math.floor(fractions[element] / 100);
    fractions[element] %= 100;
  }
}

/** Everyone at work gets better at it. */
export function gainExperience({ gatherers }: Economy, rules: ReadonlyRules): void {
  const full = rules.gatherers.learnedAt * 100;
  for (const { at, walking, experience, learned } of gatherers) {
    if (walking !== null || learned.includes(at)) continue;
    experience[at] = Math.min(full, experience[at] + 100);
    if (experience[at] === full) learned.push(at);
  }
}

/** Whether a gatherer has learned enough to evolve. */
export function isReady({ learned }: DeepReadonly<Gatherer>): boolean {
  return learned.length > 0;
}

/** How far a gatherer is on its way to learning an element, from 0 to 1. */
export function learningShare(
  gatherer: DeepReadonly<Gatherer>,
  element: ElementType,
  rules: ReadonlyRules,
): number {
  if (gatherer.learned.includes(element)) return 1;
  return Math.min(1, experienceIn(gatherer, element) / rules.gatherers.learnedAt);
}
