/**
 * Where each plot is along the road, as distance from its owner's castle, by building slot. If you
 * move one, move its picture in `src/render/map.ts` too. A test checks that they agree.
 */
export const PLOT_PLACES: readonly number[] = [
  12_000, 26_000, 41_000, 69_000, 12_000, 26_000, 41_000, 69_000,
];

/** Slots that stand side by side, in order. Neighbours are next to each other in the same row. */
export const PLOT_ROWS: readonly (readonly number[])[] = [
  [0, 1, 2, 3],
  [4, 5, 6, 7],
];

export function neighboursOf(slot: number): number[] {
  return PLOT_ROWS.flatMap((row) => {
    const i = row.indexOf(slot);
    return i === -1 ? [] : [row[i - 1], row[i + 1]].filter((other) => other !== undefined);
  });
}
