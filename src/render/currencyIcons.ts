import type { GameObjects, Scene } from 'phaser';
import type { Currency } from './placeOptions';
import { COLORS } from './style';

/** The four-pointed star that stands for Favor. */
export function addFavorIcon(scene: Scene, radius: number): GameObjects.Shape {
  return scene.add
    .star(0, 0, 4, radius * 0.45, radius, COLORS.favor)
    .setStrokeStyle(2, COLORS.shade);
}

export function addCurrencyIcon(scene: Scene, currency: Currency): GameObjects.Shape {
  switch (currency) {
    case 'food':
      return scene.add.circle(0, 0, 11, COLORS.food);
    case 'iron':
      return scene.add.rectangle(0, 0, 20, 20, COLORS.iron);
    case 'favor':
      return addFavorIcon(scene, 14);
  }
}
