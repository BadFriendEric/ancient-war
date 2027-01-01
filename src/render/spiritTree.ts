import type { GameObjects, Scene } from 'phaser';
import { type DeepReadonly, ELEMENTS, type ElementType, type Gatherer, UPGRADES } from '../sim';
import { addPiece, bakePieces, type Piece } from './bake';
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
import { ENEMY_TREE, TREE } from './map';
import { createTreePictures, TREE_SCALE as SCALE, TreePicture } from './treePicture';
import { type Grown, SLEEPING } from './treePlan';

const LIGHTS = 'tree-lights';
/** The enemy's tree, compared with yours. */
const ENEMY_SIZE = 0.625;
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
  createTreePictures(scene);
  bakePieces(scene, LIGHTS, [...Object.values(EYES), ...Object.values(CROWN), LEAF]);
}

/**
 * The Spirit Tree in the middle of your village. It sleeps, wakes up while someone evolves inside,
 * and roars them out. The enemy's only sleeps.
 */
export class SpiritTree {
  readonly #scene: Scene;
  readonly #picture: TreePicture;
  readonly #enemy: TreePicture;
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
    this.#enemy = new TreePicture(scene, 1, ENEMY_TREE, ENEMY_SIZE, 0.000_01);
    this.#picture = new TreePicture(scene, 0, TREE, 1, DEPTH);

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

  /**
   * `guest` is whoever evolves or is on the way here, and `share` how much of that is done. `grown`
   * is how far the boughs of both trees have grown, yours first.
   */
  update(
    guest: DeepReadonly<Gatherer> | undefined,
    share: number,
    grown: readonly [Grown, Grown] = [SLEEPING, SLEEPING],
  ): void {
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
    const drawn = this.#picture.canWake;
    const face = drawn ? { movement, phase: roaring !== null ? roared : idle } : null;
    const trembles = !calm && (roaring !== null || share >= TREMBLES_FROM);
    const shift = trembles ? Math.sin(now / 27) * 1.2 : 0;
    this.#picture.update(grown[0], now / 1000, calm, face, shift);
    this.#enemy.update(grown[1], now / 1000, calm);

    const power = roaring !== null ? 1 - roared : inside === null ? 0 : 0.35 + 0.65 * share;
    this.#shine(drawn ? null : elements, power, now / 1000, calm);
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
