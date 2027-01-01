import { type GameObjects, Input, type Scene } from 'phaser';
import { sounds } from '../sound/SoundEngine';
import { COLORS, textStyle } from '../style';

export interface ButtonPlace {
  /** The middle. */
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface ButtonLook {
  /** Two lines at most. */
  text: string;
  size?: number;
  /**
   * The one that most people want, a choice that is made or not, a switch that is on or off, or
   * none of these.
   */
  kind?: 'main' | 'chosen' | 'other' | 'on' | 'off' | 'plain';
}

/** Fill, edge, how strong and wide that is, and the words. */
const LOOKS = {
  main: [0xa8701c, COLORS.highlight, 1, 5, '#fff8e6'],
  chosen: [COLORS.placing, COLORS.highlight, 1, 4, '#fff6e0'],
  other: [COLORS.shade, COLORS.neutral, 0.45, 2, '#c9ced8'],
  on: [COLORS.button, COLORS.neutral, 0.7, 2, '#ffffff'],
  off: [COLORS.shade, COLORS.neutral, 0.3, 2, '#9aa1ae'],
  plain: [COLORS.button, COLORS.neutral, 0.7, 2, '#ffffff'],
} as const;

/** A button that changes its look with what it does. */
export class Button {
  readonly container: GameObjects.Container;
  readonly #back: GameObjects.Rectangle;
  readonly #label: GameObjects.Text;

  constructor(scene: Scene, { x, y, width, height }: ButtonPlace, onTap: () => void) {
    this.#back = scene.add.rectangle(0, 0, width, height, COLORS.button).setRounded(18);
    this.#label = scene.add
      .text(0, 0, '', { ...textStyle(28), align: 'center' })
      .setOrigin(0.5)
      .setLineSpacing(2);
    const zone = scene.add.zone(0, 0, width, height).setInteractive({ useHandCursor: true });
    zone.on(Input.Events.GAMEOBJECT_POINTER_DOWN, () => {
      onTap();
      sounds.tap();
    });
    this.container = scene.add.container(x, y, [this.#back, this.#label, zone]);
  }

  show({ text, size = 28, kind = 'plain' }: ButtonLook): this {
    const [fill, edge, alpha, wide, color] = LOOKS[kind];
    this.#back.setFillStyle(fill, kind === 'other' || kind === 'off' ? 0.85 : 1);
    this.#back.setStrokeStyle(wide, edge, alpha);
    this.#label.setText(text).setFontSize(size).setColor(color);
    return this;
  }
}

/** What a switch for a setting looks like. */
export const switchLook = (name: string, isOn: boolean): ButtonLook => ({
  text: `${name} ${isOn ? 'on' : 'off'}`,
  kind: isOn ? 'on' : 'off',
});
