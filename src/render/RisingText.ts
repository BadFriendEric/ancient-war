import type { GameObjects, Scene } from 'phaser';
import type { Point } from './map';
import { outlinedTextStyle } from './style';

/** Above the units and what huts do, and below the row with your powers. */
const DEPTH = 0.24;
/** Numbers that come every second are gone before the next one. Words take longer to read. */
const MS = { number: 950, word: 1_800 };
const RISES = 30;
/** Closer than this, a new text goes above the last one. */
const NEAR = { x: 90, y: 24 };
/** Never outside the screen. */
const TOP = 20;

/** Short texts that rise where something happens, and fade. */
export class RisingText {
  readonly #scene: Scene;
  #texts: { object: GameObjects.Text; from: number; age: number; ms: number }[] = [];

  constructor(scene: Scene) {
    this.#scene = scene;
  }

  show(text: string, { x, y }: Point, color: string, kind: keyof typeof MS): void {
    // Once is enough for words.
    if (kind === 'word' && this.#texts.some(({ object }) => object.text === text)) return;
    const isTaken = (top: number) =>
      this.#texts.some(
        ({ object }) => Math.abs(object.x - x) < NEAR.x && Math.abs(object.y - top) < NEAR.y,
      );
    let from = Math.max(TOP + RISES, y);
    while (isTaken(from) && from - RISES > TOP) from -= NEAR.y;
    const object = this.#scene.add
      .text(x, from, text, outlinedTextStyle(24, color))
      .setOrigin(0.5)
      .setDepth(DEPTH);
    this.#texts.push({ object, from, age: 0, ms: MS[kind] });
  }

  /** `elapsed` is play time since the last frame, in milliseconds. */
  update(elapsed: number): void {
    this.#texts = this.#texts.filter((one) => {
      one.age += elapsed;
      const share = one.age / one.ms;
      if (share >= 1) one.object.destroy();
      else one.object.setY(one.from - RISES * share).setAlpha(1 - share ** 3);
      return share < 1;
    });
  }
}
