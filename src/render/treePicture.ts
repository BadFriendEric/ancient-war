import type { GameObjects, Scene } from 'phaser';
import { ELEMENTS, type ElementType, type PlayerId } from '../sim';
import { bakeLater, bakeStill, RANKS } from './bake';
import { standOnFeet } from './fileArt';
import type { Point } from './map';
import type { Grown } from './treePlan';
import { villageSheet } from './villageSheet';

/** The movement of a bough after 0 to 4 open buds. */
const HEIGHTS = ['idle', 'one', 'two', 'three', 'four'] as const;
const LOOP_SECONDS = 2;
/** How long new leaves need to appear. */
const WAKE_SECONDS = 1.2;
/** The smallest boughs are in front of the ones behind them. */
const ORDER = ['water', 'fire', 'earth', 'air'] as const satisfies readonly ElementType[];
const faceOf = (player: PlayerId) => (player === 0 ? 'spirit-face' : 'spirit-face-enemy');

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
  for (const folder of ['spirit-tree', 'spirit-face', 'spirit-face-enemy'] as const) {
    const { key, frame, scale, movements } = villageSheet(folder);
    bakeStill(scene, key, frame, scale, movements(), RANKS.land);
  }
  for (const element of ELEMENTS) {
    const { key, frame, scale, movements } = boughSheet(element, 0);
    bakeStill(scene, key, frame, scale, movements(), RANKS.land);
  }
}

/** Starts to draw a bough at this height, if that hasn't happened yet. */
export function prepareBough(scene: Scene, element: ElementType, height: number): void {
  if (height >= HEIGHTS.length) return;
  const { key, frame, scale, movements } = boughSheet(element, height);
  bakeLater(scene, key, frame, scale, movements);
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

  /** `size` is 1 for yours. */
  constructor(scene: Scene, player: PlayerId, foot: Point, size: number, depth: number) {
    this.#scene = scene;
    this.#foot = foot;
    const add = (folder: Parameters<typeof villageSheet>[0], texture?: string) => {
      const { key, frame, size: own, pictureOf } = villageSheet(folder);
      const image = scene.add.image(foot.x, foot.y, texture ?? key, pictureOf('idle', 0));
      standOnFeet(image.setScale(own * size).setDepth(depth), frame);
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
   * tree to the side, in pixels.
   */
  update(
    grown: Grown,
    seconds: number,
    calm: boolean,
    face: { movement: string; phase: number } | null = null,
    shift = 0,
  ): void {
    const phase = calm ? 0 : (seconds / LOOP_SECONDS) % 1;
    const x = this.#foot.x + shift;
    this.#trunk.setX(x);
    for (const [element, bough] of this.#boughs) {
      const height = Math.min(HEIGHTS.length - 1, Math.max(0, Math.floor(grown[element])));
      if (height !== bough.height) {
        prepareBough(this.#scene, element, height);
        // Until its pictures are ready, it stays as it was.
        if (this.#scene.textures.exists(boughSheet(element, height).key)) {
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
  }
}

/** Game pixels per unit of the drawing, for your tree. */
export const TREE_SCALE = 0.4;
