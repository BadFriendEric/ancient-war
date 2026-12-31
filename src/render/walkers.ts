import { ELEMENTS, type ElementType, type PlayerView } from '../sim';

/** Gatherers on their way. The rules only remember where each one is going. */
export interface Walker {
  /** Null if nobody saw it leave. */
  from: ElementType | null;
  to: ElementType;
  ticksLeft: number;
}

export interface Whereabouts {
  gatherers: Record<ElementType, number>;
  walkers: Walker[];
}

/** Works out where walking gatherers came from, by comparing with the last time. */
export function followWalkers(
  { gatherers, walking }: Pick<PlayerView['own'], 'gatherers' | 'walking'>,
  before: Whereabouts | null,
): Whereabouts {
  const known = before?.walkers ?? [];
  // Those who left first arrive first, so the ones who arrived are at the start of the list.
  let arrived = 0;
  while (
    arrived < known.length &&
    !known.slice(arrived).every((walker, i) => {
      const now = walking[i];
      return now !== undefined && now.to === walker.to && now.ticksLeft <= walker.ticksLeft;
    })
  ) {
    arrived += 1;
  }
  const still = known.slice(arrived);

  const left = ELEMENTS.flatMap((element) => {
    if (before === null) return [];
    const joined = known.slice(0, arrived).filter(({ to }) => to === element).length;
    const missing = before.gatherers[element] + joined - gatherers[element];
    return Array.from({ length: Math.max(0, missing) }, () => element);
  });
  const walkers = walking.map(({ to, ticksLeft }, i): Walker => {
    const walker = still[i];
    if (walker !== undefined) return { ...walker, ticksLeft };
    const at = left.findIndex((element) => element !== to);
    return { from: at < 0 ? null : (left.splice(at, 1)[0] ?? null), to, ticksLeft };
  });
  return { gatherers: { ...gatherers }, walkers };
}
