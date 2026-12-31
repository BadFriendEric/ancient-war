import type { formation, Stack } from './stacks';

/**
 * How quickly units step to a new place in their group. After three times this long, 95% of the way
 * is behind them.
 */
const STEP_MS = 70;

/** Where a unit is drawn in its group. */
export interface Place {
  /** How far behind its real position, in lane units. Negative in front of it. */
  back: number;
  /** From the middle of the road, in places. */
  across: number;
}

/** Where each unit is drawn now, by ID. */
export type Places = Map<number, Place>;

/** The share of a remaining distance to cover in this time, whatever the frame rate. */
export const shareOf = (elapsed: number): number => 1 - Math.exp(-Math.max(0, elapsed) / STEP_MS);

/**
 * Who stands where in a group. Its rows are filled front to back, but within a row everyone keeps
 * their side of the road, so that as few as possible have to move.
 */
export function assign<Unit extends { id: number }>(
  units: readonly Unit[],
  slots: ReturnType<typeof formation>,
  places: Places,
): { unit: Unit; back: number; across: number }[] {
  const taken = slots.flatMap((slot, i) => {
    const unit = units[i];
    return unit === undefined ? [] : [{ unit, slot }];
  });
  const rows = new Set(slots.map(({ back }) => back));
  return [...rows].flatMap((row) => {
    const members = taken.filter(({ slot }) => slot.back === row);
    const byPlace = members
      .map(({ unit, slot }) => ({ unit, at: places.get(unit.id)?.across ?? slot.across }))
      .sort((a, b) => a.at - b.at);
    return members.flatMap(({ slot }, i) => {
      const unit = byPlace[i]?.unit;
      return unit === undefined ? [] : [{ unit, ...slot }];
    });
  });
}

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

/** The middle of a group, for the symbol above it. */
export interface Centre extends Pick<Stack, 'type' | 'level' | 'infusion'> {
  at: number;
}

/**
 * Lets the symbol of a group glide as well. Groups have no identity, so it goes on from the closest
 * group of the same kind in the last frame, if that was within `reach`.
 */
export function glide(
  before: readonly Centre[],
  { type, level, infusion, at }: Centre,
  reach: number,
  share: number,
): number {
  let from = at;
  let closest = reach;
  for (const other of before) {
    const distance = Math.abs(other.at - at);
    const same = other.type === type && other.level === level && other.infusion === infusion;
    if (same && distance < closest) {
      closest = distance;
      from = other.at;
    }
  }
  return from + (at - from) * share;
}
