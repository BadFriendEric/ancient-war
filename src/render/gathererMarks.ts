import type { GameObjects, Scene } from 'phaser';
import type { ElementType } from '../sim';
import { bake, type Frame, frameKey } from './bake';
import { drawSeed, drawSign, drawStrap, SIGN } from './drawings/evolving';
import { COMBINATIONS, type Learned, learnedKey } from './evolutions';
import type { Point } from './map';
import { COLORS } from './style';

/** Over all gatherers, whose depth is their y / 100,000. */
const ABOVE_ALL = 0.01;
/**
 * Behind everyone at the same site, because a sign is wider than a gatherer. The lowest place at a
 * site is less than this many pixels below the highest.
 */
const SIGN_BEHIND = 32;

const SEED = 'gatherer-seed';
const SIGNS = 'gatherer-sign';
const STRAP = 'gatherer-strap';
/** Turns around the chest, 70 units above the feet in the drawing. */
const STRAP_FRAME: Frame = { width: 28, height: 14, x: 14, y: 32 };
const CHEST = 70;
const SEED_FRAME: Frame = { width: 48, height: 68, x: 24, y: 172 };
/** Texture pixels per game pixel, so that something this small stays sharp. */
const SEED_SHARPNESS = 2;
const SEED_SECONDS = 2;
const SIGN_FRAME: Frame = { width: 86, height: 90, x: 43, y: 50 };
/** The same time as in the drawing, so that it repeats without a jump. */
const SIGN_MOVE = { count: 16, seconds: 2 };

/** `scale` is the size of a gatherer. */
export function createMarkArt(scene: Scene, scale: number): void {
  bake(
    scene,
    SIGNS,
    SIGN_FRAME,
    scale * SIGN.scale,
    COMBINATIONS.map((learned) => ({
      name: learnedKey(learned),
      count: SIGN_MOVE.count,
      paint: (g, phase) => {
        drawSign(g, learned, phase * SIGN_MOVE.seconds);
      },
    })),
  );
  bake(scene, STRAP, STRAP_FRAME, scale, [
    {
      name: 'strap',
      count: 1,
      paint: (g) => {
        drawStrap(g);
      },
    },
  ]);
  bake(
    scene,
    SEED,
    SEED_FRAME,
    scale * SEED_SHARPNESS,
    COMBINATIONS.map((learned) => ({
      name: learnedKey(learned),
      count: 1,
      paint: (g) => {
        drawSeed(g, learned, 0);
      },
    })),
  );
}

/** The sign sways with the body, but less. In degrees per radian. */
const SIGN_TURN = 26;

interface Look {
  feet: Point;
  facingLeft: boolean;
  /** How high it leaps now. */
  up: number;
  /** How far its chest has moved from where it is at rest, facing right, in units of the drawing. */
  chest: { x: number; y: number; turn: number };
  /** The elements it can evolve in now. */
  ready: Learned | null;
  /** The elements of the upgrade it brought. */
  evolved: Learned | null;
  seconds: number;
}

/** What shows that a gatherer can evolve, or has evolved. One for each gatherer on screen. */
export class GathererMark {
  /** Floats above everyone's heads, so that no crowd hides it. */
  readonly #seed: GameObjects.Image;
  /** On its back. */
  readonly #sign: GameObjects.Image;
  /** What holds the sign, across its chest. */
  readonly #strap: GameObjects.Image;

  readonly #scale: number;

  /** `scale` is the size of a gatherer. */
  constructor(scene: Scene, scale: number) {
    this.#scale = scale;
    this.#seed = scene.add
      .image(0, 0, SEED)
      .setOrigin(0.5, SEED_FRAME.y / SEED_FRAME.height)
      .setScale(1 / SEED_SHARPNESS)
      .setDepth(ABOVE_ALL);
    this.#sign = scene.add
      .image(0, 0, SIGNS)
      .setOrigin(SIGN_FRAME.x / SIGN_FRAME.width, SIGN_FRAME.y / SIGN_FRAME.height);
    this.#strap = scene.add.image(0, 0, STRAP);
  }

  update({ feet: { x, y }, facingLeft, up, chest, ready, evolved, seconds }: Look): void {
    this.#seed.setVisible(ready !== null);
    if (ready !== null) {
      const wave = Math.sin((seconds / SEED_SECONDS) * 2 * Math.PI);
      this.#seed
        .setFrame(frameKey(learnedKey(ready), 0), false, false)
        .setPosition(x, y - up + wave * 3);
    }
    this.#sign.setVisible(evolved !== null);
    this.#strap.setVisible(evolved !== null);
    if (evolved !== null) {
      const side = facingLeft ? -1 : 1;
      const [dx, dy] = [side * chest.x * this.#scale, chest.y * this.#scale - up];
      const frame = Math.floor(((seconds / SIGN_MOVE.seconds) % 1) * SIGN_MOVE.count);
      this.#sign
        .setFrame(frameKey(learnedKey(evolved), frame), false, false)
        .setPosition(x - side * 4 + dx, y - 46 + dy)
        .setAngle(side * chest.turn * SIGN_TURN)
        .setFlipX(facingLeft)
        .setDepth((y - SIGN_BEHIND) / 100_000);
      this.#strap
        .setPosition(x + dx, y - CHEST * this.#scale + dy)
        .setRotation(side * chest.turn)
        .setFlipX(facingLeft)
        .setDepth(y / 100_000 + 0.000_001);
    }
  }

  hide(): void {
    this.#seed.setVisible(false);
    this.#sign.setVisible(false);
    this.#strap.setVisible(false);
  }
}

/** Shows which gatherer is selected. */
export class SelectionMark {
  readonly #ring: GameObjects.Ellipse;
  readonly #arrow: GameObjects.Triangle;

  constructor(scene: Scene) {
    this.#ring = scene.add.ellipse(0, 0, 58, 21).setStrokeStyle(4, 0xffffff);
    this.#arrow = scene.add
      .triangle(0, 0, 0, 0, 26, 0, 13, 17, 0xffffff)
      .setStrokeStyle(4, COLORS.shade)
      .setDepth(ABOVE_ALL);
  }

  /** At the feet of a gatherer, or `null` to hide it. */
  update(feet: { x: number; y: number } | null): void {
    this.#ring.setVisible(feet !== null);
    this.#arrow.setVisible(feet !== null);
    if (feet === null) return;
    this.#ring.setPosition(feet.x, feet.y).setDepth(feet.y / 100_000 - 0.000_001);
    // Above the seed of someone who is ready.
    this.#arrow.setPosition(feet.x, feet.y - 100);
  }
}

/** Shows how close the best gatherer of a site is to being ready. */
export class SiteBar {
  static readonly #WIDTH = 64;
  readonly #back: GameObjects.Rectangle;
  readonly #fill: GameObjects.Rectangle;

  constructor(scene: Scene, x: number, y: number, element: ElementType) {
    const width = SiteBar.#WIDTH;
    this.#back = scene.add.rectangle(x, y, width + 4, 11, COLORS.shade);
    this.#fill = scene.add.rectangle(x - width / 2, y, width, 7, COLORS[element]).setOrigin(0, 0.5);
  }

  /** `null` if nobody here is learning. */
  update(share: number | null): void {
    this.#back.setVisible(share !== null);
    this.#fill.setVisible(share !== null).setScale(share ?? 0, 1);
  }
}
