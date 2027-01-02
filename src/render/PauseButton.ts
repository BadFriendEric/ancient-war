import { type GameObjects, Input, type Scene } from 'phaser';
import { isCalm, setCalm } from './effects/calm';
import { changeSettings, settings } from './settings';
import { Button, switchLook } from './start/button';
import { COLORS, textStyle } from './style';

/** In the corner, behind the clock. */
const PLACE = { x: 1228, y: 46, width: 96, height: 88 };
/** Above what blocks taps during a clash, so that you can also pause then. */
const BUTTON_DEPTH = 1.09;
/** Above everything, so that no tap reaches the match. */
const SCREEN_DEPTH = 3;
const BAR = { width: 7, height: 24, apart: 17, down: 17 };

/** Stops the match, and covers it with a screen until the next tap. */
export class PauseButton {
  readonly #button: GameObjects.Container;
  readonly #screen: GameObjects.Container;

  constructor(scene: Scene, onToggle: () => void, onLeave: () => void) {
    const { x, y, width, height } = PLACE;
    const bar = (side: number) =>
      scene.add
        .rectangle((side * BAR.apart) / 2, BAR.down, BAR.width, BAR.height, 0xe8e3d8)
        .setRounded(3);
    const zone = scene.add.zone(0, 0, width, height).setInteractive({ useHandCursor: true });
    zone.on(Input.Events.GAMEOBJECT_POINTER_DOWN, onToggle);
    this.#button = scene.add
      .container(x, y, [
        scene.add.rectangle(0, 0, width, height - 4, COLORS.shade, 0.6).setRounded(22),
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
        scene.add.rectangle(640, 360, 560, 420, COLORS.shade, 0.96).setRounded(24),
        scene.add.text(640, 214, 'Paused', textStyle(60)).setOrigin(0.5),
        scene.add.text(640, 278, 'Tap to continue', textStyle(28)).setOrigin(0.5),
        ...createOptions(scene, onLeave),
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

/** What you may want to change in the middle of a match. */
function createOptions(scene: Scene, onLeave: () => void): GameObjects.Container[] {
  const place = (x: number, y: number, width: number) => ({ x, y, width, height: 88 });
  const sound = new Button(scene, place(472, 362, 156), () => {
    changeSettings({ sound: !settings().sound });
    show();
  });
  const drums = new Button(scene, place(640, 362, 156), () => {
    changeSettings({ drums: !settings().drums });
    show();
  });
  const effects = new Button(scene, place(808, 362, 156), () => {
    setCalm(!isCalm());
    show();
  });
  const leave = new Button(scene, place(640, 464, 492), onLeave).show({ text: 'Back to start' });
  const show = () => {
    const now = settings();
    sound.show(switchLook('Sound', now.sound));
    drums.show(switchLook('Drums', now.sound && now.drums));
    effects.show({ text: isCalm() ? 'Effects\ncalm' : 'Effects\nfull' });
  };
  show();
  return [sound.container, drums.container, effects.container, leave.container];
}
