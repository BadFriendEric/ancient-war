import { type GameObjects, Input, type Scene } from 'phaser';
import {
  type BuildingType,
  type Command,
  type DeepReadonly,
  type ElementType,
  HUT_TYPES,
  hutReach,
  type HutType,
  type PlayerView,
  type Rules,
} from '../sim';
import {
  BUILD_TABS,
  type BuildCard,
  buildCards,
  type BuildTab,
  type SwapInfo,
  swapInfo,
  TAB_NAMES,
} from './buildTabs';
import { HUT_ART } from './hutArt';
import { addHutPicture } from './HutPictures';
import type { Preview } from './HutView';
import { addIcon, addTabIcon } from './landArt';
import { NOT_POSSIBLE } from './sound/MatchSounds';
import { COLORS, outlinedTextStyle, textStyle } from './style';
import { addPortrait, addUnitArt } from './unitArt';

/** Below the road, so that you see what a building would reach. */
const PANEL = { x: 4, y: 462, width: 912, height: 256 };
const PADDING = 6;
const GAP = 4;
const TAB_HEIGHT = 88;
/** How much room the symbol of a tab takes beside its name. */
const TAB_SYMBOL = 70;
const CARD_HEIGHT = PANEL.height - TAB_HEIGHT - 2 * PADDING - GAP;
/** Beside the cards while you replace a building: what you paid, and the button to sell it. */
const SWAP = { width: 196, button: 104 };
/** The most room for the picture of a hut on its card. Most of its width stays empty. */
const HUT_PICTURE = { tall: 62, wide: 88 };
/** Still easy to read, because you plan the next one while you save for it. */
const ALPHA = { possible: 1, unaffordable: 0.7, closed: 0.5 };
const FAINT = '#b8bfcc';

/** Stays the same until you choose another one, also in the next match. */
let tab: BuildTab = 'units';

/** Everything you can build on a plot, in tabs. On one that is taken, it replaces what is there. */
export class BuildMenu {
  readonly #scene: Scene;
  readonly #build: (command: Command) => void;
  #container: GameObjects.Container | null = null;
  /** What is on screen, to notice when it changes. */
  #shown = '';
  /** New ones you have looked at, and those you look at now. */
  readonly #seen = new Set<BuildingType>();
  #looking: BuildingType[] = [];

  constructor(scene: Scene, build: (command: Command) => void) {
    this.#scene = scene;
    this.#build = build;
  }

  /** `slot` is where to build, or `null` to close the menu. */
  update(slot: number | null, view: PlayerView, rules: DeepReadonly<Rules>): void {
    const cardsIn = (one: BuildTab) =>
      (slot === null ? [] : buildCards(one, slot, view, rules)).map((card) => ({
        ...card,
        isNews: card.isNews && !this.#seen.has(card.type),
      }));
    const cards = cardsIn(tab);
    const swap = slot === null ? null : swapInfo(slot, view, rules);
    const news = BUILD_TABS.filter((one) => cardsIn(one).some((card) => card.isNews));
    // Whatever was new stays marked until you look away.
    const looking = cards.map(({ type }) => type);
    for (const type of this.#looking) if (!looking.includes(type)) this.#seen.add(type);
    this.#looking = cards.filter((card) => card.isNews).map(({ type }) => type);
    const shown = slot === null ? '' : JSON.stringify([slot, tab, cards, news, swap]);
    if (shown === this.#shown) return;
    this.#shown = shown;
    this.#container?.destroy();
    this.#container = slot === null ? null : this.#create(cards, news, swap);
  }

  /** What the open tab means for this plot. */
  preview(slot: number, longArms: boolean, rules: DeepReadonly<Rules>): Preview | null {
    if (tab === 'units' || tab === 'special') return null;
    const reaches = HUT_TYPES.map((type) => hutReach(type, longArms, rules) ?? 0);
    return { slot, kind: tab, reach: Math.max(...reaches), element: null };
  }

  #create(
    cards: readonly BuildCard[],
    news: readonly BuildTab[],
    swap: SwapInfo | null,
  ): GameObjects.Container {
    const scene = this.#scene;
    const { x, y, width, height } = PANEL;
    const inner = width - 2 * PADDING;
    // Interactive, so that taps between the cards do nothing.
    const back = scene.add
      .rectangle(0, 0, width + (swap ? SWAP.width + GAP : 0), height, COLORS.shade, 0.96)
      .setOrigin(0)
      .setRounded(12)
      .setStrokeStyle(3, COLORS.highlight)
      .setInteractive();
    const tabWidth = (inner - (BUILD_TABS.length - 1) * GAP) / BUILD_TABS.length;
    const tabs = BUILD_TABS.map((one, i) =>
      this.#createTab(one, tabWidth, news.includes(one)).setPosition(
        PADDING + i * (tabWidth + GAP),
        PADDING,
      ),
    );
    const count = Math.max(4, cards.length);
    const cardWidth = (inner - (count - 1) * GAP) / count;
    const row = cards.map((card, i) =>
      this.#createCard(card, cardWidth).setPosition(
        PADDING + i * (cardWidth + GAP),
        PADDING + TAB_HEIGHT + GAP,
      ),
    );
    const column = swap ? [this.#createSwap(swap).setPosition(width - PADDING + GAP, PADDING)] : [];
    return scene.add.container(x, y, [back, ...tabs, ...row, ...column]).setDepth(0.8);
  }

