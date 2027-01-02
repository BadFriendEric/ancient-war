/**
 * Where each plot is along the road, as distance from its owner's castle, by building slot. If you
 * move one, move its picture in `src/render/map.ts` too. A test checks that they agree.
 */
export const PLOT_PLACES: readonly number[] = [
  12_000, 22_000, 32_000, 42_000, 79_000, 2_000, 59_000, 69_000,
];

/** Slots that stand side by side, from your castle to the enemy's. Neighbours are next to each other in the same row. */
export const PLOT_ROWS: readonly (readonly number[])[] = [[5, 0, 1, 2, 3, 6, 7, 4]];

export function neighboursOf(slot: number): number[] {
  return PLOT_ROWS.flatMap((row) => {
    const i = row.indexOf(slot);
    return i === -1 ? [] : [row[i - 1], row[i + 1]].filter((other) => other !== undefined);
  });
}
