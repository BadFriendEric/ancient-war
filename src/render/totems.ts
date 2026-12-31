import type { GameObjects, Scene } from 'phaser';
import { bake, type Frame, frameKey } from './bake';
import { drawTotem } from './drawings/evolving';
import { COMBINATIONS, type Learned, learnedKey } from './evolutions';
import type { Point } from './map';

const KEY = 'totem';
const FRAME: Frame = { width: 52, height: 122, x: 26, y: 114 };
/** The same as buildings. */
const SCALE = 0.35;
/** The same time as in the drawing, so that it repeats without a jump. */
const LOOP = { count: 16, seconds: 2 };
/** From the middle of a plot to the foot of its totem. */
const LEFT_OF_DOOR: Point = { x: -52, y: 38 };

export function createTotemArt(scene: Scene): void {
  bake(
    scene,
    KEY,
    FRAME,
    SCALE,
    COMBINATIONS.map((learned) => ({
      name: learnedKey(learned),
      count: LOOP.count,
      paint: (g, phase) => {
        drawTotem(g, learned, phase * LOOP.seconds);
      },
    })),
  );
}

/** Stands at the door of a building while an evolved gatherer helps there. */
export class Totem {
  readonly #scene: Scene;
  readonly #picture: GameObjects.Image;

  constructor(scene: Scene, { x, y }: Point) {
    this.#scene = scene;
    this.#picture = scene.add
      .image(x + LEFT_OF_DOOR.x, y + LEFT_OF_DOOR.y, KEY)
      .setOrigin(FRAME.x / FRAME.width, FRAME.y / FRAME.height)
      .setDepth(0.0005)
      .setVisible(false);
  }

  /** The elements of the helper's upgrade, or `null` without one. */
  update(learned: Learned | null): void {
    this.#picture.setVisible(learned !== null);
    if (learned === null) return;
    const phase = (this.#scene.time.now / 1000 / LOOP.seconds) % 1;
    const frame = frameKey(learnedKey(learned), Math.floor(phase * LOOP.count));
    this.#picture.setFrame(frame, false, false);
  }
}
