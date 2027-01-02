import type { GameObjects, Scene } from 'phaser';
import { frameAround, frameKey, type MovingRecipe } from './bake';
import { drawnStyle } from './fileArt';
import { bakeLater } from './sheets';

/** Pictures from wings drawn in to wings spread. */
const COUNT = 9;
const SHARPNESS = 1.5;
const EXTENT = { left: 52, up: 76, right: 42, down: 76 };

/** The eagle that flies over the battle, in styles that have a picture of it. */
export function eagleSheet(): MovingRecipe | null {
  const paint = drawnStyle()?.paintEagle;
  if (paint === undefined) return null;
  return {
    key: 'eagle',
    frame: frameAround(EXTENT, SHARPNESS),
    scale: SHARPNESS,
    movements: () => [
      {
        name: 'flap',
        count: COUNT,
        paint: (g, phase) => {
          paint(g, ((phase * COUNT) / (COUNT - 1)) * 2 - 1);
        },
      },
    ],
  };
}

export function addEagle(scene: Scene): GameObjects.Image | null {
  const sheet = eagleSheet();
  if (sheet === null) return null;
  bakeLater(scene, sheet);
  const { x, y, width, height } = sheet.frame;
  return scene.add.image(0, 0, sheet.key, frameKey('flap', 0)).setOrigin(x / width, y / height);
}

/** `flap` goes from -1 to 1. */
export function showEagle(image: GameObjects.Image, size: number, flap: number): void {
  image
    .setFrame(frameKey('flap', Math.round(((flap + 1) / 2) * (COUNT - 1))), false, false)
    .setScale(size / SHARPNESS);
}
