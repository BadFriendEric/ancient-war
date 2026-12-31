import { ELEMENTS, type Elements, type ElementType } from './data/elements';
import type { DeepReadonly, Economy, Gatherer } from './state';

/** One gatherer for each of these numbers, already at work. */
export function createGatherers(counts: DeepReadonly<Elements>): Gatherer[] {
  const sites = ELEMENTS.flatMap((element) =>
    Array.from({ length: counts[element] }, () => element),
  );
  return sites.map((at, id) => ({ id, at, walking: null }));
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
