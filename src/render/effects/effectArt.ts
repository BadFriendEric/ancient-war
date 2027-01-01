import type { Scene } from 'phaser';
import { type Picture, PICTURES } from '../drawings/sparks';
import { drawnStyle } from '../fileArt';

export const EFFECTS = 'effects';
/** Texture pixels per game pixel, so that large bursts stay sharp. */
export const SHARPNESS = 1.5;
/** Wide enough that the height stays below 4096, the most that phones support. */
const WIDTH = 2048;
/** Keeps neighbouring pictures from bleeding into each other. */
const GAP = 2;

/** Draws all pieces into one texture, so that hundreds of them are drawn in one go. */
export function createEffectArt(scene: Scene): void {
  const own = new Map(drawnStyle()?.effects?.map((picture) => [picture.name, picture]));
  const { places, height } = arrange(PICTURES.map((usual) => own.get(usual.name) ?? usual));
  const texture = scene.textures.createCanvas(EFFECTS, WIDTH, height);
  if (texture === null) return;
  const g = texture.getContext();
  for (const { picture, left, top, width, tall } of places) {
    g.save();
    g.beginPath();
    g.rect(left, top, width, tall);
    g.clip();
    g.translate(left + width / 2, top + tall / 2);
    g.scale(SHARPNESS, SHARPNESS);
    picture.paint(g);
    g.restore();
    texture.add(picture.name, 0, left, top, width, tall);
  }
  texture.refresh();
}

/** Puts pictures in rows, tallest first. */
export function arrange(pictures: readonly Picture[]) {
  let [left, top, row] = [0, 0, 0];
  const places = [...pictures]
    .sort((a, b) => b.height - a.height)
    .map((picture) => {
      const width = Math.ceil(picture.width * SHARPNESS);
      const tall = Math.ceil(picture.height * SHARPNESS);
      if (left + width > WIDTH) {
        [left, top, row] = [0, top + row + GAP, 0];
      }
      const place = { picture, left, top, width, tall };
      left += width + GAP;
      row = Math.max(row, tall);
      return place;
    });
  return { places, height: top + row };
}
