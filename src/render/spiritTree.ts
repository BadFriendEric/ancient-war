import type { GameObjects, Scene } from 'phaser';
import { type DeepReadonly, ELEMENTS, type ElementType, type Gatherer, UPGRADES } from '../sim';
import { addPiece, bakePieces, bakeStill, type Piece, RANKS } from './bake';
import {
  drawTreeEye,
  drawTreeLeaf,
  drawTreeLight,
  QUARTERS,
  TREE_EYES,
} from './drawings/fine/tree';
import { isCalm } from './effects/calm';
import { Pieces } from './effects/Pieces';
import { rush } from './effects/rush';
import type { Learned } from './evolutions';
import { standOnFeet } from './fileArt';
import { ENEMY_TREE, type Point, TREE } from './map';
import { villageSheet } from './villageSheet';

const LIGHTS = 'tree-lights';
/** Game pixels per unit of the drawing, for your tree. */
const SCALE = 0.4;
const IDLE_SECONDS = 2;
const ROAR_MS = 1100;
const TREMBLES_FROM = 0.85;
/** Like everyone who stands on the land, so that gatherers can walk behind it and in front of it. */
const DEPTH = TREE.y / 100_000;
/** Between its jaws, from its foot. */
const MOUTH = -34;
const LEAVES = { count: 3, seconds: 8, wide: 200, from: -150, to: 10 };

const around = (r: number) => ({ left: r, up: r, right: r, down: r });
const EYES = piecesOf('eye', 64, drawTreeEye);
const CROWN = piecesOf('crown', 260, drawTreeLight);
const LEAF: Piece = { name: 'leaf', extent: around(13), scale: 1, paint: drawTreeLeaf };

function piecesOf(
  name: string,
  reach: number,
  paint: (g: CanvasRenderingContext2D, element: ElementType) => void,
): Record<ElementType, Piece> {
  const pieceOf = (element: ElementType): Piece => ({
    name: `${element}-${name}`,
    extent: around(reach),
    scale: 2 * SCALE,
    paint: (g) => {
      paint(g, element);
    },
  });
  return {
    fire: pieceOf('fire'),
    water: pieceOf('water'),
    earth: pieceOf('earth'),
    air: pieceOf('air'),
  };
}

export function createTreeArt(scene: Scene): void {
  for (const folder of ['spirit-tree', 'spirit-tree-enemy'] as const) {
    const { key, frame, scale, movements } = villageSheet(folder);
    bakeStill(scene, key, frame, scale, movements(), RANKS.land);
  }
  bakePieces(scene, LIGHTS, [...Object.values(EYES), ...Object.values(CROWN), LEAF]);
}

/**
 * The Spirit Tree in the middle of your village. It sleeps, wakes up while someone evolves inside,
 * and roars them out. The enemy's only sleeps.
 */
export class SpiritTree {
  readonly #scene: Scene;
  readonly #sheet = villageSheet('spirit-tree');
  readonly #picture: GameObjects.Image;
  readonly #enemy: GameObjects.Image;
  /** Over both eyes, for each element. */
  readonly #eyes: Record<ElementType, GameObjects.Image>[];
  readonly #crown: Record<ElementType, GameObjects.Image>;
  readonly #leaves: GameObjects.Image[];
  readonly #pieces: Pieces;
  /** Who was inside in the last frame, and the elements of their upgrade. */
  #inside: { id: number; elements: Learned } | null = null;
  #roar: { elements: Learned; at: number } | null = null;

