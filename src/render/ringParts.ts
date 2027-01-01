import {
  type DeepReadonly,
  ELEMENTS,
  type Elements,
  type ElementType,
  isFinished,
  type PlayerView,
  type Rules,
} from '../sim';

/** One part of a learning ring. Without an element it is grey: work on a bough that is finished. */
export interface RingPart {
  element: ElementType | null;
  /** From 0 to 1, of a full ring. */
  share: number;
}

/** The parts of a ring, always in the same order, with the grey one last. Leaves out empty ones. */
export function ringParts(
  experience: DeepReadonly<Elements>,
  own: PlayerView['own'],
  rules: DeepReadonly<Rules>,
): RingPart[] {
  const full = Math.max(1, rules.gatherers.learnedAt * 100);
  const counts = ELEMENTS.filter((element) => !isFinished(own, element));
  const all = ELEMENTS.reduce((sum, element) => sum + experience[element], 0);
  const parts: RingPart[] = counts.map((element) => ({
    element,
    share: experience[element] / full,
  }));
  const grey = all - counts.reduce((sum, element) => sum + experience[element], 0);
  return [...parts, { element: null, share: grey / full }].filter(({ share }) => share > 0);
}
