import type { GameObjects, Scene } from 'phaser';
import {
  type DeepReadonly,
  ELEMENTS,
  type ElementType,
  frontOf,
  incomePerSecond,
  LANE_LENGTH,
  type PlayerView,
  type Rules,
} from '../sim';
import { formatClock } from './format';
import { addIcon } from './landArt';
import { PLATEAU, RESOURCES, roadPosition } from './map';
import { COLORS, PLAYER_COLORS, textStyle } from './style';

/** Below the pop-ups, which may hide it. */
const DEPTH = 0.24;
/** Above the shade of an Ascension, so that the battle can still be read there. */
const ALWAYS = 1.1;
/** In the button that pauses the match. */
const CLOCK = { x: 1228, y: 28 };
/** On the edge of the cliff, below the fight that it sums up. */
const FRONT = {
  x: roadPosition(0, 0).x,
  y: PLATEAU.edge + 4,
  width: roadPosition(0, LANE_LENGTH).x - roadPosition(0, 0).x,
  height: 7,
};
const ORDER: readonly ElementType[] = ['fire', 'water', 'earth', 'air'];

/** Your elements, the clock, and who holds which part of the road. */
export class StatusBar {
  readonly #amounts: Record<ElementType, GameObjects.Text>;
  /** What each one gains per second. */
  readonly #incomes: Record<ElementType, GameObjects.Text>;
  readonly #elements: GameObjects.Container;
  readonly #clock: GameObjects.Text;
  readonly #territories: readonly [GameObjects.Rectangle, GameObjects.Rectangle];

  constructor(scene: Scene) {
    const { x: left, y: top, width, height } = RESOURCES;
    const back = scene.add
      .rectangle(left, top, width, height, COLORS.shade, 0.8)
      .setOrigin(0)
      .setRounded(24);
    this.#elements = scene.add.container(0, 0, [back]).setDepth(DEPTH);
    /** In two rows of two. */
    const textsOf = (size: number, down: number, color?: string) => {
      const textOf = (element: ElementType) => {
        const i = ORDER.indexOf(element);
        const x = left + 54 + ((i % 2) * width) / 2;
        const y = top + 30 + (Math.floor(i / 2) * (height - 2)) / 2;
        const text = scene.add.text(x, y + down, '', textStyle(size, color)).setOrigin(0, 0.5);
        this.#elements.add(text);
        if (down < 0) this.#elements.add(addIcon(scene, element).setPosition(x - 22, y));
        return text;
      };
      return {
        fire: textOf('fire'),
        water: textOf('water'),
        earth: textOf('earth'),
        air: textOf('air'),
      };
    };
    this.#amounts = textsOf(28, -12);
    this.#incomes = textsOf(24, 14, '#b8bfcc');

    const bar = (from: number, y: number, long: number, high: number, color: number, origin = 0) =>
      scene.add.rectangle(from, y, long, high, color).setOrigin(origin, 0.5).setDepth(ALWAYS);
    bar(FRONT.x - 2, FRONT.y, FRONT.width + 4, FRONT.height + 4, COLORS.shade).setAlpha(0.8);
    const end = FRONT.x + FRONT.width;
    this.#territories = [
      bar(FRONT.x, FRONT.y, FRONT.width, FRONT.height, PLAYER_COLORS[0]),
      bar(end, FRONT.y, FRONT.width, FRONT.height, PLAYER_COLORS[1], 1),
    ];
    bar(FRONT.x + FRONT.width / 2, FRONT.y, 4, 17, 0xf3eee2, 0.5);

    this.#clock = scene.add
      .text(CLOCK.x, CLOCK.y, '', textStyle(30))
      .setOrigin(0.5)
      .setDepth(ALWAYS);
  }

  /** `isCovered` is whether a picture hides the land below the cliff. */
  update(
    { clock, own, enemy, choice }: PlayerView,
    rules: DeepReadonly<Rules>,
    isCovered: boolean,
  ): void {
    this.#elements.setVisible(choice === null && !isCovered);
    for (const element of ELEMENTS) {
      this.#amounts[element].setText(String(own.resources[element]));
      const perSecond = Number(incomePerSecond(own, element, rules).toFixed(1));
      this.#incomes[element].setText(`+${perSecond}`);
    }
    this.#clock.setText(formatClock(Math.max(0, rules.matchTicks - clock)));
    for (const [player, { units }] of ([own, enemy] as const).entries()) {
      this.#territories[player]?.setScale(frontOf(units) / LANE_LENGTH, 1);
    }
  }
}
