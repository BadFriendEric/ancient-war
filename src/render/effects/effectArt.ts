import type { Scene } from 'phaser';
import type { Recipe } from '../bake';
import { PICTURES, SHARPNESS } from '../drawings/sparks';
import { drawnStyle } from '../fileArt';
import { bake } from '../sheets';

export const EFFECTS = 'effects';
export { SHARPNESS };

/** One texture for all pieces, so that hundreds of them are drawn in one go. */
export const effectSheet: Recipe = {
  key: EFFECTS,
  shots: () => {
    const own = new Map(drawnStyle()?.effects?.map((picture) => [picture.name, picture]));
    const thrown = Object.values(drawnStyle()?.thrown ?? {}).flatMap(({ pictures }) => pictures);
    return [...PICTURES, ...thrown].map((usual) => {
      const { name, width, height, paint } = own.get(usual.name) ?? usual;
      const [wide, tall] = [Math.ceil(width * SHARPNESS), Math.ceil(height * SHARPNESS)];
      const frame = { width: wide, height: tall, x: wide / 2, y: tall / 2 };
      return { name, frame, scale: SHARPNESS, paint, isFull: true };
    });
  },
};

export function createEffectArt(scene: Scene): void {
  bake(scene, effectSheet);
}
