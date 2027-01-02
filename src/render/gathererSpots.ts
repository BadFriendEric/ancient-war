import type { DeepReadonly, ElementType, Gatherer } from '../sim';
import { type Point, TREE } from './map';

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

/** Longer ways than this lead past another site. */
const PAST = 200;
/** Sites further from the tree than this stand at the sides of the village. */
const ASIDE = 200;

/**
 * How far down the middle of a way through the village bends, in pixels, so that nobody walks
 * through a site or the tree. Long ways from a site beside the tree lead behind both, and all others
 * in front.
 */
export function wayBend(from: Point, to: Point): number {
  const isFromTheSide = [from, to].some(({ x }) => Math.abs(x - TREE.x) > ASIDE);
  return isFromTheSide && Math.abs(from.x - to.x) > PAST ? -48 : 34;
}
