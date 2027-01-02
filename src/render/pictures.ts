import PICTURES from 'virtual:pictures';
import type { Place } from './packing';

// What the build painted ahead. The dev server and the tests have nothing of it, so they draw everything themselves.

/** Six numbers for each picture, in the order of `shotsOf`: x, y, left, top, width, height. */
export type Places = readonly number[];

/** All sheets of one style. */
export interface PaintedStyle {
  /** One file with everything that has to be there at once. */
  start: {
    file: string;
    /** By the key of each sheet: all its pictures, or only the first one. */
    places: Readonly<Record<string, Places>>;
  };
  /** A file for each sheet, by its key. */
  sheets: Readonly<Record<string, { file: string; places: Places }>>;
}

/** The names of all styles that the build paints. */
export type PaintedName = 'beast-cloaks-2';

/** Null if the build didn't paint this style. */
export async function loadPaintedStyle(name: PaintedName): Promise<PaintedStyle | null> {
  const load = PICTURES[name];
  return load === undefined ? null : (await load()).default;
}

/** The place of picture `i`, or null if there is none. */
export function placeAt(places: Places | undefined, i: number): Place | null {
  const [x, y, left, top, width, height] = places?.slice(i * 6, i * 6 + 6) ?? [];
  if (x === undefined || y === undefined || left === undefined || top === undefined) return null;
  return width === undefined || height === undefined ? null : { x, y, left, top, width, height };
}

export const numbersOf = (places: readonly Place[]): number[] =>
  places.flatMap(({ x, y, left, top, width, height }) => [x, y, left, top, width, height]);

const fetched = async (file: string): Promise<Blob> => {
  const answer = await fetch(`${import.meta.env.BASE_URL}${file}`);
  if (!answer.ok) throw new Error(`${file}: ${answer.status}`);
  return answer.blob();
};

/** Whether this browser can turn a picture upside down while it opens it. Older ones ignore it. */
let canFlip: Promise<boolean> | undefined;
async function testFlip(): Promise<boolean> {
  try {
    const below = new ImageData(new Uint8ClampedArray([0, 0, 0, 0, 255, 255, 255, 255]), 1, 2);
    const flipped = await createImageBitmap(below, { imageOrientation: 'flipY' });
    const g = document.createElement('canvas').getContext('2d');
    g?.drawImage(flipped, 0, 0);
    return g?.getImageData(0, 0, 1, 1).data[3] === 255;
  } catch {
    return false;
  }
}

/**
 * Loads and opens a picture without stopping the game. For WebGL it comes upside down and with its
 * colours multiplied by their alpha, because changing that later would stop the game for a moment.
 */
export async function loadPicture(
  file: string,
  isWebGL: boolean,
): Promise<ImageBitmap | HTMLImageElement> {
  const blob = await fetched(file);
  if (isWebGL && (await (canFlip ??= testFlip()))) {
    return createImageBitmap(blob, {
      imageOrientation: 'flipY',
      premultiplyAlpha: 'premultiply',
      colorSpaceConversion: 'none',
    });
  }
  const image = new Image();
  const address = URL.createObjectURL(blob);
  try {
    image.src = address;
    await image.decode();
  } finally {
    URL.revokeObjectURL(address);
  }
  return image;
}
