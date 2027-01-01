import type { GameObjects, Scene } from 'phaser';
import { type Content, contentOf, pack, type Place } from './packing';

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

/** Everything that is needed to draw a sheet, whenever that happens. */
export interface Recipe {
  /** The name of its texture. */
  key: string;
  /** The size of every picture before it is cut. */
  frame: Frame;
  /** Texture pixels per unit of the drawing. */
  scale: number;
  movements: () => readonly Movement[];
}

/** The names of all pictures in a sheet, in the order in which they are drawn. */
export const picturesOf = (movements: readonly Movement[]): string[] =>
  movements.flatMap(({ name, count }) =>
    Array.from({ length: count }, (_, i) => frameKey(name, i)),
  );

export interface Painted {
  canvas: HTMLCanvasElement;
  /** In the order of `picturesOf`. */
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
function cutOut(
  { frame: { width, height, x, y }, scale }: Recipe,
  paint: Movement['paint'],
  phase: number,
): Cutout | null {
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
  // Its edge stays empty, or it would end in a hard line.
  g.beginPath();
  g.rect(1, 1, width - 2, height - 2);
  g.clip();
  g.translate(x, y);
  g.scale(scale, scale);
  paint(g, phase);
  g.restore();
  const content = contentOf(g.getImageData(0, 0, width, height).data, width, height);
  const pixels = g.getImageData(content.left, content.top, content.width, content.height);
  return { pixels, content };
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
  const [first] = recipe.movements();
  const cutout = first && cutOut(recipe, first.paint, 0);
  return cutout ? arrange([cutout]) : null;
}

/** Draws a whole sheet, one picture at a time. Null if the browser has no memory left for it. */
export function* paintSheet(recipe: Recipe): Generator<undefined, Painted | null> {
  const cutouts: Cutout[] = [];
  for (const { count, paint } of recipe.movements()) {
    for (let i = 0; i < count; i++) {
      const cutout = cutOut(recipe, paint, i / count);
      if (cutout === null) return null;
      cutouts.push(cutout);
      yield;
    }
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

/** Draws pieces of different sizes into one texture, in rows with the tallest first. */
export function bakePieces(
  scene: Scene,
  key: string,
  pieces: readonly Piece[],
  widest = 2048,
): void {
  if (scene.textures.exists(key)) return;
  let [left, top, row, width] = [0, 0, 0, 0];
  const places = pieces
    .map((piece) => ({ piece, frame: frameAround(piece.extent, piece.scale) }))
    .sort((a, b) => b.frame.height - a.frame.height)
    .map(({ piece, frame }) => {
      if (left + frame.width > widest) [left, top, row] = [0, top + row, 0];
      const place = { piece, frame, left, top };
      left += frame.width;
      width = Math.max(width, left);
      row = Math.max(row, frame.height);
      return place;
    });
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = top + row;
  const g = canvas.getContext('2d');
  if (g === null) return;
  for (const { piece, frame, left: x, top: y } of places) {
    g.save();
    g.beginPath();
    g.rect(x + 1, y + 1, frame.width - 2, frame.height - 2);
    g.clip();
    g.translate(x + frame.x, y + frame.y);
    g.scale(piece.scale, piece.scale);
    piece.paint(g);
    g.restore();
  }
  const texture = scene.textures.create(key, canvas);
  for (const { piece, frame, left: x, top: y } of places) {
    texture?.add(piece.name, 0, x, y, frame.width, frame.height);
  }
}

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