  constructor(scene: Scene) {
    this.#scene = scene;
    const add = (folder: 'spirit-tree' | 'spirit-tree-enemy', { x, y }: Point) => {
      const { key, frame, size, pictureOf } = villageSheet(folder);
      const picture = scene.add.image(x, y, key, pictureOf('idle', 0)).setScale(size);
      standOnFeet(picture, frame);
      return picture;
    };
    this.#enemy = add('spirit-tree-enemy', ENEMY_TREE).setDepth(0.000_01);
    this.#picture = add('spirit-tree', TREE).setDepth(DEPTH);

    const light = (piece: Piece, [x, y]: readonly [number, number]) => {
      const image = addPiece(scene, LIGHTS, piece);
      scene.add.existing(image);
      return image
        .setPosition(TREE.x + x * SCALE, TREE.y + y * SCALE)
        .setScale(image.scale * SCALE)
        .setDepth(DEPTH + 0.000_001)
        .setVisible(false);
    };
    const each = (paint: (element: ElementType) => GameObjects.Image) => ({
      fire: paint('fire'),
      water: paint('water'),
      earth: paint('earth'),
      air: paint('air'),
    });
    this.#crown = each((element) => light(CROWN[element], QUARTERS[element]));
    this.#eyes = TREE_EYES.map((place) => each((element) => light(EYES[element], place)));
    this.#leaves = Array.from({ length: LEAVES.count }, () =>
      scene.add.existing(addPiece(scene, LIGHTS, LEAF)).setDepth(DEPTH + 0.000_002),
    );
    // In front of the tree, but behind the gatherer who comes out.
    this.#pieces = new Pieces(scene, { ground: DEPTH + 0.000_003, air: DEPTH + 0.000_004 });
    this.#pieces.budget = 60;
  }

  /** `guest` is whoever evolves or is on the way here, and `share` how much of that is done. */
  update(guest: DeepReadonly<Gatherer> | undefined, share: number): void {
    const { now } = this.#scene.time;
    this.#pieces.update(this.#scene.game.loop.delta);

    const evolving = guest?.evolving ?? null;
    const inside =
      guest === undefined || evolving === null || evolving.walkTicksLeft > 0
        ? null
        : { id: guest.id, elements: UPGRADES[evolving.upgrade].elements };
    if (this.#inside !== null && this.#inside.id !== inside?.id) {
      const { elements } = this.#inside;
      this.#roar = { elements, at: now };
      rush(this.#pieces, elements, { x: TREE.x, y: TREE.y + MOUTH }, { x: TREE.x, y: TREE.y + 26 });
    }
    this.#inside = inside;

    const roared = this.#roar === null ? 1 : (now - this.#roar.at) / ROAR_MS;
    const roaring = roared < 1 ? this.#roar : null;
    const elements = roaring?.elements ?? inside?.elements ?? null;
    const calm = isCalm();
    const idle = calm ? 0 : (now / 1000 / IDLE_SECONDS) % 1;
    const movement = roaring !== null ? 'roar' : inside !== null ? 'awake' : 'idle';
    // A set can bring its own pictures. Otherwise light is enough to wake the tree.
    const drawn = this.#sheet.has('awake');
    const picture = this.#sheet.pictureOf(
      drawn ? movement : 'idle',
      drawn && roaring !== null ? roared : idle,
    );
    this.#picture.setFrame(picture, false, false);
    this.#enemy.setFrame(villageSheet('spirit-tree-enemy').pictureOf('idle', idle), false, false);

    const power = roaring !== null ? 1 - roared : inside === null ? 0 : 0.35 + 0.65 * share;
    this.#shine(drawn ? null : elements, power, now / 1000, calm);
    const trembles = !calm && (roaring !== null || share >= TREMBLES_FROM);
    this.#picture.setX(TREE.x + (trembles ? Math.sin(now / 27) * 1.2 : 0));
    this.#dropLeaves(now / 1000, calm);
  }

  /** The eyes burn in the elements, and leaves wake in their quarters of the crown. */
  #shine(elements: Learned | null, power: number, seconds: number, calm: boolean): void {
    const pulse = calm ? 1 : 0.88 + 0.12 * Math.sin(seconds * Math.PI);
    for (const element of ELEMENTS) {
      const isHere = elements?.some((one) => one === element) ?? false;
      this.#crown[element]
        .setVisible(isHere)
        .setAlpha(Math.min(1, power * 1.6) * (0.9 + 0.1 * pulse));
      this.#eyes.forEach((eyes, side) => {
        const own = elements?.[side] ?? elements?.[0];
        eyes[element].setVisible(own === element).setAlpha(Math.min(1, power * 2) * pulse);
      });
    }
  }

  /** A few leaves come loose. */
  #dropLeaves(seconds: number, calm: boolean): void {
    this.#leaves.forEach((leaf, i) => {
      const time = seconds / LEAVES.seconds + i / LEAVES.count;
      const fall = time % 1;
      // Each falls somewhere else.
      const x = ((Math.floor(time) * 0.37 + i * 0.29) % 1) - 0.5;
      leaf
        .setVisible(!calm)
        .setPosition(
          TREE.x + x * LEAVES.wide + Math.sin(fall * 9) * 10 + fall * 24,
          TREE.y + LEAVES.from + fall * (LEAVES.to - LEAVES.from),
        )
        .setScale(SCALE)
        .setRotation(fall * 7)
        .setAlpha(Math.sin(fall * Math.PI));
    });
  }
}
