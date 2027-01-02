import { type GameObjects, Input, type Scene } from 'phaser';
import type { Command, DeepReadonly, PlayerView, Rules } from '../sim';
import { RELICS } from './championShape';
import { isCalm } from './effects/calm';
import {
  CHAMPION_FACTS,
  type ChampionFacts,
  championFacts,
  FORM_PANEL,
  FORM_TEXT,
  FORM_TILE,
  type FormPart,
  type FormText,
  formText,
  type FormTile,
  formTiles,
  tappedForm,
} from './formPlan';
import { addIcon } from './landArt';
import { NOT_POSSIBLE } from './sound/MatchSounds';
import { COLORS, textStyle } from './style';
import { addUnitArt, prepareUnitArt } from './unitArt';
import { wrapText } from './wrapText';

/** Like the other pop-ups: in front of the land, and behind an Ascension. */
const DEPTH = 0.8;
const MUTED = '#b8bfcc';
const GREY = '#8d919c';
const MISSING = '#ff9c8a';
const PADDING = 14;
/** How many letters fit beside the button, and without it. */
const LETTERS = { beside: 48, alone: 62 };
const BUTTON = { width: 176, height: 90 };
/** Of a figure in its tile, from the foot of the tile. */
const FIGURE = { up: 42, usual: 0.62, form: 0.48 };
const PULSE_MS = 900;
const BAR = 10;

/**
 * What your champion can become: a column for each form, with its relic below and the
 * transformation that grows out of it above. A tap explains a step below, where a button buys it.
 */
export class FormMenu {
  readonly #scene: Scene;
  readonly #read: (part: FormPart) => void;
  readonly #buy: (command: Command) => void;
  #container: GameObjects.Container | null = null;
  #text: GameObjects.Container | null = null;
  #glows: GameObjects.Rectangle[] = [];
  #shown = '';
  #told = '';
  #tiles: readonly FormTile[] = [];

  constructor(scene: Scene, read: (part: FormPart) => void, buy: (command: Command) => void) {
    this.#scene = scene;
    this.#read = read;
    this.#buy = buy;
  }

  /** `open` is what you read about, or `null` while the menu is closed. */
  update(
    view: PlayerView,
    rules: DeepReadonly<Rules>,
    open: { read: FormPart | null } | null,
  ): void {
    const tiles = open === null ? null : formTiles(view, rules);
    const facts = championFacts(view, rules);
    const shown = tiles === null ? '' : JSON.stringify([tiles, facts, open?.read]);
    if (shown !== this.#shown) {
      // Their pictures take a moment, so they begin when you first look.
      if (this.#shown === '') {
        for (const { form, part } of tiles ?? []) {
          prepareUnitArt(this.#scene, part === 'relic' ? RELICS[form] : form, 1);
        }
      }
      this.#shown = shown;
      this.#container?.destroy();
      this.#container = null;
      this.#glows = [];
      this.#tiles = tiles ?? [];
      if (tiles !== null) this.#container = this.#draw(tiles, facts, open?.read ?? null);
    }
    const text = open && formText(open.read, view, rules);
    const told = text === null ? '' : JSON.stringify(text);
    if (told !== this.#told) {
      this.#told = told;
      this.#text?.destroy();
      this.#text = text && this.#explain(text);
    }
    const beat = isCalm() ? 1 : 0.5 + 0.5 * Math.sin((this.#scene.time.now / PULSE_MS) * Math.PI);
    for (const glow of this.#glows) glow.setAlpha(0.35 + 0.65 * beat);
  }

  #draw(
    tiles: readonly FormTile[],
    facts: ChampionFacts,
    read: FormPart | null,
  ): GameObjects.Container {
    const { left, right, top, bottom } = FORM_PANEL;
    const twigs = this.#scene.add.graphics();
    for (const tile of tiles) {
      const relic = tiles.find(({ form, part }) => form === tile.form && part === 'relic');
      if (tile.part !== 'form' || relic === undefined) continue;
      const isLit = relic.state === 'owned';
      const [from, to] = [relic.y - FORM_TILE.height / 2, tile.y + FORM_TILE.height / 2];
      const color = isLit ? COLORS[tile.element] : COLORS.neutral;
      if (isLit) twigs.lineStyle(24, color, 0.3).lineBetween(tile.x, from, tile.x, to);
      twigs
        .lineStyle(isLit ? 12 : 6, color, isLit ? 1 : 0.45)
        .lineBetween(tile.x, from, tile.x, to);
    }
    return this.#scene.add
      .container(0, 0, [
        this.#panel(left, top, right - left, bottom - top).on(
          Input.Events.GAMEOBJECT_POINTER_DOWN,
          ({ worldX: x, worldY: y }: Input.Pointer) => {
            const part = tappedForm({ x, y }, this.#tiles);
            if (part !== null) this.#read(part);
          },
        ),
        twigs,
        ...tiles.flatMap((tile) =>
          this.#tile(tile, tile.form === read?.form && tile.part === read.part),
        ),
        ...this.#facts(facts),
      ])
      .setDepth(DEPTH);
  }

  #panel(x: number, y: number, width: number, height: number): GameObjects.Rectangle {
    // Taps on it never reach the land.
    return this.#scene.add
      .rectangle(x, y, width, height, COLORS.shade, 0.95)
      .setOrigin(0)
      .setRounded(12)
      .setStrokeStyle(3, COLORS.highlight)
      .setInteractive();
  }

  #tile(tile: FormTile, isRead: boolean): GameObjects.GameObject[] {
    const scene = this.#scene;
    const { x, y, form, part, element, state, name, share } = tile;
    const { width, height } = FORM_TILE;
    const color = COLORS[element];
    const box = (fill: number, alpha: number) =>
      scene.add.rectangle(x, y, width, height, fill, alpha).setRounded(10);
    const back = box(state === 'ready' ? COLORS.ready : COLORS.button, state === 'gone' ? 0.3 : 1);
    const parts: GameObjects.GameObject[] = [back];
    if (state === 'owned') {
      back.setStrokeStyle(4, color);
      parts.push(box(color, 0.28));
    }
    if (state === 'ready') {
      const glow = box(COLORS.highlight, 0).setStrokeStyle(6, COLORS.highlight);
      this.#glows.push(glow);
      parts.push(glow);
    }
    const shape = part === 'relic' ? RELICS[form] : form;
    const size = part === 'relic' ? FIGURE.usual : FIGURE.form;
    const figure = addUnitArt(scene, shape, 1, 0, size);
    figure.setPosition(x - 6, y + height / 2 - FIGURE.up).setAlpha(state === 'gone' ? 0.35 : 1);
    if (state === 'later') figure.setTint(0xc4cad8);
    // What you have saved fills its foot, in the same colour as the banner.
    const foot = y + height / 2 - BAR / 2 - 4;
    const wide = width - 16;
    if (state === 'saving' || state === 'ready') {
      parts.push(
        scene.add.rectangle(x - wide / 2, foot, wide, BAR, COLORS.shade).setOrigin(0, 0.5),
        scene.add.rectangle(x - wide / 2, foot, wide * share, BAR, color).setOrigin(0, 0.5),
      );
    }
    const words = state === 'gone' ? GREY : '#ffffff';
    const label = scene.add
      .text(x, y + height / 2 - 28, name, {
        ...textStyle(24, words),
        stroke: '#14161c',
        strokeThickness: 4,
      })
      .setOrigin(0.5);
    parts.push(figure, label);
    if (isRead) parts.push(box(0, 0).setStrokeStyle(4, 0xffffff));
    return parts;
  }

  #facts({ element, strength, gathered }: ChampionFacts): GameObjects.GameObject[] {
    const scene = this.#scene;
    const { left, right } = CHAMPION_FACTS;
    const { top } = FORM_PANEL;
    const line = (y: number, words: string, size: number, color?: string) =>
      scene.add.text(left, top + y, words, textStyle(size, color)).setOrigin(0, 0.5);
    const column = (right - left) / 2;
    return [
      line(30, 'Your champion', 26, COLORS.highlightText),
      line(64, strength, 24),
      line(116, element, 26, COLORS.highlightText),
      line(148, 'Gathered so far', 24, MUTED),
      ...gathered.flatMap(({ element: one, amount, share }, i) => {
        const x = left + (i % 2) * column;
        const y = top + 184 + Math.floor(i / 2) * 46;
        return [
          addIcon(scene, one).setPosition(x + 14, y),
          scene.add.text(x + 34, y, String(amount), textStyle(24)).setOrigin(0, 0.5),
          scene.add.rectangle(x, y + 21, column - 24, 8, COLORS.shade).setOrigin(0, 0.5),
          scene.add.rectangle(x, y + 21, (column - 24) * share, 8, COLORS[one]).setOrigin(0, 0.5),
        ];
      }),
    ];
  }

