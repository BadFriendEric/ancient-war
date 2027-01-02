/**
 * How quickly units step to a new place on the road. After three times this long, 95% of the way
 * is behind them.
 */
const STEP_MS = 70;

/** Where a unit is drawn. */
export interface Place {
  /** How far behind its real position, in lane units. Negative in front of it. */
  back: number;
  /** From the middle of the road, in pixels. */
  across: number;
}

/** Where each unit is drawn now, by ID. */
export type Places = Map<number, Place>;

/** The share of a remaining distance to cover in this time, whatever the frame rate. */
export const shareOf = (elapsed: number): number => 1 - Math.exp(-Math.max(0, elapsed) / STEP_MS);

/** Moves a unit towards its place, and returns where it is now. Newcomers are there at once. */
export function stepTo(places: Places, id: number, to: Place, share: number): Place {
  const from = places.get(id) ?? to;
  const now = {
    back: from.back + (to.back - from.back) * share,
    across: from.across + (to.across - from.across) * share,
  };
  places.set(id, now);
  return now;
}

/** A sign above a group, in pixels. */
export interface Floating {
  kind: string;
  x: number;
  y: number;
}

/**
 * Lets the sign of a group glide as well. Groups have no identity, so it goes on from the closest
 * sign of the same kind in the last frame, if that was within `reach`.
 */
export function glide<Sign extends Floating>(
  before: readonly Floating[],
  sign: Sign,
  reach: number,
  share: number,
): Sign {
  let from: Point = sign;
  let closest = reach;
  for (const other of before) {
    const distance = Math.abs(other.x - sign.x);
    if (other.kind === sign.kind && distance < closest) {
      closest = distance;
      from = other;
    }
  }
  return {
    ...sign,
    x: from.x + (sign.x - from.x) * share,
    y: from.y + (sign.y - from.y) * share,
  };
}

interface Point {
  x: number;
  y: number;
}
