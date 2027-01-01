import type { ElementType, UnitType } from '../sim';

/** What stands on a plot. */
export interface Built {
  type: UnitType;
  level: number;
  infusion?: ElementType | null;
}

/**
 * Whether a building just reached a higher level. `undefined` is before the first look at a match,
 * when nothing has changed yet. A new building always starts at level 1, so it never counts.
 */
export function hasLevelledUp(before: Built | null | undefined, now: Built | null): boolean {
  if (!before || now === null) return false;
  return before.type === now.type && now.level > before.level;
}
