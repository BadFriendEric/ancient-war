import type { GameObjects, Scene } from 'phaser';
import { type PlayerView, TICK_RATE } from '../sim';
import { COLORS, outlinedTextStyle } from './style';

const AT = { x: 640, y: 290 };

/** Counts down to the start of a match above the bridge, while you choose your first element. */
export class Countdown {
  readonly #plate: GameObjects.Arc;
  readonly #label: GameObjects.Text;
  readonly #number: GameObjects.Text;

  constructor(scene: Scene) {
    this.#plate = scene.add.circle(AT.x, AT.y, 66, COLORS.shade, 0.75).setDepth(1);
    this.#label = scene.add
      .text(AT.x, AT.y - 92, 'The battle begins in', outlinedTextStyle(34))
      .setOrigin(0.5)
      .setDepth(1);
    this.#number = scene.add
      .text(AT.x, AT.y, '', outlinedTextStyle(110))
      .setColor(COLORS.highlightText)
      .setOrigin(0.5)
      .setDepth(1);
  }

  update({ countdown }: PlayerView): void {
    this.#plate.setVisible(countdown > 0);
    this.#label.setVisible(countdown > 0);
    this.#number.setVisible(countdown > 0);
    if (countdown === 0) return;
    const seconds = Math.ceil(countdown / TICK_RATE);
    // Each number appears large and settles.
    const age = seconds - countdown / TICK_RATE;
    this.#number.setText(String(seconds)).setScale(1 + 0.35 * Math.max(0, 1 - age * 4));
  }
}
