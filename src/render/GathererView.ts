import type { GameObjects, Scene } from 'phaser';
import {
  type DeepReadonly,
  ELEMENTS,
  type ElementType,
  type Gatherer,
  isReady,
  type PlayerView,
  type Rules,
  offeredUpgrades,
  UPGRADES,
  waiting,
  walkTicks,
  workersAt,
} from '../sim';
import { bake, type Frame, frameKey } from './bake';
import { drawFigure } from './drawings/drawFigure';
import { drawStrap } from './drawings/evolving';
import { type Pose, poseOf } from './drawings/poses';
import { createMarkArt, GathererMark, SelectionMark } from './gathererMarks';
import { type Spots, updateSpots } from './gathererSpots';
import type { Standing } from './gathererTaps';
import { isCalm } from './effects/calm';
import { PLACES, PLOTS, type Point, SITES } from './map';
import { swayOf } from './unitMotion';

const FRAME: Frame = { width: 108, height: 78, x: 54, y: 68 };
/** With this, `BODY` in `gathererTaps.ts` is the middle of a gatherer. */
export const GATHERER_SCALE = 0.36;
const WORK = { name: 'work', count: 18, seconds: 2.4 };
const WALK = { name: 'walk', count: 10, seconds: 0.7 };
/** One picture of the walk, for those who wait. They change their cloak each time. */
const WAIT = { name: 'walk', count: 1, seconds: 1.2 };
/** Where they stand at a site, from its middle to their feet. As far apart as possible. */
const PLACES_AT_SITE = [
  { x: -57, y: 4 },
  { x: 57, y: 4 },
  { x: -31, y: 21 },
  { x: 31, y: 21 },
  { x: 0, y: 34 },
] as const;
/** How far down the path between two sites bends, so that nobody walks through what they gather. */
const PATH = 30;
/** Where they drum for a building, from the middle of its plot. */
const AT_BUILDING: Point = { x: 36, y: 40 };
/** Where they wait to be sent, around the great lodge. Clear of the areas that react to taps. */
const WAITING: readonly Point[] = [
  { x: 156, y: 640 },
  { x: 156, y: 704 },
  { x: 100, y: 708 },
  { x: 44, y: 704 },
];
const LODGE_DOOR: Point = { x: PLACES.lodge.x, y: PLACES.lodge.y + 34 };

/** The cloak shows where it works. Whoever has evolved wears a strap for the sign on its back. */
const textureKey = (element: ElementType, evolved: boolean) =>
  `gatherer-${element}${evolved ? '-evolved' : ''}`;

