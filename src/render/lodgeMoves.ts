import { type Learned, learnedKey } from './evolutions';

// The movements of the great lodge that the game draws, which are different for each element.

/** How awake the beast is while someone evolves inside. The last one trembles. */
export const STAGES = [0.15, 0.6, 1] as const;

export const brewing = (learned: Learned, stage: number) => `${learnedKey(learned)}${stage}-`;
export const roaring = (learned: Learned) => `${learnedKey(learned)}-roar`;
