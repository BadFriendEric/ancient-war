import { type GameObjects, Input, type Scene } from 'phaser';
import { COLORS, textStyle } from './style';

/** Left of the switch for effects, away from the battle. */
const PLACE = { x: 1092, y: 116, width: 96, height: 88 };
/** Above what blocks taps during a clash, so that you can also pause then. */
const BUTTON_DEPTH = 1.3;
/** Above everything, so that no tap reaches the match. */
const SCREEN_DEPTH = 3;
const BAR = { width: 9, height: 32, apart: 20 };

/** Stops the match, and covers it with a screen until the next tap. */
export class PauseButton {
  readonly #button: GameObjects.Container;
  readonly #screen: GameObjects.Container;

  constructor(scene: Scene, onToggle: () => void) {
    const { x, y, width, height } = PLACE;
    const bar = (side: number) =>
      scene.add.rectangle((side * BAR.apart) / 2, 0, BAR.width, BAR.height, 0xe8e3d8).setRounded(3);
    const zone = scene.add.zone(0, 0, width, height).setInteractive({ useHandCursor: true });
    zone.on(Input.Events.GAMEOBJECT_POINTER_DOWN, onToggle);
    this.#button = scene.add
      .container(x, y, [
        scene.add.rectangle(0, 0, width, height - 20, COLORS.shade, 0.6).setRounded(22),
        bar(-1),
        bar(1),
        zone,
      ])
      .setDepth(BUTTON_DEPTH);

    const shade = scene.add.rectangle(640, 360, 1280, 720, COLORS.shade, 0.55).setInteractive();
    shade.on(Input.Events.GAMEOBJECT_POINTER_DOWN, onToggle);
    this.#screen = scene.add
      .container(0, 0, [
        shade,
        scene.add.rectangle(640, 360, 460, 190, COLORS.shade, 0.96).setRounded(24),
        scene.add.text(640, 332, 'Paused', textStyle(60)).setOrigin(0.5),
        scene.add.text(640, 402, 'Tap to continue', textStyle(28)).setOrigin(0.5),
      ])
      .setDepth(SCREEN_DEPTH);
    this.update(false, false);
  }

  /** `available` is whether the match can be paused now. */
  update(available: boolean, paused: boolean): void {
    this.#button.setVisible(available);
    this.#screen.setVisible(paused);
  }
}
