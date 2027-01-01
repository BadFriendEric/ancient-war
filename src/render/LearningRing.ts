import type { GameObjects, Scene } from 'phaser';
import { type Elements, ELEMENTS } from '../sim';
import type { Point } from './map';
import { COLORS } from './style';

const SIZE = { width: 52, height: 21 };
const THICK = 5;
/** In front of everything in the village, so that nobody and no site hides it. Below the seeds. */
const DEPTH = 0.0096;
/** Starts in front, because the legs hide the back. */
const FRONT = Math.PI / 2;
const STEPS = 40;

/**
 * Lies around the feet of a gatherer, and fills as it learns. Each element has its own part, always
 * in the same order.
 */
export class LearningRing {
  readonly #lines: GameObjects.Graphics;
  /** What is drawn now, because it only changes once a second. */
  #shown = '';

  constructor(scene: Scene) {
    this.#lines = scene.add.graphics({ lineJoin: 'round' }).setDepth(DEPTH);
  }

  /** `parts` has the share of a full ring for each element, or is `null` to hide the ring. */
  update({ x, y }: Point, parts: Elements | null): void {
    this.#lines.setVisible(parts !== null);
    if (parts === null) return;
    this.#lines.setPosition(x, y);
    let sum = 0;
    const ends = ELEMENTS.map((element) => Math.round((sum += parts[element]) * STEPS));
    const shown = ends.join(' ');
    if (shown === this.#shown) return;
    this.#shown = shown;
    this.#lines
      .clear()
      .lineStyle(THICK + 3, COLORS.shade, 0.75)
      .strokeEllipse(0, 0, SIZE.width, SIZE.height, STEPS);
    let from = 0;
    ELEMENTS.forEach((element, part) => {
      const to = ends[part] ?? from;
      if (to <= from) return;
      this.#lines.lineStyle(THICK, COLORS[element]).beginPath();
      for (let i = from; i <= to; i++) {
        const angle = FRONT + (i / STEPS) * 2 * Math.PI;
        const x = (Math.cos(angle) * SIZE.width) / 2;
        const y = (Math.sin(angle) * SIZE.height) / 2;
        if (i === from) this.#lines.moveTo(x, y);
        else this.#lines.lineTo(x, y);
      }
      this.#lines.strokePath();
      from = to;
    });
  }

  hide(): void {
    this.#lines.setVisible(false);
  }
}
