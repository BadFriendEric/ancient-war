import { type GameObjects, type Scene, TintModes } from 'phaser';
import { ELEMENTS, type ElementType, type PlayerId } from '../sim';
import { type MovingRecipe, RANKS } from './bake';
import { standOnFeet } from './fileArt';
import type { Point } from './map';
import { type Grown, heightOf } from './treePlan';
import { bakeLater, bakeStill, isBaked } from './sheets';
import { SIZES } from './sizes';
import { villageSheet } from './villageSheet';

/** The movement of a bough for each height. */
const HEIGHTS = ['idle', 'one', 'two', 'three', 'four'] as const;
const LOOP_SECONDS = 2;
/** How long new leaves need to appear. */
const WAKE_SECONDS = 1.2;
/** The smallest boughs are in front of the ones behind them. */
const ORDER = ['water', 'fire', 'earth', 'air'] as const satisfies readonly ElementType[];
const faceOf = (player: PlayerId) => (player === 0 ? 'spirit-face' : 'spirit-face-enemy');

/** The trunk and the faces. */
const AT_START = ['spirit-tree', 'spirit-face', 'spirit-face-enemy'] as const;

/** Every picture of the tree: those of a new one, and the boughs that it may grow. */
export const treeSheets = (): { start: MovingRecipe[]; later: MovingRecipe[] } => ({
  start: [...AT_START.map(villageSheet), ...ELEMENTS.map((element) => boughSheet(element, 0))],
  later: ELEMENTS.flatMap((element) => HEIGHTS.slice(1).map((_, i) => boughSheet(element, i + 1))),
});

/** Every height of a bough has a texture of its own, and most of them are never needed. */
function boughSheet(element: ElementType, height: number) {
  const sheet = villageSheet(`${element}-bough`);
  const name = HEIGHTS[height] ?? 'idle';
  return {
    ...sheet,
    name,
    key: `${sheet.key}-${name}`,
    movements: () => sheet.movements().filter((movement) => movement.name === name),
  };
}

export function createTreePictures(scene: Scene): void {
  for (const sheet of treeSheets().start) bakeStill(scene, sheet, RANKS.land);
}

/** Starts to draw a bough with this many open buds, if that hasn't happened yet. */
export function prepareBough(scene: Scene, element: ElementType, buds: number): void {
  bakeLater(scene, boughSheet(element, heightOf(buds)));
}

/** From the foot of your tree: where the light begins to rise, and the top of the crown. */
const RISES = { from: 12, to: -276 };
/** What is still dark while the tree grows, and the bright edge of the light, which is this high. */
const REST = { dark: 0x57506e, edge: 0xe6d2ff, high: 7 };

/** How far the light has risen from 0 to 1, and how clearly all of that shows. */
export interface Filling {
  share: number;
  strength: number;
}

interface Bough {
  /** The height before and after the last change. The new leaves appear over the old ones. */
  old: GameObjects.Image;
  now: GameObjects.Image;
  before: number;
  height: number;
  /** When it changed, in seconds. */
  since: number;
}

/** A Spirit Tree with four boughs, each of which can have any height. */
export class TreePicture {
  readonly #scene: Scene;
  readonly #foot: Point;
  readonly #trunk: GameObjects.Image;
  readonly #boughs = new Map<ElementType, Bough>();
  readonly #face: GameObjects.Image;
  readonly #faceSheet;
  readonly #size: number;
  /** All pictures of the tree, in the order in which they are drawn. */
  readonly #all: GameObjects.Image[] = [];
  /** Copies of them: the part that is still dark, and the edge of the light. */
  readonly #copies: { dark: GameObjects.Image; edge: GameObjects.Image }[] = [];

