import type { GameObjects } from 'phaser';
import { type Art, type ArtSet, findArt, type Folder, pictureAt } from './artSets';
import { type Frame, frameAround, frameKey, type Movement } from './bake';
import type { Look } from './drawings/levels';

/** Pictures from files that are sharper than this on a small screen only take memory. */
const MOST_SHARPNESS = 1.5;

/** Something from picture files, ready to be put into a texture like a drawing. */
export interface FileSheet {
  key: string;
  frame: Frame;
  /** Texture pixels per pixel of the file. */
  scale: number;
  movements: () => readonly Movement[];
  /** What a picture is scaled by in the game. */
  size: number;
  stride: number;
  /** How many pictures a movement has. */
  count: (movement: string) => number;
  /** The name of the picture to show, with `phase` from 0 up to 1. */
  pictureOf: (movement: string, phase: number) => string;
}

/** Replaces drawings. Empty unless someone chose a set in testing mode. */
let current: ArtSet<HTMLImageElement> = { arts: new Map(), land: null };

/** Call before the game starts. */
export function useArtSet(set: ArtSet<HTMLImageElement>): void {
  current = set;
}

/** The background of the set, or null if the land has to be drawn. */
export const landFile = (): HTMLImageElement | null => current.land;

/** The first of these that the set has, or null if it has to be drawn. */
export function fileSheet(folders: readonly Folder[], look: Look = 1): FileSheet | null {
  const found = findArt(current, folders, look);
  return found === null ? null : sheetOf(found.id, found.art);
}

function sheetOf(
  id: string,
  { height, feet: [x, y], stride, blow, pictures }: Art<HTMLImageElement>,
): FileSheet {
  const of = (movement: string) => pictures[movement] ?? pictures['idle'] ?? [];
  // They all have the same size. Small ones are never enlarged here.
  const [{ width: right, height: down } = { width: 1, height: 1 }] = of('idle');
  const scale = Math.min(1, (height * MOST_SHARPNESS) / down);
  return {
    key: `art-${id}`,
    frame: frameAround({ left: x, up: y, right: right - x, down: down - y }, scale),
    scale,
    movements: () =>
      Object.entries(pictures).map(([name, files]) => ({
        name,
        count: files.length,
        paint: (g, phase) => {
          const file = files[Math.round(phase * files.length)];
          if (file === undefined) return;
          g.imageSmoothingQuality = 'high';
          g.drawImage(file, -x, -y);
        },
      })),
    size: height / down / scale,
    stride,
    count: (movement) => of(movement).length,
    pictureOf: (movement, phase) =>
      frameKey(movement, pictureAt(movement, phase, of(movement).length, blow)),
  };
}

/** Places a picture by where it touches the ground, also when it is flipped. */
export function standOnFeet(picture: GameObjects.Image, { x, y, width, height }: Frame): void {
  // Flipping turns the picture around its middle, so the feet move to the other side.
  picture.setOrigin((picture.flipX ? width - x : x) / width, y / height);
}
