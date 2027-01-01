import { type GameObjects, Input, type Scene } from 'phaser';
import {
  type Command,
  type DeepReadonly,
  type ElementType,
  HUT_TYPES,
  hutReach,
  type HutType,
  type PlayerView,
  type Rules,
} from '../sim';
import { BUILD_TABS, type BuildCard, buildCards, type BuildTab, TAB_NAMES } from './buildTabs';
import { HUT_ART } from './hutArt';
import { addHutPicture } from './HutPictures';
import type { Preview } from './HutView';
import { addIcon, addTabIcon } from './landArt';
import { COLORS, textStyle } from './style';
import { addUnitArt } from './unitArt';

/** Below the road, so that you see what a building would reach. */
const PANEL = { x: 4, y: 462, width: 912, height: 256 };
const PADDING = 6;
const GAP = 4;
const TAB_HEIGHT = 88;
/** How much room the symbol of a tab takes beside its name. */
const TAB_SYMBOL = 70;
const CARD_HEIGHT = PANEL.height - TAB_HEIGHT - 2 * PADDING - GAP;
/** The most room for the picture of a hut on its card. Most of its width stays empty. */
const HUT_PICTURE = { tall: 62, wide: 88 };
const FAINT = '#b8bfcc';

/** Stays the same until you choose another one, also in the next match. */
let tab: BuildTab = 'units';

/** Everything you can build on an empty plot, in tabs. */
export class BuildMenu {
  readonly #scene: Scene;
  readonly #build: (command: Command) => void;
  #container: GameObjects.Container | null = null;
  /** What is on screen, to notice when it changes. */
  #shown = '';

  constructor(scene: Scene, build: (command: Command) => void) {
    this.#scene = scene;
    this.#build = build;
  }

  /** `slot` is an empty plot, or `null` to close the menu. */
  update(slot: number | null, view: PlayerView, rules: DeepReadonly<Rules>): void {
    const cards = slot === null ? [] : buildCards(tab, slot, view, rules);
    const shown = slot === null ? '' : JSON.stringify([slot, tab, cards]);
    if (shown === this.#shown) return;
    this.#shown = shown;
    this.#container?.destroy();
    this.#container = slot === null ? null : this.#create(cards);
  }

  /** What the open tab means for this plot. */
  preview(slot: number, longArms: boolean, rules: DeepReadonly<Rules>): Preview | null {
    if (tab === 'units' || tab === 'special') return null;
    const reaches = HUT_TYPES.map((type) => hutReach(type, longArms, rules) ?? 0);
    return { slot, kind: tab, reach: Math.max(...reaches), element: null };
  }

  #create(cards: readonly BuildCard[]): GameObjects.Container {
    const scene = this.#scene;
    const { x, y, width, height } = PANEL;
    const inner = width - 2 * PADDING;
    // Interactive, so that taps between the cards do nothing.
    const back = scene.add
      .rectangle(0, 0, width, height, COLORS.shade, 0.96)
      .setOrigin(0)
      .setRounded(12)
      .setStrokeStyle(3, COLORS.highlight)
      .setInteractive();
    const tabWidth = (inner - (BUILD_TABS.length - 1) * GAP) / BUILD_TABS.length;
    const tabs = BUILD_TABS.map((one, i) =>
      this.#createTab(one, tabWidth).setPosition(PADDING + i * (tabWidth + GAP), PADDING),
    );
    const count = Math.max(4, cards.length);
    const cardWidth = (inner - (count - 1) * GAP) / count;
    const row = cards.map((card, i) =>
      this.#createCard(card, cardWidth).setPosition(
        PADDING + i * (cardWidth + GAP),
        PADDING + TAB_HEIGHT + GAP,
      ),
    );
    return scene.add.container(x, y, [back, ...tabs, ...row]).setDepth(0.8);
  }

  #createTab(one: BuildTab, width: number): GameObjects.Container {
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
    return scene.add.container(0, 0, [back, symbol, name]);
  }

  #createCard(card: BuildCard, width: number): GameObjects.Container {
    const scene = this.#scene;
    const { name, element, price, about, possible, command } = card;
    const back = scene.add
      .rectangle(0, 0, width, CARD_HEIGHT, COLORS.button)
      .setOrigin(0)
      .setRounded(8);
    if (possible) {
      back.setInteractive({ useHandCursor: true }).on(Input.Events.GAMEOBJECT_POINTER_DOWN, () => {
        this.#build(command);
      });
    }
    const middle = width / 2;
    const text = (y: number, content: string, color?: string) =>
      scene.add.text(middle, y, content, textStyle(24, color)).setOrigin(0.5);
    const symbol = addIcon(scene, element);
    const parts: GameObjects.GameObject[] = [
      back,
      symbol.setPosition(26, 28).setScale(symbol.scale * 1.3),
      ...this.#price(price, 50),
      text(74, name),
    ];
    if (about.kind === 'lodge') {
      parts.push(
        addUnitArt(scene, about.unit, 1, 0, 0.6).setPosition(width - 38, 42),
        ...this.#versus(middle, 102, 'beats', about.beats),
        ...this.#versus(middle, 130, 'weak to', about.weakTo),
      );
    } else {
      parts.push(
        about.kind === 'hut'
          ? this.#hutPicture(about.hut, width - 44, 58)
          : addUnitArt(scene, about.unit, 1, 0, 0.6).setPosition(width - 38, 42),
        ...about.lines.map((line, i) => text(102 + i * 27, line, FAINT)),
      );
    }
    // Still easy to read, because you plan the next one while you save for it.
    return scene.add.container(0, 0, parts).setAlpha(possible ? 1 : 0.7);
  }

  #hutPicture(hut: HutType, x: number, y: number): GameObjects.GameObject {
    const picture = addHutPicture(this.#scene, hut, HUT_PICTURE.tall, HUT_PICTURE.wide);
    if (picture !== null) return picture.setPosition(x, y);
    const standIn = this.#scene.add.graphics({ lineJoin: 'round' });
    HUT_ART[hut](standIn, { x, y, size: 0.52, time: 0, ready: 0, pulse: 0, stage: 2 });
    return standIn;
  }

  /** Beside the large symbol. More than one element, such as for the Stormcaller, goes below. */
  #price(price: BuildCard['price'], x: number): GameObjects.GameObject[] {
    const scene = this.#scene;
    if (price.length === 0) return [scene.add.text(x, 28, 'free', textStyle(24)).setOrigin(0, 0.5)];
    if (price.length === 1) {
      return [scene.add.text(x, 28, price[0]?.text ?? '', textStyle(28)).setOrigin(0, 0.5)];
    }
    return price.flatMap(({ element, text }, i) => {
      const y = 16 + i * 26;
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
