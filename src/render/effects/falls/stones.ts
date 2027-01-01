import type { GameObjects, Scene } from 'phaser';
import type { Point } from '../../map';
import { clamp, random } from './body';

export interface Stone {
  image: GameObjects.Image;
  from: Point;
  to: Point;
  turn: number;
  /** When it breaks loose, as a share of the fall. */
  waits: number;
}

/** Cuts a picture into uneven pieces that stay where they are. */
export function cutUp(
  scene: Scene,
  picture: GameObjects.Image | GameObjects.Sprite,
  feet: Point,
  box: { left: number; width: number; height: number },
  /** How many pieces there are, and how high they pile up in the middle. */
  { columns, rows, heap: high } = { columns: 4, rows: 5, heap: 20 },
): Stone[] {
  const { frame, scaleX, scaleY } = picture;
  const [wide, tall] = [Math.abs(scaleX), Math.abs(scaleY)];
  // Where the whole picture starts on screen.
  const turned = scaleX < 0;
  const before = turned ? frame.realWidth - picture.displayOriginX : picture.displayOriginX;
  const left = picture.x - before * wide;
  // Whoever is flipped and has turned around looks the usual way again.
  const mirrored = picture.flipX !== turned;
  const top = picture.y - picture.displayOriginY * tall;
  const edge = (i: number, of: number, seed: number) =>
    i === 0 || i === of ? i / of : (i + (((seed * 37) % 10) / 10 - 0.45) * 0.6) / of;
  const stones: Stone[] = [];
  for (let row = 0; row < rows; row++) {
    for (let column = 0; column < columns; column++) {
      const x0 = box.left + edge(column, columns, column * 3 + row) * box.width;
      const x1 = box.left + edge(column + 1, columns, (column + 1) * 3 + row) * box.width;
      const y0 = feet.y + 8 - box.height * (1 - edge(row, rows, row * 7));
      const y1 = feet.y + 8 - box.height * (1 - edge(row + 1, rows, (row + 1) * 7));
      // A mirrored picture shows the other end of its frame here.
      const crop = {
        x: mirrored ? frame.realWidth - (x1 - left) / wide : (x0 - left) / wide,
        y: (y0 - top) / tall,
        width: (x1 - x0) / wide,
        height: (y1 - y0) / tall,
      };
      const middle = { x: (x0 + x1) / 2, y: (y0 + y1) / 2 };
      const image = scene.add
        .image(middle.x, middle.y, frame.texture.key, frame.name)
        .setCrop(crop.x, crop.y, crop.width, crop.height)
        .setOrigin(
          (crop.x + crop.width / 2) / frame.realWidth,
          (crop.y + crop.height / 2) / frame.realHeight,
        )
        .setScale(mirrored ? -wide : wide, tall)
        .setTint(picture.tintTopLeft)
        .setDepth(picture.depth + row * 0.000001);
      const across = (middle.x - feet.x) / (box.width / 2);
      // A heap is highest in its middle, and what was on top of the body ends up on top of it.
      const heap = (1 - across * across) * high * (1 - row / rows);
      stones.push({
        image,
        from: middle,
        to: {
          x: feet.x + across * box.width * 0.55 + random(-9, 9),
          y: feet.y + 2 - heap + random(-3, 5),
        },
        turn: random(-140, 140),
        waits: (row / rows) * 0.08 + random(0, 0.22) + (1 - row / rows) * 0.18,
      });
    }
  }
  return stones;
}

export function dropStone(
  { image, from, to, turn, waits }: Stone,
  t: number,
  fading: number,
): void {
  const fall = clamp((t - waits) / (1 - waits - 0.15));
  // Hits the ground hard, and jumps once.
  const jump = Math.sin(clamp((t - 0.85) / 0.35) * Math.PI) * 4;
  image
    .setPosition(from.x + (to.x - from.x) * fall, from.y + (to.y - from.y) * fall * fall - jump)
    .setAngle(turn * fall)
    .setAlpha(1 - fading);
}
