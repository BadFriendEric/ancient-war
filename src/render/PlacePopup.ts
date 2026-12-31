import { type GameObjects, Input, type Scene } from 'phaser';
import { type Command, type DeepReadonly, type PlayerView, type Rules } from '../sim';
import { addCurrencyIcon, addFavorIcon } from './currencyIcons';
import { type PlaceId, placePosition, type Point } from './map';
import { type Amount, type PlaceOption, placeOptions } from './placeOptions';
import { popupPosition } from './popupPosition';
import { COLORS, outlinedTextStyle, textStyle } from './style';
import { addUnitArt } from './unitArt';

const CARD_HEIGHT = 144;
const GAP = 4;
const PADDING = 8;

/** What you can do at the selected place, right next to it. */
export class PlacePopup {
  readonly #scene: Scene;
  readonly #send: (command: Command) => void;
  readonly #close: () => void;
  #container: GameObjects.Container | null = null;
  #place: PlaceId | null = null;
  #corner: Point = { x: 0, y: 0 };
  /** The options on screen, to notice when they change. */
  #shown = '';

  constructor(scene: Scene, send: (command: Command) => void, close: () => void) {
    this.#scene = scene;
    this.#send = send;
    this.#close = close;
  }

  /** Avoids covering `units` when it opens, and then stays where it is. */
  update(
    view: PlayerView,
    rules: DeepReadonly<Rules>,
    place: PlaceId | null,
    units: readonly Point[],
  ): void {
    const options = place === null ? [] : placeOptions(place, view, rules);
    const shown = JSON.stringify([place, options]);
    if (shown === this.#shown) return;
    this.#shown = shown;
    this.#container?.destroy();
    this.#container = null;
    if (place === null) {
      this.#place = null;
      return;
    }

    const cardWidth = options.length > 2 ? 132 : 196;
    const width = options.length * (cardWidth + GAP) - GAP + 2 * PADDING;
    const height = CARD_HEIGHT + 2 * PADDING;
    if (place !== this.#place) {
      this.#corner = popupPosition(placePosition(place), { width, height }, units);
      this.#place = place;
    }
    this.#container = this.#scene.add
      .container(this.#corner.x, this.#corner.y, [
        // Interactive, so that taps between the cards do nothing.
        this.#scene.add
          .rectangle(0, 0, width, height, COLORS.shade, 0.94)
          .setOrigin(0)
          .setRounded(12)
          .setStrokeStyle(3, COLORS.highlight)
          .setInteractive(),
        ...options.map((option, index) =>
          this.#createCard(option, cardWidth, rules).setPosition(
            PADDING + index * (cardWidth + GAP),
            PADDING,
          ),
        ),
      ])
      .setDepth(0.8);
  }

  #createCard(
    option: PlaceOption,
    width: number,
    rules: DeepReadonly<Rules>,
  ): GameObjects.Container {
    const scene = this.#scene;
    const { name, lines, building, amounts, command, possible, closes } = option;
    const middle = width / 2;
    const text = (y: number, content: string, color?: string) =>
      scene.add.text(middle, y, content, textStyle(24, color)).setOrigin(0.5);

    const background = scene.add
      .rectangle(0, 0, width, CARD_HEIGHT, command === null ? COLORS.panel : COLORS.button)
      .setOrigin(0)
      .setRounded(8);
    if (command !== null && possible) {
      background
        .setInteractive({ useHandCursor: true })
        .on(Input.Events.GAMEOBJECT_POINTER_DOWN, () => {
          this.#send(command);
          if (closes) this.#close();
        });
    }

    const parts: GameObjects.GameObject[] = [background];
    if (building === null) {
      parts.push(text(24, name));
      lines.forEach((line, i) => parts.push(text(56 + i * 28, line, '#b8bfcc')));
      parts.push(
        ...(amounts.length > 2
          ? this.#amountsInPairs(amounts, width)
          : this.#amountsInRow(amounts, middle, 121)),
      );
    } else {
      parts.push(...this.#picture(building, middle, rules), text(64, name));
      if (amounts.length > 2) parts.push(...this.#amountsInPairs(amounts, width));
      else {
        amounts.forEach((amount, i) => {
          parts.push(...this.#amount(amount, middle - 22, 94 + i * 30));
        });
      }
    }
    return scene.add.container(0, 0, parts).setAlpha(possible ? 1 : 0.5);
  }

  /** The unit a building sends out, and the enemy it beats. */
  #picture(
    building: NonNullable<PlaceOption['building']>,
    middle: number,
    rules: DeepReadonly<Rules>,
  ) {
    const scene = this.#scene;
    if (building === 'shrine') return [addFavorIcon(scene, 20).setPosition(middle, 26)];
    const { strongAgainst } = rules.units[building];
    return [
      addUnitArt(scene, building, 0, 0.5).setPosition(middle - 38, 46),
      addUnitArt(scene, strongAgainst, 1, 0.5).setPosition(middle + 38, 46),
      // Last, so that a long spear does not cover it.
      scene.add.text(middle, 24, '>', outlinedTextStyle(24)).setOrigin(0.5),
    ];
  }

  /** Two by two, for recipes with more than two elements. */
  #amountsInPairs(amounts: readonly Amount[], cardWidth: number): GameObjects.GameObject[] {
    const column = cardWidth * 0.48;
    return amounts.flatMap((amount, i) =>
      this.#amount(amount, cardWidth * 0.13 + (i % 2) * column, 94 + Math.floor(i / 2) * 30),
    );
  }

  #amountsInRow(amounts: readonly Amount[], middle: number, y: number): GameObjects.GameObject[] {
    const width = 84;
    return amounts.flatMap((amount, i) =>
      this.#amount(amount, middle + (i - amounts.length / 2) * width + 22, y),
    );
  }

  #amount({ currency, text }: Amount, x: number, y: number): GameObjects.GameObject[] {
    return [
      addCurrencyIcon(this.#scene, currency).setPosition(x, y),
      this.#scene.add.text(x + 18, y, text, textStyle(24)).setOrigin(0, 0.5),
    ];
  }
}
