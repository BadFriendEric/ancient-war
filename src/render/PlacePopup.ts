import { type GameObjects, Input, type Scene } from 'phaser';
import { type Command, type DeepReadonly, type PlayerView, type Rules } from '../sim';
import { COMBINATIONS } from './evolutions';
import { addIcon } from './landArt';
import { GATHERER_PANEL, type PlaceId, placePosition, type Point } from './map';
import {
  type Amount,
  gathererOptions,
  gathererTitle,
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
/** One column for each element, and for each mixture of two. */
const PER_ROW_IN_LODGE = COMBINATIONS.length;
const TITLE_HEIGHT = 32;
const GAP = 4;
const PADDING = 8;

/** What is selected on your land: a place, a gatherer by its ID, or nothing. */
export type Selection = { kind: 'place'; place: PlaceId } | { kind: 'gatherer'; id: number } | null;

/** What you can do at the selected place, right next to it, or with the selected gatherer. */
export class PlacePopup {
  readonly #scene: Scene;
  readonly #send: (command: Command) => void;
  readonly #select: (selection: Selection) => void;
  #container: GameObjects.Container | null = null;
  #place: PlaceId | null = null;
  #size = { width: 0, height: 0 };
  #corner: Point = { x: 0, y: 0 };
  /** The options on screen, to notice when they change. */
  #shown = '';

  constructor(
    scene: Scene,
    send: (command: Command) => void,
    select: (selection: Selection) => void,
  ) {
    this.#scene = scene;
    this.#send = send;
    this.#select = select;
  }

  /** Avoids covering `units` when it opens or changes size, and then stays where it is. */
  update(
    view: PlayerView,
    rules: DeepReadonly<Rules>,
    selection: Selection,
    units: readonly Point[],
  ): void {
    const place = selection?.kind === 'place' ? selection.place : null;
    const gatherer =
      selection?.kind === 'gatherer'
        ? view.own.gatherers.find(({ id }) => id === selection.id)
        : undefined;
    const options =
      gatherer !== undefined
        ? gathererOptions(gatherer, view, rules)
        : place !== null
          ? placeOptions(place, view, rules)
          : [];
    const title =
      gatherer !== undefined
        ? gathererTitle(gatherer, view.own)
        : place !== null
          ? popupTitle(place, view, rules)
          : null;
    const shown = JSON.stringify([selection, title, options]);
    if (shown === this.#shown) return;
    this.#shown = shown;
    this.#container?.destroy();
    this.#container = null;
    if (options.length === 0 && title === null) {
      this.#place = null;
      return;
    }

    const small = options.every((option) => option.small);
    // Words and refunds need more room than a picture.
    const wide = !small && options.every(({ building }) => building === null);
    const cardWidth = wide ? 196 : 132;
    const cardHeight = small ? SMALL_CARD_HEIGHT : CARD_HEIGHT;
    const perRow = place === 'lodge' ? PER_ROW_IN_LODGE : PER_ROW;
    const columns = Math.min(perRow, options.length);
    const rows = Math.ceil(options.length / perRow);
    const top = PADDING + (title === null ? 0 : TITLE_HEIGHT);
    const heading =
      title === null
        ? null
        : this.#scene.add.text(0, 0, title, textStyle(24, COLORS.highlightText)).setOrigin(0.5);
    const cards = Math.max(0, columns * (cardWidth + GAP) - GAP);
    const width = Math.max(cards, heading?.width ?? 0) + 2 * PADDING;
    heading?.setPosition(width / 2, top - TITLE_HEIGHT / 2);
    const height = top + rows * (cardHeight + GAP) - GAP + PADDING;
    if (place === null) {
      this.#corner = { x: GATHERER_PANEL.x - width / 2, y: GATHERER_PANEL.bottom - height };
    } else if (
      place !== this.#place ||
      width !== this.#size.width ||
      height !== this.#size.height
    ) {
      this.#corner = popupPosition(placePosition(place), { width, height }, units);
      this.#size = { width, height };
    }
    this.#place = place;
    this.#container = this.#scene.add
      .container(this.#corner.x, this.#corner.y, [
        // Interactive, so that taps between the cards do nothing.
        this.#scene.add
          .rectangle(0, 0, width, height, COLORS.shade, 0.94)
          .setOrigin(0)
          .setRounded(12)
          .setStrokeStyle(3, COLORS.highlight)
          .setInteractive(),
        ...(heading === null ? [] : [heading]),
        ...options.map((option, index) =>
          this.#createCard(option, cardWidth, cardHeight, rules).setPosition(
            (width - cards) / 2 + (index % perRow) * (cardWidth + GAP),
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
          if (opens !== null) this.#select({ kind: 'gatherer', id: opens });
          if (command !== null) this.#send(command);
          if (closes) this.#select(null);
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
    const { strongAgainst } = rules.units[building];
    return [
      addUnitArt(scene, building, 1, 0, 0.5).setPosition(middle - 38, 46),
      addUnitArt(scene, strongAgainst, 1, 1, 0.5).setPosition(middle + 38, 46),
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
    // Symbols that share one word need less room: the last of them is next to it.
    if (amounts.length > 1 && amounts[0]?.text === '') {
      const word = amounts.at(-1)?.text === '' ? 0 : 76;
      const first = middle - ((amounts.length - 1) * 30 + word) / 2;
      return amounts.flatMap((amount, i) => this.#amount(amount, first + i * 30, y));
    }
    const width = 84;
    return amounts.flatMap((amount, i) =>
      this.#amount(amount, middle + (i - amounts.length / 2) * width + 22, y),
    );
  }

  #amount({ element, text }: Amount, x: number, y: number): GameObjects.GameObject[] {
    return [
      addIcon(this.#scene, element).setPosition(x, y),
      this.#scene.add.text(x + 18, y, text, textStyle(24)).setOrigin(0, 0.5),
    ];
  }
}

function cardColor({ command, opens, ready }: PlaceOption): number {
  if (ready) return COLORS.ready;
  return command === null && opens === null ? COLORS.panel : COLORS.button;
}
