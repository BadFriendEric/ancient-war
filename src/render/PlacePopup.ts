import { type GameObjects, Input, type Scene } from 'phaser';
import {
  type Command,
  type DeepReadonly,
  type ElementType,
  type PlayerView,
  type Rules,
  type SummonType,
} from '../sim';
import { standOnFeet } from './fileArt';
import { addIcon } from './landArt';
import { GATHERER_PANEL, type PlaceId, placePosition, type Point } from './map';
import {
  type Amount,
  dancersTitle,
  gathererTitle,
  offeringOptions,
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
import { TapOrHold } from './TapOrHold';
import { addPortrait, addUnitArt } from './unitArt';
import { villageSheet } from './villageSheet';
import { wrapText } from './wrapText';

/** Fits 17 letters. */
const CARD_WIDTH = 204;
const CARD_HEIGHT = 144;
const BANNER_HEIGHT = 88;
/** For the next gatherer. Lower, so that your castle's health stays visible above it. */
const OFFER = { width: 760, height: 72 };
/** Of a building to choose, with its element and what that is strong and weak against. */
const BUILDING_CARD = { width: 176, height: 178 };
/** Of something to choose whose short line names who gets it. */
const INFUSION_WIDTH = 332;
/** What it does in plain numbers, above the cards while you hold one. */
const DETAILS = { width: 700, letters: 60, line: 28, top: 68 };
/** Of a creature that answers a dance, with its picture. */
const SUMMON_CARD = {
  width: 262,
  height: 252,
  picture: { x: 54, y: 156 },
  text: 180,
  /** The stones it uses up, and how far they are apart. */
  stones: { y: 246, apart: 29 },
};
/** Left of the circle, so that the whole fight stays visible while you choose whom to call. */
const SUMMONS_AT = { right: 814, top: 408 };
const PER_ROW = 5;
const TITLE_HEIGHT = 32;
/** Nothing happens until you do what it says, so it must not be missed. */
const CALL = { text: 34, height: 52 };
const GAP = 4;
/** The least that fits its name and four amounts. */
const BANNER_WIDTH = 700;
/** For a symbol and its number. */
const AMOUNT_WIDTH = 84;
/** For a symbol and two numbers, such as 48/125. */
const OF_WIDTH = 124;
const PADDING = 8;

/** How tall their pictures are at their usual size, in pixels. */
const SUMMON_TALL: Record<SummonType, number> = {
  frostSpirit: 176,
  sandWorm: 168,
  groveGiant: 268,
};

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
  #key = '';
  #options: readonly PlaceOption[] = [];
  /** For cards with details: a tap chooses, and holding them explains. */
  readonly #holds: TapOrHold;
  /** A card that only informs, which explains itself after a tap. */
  #read: number | null = null;
  #details: GameObjects.Container | null = null;
  #explained = '';

  constructor(
    scene: Scene,
    send: (command: Command) => void,
    select: (selection: Selection) => void,
  ) {
    this.#scene = scene;
    this.#send = send;
    this.#select = select;
    this.#holds = new TapOrHold(
      scene,
      (index) => {
        const option = this.#options[index];
        if (option === undefined) return;
        if (option.command === null && option.opens === null) {
          this.#read = this.#read === index ? null : index;
        } else if (option.possible) this.#choose(option);
        else scene.events.emit(NOT_POSSIBLE);
      },
      () => undefined,
    );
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
    const offers = selection?.kind === 'guest' || selection?.kind === 'baskets';
    const options = offers
      ? offeringOptions(view, rules, selection.kind === 'guest')
      : place !== null
        ? placeOptions(place, view, rules, menu)
        : [];
    const title =
      gatherer !== undefined
        ? gathererTitle(gatherer, view, rules)
        : place !== null
          ? popupTitle(place, view, rules, menu)
          : dancersTitle(selection);
    const shown = JSON.stringify([selection, title, options]);
    if (shown === this.#shown) {
      this.#explain(options);
      return;
    }
    this.#shown = shown;
    this.#options = options;
    const key = `${selection?.kind ?? ''} ${String(place)} ${menu ?? ''}`;
    if (key !== this.#key) {
      this.#holds.cancel();
      this.#read = null;
    }
    this.#key = key;
    this.#container?.destroy();
    this.#container = null;
    if (options.length === 0 && title === null) {
      this.#place = null;
      this.#explain(options);
      return;
    }

    const banner = options.find((option) => option.banner);
    const usual = options.filter((option) => !option.banner);
    const choosing = options.some(({ building }) => building !== null);
    const infusing = menu === 'infuse' && options.every(({ details }) => details !== null);
    const calling = place === 'circle';
    const cardWidth = calling
      ? SUMMON_CARD.width
      : choosing
        ? BUILDING_CARD.width
        : infusing
          ? INFUSION_WIDTH
          : CARD_WIDTH;
    const cardHeight = calling ? SUMMON_CARD.height : choosing ? BUILDING_CARD.height : CARD_HEIGHT;
    const columns = Math.min(PER_ROW, usual.length);
    const rows = Math.ceil(usual.length / PER_ROW);
    const isCall = selection?.kind === 'summon';
    const titleHeight = isCall ? CALL.height : TITLE_HEIGHT;
    const heading = choosing
      ? this.#wheel()
      : title === null
        ? null
        : this.#scene.add
            .text(0, 0, title, textStyle(isCall ? CALL.text : 24, COLORS.highlightText))
            .setOrigin(0.5);
    const bannerHeight = offers ? OFFER.height : BANNER_HEIGHT;
    const bannerTop = PADDING + (heading === null ? 0 : titleHeight);
    const top = bannerTop + (banner === undefined ? 0 : bannerHeight + GAP);
    const row = Math.max(0, columns * (cardWidth + GAP) - GAP);
    const cards = Math.max(row, banner === undefined ? 0 : offers ? OFFER.width : BANNER_WIDTH);
    const width = Math.max(cards, heading?.width ?? 0) + 2 * PADDING;
    heading?.setPosition(width / 2, bannerTop - titleHeight / 2);
    const height = top + rows * (cardHeight + GAP) - GAP + PADDING;
    if (place === null) {
      this.#corner = { x: GATHERER_PANEL.x - width / 2, y: GATHERER_PANEL.bottom - height };
    } else if (
      place !== this.#place ||
      width !== this.#size.width ||
      height !== this.#size.height
    ) {
      this.#corner = calling
        ? { x: Math.max(GAP, SUMMONS_AT.right - width), y: SUMMONS_AT.top }
        : popupPosition(placePosition(place), { width, height }, units);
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
    if (offers) {
      back.on(Input.Events.GAMEOBJECT_POINTER_DOWN, () => {
        this.#select(null);
      });
    }
    this.#container = this.#scene.add
      .container(this.#corner.x, this.#corner.y, [
        back,
        ...(heading === null ? [] : [heading]),
        ...(banner === undefined
          ? []
          : [this.#createCard(banner, cards, bannerHeight).setPosition(PADDING, bannerTop)]),
        ...usual.map((option, index) =>
          this.#createCard(option, cardWidth, cardHeight).setPosition(
            (width - row) / 2 + (index % PER_ROW) * (cardWidth + GAP),
            top + Math.floor(index / PER_ROW) * (cardHeight + GAP),
          ),
        ),
      ])
      .setDepth(0.8);
    this.#explain(options);
  }

  #choose({ opens, command, closes }: PlaceOption): void {
    if (opens !== null) this.#select(opens);
    if (command !== null) this.#send(command);
    if (closes) this.#select(null);
  }

  /** Shows the details of the card you hold, or of the one you tapped to read it. */
  #explain(options: readonly PlaceOption[]): void {
    const index = this.#holds.update() ?? this.#read;
    const details = index === null ? null : (options[index]?.details ?? null);
    const { x, y } = this.#corner;
    const explained = details === null ? '' : JSON.stringify([details, x, y]);
    if (explained === this.#explained) return;
    this.#explained = explained;
    this.#details?.destroy();
    this.#details = null;
    if (details === null) return;
    const lines = wrapText(details, DETAILS.letters);
    const height = lines.length * DETAILS.line + 2 * PADDING + 4;
    const above = y - height - GAP;
    const below = y + this.#size.height + GAP;
    const top = above >= DETAILS.top || below + height > 716 ? Math.max(4, above) : below;
    const left = Math.max(
      GAP,
      Math.min(1280 - DETAILS.width - GAP, x + (this.#size.width - DETAILS.width) / 2),
    );
    const back = this.#scene.add
      .rectangle(0, 0, DETAILS.width, height, COLORS.shade, 0.97)
      .setOrigin(0)
      .setRounded(12)
      .setStrokeStyle(3, COLORS.highlight);
    const text = this.#scene.add.text(16, PADDING + 2, lines.join('\n'), textStyle(24));
    text.setLineSpacing(DETAILS.line - text.height / lines.length);
    this.#details = this.#scene.add.container(left, top, [back, text]).setDepth(0.85);
  }

  #createCard(option: PlaceOption, width: number, height: number): GameObjects.Container {
    const scene = this.#scene;
    const { name, lines, building, amounts, command, possible, opens, experience } = option;
    const middle = width / 2;
    const text = (y: number, content: string, color?: string) =>
      scene.add.text(middle, y, content, textStyle(24, color)).setOrigin(0.5);

    const background = scene.add
      .rectangle(0, 0, width, height, cardColor(option))
      .setOrigin(0)
      .setRounded(8);
    if (option.details !== null) {
      // They go by their place among all options, also when a price changes meanwhile.
      background.setInteractive({ useHandCursor: true });
      this.#holds.watch(background, this.#options.indexOf(option));
    } else if (possible && (command !== null || opens !== null)) {
      background
        .setInteractive({ useHandCursor: true })
        .on(Input.Events.GAMEOBJECT_POINTER_DOWN, () => {
          this.#choose(option);
        });
    } else if (command !== null) {
      background.setInteractive().on(Input.Events.GAMEOBJECT_POINTER_DOWN, () => {
        scene.events.emit(NOT_POSSIBLE);
      });
    }

    const parts: GameObjects.GameObject[] = [background];
    const apart = amounts.some(({ text }) => text.includes('/')) ? OF_WIDTH : AMOUNT_WIDTH;
    if (option.banner) {
      parts.push(
        scene.add
          .text(24, height / 2 - 16, name, textStyle(28, COLORS.highlightText))
          .setOrigin(0, 0.5),
        scene.add
          .text(24, height / 2 + 16, lines.join(' '), textStyle(24, '#b8bfcc'))
          .setOrigin(0, 0.5),
        ...this.#amountsInRow(
          amounts,
          width - (amounts.length / 2) * apart - 16,
          experience.length === 0 ? height / 2 : 32,
          apart,
        ),
        ...this.#sharesInRow(experience, width - 16, 62),
      );
    } else if (option.summon !== null) {
      parts.push(...this.#summonOn(option, option.summon, width));
    } else if (building === null) {
      const title = text(24, name);
      parts.push(title);
      if (option.element !== null) {
        parts.push(addIcon(scene, option.element).setPosition(middle - title.width / 2 - 4, 24));
        title.x += 16;
      }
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
        addPortrait(scene, type)?.setPosition(width - 58, 33) ??
          addUnitArt(scene, type, 1, 0, 0.75).setPosition(width - 58, 58),
        text(74, name),
        ...versus(102, 'beats', beats),
        ...versus(130, 'weak to', weakTo),
        ...this.#amountsInRow(amounts, middle, 160),
      );
    }
    // Buildings stay easy to read, because you plan the next one while you save for it.
    const isPlanned = building !== null || option.details !== null || option.banner;
    const faded = isPlanned ? 0.8 : 0.5;
    return scene.add.container(0, 0, parts).setAlpha(possible ? 1 : faded);
  }

  /** A creature on the left, and what it does on the right. Below, what it costs. */
  #summonOn(
    { name, lines, amounts }: PlaceOption,
    { type, stones, lit }: NonNullable<PlaceOption['summon']>,
    width: number,
  ): GameObjects.GameObject[] {
    const scene = this.#scene;
    const { picture, text } = SUMMON_CARD;
    const line = (x: number, y: number, content: string, color?: string) =>
      scene.add.text(x, y, content, textStyle(24, color)).setOrigin(0.5);
    const art = addUnitArt(scene, type, 1, 0, 1).setPosition(picture.x, picture.y);
    art.setScale((art.scaleX * 112) / SUMMON_TALL[type]);
    return [
      art,
      line(width / 2, 22, name, COLORS.highlightText),
      ...lines.map((words, i) => line(text, 60 + i * 28, words, '#b8bfcc')),
      ...this.#amountsInRow(amounts, width / 2, 182),
      ...this.#stonesOn(stones, lit, width),
    ];
  }

  /** Every stone it uses up. Those that you don't have yet are dark. */
  #stonesOn(stones: number, lit: number, width: number): GameObjects.GameObject[] {
    const { key, frame, size, pictureOf } = villageSheet('ritual-stone');
    const { y, apart } = SUMMON_CARD.stones;
    const color = lit < stones ? '#ff9c8a' : '#b8bfcc';
    const words = this.#scene.add.text(0, y - 20, 'Uses', textStyle(24, color)).setOrigin(0, 0.5);
    const left = (width - words.width - 10 - stones * apart) / 2;
    const row = Array.from({ length: stones }, (_, i) => {
      const x = left + words.width + 10 + (i + 0.5) * apart;
      const stone = this.#scene.add.image(x, y, key, pictureOf(i < lit ? 'awake' : 'idle', 0));
      standOnFeet(stone, frame);
      return stone.setScale(size * 0.62);
    });
    return [words.setX(left), ...row];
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