  /** `size` is 1 for yours. */
  constructor(scene: Scene, player: PlayerId, foot: Point, size: number, depth: number) {
    this.#scene = scene;
    this.#foot = foot;
    this.#size = size;
    const add = (folder: Parameters<typeof villageSheet>[0], texture?: string) => {
      const { key, frame, size: own, pictureOf } = villageSheet(folder);
      const image = scene.add.image(foot.x, foot.y, texture ?? key, pictureOf('idle', 0));
      standOnFeet(image.setScale(own * size * SIZES.tree).setDepth(depth), frame);
      this.#all.push(image);
      return image;
    };
    this.#trunk = add('spirit-tree');
    for (const element of ORDER) {
      const { key } = boughSheet(element, 0);
      const [old, now] = [add(`${element}-bough`, key), add(`${element}-bough`, key)];
      this.#boughs.set(element, { old, now, before: 0, height: 0, since: -Infinity });
    }
    this.#faceSheet = villageSheet(faceOf(player));
    this.#face = add(faceOf(player));
  }

  /** Whether an art set has pictures of its own for an awake face. */
  get canWake(): boolean {
    return this.#faceSheet.has('awake');
  }

  /**
   * Call every frame. `face` is the movement of the face and its phase, and `shift` moves the whole
   * tree to the side, in pixels. With `filling`, the tree is dark and light rises in it.
   */
  update(
    grown: Grown,
    seconds: number,
    calm: boolean,
    face: { movement: string; phase: number } | null = null,
    shift = 0,
    filling: Filling | null = null,
  ): void {
    const phase = calm ? 0 : (seconds / LOOP_SECONDS) % 1;
    const x = this.#foot.x + shift;
    this.#trunk.setX(x);
    for (const [element, bough] of this.#boughs) {
      const height = heightOf(grown[element]);
      if (height !== bough.height) {
        prepareBough(this.#scene, element, grown[element]);
        // Until its pictures are ready, it stays as it was.
        if (isBaked(boughSheet(element, height).key)) {
          bough.before = bough.height;
          bough.height = height;
          bough.since = seconds;
        }
      }
      const share = Math.min(1, (seconds - bough.since) / WAKE_SECONDS);
      const show = (image: GameObjects.Image, at: number) => {
        const { key, name, pictureOf } = boughSheet(element, at);
        image.setTexture(key, pictureOf(name, phase)).setX(x);
      };
      show(bough.now, bough.height);
      bough.now.setAlpha(share);
      bough.old.setVisible(share < 1);
      if (share < 1) show(bough.old, bough.before);
    }
    const { movement, phase: at } = face ?? { movement: 'idle', phase };
    this.#face.setFrame(this.#faceSheet.pictureOf(movement, at), false, false).setX(x);
    this.#fill(filling);
  }

  #fill(filling: Filling | null): void {
    if (filling === null) {
      for (const { dark, edge } of this.#copies) {
        dark.setVisible(false);
        edge.setVisible(false);
      }
      return;
    }
    const { share, strength } = filling;
    const line =
      this.#foot.y + (RISES.from + (RISES.to - RISES.from) * share) * this.#size * SIZES.tree;
    this.#all.forEach((image, i) => {
      const copies = (this.#copies[i] ??= {
        dark: this.#copy(image, 0.000_000_4).setTint(REST.dark),
        edge: this.#copy(image, 0.000_000_5).setTint(REST.edge).setTintMode(TintModes.FILL),
      });
      const top = image.y - image.originY * image.displayHeight;
      const until = Math.min(image.frame.realHeight, Math.max(0, (line - top) / image.scaleY));
      const high = Math.min(image.frame.realHeight - until, REST.high / image.scaleY);
      for (const [copy, from, height] of [
        [copies.dark, 0, until],
        [copies.edge, until, high],
      ] as const) {
        copy
          .setTexture(image.texture.key, image.frame.name)
          .setOrigin(image.originX, image.originY)
          .setPosition(image.x, image.y)
          .setCrop(0, from, image.frame.realWidth, height)
          .setAlpha(image.alpha * strength)
          .setVisible(image.visible && height > 0);
      }
    });
  }

  #copy({ texture, frame, scaleX, scaleY, depth }: GameObjects.Image, above: number) {
    return this.#scene.add
      .image(0, 0, texture.key, frame.name)
      .setScale(scaleX, scaleY)
      .setDepth(depth + above);
  }
}

/** Game pixels per unit of the drawing, for your tree. */
export const TREE_SCALE = 0.4 * SIZES.tree;
