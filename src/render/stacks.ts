import type { CombatantType } from '../sim';

export interface Stack {
  type: CombatantType;
  count: number;
  /** Where to draw it. Can be slightly behind the units' real position, to avoid overlaps. */
  progress: number;
}

/**
 * Groups units of the same type standing within `spacing` of each other, front to back, and
 * keeps every stack at least `spacing` behind the one ahead of it.
 */
export function stackUnits(
  units: readonly { type: CombatantType; progress: number }[],
  spacing: number,
): Stack[] {
  const stacks: (Stack & { front: number })[] = [];
  for (const { type, progress } of [...units].sort((a, b) => b.progress - a.progress)) {
    const joined = stacks.find((stack) => stack.type === type && stack.front - progress < spacing);
    if (joined) {
      joined.count += 1;
    } else {
      const ahead = stacks.at(-1)?.progress ?? Infinity;
      stacks.push({
        type,
        count: 1,
        front: progress,
        progress: Math.min(progress, ahead - spacing),
      });
    }
  }
  return stacks.map(({ type, count, progress }) => ({ type, count, progress }));
}