  #createSwap({ name, paid, sell }: SwapInfo): GameObjects.Container {
    const scene = this.#scene;
    const middle = SWAP.width / 2;
    const text = (y: number, content: string, color?: string) =>
      scene.add.text(middle, y, content, textStyle(24, color)).setOrigin(0.5);
    const top = PANEL.height - 2 * PADDING - SWAP.button;
    const button = scene.add
      .rectangle(0, top, SWAP.width, SWAP.button, COLORS.button)
      .setOrigin(0)
      .setRounded(8)
      .setInteractive({ useHandCursor: true })
      .on(Input.Events.GAMEOBJECT_POINTER_DOWN, () => {
        this.#build(sell.command);
      });
    return scene.add.container(0, 0, [
      text(16, name, COLORS.highlightText),
      text(46, 'You paid', FAINT),
      ...this.#amounts(paid, middle, 76),
      text(106, 'It all counts', FAINT),
      button,
      text(top + 20, 'Sell'),
      text(top + 50, sell.line, FAINT),
      ...this.#amounts(sell.back, middle, top + 82),
    ]);
  }

  #amounts(amounts: BuildCard['price'], middle: number, y: number): GameObjects.GameObject[] {
    const apart = 88;
    return amounts.flatMap(({ element, text }, i) => {
      const x = middle + (i - amounts.length / 2) * apart + 20;
      return [
        addIcon(this.#scene, element).setPosition(x, y),
        this.#scene.add.text(x + 18, y, text, textStyle(24)).setOrigin(0, 0.5),
      ];
    });
  }

  #createTab(one: BuildTab, width: number, hasNews: boolean): GameObjects.Container {
    const scene = this.#scene;
    const isOpen = one === tab;
    const back = scene.add
      .rectangle(0, 0, width, TAB_HEIGHT, isOpen ? COLORS.ready : COLORS.panel)
      .setOrigin(0)
      .setRounded(8)
      .setInteractive({ useHandCursor: true })
      .on(Input.Events.GAMEOBJECT_POINTER_DOWN, () => {
        tab = one;
      });
    const name = scene.add
      .text(0, TAB_HEIGHT / 2, TAB_NAMES[one], {
        ...textStyle(32, isOpen ? COLORS.highlightText : undefined),
      })
      .setOrigin(0, 0.5);
    // The symbol and the name are in the middle together.
    const left = (width - TAB_SYMBOL - name.width) / 2;
    name.setX(left + TAB_SYMBOL);
    const symbol = addTabIcon(scene, one).setPosition(left + 28, TAB_HEIGHT / 2);
    const style = outlinedTextStyle(24, COLORS.highlightText);
    const mark = hasNews ? [scene.add.text(width - 8, 4, 'New', style).setOrigin(1, 0)] : [];
    return scene.add.container(0, 0, [back, symbol, name, ...mark]);
  }

  #createCard(card: BuildCard, width: number): GameObjects.Container {
    const scene = this.#scene;
    const { name, element, price, about, possible, command, opensIn, isNews } = card;
    const back = scene.add
      .rectangle(0, 0, width, CARD_HEIGHT, opensIn === null ? COLORS.button : COLORS.panel)
      .setOrigin(0)
      .setRounded(8);
    if (isNews) back.setStrokeStyle(4, COLORS.highlight);
    if (possible) {
      back.setInteractive({ useHandCursor: true }).on(Input.Events.GAMEOBJECT_POINTER_DOWN, () => {
        this.#build(command);
      });
    } else {
      back.setInteractive().on(Input.Events.GAMEOBJECT_POINTER_DOWN, () => {
        scene.events.emit(NOT_POSSIBLE);
      });
    }
    const middle = width / 2;
    const text = (y: number, content: string, color?: string) =>
      scene.add.text(middle, y, content, textStyle(24, color)).setOrigin(0.5);
    const symbol = addIcon(scene, element);
    const parts: GameObjects.GameObject[] = [
      back,
      symbol.setPosition(26, 28).setScale(symbol.scale * 1.3),
      ...this.#price(price, element, 50),
      text(74, name, isNews ? COLORS.highlightText : undefined),
    ];
    if (opensIn === null) {
      parts.push(
        about.kind === 'hut'
          ? this.#hutPicture(about.hut, width - 44, 58)
          : (addPortrait(scene, about.unit)?.setPosition(width - 46, 32) ??
              addUnitArt(scene, about.unit, 1, 0, 0.6).setPosition(width - 38, 42)),
      );
    }
    if (about.kind === 'lodge') {
      parts.push(
        ...this.#versus(middle, 102, 'beats', about.beats),
        ...this.#versus(middle, 130, 'weak to', about.weakTo),
      );
    } else {
      parts.push(...about.lines.map((line, i) => text(102 + i * 27, line, FAINT)));
    }
    const alpha = opensIn !== null ? ALPHA.closed : possible ? ALPHA.possible : ALPHA.unaffordable;
    const content = scene.add.container(0, 0, parts).setAlpha(alpha);
    if (opensIn === null) return content;
    // In the place of its picture, and brighter than everything else on the card.
    const time = scene.add
      .text(width - 10, 30, `opens in\n${opensIn}`, outlinedTextStyle(24, COLORS.highlightText))
      .setOrigin(1, 0.5);
    return scene.add.container(0, 0, [content, time]);
  }

  #hutPicture(hut: HutType, x: number, y: number): GameObjects.GameObject {
    const picture = addHutPicture(this.#scene, hut, HUT_PICTURE.tall, HUT_PICTURE.wide);
    if (picture !== null) return picture.setPosition(x, y);
    const standIn = this.#scene.add.graphics({ lineJoin: 'round' });
    HUT_ART[hut](standIn, { x, y, size: 0.52, time: 0, ready: 0, pulse: 0, stage: 2 });
    return standIn;
  }

  /** Beside the large symbol, with small ones if it is not only, or not at all, in that element. */
  #price(price: BuildCard['price'], own: ElementType, x: number): GameObjects.GameObject[] {
    const scene = this.#scene;
    if (price.length === 0) return [scene.add.text(x, 28, 'free', textStyle(24)).setOrigin(0, 0.5)];
    const [first, second] = price;
    if (first?.element === own && second === undefined) {
      return [scene.add.text(x, 28, first.text, textStyle(28)).setOrigin(0, 0.5)];
    }
    return price.flatMap(({ element, text }, i) => {
      const y = price.length === 1 ? 28 : 16 + i * 26;
      const icon = addIcon(scene, element).setPosition(x + 8, y);
      return [
        icon.setScale(icon.scale * 0.75),
        scene.add.text(x + 22, y, text, textStyle(24)).setOrigin(0, 0.5),
      ];
    });
  }

  #versus(middle: number, y: number, words: string, other: ElementType): GameObjects.GameObject[] {
    const line = this.#scene.add.text(0, y, words, textStyle(24, FAINT)).setOrigin(0, 0.5);
    const left = middle - (line.width + 32) / 2;
    const icon = addIcon(this.#scene, other).setPosition(left + line.width + 18, y);
    return [line.setX(left), icon];
  }
}