  #explain({ title, note, lines, buy }: FormText): GameObjects.Container {
    const scene = this.#scene;
    const { left, right, top, bottom } = FORM_TEXT;
    const name = scene.add
      .text(left + PADDING, top + 20, title, textStyle(26, COLORS.highlightText))
      .setOrigin(0, 0.5);
    const below = wrapText(lines.join(' '), buy === null ? LETTERS.alone : LETTERS.beside);
    const pitch = below.length > 2 ? 24 : 29;
    const parts: GameObjects.GameObject[] = [
      this.#panel(left, top, right - left, bottom - top),
      name,
      scene.add
        .text(name.x + name.width + 12, top + 21, note, textStyle(24, MUTED))
        .setOrigin(0, 0.5),
      ...below.map((line, i) =>
        scene.add.text(left + PADDING, top + 46 + i * pitch, line, textStyle(24)).setOrigin(0, 0.5),
      ),
    ];
    if (buy !== null) parts.push(...this.#button(buy));
    return scene.add.container(0, 0, parts).setDepth(DEPTH + 0.001);
  }

  #button({
    command,
    possible,
    element,
    have,
    need,
    words,
  }: NonNullable<FormText['buy']>): GameObjects.GameObject[] {
    const scene = this.#scene;
    const x = FORM_TEXT.right - BUTTON.width / 2 - 7;
    const y = (FORM_TEXT.top + FORM_TEXT.bottom) / 2;
    const price = scene.add
      .text(
        x + 16,
        y + 20,
        possible ? String(need) : `${have}/${need}`,
        textStyle(26, possible ? '#fff6e0' : MISSING),
      )
      .setOrigin(0.5);
    return [
      scene.add
        .rectangle(x, y, BUTTON.width, BUTTON.height, possible ? COLORS.ready : COLORS.button)
        .setRounded(12)
        .setStrokeStyle(4, possible ? COLORS[element] : COLORS.neutral, possible ? 1 : 0.4)
        .setInteractive({ useHandCursor: possible })
        .on(Input.Events.GAMEOBJECT_POINTER_DOWN, () => {
          if (possible) this.#buy(command);
          else scene.events.emit(NOT_POSSIBLE);
        }),
      scene.add.text(x, y - 18, words, textStyle(30, possible ? '#fff6e0' : MUTED)).setOrigin(0.5),
      addIcon(scene, element).setPosition(x - price.width / 2 - 4, y + 20),
      price,
    ];
  }
}
