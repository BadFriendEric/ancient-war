import { type ElementType, LANE_LENGTH, type PlayerId } from '../sim';

/** How far something reaches along the road, both ways. */
export interface Reach {
  player: PlayerId;
  /** Distance from that player's castle. */
  at: number;
  reach: number;
  /** Null while it isn't about one element. */
  element: ElementType | null;
  /** From 0 to 1. Faint for what doesn't work at the moment. */
  strength: number;
}

export interface ReachMark {
  kind: 'edge' | 'end';
  player: PlayerId;
  /** Distance from that player's castle. */
  at: number;
  element: ElementType | null;
  strength: number;
}

/** Between two marks along the edge of the road, in lane units. */
const STEP = 1_750;

/**
 * Where the marks go. They have fixed places along the road, so those of two defences never cover
 * each other: where both reach, they take turns.
 */
export function layReaches(reaches: readonly Reach[]): ReachMark[] {
  return ([0, 1] as const).flatMap((player) => {
    const own = reaches.filter((one) => one.player === player);
    const marks: ReachMark[] = [];
    for (let i = 0; i * STEP <= LANE_LENGTH; i++) {
      const at = i * STEP;
      const here = strongest(own.filter((one) => Math.abs(one.at - at) <= one.reach));
      const turn = here[i % Math.max(1, here.length)];
      if (turn !== undefined) marks.push({ kind: 'edge', player, at, ...turn });
    }
    const ends = new Set(own.flatMap(({ at, reach }) => [at - reach, at + reach]));
    for (const at of ends) {
      // Beyond the castles there is no road.
      if (at <= 0 || at >= LANE_LENGTH) continue;
      const here = strongest(
        own.filter((one) => {
          const ends = Math.abs(one.at - at) === one.reach;
          // Where another one of the same element goes on, there is nothing to close.
          const goesOn = own.some(
            (other) => other.element === one.element && Math.abs(other.at - at) < other.reach,
          );
          return ends && !goesOn;
        }),
      );
      here.forEach((one, i) => {
        // Side by side, if several end at the same place.
        const beside = (i - (here.length - 1) / 2) * STEP * 0.8;
        marks.push({ kind: 'end', player, at: at + beside, ...one });
      });
    }
    return marks;
  });
}

/** Once for each element, as strong as the strongest of them. */
function strongest(reaches: readonly Reach[]): Pick<Reach, 'element' | 'strength'>[] {
  const byElement = new Map<ElementType | null, number>();
  for (const { element, strength } of reaches) {
    byElement.set(element, Math.max(strength, byElement.get(element) ?? 0));
  }
  return [...byElement].map(([element, strength]) => ({ element, strength }));
}
