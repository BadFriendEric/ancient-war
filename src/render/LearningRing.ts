import type { GameObjects, Scene } from 'phaser';
import type { ElementType } from '../sim';
import type { Point } from './map';
import { COLORS } from './style';

const SIZE = { width: 52, height: 21 };
const THICK = 5;
/** Starts in front, because the legs hide the back. */
const FRONT = Math.PI / 2;
const STEPS = 32;

/** Lies around the feet of a gatherer at work, and fills as it learns the element there. */
export class LearningRing {
  readonly #lines: GameObjects.Graphics;
  /** What is drawn now, because it only changes once a second. */
  #shown = '';

  constructor(scene: Scene) {
    this.#lines = scene.add.graphics({ lineJoin: 'round' });
  }

  /** `learning` is `null` for someone who isn't at work. */
  update({ x, y }: Point, learning: { element: ElementType; share: number } | null): void {
    this.#lines.setVisible(learning !== null);
    if (learning === null) return;
    // Below everyone's feet, also those who stand further back.
    this.#lines.setPosition(x, y).setDepth((y - 40) / 100_000);
    const { element, share } = learning;
    const filled = Math.round(share * STEPS);
    const shown = `${element} ${filled}`;
    if (shown === this.#shown) return;
    this.#shown = shown;
    this.#lines
      .clear()
      .lineStyle(THICK + 3, COLORS.shade, 0.75)
      .strokeEllipse(0, 0, SIZE.width, SIZE.height, STEPS);
    if (filled === 0) return;
    this.#lines.lineStyle(THICK, COLORS[element]).beginPath();
    for (let i = 0; i <= filled; i++) {
      const angle = FRONT + (i / STEPS) * 2 * Math.PI;
      const at = { x: (Math.cos(angle) * SIZE.width) / 2, y: (Math.sin(angle) * SIZE.height) / 2 };
      if (i === 0) this.#lines.moveTo(at.x, at.y);
      else this.#lines.lineTo(at.x, at.y);
    }
    this.#lines.strokePath();
  }

  hide(): void {
    this.#lines.setVisible(false);
  }
}
