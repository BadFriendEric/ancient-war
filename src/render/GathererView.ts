import type { GameObjects, Scene } from 'phaser';
import {
  type DeepReadonly,
  ELEMENTS,
  type ElementType,
  type Gatherer,
  isReady,
  type PlayerView,
  type Rules,
  walkTicks,
  workersAt,
} from '../sim';
import { bake, type Frame, frameKey } from './bake';
import { drawFigure } from './drawings/drawFigure';
import { poseOf } from './drawings/poses';
import { GathererMark } from './gathererMarks';
import { type Spots, updateSpots } from './gathererSpots';
import { PLACES, type Point, SITES } from './map';

const FRAME: Frame = { width: 92, height: 66, x: 46, y: 58 };
const SCALE = 0.31;
const WORK = { name: 'work', count: 18, seconds: 2.4 };
const WALK = { name: 'walk', count: 10, seconds: 0.7 };
/** More than this at one site would hide it. The number below still counts them all. */
const MOST_SHOWN = 8;
/** From the middle of a site down to the feet of those who walk past. */
const PATH = 34;
const LODGE_DOOR: Point = { x: PLACES.lodge.x, y: PLACES.lodge.y + 34 };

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
  readonly #marks: GathererMark[] = [];
  readonly #spots: Spots = new Map();
  /** Where each gatherer was last drawn, so that a new walk starts there. */
  readonly #last = new Map<number, Point>();
  readonly #walks = new Map<number, { to: ElementType | 'lodge'; start: Point }>();

  constructor(scene: Scene) {
    this.#scene = scene;
  }

  update(own: PlayerView['own'], rules: DeepReadonly<Rules>): void {
    const { gatherers } = own;
    const seconds = this.#scene.time.now / 1000;
    let used = 0;
    const show = (
      gatherer: DeepReadonly<Gatherer>,
      element: ElementType,
      movement: typeof WORK,
      [x, y]: readonly [number, number],
      facingLeft: boolean,
    ) => {
      const picture = (this.#pictures[used] ??= this.#scene.add
        .image(0, 0, textureKey(element))
        .setOrigin(0.5, FRAME.y / FRAME.height));
      // Neighbours move at different moments.
      const phase = (seconds / movement.seconds + gatherer.id * 0.37) % 1;
      picture
        .setTexture(
          textureKey(element),
          frameKey(movement.name, Math.floor(phase * movement.count)),
        )
        .setPosition(x, y)
        .setFlipX(facingLeft)
        .setDepth(y / 100_000)
        .setVisible(true);
      const mark = (this.#marks[used] ??= new GathererMark(this.#scene));
      const marks = gatherer.evolved === null ? [] : gatherer.learned;
      mark.update(x, y, isReady(gatherer, own), marks, seconds);
      this.#last.set(gatherer.id, { x, y });
      used += 1;
    };

    const workers = ELEMENTS.flatMap((element) => workersAt(gatherers, element));
    updateSpots(this.#spots, workers);
    for (const gatherer of workers) {
      const element = gatherer.at;
      const { x, y } = SITES[element];
      const i = this.#spots.get(gatherer.id)?.spot ?? 0;
      if (i < MOST_SHOWN) {
        // From the outside in, on both sides of the site and facing it.
        const left = i % 2 === 0;
        const inward = Math.floor(i / 2);
        const away = 52 - (inward % 2) * 24;
        show(gatherer, element, WORK, [x + (left ? -away : away), y + 12 + inward * 6], !left);
      }
    }
    for (const gatherer of gatherers) {
      const { id, at, walking, learned, evolving } = gatherer;
      const ticksLeft = walking?.ticksLeft ?? evolving?.walkTicksLeft ?? 0;
      const to = evolving === null ? at : 'lodge';
      if (walking === null && ticksLeft === 0) {
        this.#walks.delete(id);
        // Whoever leaves the lodge starts at its door.
        if (evolving !== null) this.#last.set(id, LODGE_DOOR);
        continue;
      }
      let walk = this.#walks.get(id);
      if (walk?.to !== to) {
        walk = { to, start: this.#last.get(id) ?? LODGE_DOOR };
        this.#walks.set(id, walk);
      }
      const { start } = walk;
      const target = to === 'lodge' ? LODGE_DOOR : { x: SITES[to].x, y: SITES[to].y + PATH };
      const share = 1 - Math.min(1, ticksLeft / Math.max(1, walkTicks(own, rules)));
      const between = (from: number, until: number) => from + (until - from) * share;
      const from = walking?.from;
      show(
        gatherer,
        // To the lodge in the colours of what they learned.
        from === undefined ? (learned.at(-1) ?? at) : from === 'lodge' ? at : from,
        WALK,
        [between(start.x, target.x), between(start.y, target.y)],
        target.x < start.x,
      );
    }
    for (const picture of this.#pictures.slice(used)) picture.setVisible(false);
    for (const mark of this.#marks.slice(used)) mark.hide();
  }
}
