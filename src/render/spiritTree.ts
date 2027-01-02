import type { GameObjects, Scene } from 'phaser';
import { ELEMENTS, type ElementType } from '../sim';
import { addPiece, type Piece, piecesIn } from './bake';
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
import { ENEMY_TREE, TREE } from './map';
import { bake } from './sheets';
import { outlinedTextStyle } from './style';
import { SIZES } from './sizes';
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
const MOUTH = -34 * SIZES.tree;
/** While the tree grows, it says how long in the middle of its crown. */
const TIMER = { x: TREE.x, y: TREE.y - 176 * SIZES.tree, depth: 0.011, fadeMs: 700, readyMs: 2200 };
const LEAVES = { count: 3, seconds: 8, wide: 155, from: -116, to: 8 };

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

export const treeLightSheet = piecesIn(LIGHTS, [
  ...Object.values(EYES),
  ...Object.values(CROWN),
  LEAF,
]);

export function createTreeArt(scene: Scene): void {
  createTreePictures(scene);
  bake(scene, treeLightSheet);
}

/**
 * The Spirit Tree in the middle of your village. It sleeps, wakes up while the light of a seed
 * climbs, and roars when the bud opens. The enemy's only sleeps.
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
  /** The element of the light that climbed up in the last frame. */
  #climbing: ElementType | null = null;
  #roar: { element: ElementType; at: number } | null = null;
  readonly #timer: GameObjects.Text;
  /** How clearly it shows that the tree grows, from 0 to 1. */
  #rests = 0;
  #grew = false;
  /** When it became ready for the next seed. */
  #readyAt = -Infinity;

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
    this.#timer = scene.add
      .text(TIMER.x, TIMER.y, '', outlinedTextStyle(26, '#eadcff'))
      .setOrigin(0.5)
      .setDepth(TIMER.depth);
    this.#leaves = Array.from({ length: LEAVES.count }, () =>
      scene.add.existing(addPiece(scene, LIGHTS, LEAF)).setDepth(DEPTH + 0.000_002),
    );
    // In front of the tree, but behind the gatherer who comes out.
    this.#pieces = new Pieces(scene, { ground: DEPTH + 0.000_003, air: DEPTH + 0.000_004 });
    this.#pieces.budget = 60;
  }

  /**
   * `grown` is how far the boughs of both trees have grown, yours first. `waking` is the light of a
   * seed on its way up to a bud, and how far it has come. `growing` says how much your tree has
   * grown since the last seed, from 0 to 1, and how many seconds are left.
   */
  update(
    grown: readonly [Grown, Grown] = [SLEEPING, SLEEPING],
    waking: { element: ElementType; share: number } | null = null,
    growing: { share: number; seconds: number } | null = null,
  ): void {
    const { now } = this.#scene.time;
    this.#pieces.update(this.#scene.game.loop.delta);

    const climbing = waking?.element ?? null;
    const share = waking?.share ?? 0;
    if (this.#climbing !== null && climbing === null) {
      const element = this.#climbing;
      this.#roar = { element, at: now };
      rush(
        this.#pieces,
        [element],
        { x: TREE.x, y: TREE.y + MOUTH },
        { x: TREE.x, y: TREE.y + 26 },
      );
    }
    this.#climbing = climbing;

    const roared = this.#roar === null ? 1 : (now - this.#roar.at) / ROAR_MS;
    const roaring = roared < 1 ? this.#roar : null;
    const element = roaring?.element ?? climbing;
    const calm = isCalm();
    const idle = calm ? 0 : (now / 1000 / IDLE_SECONDS) % 1;
    const movement = roaring !== null ? 'roar' : climbing !== null ? 'awake' : 'idle';
    // A set can bring its own pictures. Otherwise light is enough to wake the tree.
    const drawn = this.#picture.canWake;
    const face = drawn ? { movement, phase: roaring !== null ? roared : idle } : null;
    const trembles = !calm && (roaring !== null || share >= TREMBLES_FROM);
    const shift = trembles ? Math.sin(now / 27) * 1.2 : 0;
    this.#showGrowing(growing, climbing !== null || roaring !== null, now, calm);
    const filling = { share: growing?.share ?? 1, strength: this.#rests };
    this.#picture.update(grown[0], now / 1000, calm, face, shift, this.#rests > 0 ? filling : null);
    this.#enemy.update(grown[1], now / 1000, calm);

    const power = roaring !== null ? 1 - roared : climbing === null ? 0 : 0.35 + 0.65 * share;
    this.#shine(drawn ? null : element, power, now / 1000, calm);
    this.#dropLeaves(now / 1000, calm);
  }

  /** The tree first shows its new bud, and then goes dark until the light has risen again. */
  #showGrowing(
    growing: { seconds: number } | null,
    busy: boolean,
    now: number,
    calm: boolean,
  ): void {
    const change = this.#scene.game.loop.delta / TIMER.fadeMs;
    const rests = growing !== null && !busy;
    this.#rests = Math.min(1, Math.max(0, this.#rests + (rests ? change : -change)));
    if (this.#grew && growing === null) this.#readyAt = now;
    this.#grew = growing !== null;
    const since = (now - this.#readyAt) / TIMER.readyMs;
    if (growing !== null) {
      this.#timer
        .setText(`Next seed\n${Math.ceil(growing.seconds)} s`)
        .setScale(1)
        .setAlpha(this.#rests);
    } else {
      // It jumps once, like a basket that is full.
      const hop = calm ? 0 : Math.sin(Math.min(1, since * 5) * Math.PI) * 0.3;
      this.#timer
        .setText('Ready for\na seed!')
        .setScale(1 + hop)
        .setAlpha(Math.min(1, Math.max(0, (1 - since) * 3)));
    }
  }

  /** The eyes burn in the element, and leaves wake in its quarter of the crown. */
  #shine(shown: ElementType | null, power: number, seconds: number, calm: boolean): void {
    const pulse = calm ? 1 : 0.88 + 0.12 * Math.sin(seconds * Math.PI);
    for (const element of ELEMENTS) {
      const isHere = element === shown;
      this.#crown[element]
        .setVisible(isHere)
        .setAlpha(Math.min(1, power * 1.6) * (0.9 + 0.1 * pulse));
      for (const eyes of this.#eyes)
        eyes[element].setVisible(isHere).setAlpha(Math.min(1, power * 2) * pulse);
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