export function createGathererArt(scene: Scene): void {
  for (const element of ELEMENTS) {
    for (const evolved of [false, true]) {
      const paint = (g: CanvasRenderingContext2D, pose: Pose) => {
        drawFigure(g, 'gatherer', pose, element);
        if (evolved) drawStrap(g);
      };
      bake(scene, textureKey(element, evolved), FRAME, GATHERER_SCALE, [
        {
          ...WORK,
          paint: (g, phase) => {
            paint(g, poseOf('gatherer', 'attack', phase, phase * 2));
          },
        },
        {
          ...WALK,
          paint: (g, phase) => {
            paint(g, poseOf('gatherer', 'walk', phase, phase));
          },
        },
      ]);
    }
  }
  createMarkArt(scene, GATHERER_SCALE);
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
  readonly #selection: SelectionMark;
  /** Everyone on screen now, to find out who was tapped. */
  standing: Standing[] = [];
  readonly #walks = new Map<number, { to: ElementType | 'lodge' | number; start: Point }>();

  constructor(scene: Scene) {
    this.#scene = scene;
    this.#selection = new SelectionMark(scene);
  }

  /** Call every frame. `alpha` is how far time is between the last tick and the next. */
  update(
    own: PlayerView['own'],
    rules: DeepReadonly<Rules>,
    selected: number | null,
    alpha: number,
  ): void {
    const { gatherers } = own;
    this.standing = [];
    const seconds = this.#scene.time.now / 1000;
    let used = 0;
    const show = (
      gatherer: DeepReadonly<Gatherer>,
      element: ElementType,
      movement: typeof WORK,
      [x, y]: readonly [number, number],
      facingLeft: boolean,
    ) => {
      const texture = textureKey(element, gatherer.evolved !== null);
      const picture = (this.#pictures[used] ??= this.#scene.add
        .image(0, 0, texture)
        .setOrigin(0.5, FRAME.y / FRAME.height));
      // Neighbours move at different moments.
      const phase = (seconds / movement.seconds + gatherer.id * 0.37) % 1;
      picture
        .setTexture(texture, frameKey(movement.name, Math.floor(phase * movement.count)))
        .setPosition(x, y)
        .setFlipX(facingLeft)
        .setDepth(y / 100_000)
        .setVisible(true);
      // Those who wait have a single picture, so they breathe like units do.
      const { stretch, tilt } =
        movement === WORK || isCalm()
          ? { stretch: 1, tilt: 0 }
          : swayOf(movement === WALK ? 'walk' : 'idle', phase);
      picture.setScale(1, stretch).setAngle(tilt);
      const mark = (this.#marks[used] ??= new GathererMark(this.#scene));
      const [offered] = isReady(gatherer, own) ? offeredUpgrades(gatherer, own) : [];
      mark.update({
        feet: { x, y },
        facingLeft,
        // Up and down with every step.
        bob: movement === WALK ? Math.sin(phase * Math.PI * 4) : 0,
        ready: offered === undefined ? null : UPGRADES[offered].elements,
        evolved: gatherer.evolved === null ? null : UPGRADES[gatherer.evolved].elements,
        // Not all seeds float in step.
        seconds: seconds + gatherer.id * 0.37,
      });
      this.#last.set(gatherer.id, { x, y });
      const site = movement === WORK && gatherer.fortifying === null ? element : null;
      this.standing.push({ id: gatherer.id, x, y, site });
      used += 1;
    };

    waiting(gatherers).forEach((gatherer, i) => {
      // In every colour, because they could still go anywhere.
      const cloak = ELEMENTS[Math.floor(seconds / WAIT.seconds) % ELEMENTS.length] ?? 'fire';
      const { x, y } = WAITING[i % WAITING.length] ?? PLACES.lodge;
      show(gatherer, cloak, WAIT, [x, y], false);
    });
    const workers = ELEMENTS.flatMap((element) =>
      workersAt(gatherers, element).map((gatherer) => ({ gatherer, element })),
    );
    updateSpots(
      this.#spots,
      // Whoever is on the way walks straight to a spot of their own.
      [...workers.map(({ gatherer }) => gatherer), ...gatherers.filter(isHeadingToSite)],
    );
    for (const { gatherer, element } of workers) {
      const { x, y } = this.#spotAt(element, gatherer.id);
      show(gatherer, element, WORK, [x, y], x > SITES[element].x);
    }
    for (const gatherer of gatherers) {
      const { id, at, walking, evolving, fortifying } = gatherer;
      if (at === null) continue;
      if (fortifying?.arrived) {
        this.#walks.delete(id);
        const { x, y } = atBuilding(fortifying.slot);
        show(gatherer, at, WORK, [x, y], true);
        continue;
      }
      const ticksLeft =
        walking?.ticksLeft ?? evolving?.walkTicksLeft ?? fortifying?.walkTicksLeft ?? 0;
      const to = fortifying?.slot ?? (evolving === null ? at : 'lodge');
      if (walking === null && fortifying === null && ticksLeft === 0) {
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
      const target =
        to === 'lodge'
          ? LODGE_DOOR
          : typeof to === 'number'
            ? atBuilding(to)
            : this.#spotAt(to, id);
      // Drawn between the last two ticks, like the units on the road.
      const left = ticksLeft + 1 - alpha;
      const share = 1 - Math.min(1, left / Math.max(1, walkTicks(own, rules)));
      const between = (from: number, until: number) => from + (until - from) * share;
      const betweenSites = isHeadingToSite(gatherer) && isSite(walking?.from);
      const bend = betweenSites ? Math.sin(share * Math.PI) * PATH : 0;
      show(
        gatherer,
        cloakOf(gatherer, at),
        WALK,
        [between(start.x, target.x), between(start.y, target.y) + bend],
        target.x < start.x,
      );
    }
    this.#selection.update(this.standing.find(({ id }) => id === selected) ?? null);
    for (const picture of this.#pictures.slice(used)) picture.setVisible(false);
    for (const mark of this.#marks.slice(used)) mark.hide();
  }

  /** Where a gatherer stands at a site, down to its feet. */
  #spotAt(element: ElementType, id: number): Point {
    const { x, y } = SITES[element];
    const i = this.#spots.get(id)?.spot ?? 0;
    // Testing mode allows more than there are places for, so they start again a bit higher.
    const place = PLACES_AT_SITE[i % PLACES_AT_SITE.length] ?? PLACES_AT_SITE[0];
    const higher = Math.floor(i / PLACES_AT_SITE.length) * 12;
    return { x: x + place.x + higher, y: y + place.y - higher };
  }
}

const isHeadingToSite = ({ walking, evolving, fortifying }: DeepReadonly<Gatherer>): boolean =>
  walking !== null && evolving === null && fortifying === null;

const isSite = (place: string | undefined): boolean =>
  ELEMENTS.some((element) => element === place);

function atBuilding(slot: number): Point {
  const { x, y } = PLOTS[slot] ?? PLACES.lodge;
  return { x: x + AT_BUILDING.x, y: y + AT_BUILDING.y };
}

/** The element whose colours someone wears on the way. */
function cloakOf(
  { walking, evolving, learned }: DeepReadonly<Gatherer>,
  at: ElementType,
): ElementType {
  // To the lodge in the colours of what they learned.
  if (evolving !== null) return learned.at(-1) ?? at;
  const from = walking?.from ?? at;
  return from === 'lodge' || from === 'building' ? at : from;
}
