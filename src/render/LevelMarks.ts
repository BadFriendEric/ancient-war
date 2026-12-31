import { type GameObjects, Math as PhaserMath, type Scene } from 'phaser';
import type { Point } from './map';
import { COLORS } from './style';

const SPACING = 17;
/** Half the width and height of a mark. */
const SIZE = 9;

/**
 * Small gold diamonds, one for each level. Level 1 has none, so that only what has grown stands out.
 * A stand-in, until each level of a lodge and a unit has its own look.
 */
export class LevelMarks {
  readonly #graphics: GameObjects.Graphics;

  constructor(scene: Scene, depth: number) {
    this.#graphics = scene.add.graphics({ lineJoin: 'round' }).setDepth(depth);
  }

  clear(): void {
    this.#graphics.clear();
  }

  draw({ x, y }: Point, level: number): void {
    if (level < 2) return;
    this.#graphics.fillStyle(COLORS.highlight).lineStyle(4, COLORS.shade);
    for (let i = 0; i < level; i++) {
      const middle = x + (i - (level - 1) / 2) * SPACING;
      const corners = [
        new PhaserMath.Vector2(middle, y - SIZE),
        new PhaserMath.Vector2(middle + SIZE - 1, y),
        new PhaserMath.Vector2(middle, y + SIZE),
        new PhaserMath.Vector2(middle - SIZE + 1, y),
      ];
      this.#graphics.strokePoints(corners, true, true).fillPoints(corners, true);
    }
  }
}
