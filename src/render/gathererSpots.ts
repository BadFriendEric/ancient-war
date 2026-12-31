import type { DeepReadonly, ElementType, Gatherer } from '../sim';

/** Where each gatherer stands, by ID. The first spot at a site is 0. */
export type Spots = Map<number, { at: ElementType; spot: number }>;

/**
 * Gives everyone at work, or on their way there, the first free spot at their site. They keep it
 * until they leave, so that you can follow the same gatherer with your eyes.
 */
export function updateSpots(spots: Spots, workers: readonly DeepReadonly<Gatherer>[]): void {
  for (const [id, { at }] of [...spots]) {
    if (!workers.some((worker) => worker.id === id && worker.at === at)) spots.delete(id);
  }
  for (const { id, at } of workers) {
    if (at === null || spots.has(id)) continue;
    const taken = [...spots.values()].filter((other) => other.at === at).map(({ spot }) => spot);
    let spot = 0;
    while (taken.includes(spot)) spot += 1;
    spots.set(id, { at, spot });
  }
}
