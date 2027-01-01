import type { GameObjects } from 'phaser';
import type { Point } from '../../map';
import { type Body, clamp, type Fall, mixed, random, type Tools } from './body';
import { cutUp, dropStone, type Stone } from './stones';

/**
 * Stone Bearer: cracks run through it. It stands still for a moment, then crumbles into a heap of
 * stones, which are the pieces of its last picture.
 */
export function crumble(
  { picture, feet, level }: Body,
  { scene, effects, calm, detailed }: Tools,
): Fall {
  const still = 230;
  const fallen = 620;
  const ms = detailed && !calm ? 1_250 : 620;
  const size = [1, 1.12, 1.35][level - 1] ?? 1;
  const box = { left: feet.x - 48 * size, width: 96 * size, height: 104 * size };
  const cracks = detailed ? scene.add.graphics().setDepth(picture.depth + 0.000005) : null;
  const lines = crackLines(feet, size);
  let stones: Stone[] = [];
  return {
    ms,
    draw: (age) => {
      const cracked = clamp(age / (still * 0.7));
      picture.setTint(mixed(0xffffff, 0x9d9a90, cracked));
      if (age < still) {
        if (cracks) drawCracks(cracks, lines, cracked);
        return;
      }
      if (calm || !detailed) {
        // Sinks into the ground instead of falling apart.
        const t = clamp((age - still) / (ms - still));
        picture.setAlpha(1 - t).setScale(picture.scaleX, picture.scaleY * (1 - 0.02 * t));
        cracks?.setAlpha(1 - t);
        return;
      }
      if (picture.visible) {
        picture.setVisible(false);
        cracks?.setVisible(false);
        stones = cutUp(scene, picture, feet, box);
        effects.cloud(feet, 'dust', 6);
        // Bare stones between the pieces, so that the heap stands out from the road.
        for (let i = 0; i < 7; i++) {
          const across = (i - 3) / 3;
          effects.pieces.add({
            picture: 'earth-shard',
            x: feet.x + across * 36 * size,
            y: feet.y + 3 - (1 - across * across) * 15 + random(-3, 3),
            life: ms - still - 200,
            delay: 200 + random(0, 130),
            ground: true,
            from: random(0.9, 1.5),
            to: 1.3,
            angle: random(0, 360),
            fadesAfter: 0.75,
          });
        }
        effects.burst(
          { x: feet.x, y: feet.y - 34 * size },
          [{ element: 'earth', share: 1 }],
          9,
          0.8,
        );
      }
      const t = (age - still) / (fallen - still);
      const fading = clamp((age - ms + 260) / 260);
      for (const stone of stones) dropStone(stone, t, fading);
    },
    end: () => {
      cracks?.destroy();
      for (const { image } of stones) image.destroy();
    },
  };
}

/** Cracks that branch out from the chest, as shares of the body's size. */
function crackLines({ x, y }: Point, size: number): Point[][] {
  const at = (points: readonly (readonly [number, number])[]) =>
    points.map(([dx, dy]) => ({ x: x + dx * size, y: y - dy * size }));
  return [
    at([
      [2, 46],
      [-6, 58],
      [1, 68],
      [-9, 82],
      [-4, 94],
    ]),
    at([
      [2, 46],
      [12, 54],
      [14, 66],
      [25, 74],
    ]),
    at([
      [2, 46],
      [-10, 40],
      [-15, 28],
      [-26, 22],
    ]),
    at([
      [2, 46],
      [8, 34],
      [3, 22],
      [11, 6],
    ]),
    at([
      [14, 66],
      [8, 78],
      [15, 90],
    ]),
  ];
}

function drawCracks(g: GameObjects.Graphics, lines: readonly Point[][], share: number): void {
  g.clear();
  for (const [width, color] of [
    [6, 0x1d1a16],
    [2.5, 0xe9ffb0],
  ] as const) {
    g.lineStyle(width, color, 1);
    for (const points of lines) {
      const shown = share * (points.length - 1);
      g.beginPath();
      points.forEach((point, i) => {
        const before = points[i - 1];
        if (before === undefined) g.moveTo(point.x, point.y);
        else if (i - 1 < shown) {
          const part = Math.min(1, shown - i + 1);
          g.lineTo(before.x + (point.x - before.x) * part, before.y + (point.y - before.y) * part);
        }
      });
      g.strokePath();
    }
  }
}
