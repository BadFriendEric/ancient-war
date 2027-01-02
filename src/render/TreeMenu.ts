import { type GameObjects, Input, type Scene } from 'phaser';
import { BUD_IDS, BUDS, type Command, type DeepReadonly, type Growth } from '../sim';
import { ELEMENTS, type ElementType, type PlayerView, type Rules } from '../sim';
import type { Folder } from './artSets';
import { type Frame, frameKey, type MovingRecipe } from './bake';
import { budOnTree, colorsOf } from './budInfo';
import { isCalm } from './effects/calm';
import { standOnFeet } from './fileArt';
import { addIcon } from './landArt';
import { TREE_PANEL } from './map';
import { ELEMENT_NAMES } from './names';
import { bake } from './sheets';
import { COLORS, textStyle } from './style';
import { budFolder } from './treePlan';
import {
  BOUGHS,
  hasFruit,
  STORM_TILE,
  tappedTile,
  TILE,
  treeMenuPlan,
  type TreeLine,
  type TreeText,
  treeText,
  type TreeTile,
} from './treeMenuPlan';
import { villageSheet } from './villageSheet';
import { wrapText } from './wrapText';

/** Like the other pop-ups: in front of the land, and behind an Ascension. */
const DEPTH = 0.8;
const MUTED = '#b8bfcc';
const GREY = '#8d919c';
/** Texture pixels for each pixel of the usual picture of a bud, because they are small here. */
const SMALLER = 0.6;
/** Scales on the screen. */
const SIZE = { bud: 0.56, fruit: 0.5 };
const PICTURE_UP = 24;
const LINE = 23;
const PLANT = { width: 160, height: 90 };
const PADDING = 14;
/** How many letters fit beside the button, and without it. */
const LETTERS = { beside: 50, alone: 60 };
const PULSE_MS = 900;

const pictureKey = (folder: Folder) => `tree-menu-${folder}`;
const smaller = ({ width, height, x, y }: Frame): Frame => ({
  width: Math.ceil(width * SMALLER),
  height: Math.ceil(height * SMALLER),
  x: x * SMALLER,
  y: y * SMALLER,
});

/** One picture of each movement is enough here. Of opening, the last one. */
function menuSheet(folder: Folder, names: readonly string[]): MovingRecipe {
  const { frame, scale, movements } = villageSheet(folder);
  return {
    key: pictureKey(folder),
    frame: smaller(frame),
    scale: scale * SMALLER,
    movements: () => {
      const drawn = movements();
      return names.flatMap((name) => {
        const movement = drawn.find((one) => one.name === name) ?? drawn[0];
        if (movement === undefined) return [];
        const { count, paint } = movement;
        const at = name === 'opening' ? (count - 1) / count : 0;
        const still = (g: CanvasRenderingContext2D) => {
          paint(g, at);
        };
        return [{ name, count: 1, paint: still }];
      });
    },
  };
}

/** Small, and there at once when the tree is first opened. */
export const treeMenuSheets = (): MovingRecipe[] => [
  ...BUD_IDS.map((id) => menuSheet(budFolder(budOnTree(id)), ['idle', 'opening'])),
  ...ELEMENTS.filter((element) => element !== 'air').map((element) =>
    menuSheet(`${element}-fruit`, ['ripe']),
  ),
];

/**
 * Everything that can grow on your tree, as one picture over the village. A tap on a bud explains it
 * below, where a button plants it if that is possible now.
 */
export class TreeMenu {
  readonly #scene: Scene;
  readonly #read: (id: Growth) => void;
  readonly #plant: (command: Command) => void;
  #container: GameObjects.Container | null = null;
  #text: GameObjects.Container | null = null;
  #glows: GameObjects.Rectangle[] = [];
  #shown = '';
  #told = '';

  constructor(scene: Scene, read: (id: Growth) => void, plant: (command: Command) => void) {
    this.#scene = scene;
    this.#read = read;
    this.#plant = plant;
  }

