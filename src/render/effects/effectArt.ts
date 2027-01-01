import type { Scene } from 'phaser';
import type { Recipe } from '../bake';
import { PICTURES } from '../drawings/sparks';
import { bake } from '../sheets';

export const EFFECTS = 'effects';
/** Texture pixels per game pixel, so that large bursts stay sharp. */
export const SHARPNESS = 1.5;

/** One texture for all pieces, so that hundreds of them are drawn in one go. */
export const effectSheet: Recipe = {
  key: EFFECTS,
  shots: () =>
    PICTURES.map(({ name, width, height, paint }) => {
      const [wide, tall] = [Math.ceil(width * SHARPNESS), Math.ceil(height * SHARPNESS)];
      const frame = { width: wide, height: tall, x: wide / 2, y: tall / 2 };
      return { name, frame, scale: SHARPNESS, paint, isFull: true };
    }),
};

export function createEffectArt(scene: Scene): void {
  bake(scene, effectSheet);
}
