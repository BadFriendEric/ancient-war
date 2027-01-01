import type { GameObjects, Scene } from 'phaser';
import { type Content, contentOf, pack, type Place, ROOM } from './packing';

/** Size of one picture, in texture pixels, and where 0,0 of the drawing is in it. */
export interface Frame {
  width: number;
  height: number;
  x: number;
  y: number;
}

/** What begins to move first: whoever acts, then the land, and last what nobody needs early. */
export const RANKS = { figures: 0, land: 1, later: 2 } as const;

/** One movement: a series of pictures. `phase` runs from 0 up to 1. */
export interface Movement {
  name: string;
  count: number;
  paint: (g: CanvasRenderingContext2D, phase: number) => void;
}

/** How far a drawing reaches from 0,0, in its own units. */
export interface Extent {
  left: number;
  up: number;
  right: number;
  down: number;
}

/** Texture pixels that stay empty around a drawing, so that nothing is cut off. */
const MARGIN = 3;

export const frameKey = (movement: string, i: number) => `${movement}${i}`;

/** The smallest frame that a drawing fits in. */
export function frameAround({ left, up, right, down }: Extent, scale: number): Frame {
  const [x, y] = [Math.ceil(left * scale) + MARGIN, Math.ceil(up * scale) + MARGIN];
  return {
    x,
    y,
    width: x + Math.ceil(right * scale) + MARGIN,
    height: y + Math.ceil(down * scale) + MARGIN,
  };
}

/** One picture of a sheet. */
export interface Shot {
  name: string;
  /** The size of the whole picture, before it is cut. */
  frame: Frame;
  /** Texture pixels per unit of the drawing. */
  scale: number;
  paint: (g: CanvasRenderingContext2D) => void;
  /** Whether it fills its frame up to the edge. Everything else stays away from it. */
  isFull?: boolean;
}

/** Everything that is needed to draw a sheet, whenever that happens. */
export type Recipe = {
  /** The name of its texture. */
  key: string;
} & (Moving | { shots: () => readonly Shot[] });

/** A sheet whose pictures are equally large. */
interface Moving {
  frame: Frame;
  scale: number;
  movements: () => readonly Movement[];
}
export type MovingRecipe = { key: string } & Moving;

/** All pictures of a sheet, in the order in which they are drawn. */
export function shotsOf(recipe: Recipe): readonly Shot[] {
  if ('shots' in recipe) return recipe.shots();
  const { frame, scale, movements } = recipe;
  return movements().flatMap(({ name, count, paint }) =>
    Array.from({ length: count }, (_, i) => ({
      name: frameKey(name, i),
      frame,
      scale,
      paint: (g) => {
        paint(g, i / count);
      },
    })),
  );
}

export interface Painted {
  canvas: HTMLCanvasElement;
  /** In the order of `shotsOf`. */
  places: Place[];
}

/** Draws into memory, where reading pixels is cheap. Null if the browser has none left. */
function createPage(width: number, height: number): CanvasRenderingContext2D | null {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  return canvas.getContext('2d', { willReadFrequently: true });
}

/** Every picture is drawn here first. As large as the largest one so far. */
let desk: CanvasRenderingContext2D | null = null;

/** One picture without anything empty around it. */
interface Cutout {
  pixels: ImageData;
  content: Content;
}

/** Draws one picture, and cuts off everything empty around it. */
function cutOut({ frame, scale, paint, isFull = false }: Shot): Cutout | null {
  const [width, height] = [frame.width + 2 * ROOM, frame.height + 2 * ROOM];
  if (desk === null || desk.canvas.width < width || desk.canvas.height < height) {
    desk = createPage(
      Math.max(width, desk?.canvas.width ?? 0),
      Math.max(height, desk?.canvas.height ?? 0),
    );
  }
  const g = desk;
  if (g === null) return null;
  g.clearRect(0, 0, width, height);
  g.save();
  g.translate(ROOM, ROOM);
  const edge = isFull ? 0 : 1;
  g.beginPath();
  g.rect(edge, edge, frame.width - 2 * edge, frame.height - 2 * edge);
  g.clip();
  g.translate(frame.x, frame.y);
  g.scale(scale, scale);
  paint(g);
  g.restore();
  const found = contentOf(g.getImageData(ROOM, ROOM, frame.width, frame.height).data, frame);
  const pixels = g.getImageData(found.left + ROOM, found.top + ROOM, found.width, found.height);
  return { pixels, content: found };
}

function arrange(cutouts: readonly Cutout[]): Painted | null {
  const { width, height, places } = pack(cutouts.map(({ content }) => content));
  const g = createPage(width, height);
  if (g === null) return null;
  cutouts.forEach(({ pixels }, i) => {
    const place = places[i];
    if (place) g.putImageData(pixels, place.x, place.y);
  });
  return { canvas: g.canvas, places };
}

/** Only the first picture of a sheet. */
export function paintStill(recipe: Recipe): Painted | null {
  const [first] = shotsOf(recipe);
  const cutout = first && cutOut(first);
  return cutout ? arrange([cutout]) : null;
}

/** Draws a whole sheet, one picture at a time. Null if the browser has no memory left for it. */
export function* paintSheet(recipe: Recipe): Generator<undefined, Painted | null> {
  const cutouts: Cutout[] = [];
  for (const shot of shotsOf(recipe)) {
    const cutout = cutOut(shot);
    if (cutout === null) return null;
    cutouts.push(cutout);
    yield;
  }
  return arrange(cutouts);
}

/** One drawing of a sheet where every drawing has its own size. */
export interface Piece {
  name: string;
  extent: Extent;
  /** Texture pixels per unit of the drawing. */
  scale: number;
  paint: (g: CanvasRenderingContext2D) => void;
}

/** A sheet of pieces. */
export const piecesIn = (key: string, pieces: readonly Piece[]): Recipe => ({
  key,
  shots: () => pieces.map((piece) => ({ ...piece, frame: frameAround(piece.extent, piece.scale) })),
});

/** Shows a piece so that 0,0 of its drawing is where the image is, in the units of the drawing. */
export function addPiece(
  scene: Scene,
  key: string,
  { name, extent, scale }: Piece,
): GameObjects.Image {
  const { x, y, width, height } = frameAround(extent, scale);
  return scene.make
    .image({ key, frame: name }, false)
    .setOrigin(x / width, y / height)
    .setScale(1 / scale);
}
