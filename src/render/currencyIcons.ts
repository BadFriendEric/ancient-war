import { Curves, type GameObjects, Math as PhaserMath, type Scene } from 'phaser';
import type { Currency } from './placeOptions';
import { COLORS } from './style';

/** The four-pointed star that stands for Favor. */
export function addFavorIcon(scene: Scene, radius: number): GameObjects.Shape {
  return scene.add
    .star(0, 0, 4, radius * 0.45, radius, COLORS.favor)
    .setStrokeStyle(2, COLORS.shade);
}

/** Each has its own shape, so that nobody has to rely on colour. About 26 pixels tall. */
export function addCurrencyIcon(scene: Scene, currency: Currency): GameObjects.Shape {
  switch (currency) {
    case 'fire':
      return scene.add.polygon(
        0,
        0,
        [11, 0, 15, 8, 19, 5, 22, 16, 18, 24, 11, 27, 4, 24, 0, 16, 3, 9, 7, 11],
        COLORS.fire,
      );
    case 'water':
      return scene.add.polygon(
        0,
        0,
        [10, 0, 17, 11, 20, 18, 17, 24, 10, 27, 3, 24, 0, 18, 3, 11],
        COLORS.water,
      );
    case 'earth':
      return scene.add.polygon(0, 0, [6, 0, 18, 0, 25, 10, 21, 22, 4, 22, 0, 10], COLORS.earth);
    case 'air': {
      const swirl = Array.from({ length: 22 }, (_, i) => {
        const [angle, radius] = [i * 0.5, 2 + i * 0.5];
        return new PhaserMath.Vector2(11 + Math.cos(angle) * radius, 11 + Math.sin(angle) * radius);
      });
      return scene.add.curve(0, 0, new Curves.Spline(swirl)).setStrokeStyle(4, COLORS.air);
    }
    case 'favor':
      return addFavorIcon(scene, 14);
  }
}
