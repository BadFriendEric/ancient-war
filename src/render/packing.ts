/** What is left of a picture once everything empty around it is cut off. */
export interface Content {
  /** Where it was in the whole picture. */
  left: number;
  top: number;
  width: number;
  height: number;
}

/** A cut picture, and where it is in its sheet. */
export interface Place extends Content {
  x: number;
  y: number;
}

export interface Packed {
  width: number;
  height: number;
  /** In the order of the contents. */
  places: Place[];
}

/** The widest texture that every phone supports. */
export const WIDEST = 4096;
/**
 * Empty pixels that stay around each picture. The graphics card mixes neighbouring pixels, so without
 * them, edges would look harder and pictures would bleed into each other.
 */
export const ROOM = 1;

/**
 * Finds what a picture contains, from the four bytes of each of its pixels. Everything that isn't
 * completely transparent counts. With the room around it, it can reach over the edge by a pixel.
 */
export function contentOf(
  pixels: Uint8ClampedArray,
  { width, height }: { width: number; height: number },
): Content {
  const isEmpty = (x: number, y: number) => pixels[(y * width + x) * 4 + 3] === 0;
  let [left, top, right, bottom] = [width, height, -1, -1];
  for (let y = 0; y < height; y++) {
    let x = 0;
    while (x < width && isEmpty(x, y)) x += 1;
    if (x === width) continue;
    if (top > y) top = y;
    bottom = y;
    if (x < left) left = x;
    let end = width - 1;
    while (end > right && isEmpty(end, y)) end -= 1;
    if (end > right) right = end;
  }
  // Nothing at all. One empty pixel is easier to handle than none.
  if (right < 0) return { left: 0, top: 0, width: 1, height: 1 };
  return {
    left: left - ROOM,
    top: top - ROOM,
    width: right + 1 - left + 2 * ROOM,
    height: bottom + 1 - top + 2 * ROOM,
  };
}

/** Finds a place for every picture in a sheet that is as small as possible. */
export function pack(contents: readonly Content[]): Packed {
  // Rows of pictures that are about equally tall waste little.
  const order = contents
    .map((content, i) => ({ content, i }))
    .sort((a, b) => b.content.height - a.content.height || b.content.width - a.content.width);
  const area = contents.reduce((sum, { width, height }) => sum + width * height, 0);
  const least = Math.max(1, ...contents.map(({ width }) => width));
  let best: Packed | null = null;
  // Which width leaves the least empty space is hard to calculate, but quick to try.
  for (let share = 0.6; share <= 2.4; share += 0.04) {
    const widest = Math.min(WIDEST, Math.max(least, Math.ceil(Math.sqrt(area) * share)));
    const made = inRows(order, widest);
    const size = made.width * made.height;
    const fits = made.height <= WIDEST;
    const bestFits = best !== null && best.height <= WIDEST;
    const isSmaller = best === null || size < best.width * best.height;
    if (fits === bestFits ? isSmaller : fits) best = made;
  }
  return best ?? { width: 1, height: 1, places: [] };
}

function inRows(order: readonly { content: Content; i: number }[], widest: number): Packed {
  const places: Place[] = [];
  let [x, y, row, width] = [0, 0, 0, 0];
  for (const { content, i } of order) {
    if (x + content.width > widest) [x, y, row] = [0, y + row, 0];
    places[i] = { ...content, x, y };
    x += content.width;
    width = Math.max(width, x);
    row = Math.max(row, content.height);
  }
  return { width, height: y + row, places };
}
