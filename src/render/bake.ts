import type { GameObjects, Scene } from 'phaser';

/** Size of one picture, in texture pixels, and where 0,0 of the drawing is in it. */
export interface Frame {
  width: number;
  height: number;
  x: number;
  y: number;
}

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

/** The widest texture that every phone supports. */
const WIDEST = 4096;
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

/** Draws movements into one texture, so that showing them costs no more than any other picture. */
export function bake(
  scene: Scene,
  key: string,
  frame: Frame,
  scale: number,
  movements: readonly Movement[],
): void {
  const steps = baking(scene, key, frame, scale, movements);
  while (steps.next().done !== true);
}

/** The same, one picture at a time. The texture only exists once all of them are drawn. */
function* baking(
  scene: Scene,
  key: string,
  { width, height, x, y }: Frame,
  scale: number,
  movements: readonly Movement[],
): Generator<undefined, void> {
  const { textures } = scene;
  if (textures.exists(key)) return;
  const pictures = movements.flatMap(({ name, count, paint }) =>
    Array.from({ length: count }, (_, i) => ({ name: frameKey(name, i), paint, phase: i / count })),
  );
  const columns = Math.min(pictures.length, Math.floor(WIDEST / width));
  const canvas = document.createElement('canvas');
  canvas.width = columns * width;
  canvas.height = Math.ceil(pictures.length / columns) * height;
  // Drawn by the processor, so that each picture is really done when its turn is over.
  const g = canvas.getContext('2d', { willReadFrequently: true });
  if (g === null) return;
  const place = (i: number) => [(i % columns) * width, Math.floor(i / columns) * height] as const;
  for (const [i, { paint, phase }] of pictures.entries()) {
    const [left, top] = place(i);
    g.save();
    // Nothing may spill into the next picture.
    g.beginPath();
    g.rect(left + 1, top + 1, width - 2, height - 2);
    g.clip();
    g.translate(left + x, top + y);
    g.scale(scale, scale);
    paint(g, phase);
    g.restore();
    yield;
  }
  // Not a CanvasTexture, which would keep a second copy of every pixel.
  const texture = textures.create(key, canvas);
  if (texture === null) return;
  for (const [i, { name }] of pictures.entries()) texture.add(name, 0, ...place(i), width, height);
}

interface Job {
  steps: Generator<undefined, void>;
  onDone: () => void;
}

/** Textures stay for the whole session, so this does too. A new match goes on where it was. */
const requested = new Set<string>();
const jobs: Job[] = [];

/** Draws a texture during the next frames. Asking for it again does nothing. */
export function bakeLater(
  scene: Scene,
  key: string,
  frame: Frame,
  scale: number,
  movements: () => readonly Movement[],
  onDone: () => void = () => undefined,
): void {
  if (requested.has(key)) return;
  requested.add(key);
  if (scene.textures.exists(key)) return;
  jobs.push({ steps: baking(scene, key, frame, scale, movements()), onDone });
}

/** Call every frame. Draws at least one waiting picture, and stops after about this long. */
export function bakeWaiting(ms: number): void {
  const until = performance.now() + ms;
  do {
    const [job] = jobs;
    if (job === undefined) return;
    if (job.steps.next().done === true) {
      jobs.shift();
      job.onDone();
      // Handing over a texture takes a while too, so that is enough for this frame.
      return;
    }
  } while (performance.now() < until);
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
