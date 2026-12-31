import type { CombatantType } from '../sim';

const ROWS = 3;
/** More units than this are drawn as this many, with a number. */
export const MOST_SHOWN = 9;

export interface Stack {
  type: CombatantType;
  count: number;
  /** Where its front row is. Can be behind the units' real position, to avoid overlaps. */
  progress: number;
}

/** How many rows of units deep a group is. A champion needs more room. */
export function depth({ type, count }: Pick<Stack, 'type' | 'count'>): number {
  return type === 'champion' ? 2 : Math.ceil(Math.min(count, MOST_SHOWN) / ROWS);
}

/**
 * Groups units of the same type standing within `spacing` of each other, front to back. Groups
 * march behind each other, with `spacing` for every row of units.
 */
export function stackUnits(
  units: readonly { type: CombatantType; progress: number }[],
  spacing: number,
): Stack[] {
  const stacks: Stack[] = [];
  for (const { type, progress } of [...units].sort((a, b) => b.progress - a.progress)) {
    const joined = stacks.find(
      (stack) => stack.type === type && stack.progress - progress < spacing,
    );
    if (joined) joined.count += 1;
    else stacks.push({ type, count: 1, progress });
  }
  let free = Infinity;
  return stacks.map((stack) => {
    const progress = Math.min(stack.progress, free);
    free = progress - depth(stack) * spacing;
    return { ...stack, progress };
  });
}

/** Where each unit of a group stands: rows behind the front, and places from the middle. */
export function formation(count: number): { back: number; across: number }[] {
  const shown = Math.min(count, MOST_SHOWN);
  return Array.from({ length: shown }, (_, i) => {
    const back = Math.floor(i / ROWS);
    const inRow = Math.min(ROWS, shown - back * ROWS);
    return { back, across: (i % ROWS) - (inRow - 1) / 2 };
  });
}
