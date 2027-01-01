import { type GameObjects, Input, type Scene } from 'phaser';
import {
  type Command,
  type DeepReadonly,
  ELEMENTS,
  type ElementType,
  type PlayerView,
  type Rules,
} from '../sim';
import { addIcon } from './landArt';
import { GATHERER_PANEL, type PlaceId, placePosition, type Point, TREE_PANEL } from './map';
import {
  type Amount,
  gathererTitle,
  type PlaceOption,
  placeOptions,
  popupTitle,
  type Selection,
  wheel,
} from './placeOptions';
import { popupPosition } from './popupPosition';
import { ELEMENT_NAMES } from './names';
import { NOT_POSSIBLE } from './sound/MatchSounds';
import { COLORS, textStyle } from './style';
import { addUnitArt } from './unitArt';

const CARD_HEIGHT = 144;
/** Three rows of these fit between the road and the lower edge. */
const SMALL_CARD_HEIGHT = 88;
/** Of a building to choose, with its element and what that is strong and weak against. */
const BUILDING_CARD = { width: 176, height: 178 };
const PER_ROW = 5;
/** One column for each bough, wide enough for what a bud does. */
const PER_ROW_AT_TREE = ELEMENTS.length;
const BUD_WIDTH = 282;
const TITLE_HEIGHT = 32;
const GAP = 4;
/** The least that fits its name and four amounts. */
const BANNER_WIDTH = 700;
/** For a symbol and its number. */
const AMOUNT_WIDTH = 84;
/** For a symbol and two numbers, such as 48/75. */
const OF_WIDTH = 116;
const PADDING = 8;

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
    const menu = (selection?.kind === 'place' ? selection.menu : null) ?? null;
    const options =
      gatherer === undefined && place !== null ? placeOptions(place, view, rules, menu) : [];
    const title =
      gatherer !== undefined
        ? gathererTitle(gatherer, view, rules)
        : place !== null
          ? popupTitle(place, view, rules, menu)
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

    const banner = options.find((option) => option.banner);
    const aside = options.find((option) => option.aside);
    const usual = options.filter((option) => !option.banner && !option.aside);
    const small = options.every((option) => option.small);
    // Words and refunds need more room than a picture.
    const wide = !small && options.every(({ building }) => building === null);
    const choosing = options.some(({ building }) => building !== null);
    const cardWidth = choosing ? BUILDING_CARD.width : wide ? 196 : BUD_WIDTH;
    const cardHeight = choosing ? BUILDING_CARD.height : small ? SMALL_CARD_HEIGHT : CARD_HEIGHT;
    const perRow = place === 'tree' ? PER_ROW_AT_TREE : PER_ROW;
    const columns = Math.min(perRow, usual.length);
    const rows = Math.ceil(usual.length / perRow);
    const heading = choosing
      ? this.#wheel()
      : title === null
        ? null
        : this.#scene.add.text(0, 0, title, textStyle(24, COLORS.highlightText)).setOrigin(0.5);
    const bannerTop = PADDING + (heading === null ? 0 : TITLE_HEIGHT);
    const top =
      bannerTop + (banner === undefined && aside === undefined ? 0 : SMALL_CARD_HEIGHT + GAP);
    const row = Math.max(0, columns * (cardWidth + GAP) - GAP);
    const cards = Math.max(row, banner === undefined ? 0 : BANNER_WIDTH);
    const width = Math.max(cards, heading?.width ?? 0) + 2 * PADDING;
    const beside = aside === undefined ? 0 : cardWidth + GAP;
    heading?.setPosition(width / 2, bannerTop - TITLE_HEIGHT / 2);
    const height = top + rows * (cardHeight + GAP) - GAP + PADDING;
    if (place === null) {
      this.#corner = { x: GATHERER_PANEL.x - width / 2, y: GATHERER_PANEL.bottom - height };
    } else if (place === 'tree') {
      this.#corner = TREE_PANEL;
    } else if (
      place !== this.#place ||
      width !== this.#size.width ||
      height !== this.#size.height
    ) {
      this.#corner = popupPosition(placePosition(place), { width, height }, units);
      this.#size = { width, height };
    }
    this.#place = place;
    const back = this.#scene.add
      .rectangle(0, 0, width, height, COLORS.shade, 0.94)
      .setOrigin(0)
      .setRounded(12)
      .setStrokeStyle(3, COLORS.highlight);
    // Taps between the cards do nothing. Words alone let them through to the land.
    if (options.length > 0) back.setInteractive();
    this.#container = this.#scene.add
      .container(this.#corner.x, this.#corner.y, [
        back,
        ...(heading === null ? [] : [heading]),
        ...(banner === undefined
          ? []
          : [
              this.#createCard(banner, cards - beside, SMALL_CARD_HEIGHT).setPosition(
                PADDING,
                bannerTop,
              ),
            ]),
        ...(aside === undefined
          ? []
          : [
              this.#createCard(aside, cardWidth, SMALL_CARD_HEIGHT).setPosition(
                PADDING + cards - cardWidth,
                bannerTop,
              ),
            ]),
        ...usual.map((option, index) =>
          this.#createCard(option, cardWidth, cardHeight).setPosition(
            (width - row) / 2 + (index % perRow) * (cardWidth + GAP),
            top + Math.floor(index / perRow) * (cardHeight + GAP),
          ),
        ),
      ])
      .setDepth(0.8);
  }

  #createCard(option: PlaceOption, width: number, height: number): GameObjects.Container {
    const scene = this.#scene;
    const { name, lines, building, amounts, command, possible, closes, opens, experience } = option;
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
          if (opens !== null) this.#select(opens);
          if (command !== null) this.#send(command);
          if (closes) this.#select(null);
        });
    } else if (command !== null) {
      background.setInteractive().on(Input.Events.GAMEOBJECT_POINTER_DOWN, () => {
        scene.events.emit(NOT_POSSIBLE);
      });
    }

    const parts: GameObjects.GameObject[] = [background];
    if (option.banner) {
      parts.push(
        scene.add.text(24, 28, name, textStyle(28, COLORS.highlightText)).setOrigin(0, 0.5),
        scene.add.text(24, 60, lines.join(' '), textStyle(24, '#b8bfcc')).setOrigin(0, 0.5),
        ...this.#amountsInRow(
          amounts,
          width - (amounts.length / 2) * (experience.length === 0 ? OF_WIDTH : AMOUNT_WIDTH) - 16,
          experience.length === 0 ? height / 2 : 32,
          experience.length === 0 ? OF_WIDTH : AMOUNT_WIDTH,
        ),
        ...this.#sharesInRow(experience, width - 16, 62),
      );
    } else if (option.small) {
      parts.push(text(18, name, option.open ? COLORS.highlightText : undefined));
      if (option.element !== null) {
        parts.push(addIcon(scene, option.element).setPosition(22, 18));
      }
      lines.forEach((line, i) => parts.push(text(44 + i * 25, line, '#b8bfcc')));
    } else if (building === null) {
      parts.push(text(24, name));
      lines.forEach((line, i) => parts.push(text(56 + i * 28, line, '#b8bfcc')));
      parts.push(
        ...(amounts.length > 2
          ? this.#amountsInPairs(amounts, width)
          : this.#amountsInRow(amounts, middle, 121)),
      );
    } else {
      const { type, element, beats, weakTo } = building;
      const symbol = addIcon(scene, element);
      const versus = (y: number, words: string, other: ElementType) => {
        const line = scene.add.text(0, y, words, textStyle(24, '#b8bfcc')).setOrigin(0, 0.5);
        const left = middle - (line.width + 32) / 2;
        const icon = addIcon(scene, other).setPosition(left + line.width + 18, y);
        return [line.setX(left), icon];
      };
      parts.push(
        symbol.setPosition(48, 34).setScale(symbol.scale * 1.6),
        addUnitArt(scene, type, 1, 0, 0.75).setPosition(width - 58, 58),
        text(74, name),
        ...versus(102, 'beats', beats),
        ...versus(130, 'weak to', weakTo),
        ...this.#amountsInRow(amounts, middle, 160),
      );
    }
    // Buildings stay easy to read, because you plan the next one while you save for it.
    const faded = building === null && !option.banner ? 0.5 : 0.8;
    return scene.add.container(0, 0, parts).setAlpha(possible ? 1 : faded);
  }

  /** A bar below each amount of a banner, which ends at `right`. */
  #sharesInRow(
    shares: PlaceOption['experience'],
    right: number,
    y: number,
  ): GameObjects.GameObject[] {
    return shares.flatMap(({ element, share }, i) => {
      const x = right - (shares.length - i) * AMOUNT_WIDTH + 8;
      const width = AMOUNT_WIDTH - 14;
      return [
        this.#scene.add.rectangle(x, y, width, 12, COLORS.shade).setOrigin(0, 0.5),
        this.#scene.add.rectangle(x, y, width * share, 12, COLORS[element]).setOrigin(0, 0.5),
      ];
    });
  }

  /** Which element beats which, in one line. */
  #wheel(): GameObjects.Container {
    const scene = this.#scene;
    const parts: (GameObjects.Text | GameObjects.Image)[] = [];
    let x = 0;
    wheel().forEach((element, i) => {
      const add = (content: string, color?: string) => {
        const text = scene.add.text(x, 0, content, textStyle(24, color)).setOrigin(0, 0.5);
        parts.push(text);
        x += text.width;
      };
      if (i > 0) add('  beats  ', '#b8bfcc');
      parts.push(addIcon(scene, element).setPosition(x + 14, 0));
      x += 32;
      add(ELEMENT_NAMES[element], COLORS.highlightText);
    });
    for (const part of parts) part.x -= x / 2;
    return scene.add.container(0, 0, parts).setSize(x, TITLE_HEIGHT);
  }

  /** Two by two, for recipes with more than two elements. */
  #amountsInPairs(amounts: readonly Amount[], cardWidth: number): GameObjects.GameObject[] {
    const column = cardWidth * 0.48;
    return amounts.flatMap((amount, i) =>
      this.#amount(amount, cardWidth * 0.13 + (i % 2) * column, 94 + Math.floor(i / 2) * 30),
    );
  }

  #amountsInRow(
    amounts: readonly Amount[],
    middle: number,
    y: number,
    apart = AMOUNT_WIDTH,
  ): GameObjects.GameObject[] {
    // Symbols that share one word need less room: the last of them is next to it.
    if (amounts.length > 1 && amounts[0]?.text === '') {
      const word = amounts.at(-1)?.text === '' ? 0 : 76;
      const first = middle - ((amounts.length - 1) * 30 + word) / 2;
      return amounts.flatMap((amount, i) => this.#amount(amount, first + i * 30, y));
    }
    return amounts.flatMap((amount, i) =>
      this.#amount(amount, middle + (i - amounts.length / 2) * apart + 22, y),
    );
  }

  #amount({ element, text, missing }: Amount, x: number, y: number): GameObjects.GameObject[] {
    return [
      addIcon(this.#scene, element).setPosition(x, y),
      this.#scene.add
        .text(x + 18, y, text, textStyle(24, missing ? '#ff9c8a' : undefined))
        .setOrigin(0, 0.5),
    ];
  }
}

function cardColor({ command, opens, ready }: PlaceOption): number {
  if (ready) return COLORS.ready;
  return command === null && opens === null ? COLORS.panel : COLORS.button;
}
