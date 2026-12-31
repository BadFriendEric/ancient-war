import type { Scene } from 'phaser';

/** Size of one picture, in texture pixels, and where 0,0 of the drawing is in it. */
export interface Frame {
  width: number;
  height: number;
  x: number;
  y: number;
}

/** One movement: a row of pictures. `phase` runs from 0 up to 1. */
export interface Movement {
  name: string;
  count: number;
  paint: (g: CanvasRenderingContext2D, phase: number) => void;
}

export const frameKey = (movement: string, i: number) => `${movement}${i}`;

/** Draws movements into one texture, so that showing them costs no more than any other picture. */
export function bake(
  scene: Scene,
  key: string,
  { width, height, x, y }: Frame,
  scale: number,
  movements: readonly Movement[],
): void {
  const columns = Math.max(...movements.map(({ count }) => count));
  const texture = scene.textures.createCanvas(key, columns * width, movements.length * height);
  if (texture === null) return;
  const g = texture.getContext();
  movements.forEach(({ name, count, paint }, row) => {
    for (let i = 0; i < count; i++) {
      const [left, top] = [i * width, row * height];
      g.save();
      // Nothing may spill into the next picture.
      g.beginPath();
      g.rect(left + 1, top + 1, width - 2, height - 2);
      g.clip();
      g.translate(left + x, top + y);
      g.scale(scale, scale);
      paint(g, i / count);
      g.restore();
      texture.add(frameKey(name, i), 0, left, top, width, height);
    }
  });
  texture.refresh();
}
