// What the drawings of units and lodges at each level share.

/** How many looks each unit and lodge has. */
export const LOOKS = [1, 2, 3] as const;
export type Look = (typeof LOOKS)[number];

/** The look of a level. Levels above the last one keep its look. */
export function lookOf(level: number): Look {
  return LOOKS[Math.min(LOOKS.length, Math.max(1, level)) - 1] ?? 1;
}

/** One of three values, by level. */
export function pick<T>(level: Look, one: T, two: T, three: T): T {
  return level === 1 ? one : level === 2 ? two : three;
}
