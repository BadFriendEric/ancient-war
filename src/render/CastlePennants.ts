import type { GameObjects, Scene } from 'phaser';
import type { DeepReadonly, ElementType } from '../sim';
import { bake, type Frame, frameKey } from './bake';
import { drawPennants } from './drawings/evolving';
import { Pieces } from './effects/Pieces';
import { rush } from './effects/rush';
import type { Point } from './map';

const FRAME: Frame = { width: 164, height: 72, x: 82, y: 140 };
/** The same time as in the drawing, so that it repeats without a jump. */
const WAVE = { name: 'wave', count: 12, seconds: 2 };
const ARRIVE = { name: 'arrive', count: 12, ms: 700 };

/**
 * A line of pennants between the towers of a castle, one for each gatherer who has evolved, with
 * the elements they had learned. The castle flares when one arrives.
 */
export class CastlePennants {
  readonly #scene: Scene;
  readonly #doorstep: Point;
  readonly #scale: number;
  readonly #key: string;
  readonly #pieces: Pieces;
  #picture: GameObjects.Image | null = null;
  #shown = 0;
  #arrivedAt = 0;

  /** `doorstep` and `scale` are those of the castle. */
  constructor(scene: Scene, player: number, doorstep: Point, scale: number) {
    this.#scene = scene;
    this.#doorstep = doorstep;
    this.#scale = scale;
    this.#key = `pennants-${player}`;
    this.#pieces = new Pieces(scene, { ground: 0.0001, air: 0.0002 });
    this.#pieces.budget = 60;
  }

  update(evolutions: DeepReadonly<ElementType[][]>): void {
    const { now } = this.#scene.time;
    this.#pieces.update(this.#scene.game.loop.delta);
    if (evolutions.length !== this.#shown) {
      this.#shown = evolutions.length;
      this.#arrivedAt = now;
      this.#redraw(evolutions);
      const { x, y } = this.#doorstep;
      const newest = evolutions.at(-1);
      if (newest) rush(this.#pieces, newest, { x, y: y - 90 }, { x, y });
    }
    if (this.#picture === null) return;
    const arrival = (now - this.#arrivedAt) / ARRIVE.ms;
    const { name, count } = arrival < 1 ? ARRIVE : WAVE;
    const share = arrival < 1 ? arrival : (now / 1000 / WAVE.seconds) % 1;
    this.#picture.setFrame(frameKey(name, Math.floor(share * count)), false, false);
  }

  /** Every line is different, so it is only drawn once it is needed. */
  #redraw(evolutions: DeepReadonly<ElementType[][]>): void {
    this.#picture?.destroy();
    this.#picture = null;
    const { textures } = this.#scene;
    if (textures.exists(this.#key)) textures.remove(this.#key);
    if (evolutions.length === 0) return;
    bake(this.#scene, this.#key, FRAME, this.#scale, [
      {
        ...WAVE,
        paint: (g, phase) => {
          drawPennants(g, evolutions, phase * WAVE.seconds);
        },
      },
      {
        ...ARRIVE,
        paint: (g, phase) => {
          drawPennants(g, evolutions, 0, phase);
        },
      },
    ]);
    const { x, y } = this.#doorstep;
    this.#picture = this.#scene.add
      .image(x, y, this.#key, frameKey(WAVE.name, 0))
      .setOrigin(FRAME.x / FRAME.width, FRAME.y / FRAME.height)
      .setDepth(0.00001);
  }
}
