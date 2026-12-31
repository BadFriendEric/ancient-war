import type { GameObjects } from 'phaser';
import type { ElementType } from '../sim';
import { COLORS } from './style';

type Graphics = GameObjects.Graphics;

/** Simple stand-ins for the gathering sites, about 100 wide, drawn around 0,0. */
export const DRAW_SITE: Record<ElementType, (g: Graphics) => void> = {
  // Vents with embers.
  fire: (g) => {
    ground(g, 0x3a2620);
    for (const [x, y, size] of [
      [-28, 8, 0.8],
      [24, 12, 0.9],
      [0, -2, 1.2],
    ] as const) {
      g.fillStyle(0x57392c).fillTriangle(
        x - 24 * size,
        y + 14,
        x,
        y - 22 * size,
        x + 24 * size,
        y + 14,
      );
      g.fillStyle(COLORS.fire).fillTriangle(
        x - 9 * size,
        y - 10 * size,
        x,
        y - 40 * size,
        x + 9 * size,
        y - 10 * size,
      );
      g.fillStyle(0xffd98a).fillTriangle(
        x - 4 * size,
        y - 10 * size,
        x,
        y - 24 * size,
        x + 4 * size,
        y - 10 * size,
      );
    }
  },
  // A spring.
  water: (g) => {
    ground(g, 0x5d6a4a);
    g.fillStyle(0x2f6f9e).fillEllipse(0, 4, 92, 38);
    g.fillStyle(COLORS.water).fillEllipse(0, 2, 72, 26);
    g.lineStyle(3, 0xd6f2ff, 0.8).strokeEllipse(-6, 0, 36, 11).strokeEllipse(-6, 0, 16, 5);
  },
  // Standing stones.
  earth: (g) => {
    ground(g, 0x4d4a35);
    for (const [x, height] of [
      [-32, 36],
      [-4, 54],
      [26, 42],
    ] as const) {
      g.fillStyle(0x7d7a68).fillRoundedRect(x - 11, 16 - height, 23, height, 8);
      g.lineStyle(2, COLORS.shade).strokeRoundedRect(x - 11, 16 - height, 23, height, 8);
      g.lineStyle(4, COLORS.earth).lineBetween(x - 4, 28 - height, x + 5, 38 - height);
    }
  },
  // Poles with cloth in the wind.
  air: (g) => {
    ground(g, 0x6f7a5e);
    for (const [x, y] of [
      [-34, 10],
      [6, 16],
    ] as const) {
      g.fillStyle(0x6b4d30).fillRect(x - 3, y - 56, 5, 58);
      g.fillStyle(COLORS.air).fillTriangle(x + 2, y - 55, x + 42, y - 44, x + 2, y - 32);
      g.lineStyle(2, COLORS.shade).strokeTriangle(x + 2, y - 55, x + 42, y - 44, x + 2, y - 32);
    }
  },
};

function ground(g: Graphics, color: number): void {
  g.fillStyle(color, 0.75).fillEllipse(0, 12, 108, 48);
}
