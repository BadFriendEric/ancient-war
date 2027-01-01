import type { CombatantType, ElementType } from '../sim';

const ROWS = 3;
/** More units than this are drawn as this many, with a number. */
export const MOST_SHOWN = 15;

interface Placed {
  type: CombatantType;
  level: number;
  infusion: ElementType | null;
  progress: number;
  /** A giant of the Walking Mountain. */
  mountain?: boolean;
}

export interface Stack<Unit extends Placed = Placed> {
  type: CombatantType;
  level: number;
  infusion: ElementType | null;
  count: number;
  /** Front to back, with giants first, so that none of them is hidden in a large group. */
  units: Unit[];
  /** Where its front row is. Can be behind the units' real position, to avoid overlaps. */
  progress: number;
}

/**
 * Hounds are long, so those in a row don't stand side by side, but run in a loose pack: how far
 * behind the front each one is, in rows, and its place from the middle.
 */
const PACK = [
  { back: 0, across: 0.9 },
  { back: 1.1, across: -1.1 },
  { back: 2, across: 0.3 },
] as const;
const PACK_DEPTH = 2.6;

/** How many rows of units deep a group is. Giants and packs need more room. */
export function depth({ type, count }: Pick<Stack, 'type' | 'count'>): number {
  if (type === 'beast') return 3;
  if (type === 'champion') return 2;
  const rows = Math.ceil(Math.min(count, MOST_SHOWN) / ROWS);
  return type === 'ashHound' ? rows * (count === 1 ? 1 : PACK_DEPTH) : rows;
}

/**
 * Groups units of the same type, level and infusion standing within `spacing` of each other, front
 * to back. Groups march behind each other, with `spacing` for every row of units.
 */
export function stackUnits<Unit extends Placed>(
  units: readonly Unit[],
  spacing: number,
): Stack<Unit>[] {
  const stacks: Stack<Unit>[] = [];
  for (const unit of [...units].sort((a, b) => b.progress - a.progress)) {
    const { type, level, infusion, progress } = unit;
    const joined = stacks.find(
      (stack) =>
        stack.type === type &&
        stack.level === level &&
        stack.infusion === infusion &&
        stack.progress - progress < spacing,
    );
    if (joined) {
      joined.count += 1;
      joined.units.push(unit);
    } else {
      stacks.push({ type, level, infusion, count: 1, units: [unit], progress });
    }
  }
  let free = Infinity;
  return stacks.map((stack) => {
    const progress = Math.min(stack.progress, free);
    free = progress - depth(stack) * spacing;
    const giantsFirst = [...stack.units].sort(
      (a, b) => Number(b.mountain === true) - Number(a.mountain === true),
    );
    return { ...stack, units: giantsFirst, progress };
  });
}

/** Where each unit of a group stands: rows behind the front, and places from the middle. */
export function formation(
  count: number,
  type: CombatantType = 'melee',
): { back: number; across: number }[] {
  const shown = Math.min(count, MOST_SHOWN);
  return Array.from({ length: shown }, (_, i) => {
    const back = Math.floor(i / ROWS);
    const inPack = type === 'ashHound' && count > 1 ? PACK[i % ROWS] : undefined;
    if (inPack) return { ...inPack, back: back * PACK_DEPTH + inPack.back };
    const inRow = Math.min(ROWS, shown - back * ROWS);
    return { back, across: (i % ROWS) - (inRow - 1) / 2 };
  });
}
