import { type GameObjects, Input, type Scene } from 'phaser';
import { type Command, type DeepReadonly, type PlayerView, type Rules } from '../sim';
import { addIcon } from './landArt';
import { type PlaceId, placePosition, type Point } from './map';
import {
  type Amount,
  openGatherer,
  type PlaceOption,
  placeOptions,
  popupTitle,
} from './placeOptions';
import { popupPosition } from './popupPosition';
import { COLORS, outlinedTextStyle, textStyle } from './style';
import { addUnitArt } from './unitArt';

const CARD_HEIGHT = 144;
/** Two rows of these fit between the road and the gathering sites. */
const SMALL_CARD_HEIGHT = 88;
const PER_ROW = 5;
/** One column for each element. */
const PER_ROW_IN_LODGE = 4;
const TITLE_HEIGHT = 32;
const GAP = 4;
const PADDING = 8;

/** What you can do at the selected place, right next to it. */
export class PlacePopup {
  readonly #scene: Scene;
  readonly #send: (command: Command) => void;
  readonly #close: () => void;
  #container: GameObjects.Container | null = null;
  #place: PlaceId | null = null;
  /** The gatherer whose options are open, instead of those of the place. */
  #gatherer: number | null = null;
  #size = { width: 0, height: 0 };
  #corner: Point = { x: 0, y: 0 };
  /** The options on screen, to notice when they change. */
  #shown = '';

  constructor(scene: Scene, send: (command: Command) => void, close: () => void) {
    this.#scene = scene;
    this.#send = send;
    this.#close = close;
  }

  /** Avoids covering `units` when it opens or changes size, and then stays where it is. */
  update(
    view: PlayerView,
    rules: DeepReadonly<Rules>,
    place: PlaceId | null,
    units: readonly Point[],
  ): void {
    if (place !== this.#place) this.#gatherer = null;
    const open = place === null ? undefined : openGatherer(place, view, this.#gatherer);
    if (open === undefined) this.#gatherer = null;
    const options = place === null ? [] : placeOptions(place, view, rules, this.#gatherer);
    const title = place === null ? null : popupTitle(place, view, this.#gatherer);
    const shown = JSON.stringify([place, title, options]);
    if (shown === this.#shown) return;
    this.#shown = shown;
    this.#container?.destroy();
    this.#container = null;
    if (place === null) {
      this.#place = null;
      return;
    }

    const small = options.every((option) => option.small);
    const cardWidth = small || options.length > 2 ? 132 : 196;
    const cardHeight = small ? SMALL_CARD_HEIGHT : CARD_HEIGHT;
    const perRow = place === 'lodge' && open === undefined ? PER_ROW_IN_LODGE : PER_ROW;
    const columns = Math.min(perRow, options.length);
    const rows = Math.ceil(options.length / perRow);
    const top = PADDING + (title === null ? 0 : TITLE_HEIGHT);
    const width = columns * (cardWidth + GAP) - GAP + 2 * PADDING;
    const height = top + rows * (cardHeight + GAP) - GAP + PADDING;
    if (place !== this.#place || width !== this.#size.width || height !== this.#size.height) {
      this.#corner = popupPosition(placePosition(place), { width, height }, units);
      this.#size = { width, height };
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
        ...(title === null
          ? []
          : [
              this.#scene.add
                .text(width / 2, top - TITLE_HEIGHT / 2, title, textStyle(24, COLORS.highlightText))
                .setOrigin(0.5),
            ]),
        ...options.map((option, index) =>
          this.#createCard(option, cardWidth, cardHeight, rules).setPosition(
            PADDING + (index % perRow) * (cardWidth + GAP),
            top + Math.floor(index / perRow) * (cardHeight + GAP),
          ),
        ),
      ])
      .setDepth(0.8);
  }

  #createCard(
    option: PlaceOption,
    width: number,
    height: number,
    rules: DeepReadonly<Rules>,
  ): GameObjects.Container {
    const scene = this.#scene;
    const { name, lines, building, amounts, command, possible, closes, opens } = option;
    const middle = width / 2;
    const text = (y: number, content: string, color?: string) =>
      scene.add.text(middle, y, content, textStyle(24, color)).setOrigin(0.5);

    const background = scene.add
      .rectangle(0, 0, width, height, cardColor(option))
      .setOrigin(0)
      .setRounded(8);
    if (possible && (command !== null || opens !== null)) {
      background
        .setInteractive({ useHandCursor: true })
        .on(Input.Events.GAMEOBJECT_POINTER_DOWN, () => {
          if (opens !== null) this.#gatherer = opens;
          if (command !== null) this.#send(command);
          if (closes) this.#close();
        });
    }

    const parts: GameObjects.GameObject[] = [background];
    if (option.small) {
      parts.push(
        text(18, name, option.evolved ? COLORS.highlightText : undefined),
        ...this.#experience(option.experience, middle),
      );
      lines.forEach((line, i) => parts.push(text(44 + i * 26, line, '#b8bfcc')));
      parts.push(...this.#amountsInRow(amounts, middle, 71));
    } else if (building === null) {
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

  /** What a gatherer has learned: a symbol for each element, with a bar below it. */
  #experience(experience: PlaceOption['experience'], middle: number): GameObjects.GameObject[] {
    const scene = this.#scene;
    return experience.flatMap(({ element, share }, i) => {
      const x = middle + (i - (experience.length - 1) / 2) * 31;
      return [
        addIcon(scene, element).setPosition(x, 47),
        scene.add.rectangle(x - 13, 72, 26, 9, COLORS.shade).setOrigin(0, 0.5),
        scene.add.rectangle(x - 13, 72, 26 * share, 9, COLORS[element]).setOrigin(0, 0.5),
      ];
    });
  }

  /** The unit a building sends out, and the enemy it beats. */
  #picture(
    building: NonNullable<PlaceOption['building']>,
    middle: number,
    rules: DeepReadonly<Rules>,
  ) {
    const scene = this.#scene;
    if (building === 'shrine') return [addIcon(scene, 'favor', 1.4).setPosition(middle, 26)];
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
      addIcon(this.#scene, currency).setPosition(x, y),
      this.#scene.add.text(x + 18, y, text, textStyle(24)).setOrigin(0, 0.5),
    ];
  }
}

function cardColor({ command, opens, ready }: PlaceOption): number {
  if (ready) return COLORS.ready;
  return command === null && opens === null ? COLORS.panel : COLORS.button;
}