  /** `open` is what you read about, and the gatherer you came with. Null while it is closed. */
  update(
    view: PlayerView,
    rules: DeepReadonly<Rules>,
    open: { bud: Growth | null; gatherer: number | null } | null,
  ): void {
    const plan = open && treeMenuPlan(view, rules, open.gatherer);
    const shown = plan === null ? '' : JSON.stringify([plan, open?.bud]);
    if (shown !== this.#shown) {
      this.#shown = shown;
      this.#container?.destroy();
      this.#container = null;
      this.#glows = [];
      if (plan !== null) {
        for (const sheet of treeMenuSheets()) bake(this.#scene, sheet);
        const { left, right, top, bottom } = TREE_PANEL;
        const lines = this.#scene.add.graphics();
        // The dark ones first, so that none of them crosses a bright one.
        const inOrder = [...plan.lines].sort((a, b) => Number(isLit(a)) - Number(isLit(b)));
        for (const line of inOrder) drawLine(lines, line);
        this.#container = this.#scene.add
          .container(0, 0, [
            this.#panel(left, top, right - left, bottom - top).on(
              Input.Events.GAMEOBJECT_POINTER_DOWN,
              ({ worldX: x, worldY: y }: Input.Pointer) => {
                const id = tappedTile({ x, y });
                if (id !== null) this.#read(id);
              },
            ),
            lines,
            ...plan.ors.map(({ x, y }) =>
              this.#scene.add.text(x, y, 'or', textStyle(24, MUTED)).setOrigin(0.5),
            ),
            ...plan.feet.flatMap(({ x, y, element }) => this.#foot(x, y, element)),
            ...plan.tiles.flatMap((tile) => this.#tile(tile, tile.id === open?.bud)),
          ])
          .setDepth(DEPTH);
      }
    }
    const text = open && treeText(open.bud, view, rules, open.gatherer);
    const told = text === null ? '' : JSON.stringify(text);
    if (told !== this.#told) {
      this.#told = told;
      this.#text?.destroy();
      this.#text = text && this.#explain(text, open.bud);
    }
    const beat = isCalm() ? 1 : 0.5 + 0.5 * Math.sin((this.#scene.time.now / PULSE_MS) * Math.PI);
    for (const glow of this.#glows) glow.setAlpha(0.35 + 0.65 * beat);
  }

  #picture(folder: Folder, movement: string, x: number, y: number, size: number) {
    const { frame, size: own } = villageSheet(folder);
    const image = this.#scene.add.image(x, y, pictureKey(folder), frameKey(movement, 0));
    standOnFeet(image, smaller(frame));
    return image.setScale((own * size) / SMALLER);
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

  #foot(x: number, y: number, element: ElementType): GameObjects.GameObject[] {
    const name = this.#scene.add
      .text(0, y, ELEMENT_NAMES[element], textStyle(24, COLORS.highlightText))
      .setOrigin(0, 0.5);
    const left = x - (name.width + 30) / 2;
    return [addIcon(this.#scene, element).setPosition(left + 12, y), name.setX(left + 30)];
  }

  #tile({ id, x, y, state, name }: TreeTile, isRead: boolean): GameObjects.GameObject[] {
    const scene = this.#scene;
    const { width, height } = id === 'stormcaller' ? STORM_TILE : TILE;
    const color = COLORS[colorsOf(id)];
    const isOpen = state === 'open';
    const box = (fill: number, alpha: number) =>
      scene.add.rectangle(x, y, width, height, fill, alpha).setRounded(10);
    const back = box(
      state === 'glows' ? COLORS.ready : COLORS.button,
      state === 'closed' ? 0.3 : 1,
    );
    if (isOpen) back.setStrokeStyle(4, color);
    const parts: GameObjects.GameObject[] = [back];
    if (isOpen) parts.push(box(color, 0.28));
    if (state === 'glows') {
      const glow = box(COLORS.highlight, 0).setStrokeStyle(6, COLORS.highlight);
      this.#glows.push(glow);
      parts.push(glow);
    }
    const dims = state === 'far' || state === 'closed';
    const middle = y - PICTURE_UP;
    const images =
      id === 'stormcaller'
        ? BOUGHS.slice(2).map((element, i) =>
            addIcon(scene, element).setPosition(x + (i === 0 ? -16 : 16), middle + 4),
          )
        : [
            this.#picture(
              budFolder(budOnTree(id)),
              isOpen ? 'opening' : 'idle',
              x,
              middle,
              SIZE.bud,
            ),
            ...(hasFruit(id) && BUDS[id].element !== 'air'
              ? [this.#picture(`${BUDS[id].element}-fruit`, 'ripe', x + 42, middle, SIZE.fruit)]
              : []),
          ];
    for (const image of images) {
      if (state === 'closed') image.setTint(0x6a6c74);
      image.setAlpha(dims ? 0.5 : 1);
    }
    const words = state === 'closed' ? GREY : state === 'far' ? MUTED : '#ffffff';
    const first = y + (name.length === 1 ? 20 : 9);
    const texts = name.map((line, i) =>
      scene.add.text(x, first + i * LINE, line, textStyle(24, words)).setOrigin(0.5),
    );
    parts.push(...images, ...texts);
    if (isRead) parts.push(box(0, 0).setStrokeStyle(4, 0xffffff));
    return parts;
  }

  #explain({ title, note, lines, plant }: TreeText, id: Growth | null): GameObjects.Container {
    const scene = this.#scene;
    const { left, right, bottom } = TREE_PANEL.text;
    const top = TREE_PANEL.bottom + 4;
    const name = scene.add
      .text(left + PADDING, top + 20, title, textStyle(26, COLORS.highlightText))
      .setOrigin(0, 0.5);
    const below = lines.flatMap((line) =>
      wrapText(line, plant === null ? LETTERS.alone : LETTERS.beside),
    );
    const pitch = below.length > 2 ? 25 : 29;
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
    if (plant !== null) {
      const x = right - PLANT.width / 2 - 7;
      const y = (top + bottom) / 2;
      parts.push(
        scene.add
          .rectangle(x, y, PLANT.width, PLANT.height, COLORS.ready)
          .setRounded(12)
          .setStrokeStyle(4, id === null ? COLORS.highlight : COLORS[colorsOf(id)])
          .setInteractive({ useHandCursor: true })
          .on(Input.Events.GAMEOBJECT_POINTER_DOWN, () => {
            this.#plant(plant);
          }),
        scene.add.text(x, y, 'Plant', textStyle(32, '#fff6e0')).setOrigin(0.5),
      );
    }
    return scene.add.container(0, 0, parts).setDepth(DEPTH + 0.001);
  }
}

const isLit = ({ state }: TreeLine): boolean => state === 'lit';

function drawLine(g: GameObjects.Graphics, { element, way, state }: TreeLine): void {
  const draw = (width: number, color: number, alpha: number) => {
    g.lineStyle(width, color, alpha).beginPath();
    way.forEach(({ x, y }, i) => (i === 0 ? g.moveTo(x, y) : g.lineTo(x, y)));
    g.strokePath();
  };
  if (state === 'lit') {
    draw(12, COLORS[element], 0.3);
    draw(6, COLORS[element], 1);
  } else draw(4, COLORS.neutral, state === 'closed' ? 0.15 : 0.45);
}
