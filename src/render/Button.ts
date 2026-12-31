import { type GameObjects, Input, type Scene } from 'phaser';
import { COLORS, textStyle } from './style';

/** Smallest comfortable tap target: about 48 pixels on a phone in landscape. */
const MIN_SIZE = 88;
/** Above the dusk of a Command, below pop-ups. */
const DEPTH = 0.25;

/** A rectangle with a label. Keep it at least 88 pixels in both directions. */
export class Button {
  readonly #background: GameObjects.Rectangle;
  readonly #label: GameObjects.Text;
  #enabled = true;

  constructor(
    scene: Scene,
    bounds: { x: number; y: number; width: number; height: number; labelY?: number },
    onTap: () => void,
  ) {
    const { x, y, width, height, labelY = height / 2 } = bounds;
    if (width < MIN_SIZE || height < MIN_SIZE) throw new Error('Button is too small to tap');

    this.#background = scene.add
      .rectangle(x, y, width, height, COLORS.button)
      .setOrigin(0)
      .setRounded(16)
      .setDepth(DEPTH)
      .setInteractive({ useHandCursor: true });
    this.#label = scene.add
      .text(x + width / 2, y + labelY, '', { ...textStyle(24), align: 'center' })
      .setOrigin(0.5)
      .setDepth(DEPTH);
    this.#background.on(Input.Events.GAMEOBJECT_POINTER_DOWN, () => {
      if (this.#enabled) onTap();
    });
  }

  setVisible(visible: boolean): void {
    this.#background.setVisible(visible);
    this.#label.setVisible(visible);
  }

  update(label: string, enabled: boolean, color: number, border: number): void {
    this.#enabled = enabled;
    this.#label.setText(label).setAlpha(enabled ? 1 : 0.75);
    this.#background
      .setFillStyle(color, enabled ? 1 : 0.8)
      .setStrokeStyle(5, border, enabled ? 1 : 0.45);
  }
}
