import type { GameObjects, Scene } from 'phaser';
import { type DeepReadonly, ELEMENTS, type ElementType, type PlayerView, type Rules } from '../sim';
import { bake, type Frame, frameKey } from './bake';
import { drawFigure } from './drawings/drawFigure';
import { poseOf } from './drawings/poses';
import { SITES } from './map';
import { followWalkers, type Whereabouts } from './walkers';

const FRAME: Frame = { width: 92, height: 66, x: 46, y: 58 };
const SCALE = 0.31;
const WORK = { name: 'work', count: 18, seconds: 2.4 };
const WALK = { name: 'walk', count: 10, seconds: 0.7 };
/** More than this at one site would hide it. The number below still counts them all. */
const MOST_SHOWN = 8;
/** From the middle of a site down to the feet of those who walk past. */
const PATH = 34;

const textureKey = (element: ElementType) => `gatherer-${element}`;

export function createGathererArt(scene: Scene): void {
  for (const element of ELEMENTS) {
    bake(scene, textureKey(element), FRAME, SCALE, [
      {
        ...WORK,
        paint: (g, phase) => {
          drawFigure(g, 'gatherer', poseOf('gatherer', 'attack', phase, phase * 2), element);
        },
      },
      {
        ...WALK,
        paint: (g, phase) => {
          drawFigure(g, 'gatherer', poseOf('gatherer', 'walk', phase, phase), element);
        },
      },
    ]);
  }
}

/** Your gatherers, at work and on their way to another site. */
export class GathererView {
  readonly #scene: Scene;
  /** Reused every frame. */
  readonly #pictures: GameObjects.Image[] = [];
  #whereabouts: Whereabouts | null = null;

  constructor(scene: Scene) {
    this.#scene = scene;
  }

  update(own: PlayerView['own'], rules: DeepReadonly<Rules>): void {
    this.#whereabouts = followWalkers(own, this.#whereabouts);
    const { gatherers, walkers } = this.#whereabouts;
    const seconds = this.#scene.time.now / 1000;
    let used = 0;
    const show = (
      element: ElementType,
      movement: typeof WORK,
      [x, y]: readonly [number, number],
      facingLeft: boolean,
    ) => {
      const picture = (this.#pictures[used] ??= this.#scene.add
        .image(0, 0, textureKey(element))
        .setOrigin(0.5, FRAME.y / FRAME.height));
      // Neighbours move at different moments.
      const phase = (seconds / movement.seconds + used * 0.37) % 1;
      picture
        .setTexture(
          textureKey(element),
          frameKey(movement.name, Math.floor(phase * movement.count)),
        )
        .setPosition(x, y)
        .setFlipX(facingLeft)
        .setDepth(y / 100_000)
        .setVisible(true);
      used += 1;
    };

    for (const element of ELEMENTS) {
      const { x, y } = SITES[element];
      const shown = Math.min(gatherers[element], MOST_SHOWN);
      for (let i = 0; i < shown; i++) {
        // From the outside in, on both sides of the site and facing it.
        const left = i % 2 === 0;
        const inward = Math.floor(i / 2);
        const away = 52 - (inward % 2) * 24;
        show(element, WORK, [x + (left ? -away : away), y + 12 + inward * 6], !left);
      }
    }
    for (const { from, to, ticksLeft } of walkers) {
      const target = SITES[to];
      // If nobody saw it leave, it comes from the champion's side of the meadow.
      const start = from === null ? { x: 85, y: target.y } : SITES[from];
      const share = 1 - Math.min(1, ticksLeft / Math.max(1, rules.gathererWalkTicks));
      const x = start.x + (target.x - start.x) * share;
      show(from ?? to, WALK, [x, target.y + PATH], target.x < start.x);
    }
    for (const picture of this.#pictures.slice(used)) picture.setVisible(false);
  }
}
