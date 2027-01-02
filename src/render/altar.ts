import type { GameObjects, Scene } from 'phaser';
import { ELEMENTS, type ElementType } from '../sim';
import { frameAround, frameKey, RANKS } from './bake';
import { drawAltar } from './drawings/sacred';
import { isCalm } from './effects/calm';
import { Pieces } from './effects/Pieces';
import { rush } from './effects/rush';
import { type FileSheet, fileSheet } from './fileArt';
import { LODGE_SCALE } from './landArt';
import type { Point } from './map';
import { bake, bakeStill } from './sheets';
import { SIZES } from './sizes';

const KEY = 'altar';
const EMPTY = 'empty';
/** Texture pixels per game pixel. */
const SHARPNESS = 1.5;
const SCALE = LODGE_SCALE * SHARPNESS;
const FRAME = frameAround({ left: 130, up: 242, right: 130, down: 24 }, SCALE);
/** The same time as in the drawing, so that it repeats without a jump. */
const LOOP = { count: 12, seconds: 2 };
/** From the ground up to the bowl, in pixels. */
const BOWL = 34 * SIZES.lodge;

/** From an art set, or null if it has to be drawn. */
const filed = (): FileSheet | null => fileSheet(['altar']);

export const altarSheet = filed;

export function createAltarArt(scene: Scene): void {
  const files = filed();
  if (files !== null) {
    bakeStill(scene, files, RANKS.land);
    return;
  }
  const movements = () => [
    {
      name: EMPTY,
      count: 1,
      paint: (g: CanvasRenderingContext2D) => {
        drawAltar(g, null, 0);
      },
    },
    ...ELEMENTS.map((element) => ({
      name: element,
      count: LOOP.count,
      paint: (g: CanvasRenderingContext2D, phase: number) => {
        drawAltar(g, element, phase);
      },
    })),
  ];
  bake(scene, { key: KEY, frame: FRAME, scale: SCALE, movements });
}

/** Your element, alive in a bowl of stone. It flares when another element takes the lead. */
export class Altar {
  readonly #scene: Scene;
  readonly #foot: Point;
  readonly #picture: GameObjects.Image;
  readonly #files = filed();
  readonly #pieces: Pieces;
  #element: ElementType | null = null;

  constructor(scene: Scene, foot: Point) {
    this.#scene = scene;
    this.#foot = foot;
    const { key, frame, size } = this.#files ?? { key: KEY, frame: FRAME, size: 1 / SHARPNESS };
    this.#picture = scene.add
      .image(foot.x, foot.y, key, this.#files?.pictureOf('idle', 0) ?? frameKey(EMPTY, 0))
      .setOrigin(frame.x / frame.width, frame.y / frame.height)
      .setScale(size * SIZES.lodge);
    this.#pieces = new Pieces(scene, { ground: 0.0001, air: 0.006 });
    this.#pieces.budget = 40;
  }

  /** `leaders` are all elements you have gathered most. None before anyone gathers. */
  update(leaders: readonly ElementType[]): void {
    this.#pieces.update(this.#scene.game.loop.delta);
    const [leader] = leaders;
    // As long as two are equal, the one from before stays.
    if (leader !== undefined && (this.#element === null || !leaders.includes(this.#element))) {
      this.#element = leader;
      const { x, y } = this.#foot;
      rush(this.#pieces, [leader], { x, y: y - BOWL }, this.#foot);
    }
    if (this.#element === null) return;
    const phase = isCalm() ? 0.25 : (this.#scene.time.now / 1000 / LOOP.seconds) % 1;
    const frame =
      this.#files?.pictureOf(this.#element, phase) ??
      frameKey(this.#element, Math.floor(phase * LOOP.count));
    this.#picture.setFrame(frame, false, false);
  }
}
