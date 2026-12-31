import type { GameObjects, Scene } from 'phaser';
import {
  type DeepReadonly,
  ELEMENTS,
  type ElementType,
  incomePerSecond,
  LANE_LENGTH,
  type PlayerView,
  type Rules,
} from '../sim';
import { formatClock } from './format';
import { COLORS, PLAYER_COLORS, textStyle } from './style';
import { addIcon } from './landArt';
import { addUnitArt } from './unitArt';

const Y = 35;
const FRONT = { x: 562, width: 536, height: 16 };
const CHAMPION_SCALE = 0.4;

/** Your elements, the clock, and the whole battle as one straight bar. */
export class StatusBar {
  readonly #amounts: Record<ElementType, GameObjects.Text>;
  /** What each one gains per second. */
  readonly #incomes: Record<ElementType, GameObjects.Text>;
  readonly #clock: GameObjects.Text;
  readonly #territories: readonly [GameObjects.Rectangle, GameObjects.Rectangle];
  readonly #champions: readonly [GameObjects.Image, GameObjects.Image];

  constructor(scene: Scene) {
    // Above the shade of an Ascension, so that the battle can still be read there.
    const layer = scene.add.container(0, 0).setDepth(1.1);
    const pill = (x: number, width: number, height = 54) =>
      layer.add(
        scene.add
          .rectangle(x, Y, width, height, COLORS.shade, 0.8)
          .setOrigin(0, 0.5)
          .setRounded(27),
      );
    const add = <T extends GameObjects.GameObject>(object: T): T => {
      layer.add(object);
      return object;
    };

    pill(12, 470, 62);
    const amount = (x: number, element: ElementType) => {
      add(addIcon(scene, element).setPosition(x, Y));
      return add(scene.add.text(x + 20, Y - 13, '', textStyle(28)).setOrigin(0, 0.5));
    };
    const income = (x: number) =>
      add(scene.add.text(x + 20, Y + 15, '', textStyle(24, '#b8bfcc')).setOrigin(0, 0.5));
    this.#incomes = {
      fire: income(40),
      water: income(155),
      earth: income(270),
      air: income(385),
    };
    this.#amounts = {
      fire: amount(40, 'fire'),
      water: amount(155, 'water'),
      earth: amount(270, 'earth'),
      air: amount(385, 'air'),
    };

    pill(FRONT.x - 28, FRONT.width + 56);
    const { x, width, height } = FRONT;
    add(scene.add.rectangle(x, Y, width, height, COLORS.road).setOrigin(0, 0.5));
    this.#territories = [
      add(scene.add.rectangle(x, Y, width, height, PLAYER_COLORS[0]).setOrigin(0, 0.5)),
      add(scene.add.rectangle(x + width, Y, width, height, PLAYER_COLORS[1]).setOrigin(1, 0.5)),
    ];
    add(scene.add.rectangle(x + width / 2, Y, 4, 32, 0xf3eee2));
    this.#champions = [
      add(addUnitArt(scene, 'champion', 1, 0, CHAMPION_SCALE)),
      add(addUnitArt(scene, 'champion', 1, 1, CHAMPION_SCALE)),
    ];

    pill(1148, 120);
    this.#clock = add(scene.add.text(1208, Y, '', textStyle(32)).setOrigin(0.5));
  }

  update({ clock, own, enemy }: PlayerView, rules: DeepReadonly<Rules>): void {
    for (const element of ELEMENTS) {
      this.#amounts[element].setText(String(own.resources[element]));
      const perSecond = Number(incomePerSecond(own, element, rules).toFixed(1));
      this.#incomes[element].setText(`+${perSecond}`);
    }
    this.#clock.setText(formatClock(Math.max(0, rules.matchTicks - clock)));

    for (const [player, { units }] of ([own, enemy] as const).entries()) {
      const front = Math.max(0, ...units.map(({ progress }) => progress));
      this.#territories[player]?.setScale(front / LANE_LENGTH, 1);
      const champion = units.find(({ type }) => type === 'champion');
      const share = (champion?.progress ?? 0) / LANE_LENGTH;
      this.#champions[player]
        ?.setVisible(champion !== undefined)
        .setPosition(FRONT.x + FRONT.width * (player === 0 ? share : 1 - share), Y + 24);
    }
  }
}
