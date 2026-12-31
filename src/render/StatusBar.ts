import type { GameObjects, Scene } from 'phaser';
import { type DeepReadonly, ELEMENTS, LANE_LENGTH, type PlayerView, type Rules } from '../sim';
import { formatClock } from './format';
import type { Currency } from './placeOptions';
import { COLORS, PLAYER_COLORS, textStyle } from './style';
import { addCurrencyIcon } from './currencyIcons';
import { addUnitArt } from './unitArt';

const Y = 35;
const FRONT = { x: 562, width: 536, height: 16 };
const CHAMPION_SCALE = 0.4;

/** Your elements and Favor, the clock, and the whole battle as one straight bar. */
export class StatusBar {
  readonly #amounts: Record<Currency, GameObjects.Text>;
  readonly #clock: GameObjects.Text;
  readonly #territories: readonly [GameObjects.Rectangle, GameObjects.Rectangle];
  readonly #champions: readonly [GameObjects.Image, GameObjects.Image];

  constructor(scene: Scene) {
    // Above the shade of the ability choice, so that the battle can still be read there.
    const layer = scene.add.container(0, 0).setDepth(1.1);
    const pill = (x: number, width: number) =>
      layer.add(
        scene.add.rectangle(x, Y, width, 54, COLORS.shade, 0.8).setOrigin(0, 0.5).setRounded(27),
      );
    const add = <T extends GameObjects.GameObject>(object: T): T => {
      layer.add(object);
      return object;
    };

    pill(12, 508);
    const amount = (x: number, currency: Currency) => {
      add(addCurrencyIcon(scene, currency).setPosition(x, Y));
      return add(scene.add.text(x + 20, Y, '', textStyle(28)).setOrigin(0, 0.5));
    };
    this.#amounts = {
      fire: amount(40, 'fire'),
      water: amount(140, 'water'),
      earth: amount(240, 'earth'),
      air: amount(340, 'air'),
      favor: amount(440, 'favor'),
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
      add(addUnitArt(scene, 'champion', 0, CHAMPION_SCALE)),
      add(addUnitArt(scene, 'champion', 1, CHAMPION_SCALE)),
    ];

    pill(1148, 120);
    this.#clock = add(scene.add.text(1208, Y, '', textStyle(32)).setOrigin(0.5));
  }

  update({ clock, own, enemy }: PlayerView, rules: DeepReadonly<Rules>): void {
    for (const element of ELEMENTS) {
      this.#amounts[element].setText(String(own.resources[element]));
    }
    this.#amounts.favor.setText(String(own.favor));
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
