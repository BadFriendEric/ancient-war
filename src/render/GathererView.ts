import type { GameObjects, Scene } from 'phaser';
import {
  type DeepReadonly,
  ELEMENTS,
  type ElementType,
  type Gatherer,
  isReady,
  learningShare,
  type PlayerView,
  type Rules,
  offeredUpgrades,
  TICK_RATE,
  UPGRADES,
  waiting,
  walkTicks,
  workersAt,
} from '../sim';
import { bakeStill, type Frame, frameKey, type Movement, RANKS } from './bake';
import { chestMove, drawFigure, strideOf } from './drawings/drawFigure';
import { type Action, poseOf } from './drawings/poses';
import { fileSheet, standOnFeet } from './fileArt';
import { type Gait, gaitOf, leapAt, settling } from './gait';
import { createMarkArt, GathererMark, SelectionMark } from './gathererMarks';
import { LearningRing } from './LearningRing';
import { type Spots, updateSpots } from './gathererSpots';
import type { Standing } from './gathererTaps';
import { isCalm } from './effects/calm';
import { PLACES, PLOTS, type Point, SITES } from './map';
import { swayOf } from './unitMotion';

const FRAME: Frame = { width: 108, height: 78, x: 54, y: 68 };
/** With this, `BODY` in `gathererTaps.ts` is the middle of a gatherer. */
export const GATHERER_SCALE = 0.36;
/** Many small pictures, because everyone looks at the few gatherers for the whole match. */
const WORK = { action: 'attack', count: 36, seconds: 1.6 } as const;
const WALK = { action: 'walk', count: 18 } as const;
const WAIT = { action: 'idle', count: 18, seconds: 2 } as const;
/** Nobody works at quite the same speed, or neighbours would dig in step. */
const PACES = [1, 1.09, 0.94, 1.04, 0.9];
/** Those who wait change their cloak this often, in seconds. */
const CLOAK_SECONDS = 1.2;
/** How far one repeat of the walk goes when nobody hurries, in pixels. */
const STRIDE = strideOf('gatherer') * GATHERER_SCALE;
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
/** Where they wait to be sent, beside the great lodge. Clear of its baskets, and of the areas that react to taps. */
const WAITING: readonly Point[] = [
  { x: 156, y: 640 },
  { x: 156, y: 704 },
  { x: 190, y: 708 },
  { x: 224, y: 704 },
];
const LODGE_DOOR: Point = { x: PLACES.lodge.x, y: PLACES.lodge.y + 34 };

interface Sheet {
  key: string;
  frame: Frame;
  scale: number;
  movements: () => readonly Movement[];
  /** What a picture is scaled by in the game. */
  size: number;
  /** How far one repeat of the walk goes when nobody hurries, in pixels. */
  stride: number;
  pictureOf: (action: Action, phase: number) => string;
}

const sheets = new Map<ElementType, Sheet>();

/** The cloak shows where it works. */
export function sheetOf(element: ElementType): Sheet {
  let sheet = sheets.get(element);
  if (sheet === undefined) {
    const files = fileSheet([`${element}-gatherer`, 'gatherer']);
    sheet =
      files === null
        ? drawnSheet(element)
        : {
            ...files,
            pictureOf: (action, phase) =>
              files.pictureOf(action === 'attack' ? 'work' : action, phase),
          };
    sheets.set(element, sheet);
  }
  return sheet;
}

function drawnSheet(element: ElementType): Sheet {
  return {
    key: `gatherer-${element}`,
    frame: FRAME,
    scale: GATHERER_SCALE,
    movements: () => movementsOf(element),
    size: 1,
    stride: STRIDE,
    pictureOf: (action, phase) => {
      const { count } = [WORK, WALK, WAIT].find((one) => one.action === action) ?? WAIT;
      return frameKey(action, Math.floor(phase * count));
    },
  };
}

const movementsOf = (element: ElementType): Movement[] =>
  [WORK, WALK, WAIT].map(({ action, count }) => ({
    name: action,
    count,
    paint: (g: CanvasRenderingContext2D, phase: number) => {
      // Cloth moves for a whole number of seconds, so that it repeats without a jump.
      const time = action === 'walk' ? phase : phase * 2;
      drawFigure(g, 'gatherer', poseOf('gatherer', action, phase, time), element);
    },
  }));

export function createGathererArt(scene: Scene): void {
  for (const element of ELEMENTS) {
    const { key, frame, scale, movements } = sheetOf(element);
    bakeStill(scene, key, frame, scale, movements(), RANKS.figures);
  }
  createMarkArt(scene, GATHERER_SCALE);
}

/** What a gatherer does now, and since when in seconds. */
interface Doing {
  action: Action;
  since: number;
}

/** Your gatherers, at work and on their way to another site. */
export class GathererView {
  readonly #scene: Scene;
  /** Reused every frame. */
  readonly #pictures: GameObjects.Image[] = [];
  readonly #marks: GathererMark[] = [];
  readonly #rings: LearningRing[] = [];
  readonly #spots: Spots = new Map();
  /** Where each gatherer was last drawn, so that a new walk starts there. */
  readonly #last = new Map<number, Point>();
  /** What each gatherer was doing in the last frame. */
  readonly #doing = new Map<number, Doing>();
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
      { x, y }: Point,
      facingLeft: boolean,
      /** For those who walk: how far they have come, and how they move their feet. */
      walk: { gone: number; gait: Gait } | null = null,
      waits = false,
    ) => {
      const { id } = gatherer;
      const movement = walk !== null ? WALK : waits ? WAIT : WORK;
      const { action } = movement;
      let doing = this.#doing.get(id);
      if (doing?.action !== action) {
        // Whoever was already here in the first frame doesn't start in step with the others.
        doing = { action, since: doing === undefined ? -id * 0.61 : seconds };
        this.#doing.set(id, doing);
      }
      const age = seconds - doing.since;
      const pace = PACES[id % PACES.length] ?? 1;
      const phase =
        walk !== null
          ? (walk.gone / walk.gait.stride) % 1
          : ((age * pace) / (waits ? WAIT : WORK).seconds) % 1;
      const { key, frame, size, pictureOf } = sheetOf(element);
      const picture = (this.#pictures[used] ??= this.#scene.add.image(0, 0, key));
      const calm = isCalm();
      const { stretch, tilt } = calm ? { stretch: 1, tilt: 0 } : swayOf(action, phase);
      const up = calm || walk === null ? 0 : leapAt(walk.gait, phase);
      picture
        .setTexture(key, pictureOf(action, phase))
        .setPosition(x, y - up)
        .setScale(size, size * stretch * (calm ? 1 : settling(age * 1000)))
        .setAngle(tilt)
        .setFlipX(facingLeft)
        .setDepth(y / 100_000)
        .setVisible(true);
      standOnFeet(picture, frame);
      const mark = (this.#marks[used] ??= new GathererMark(this.#scene, GATHERER_SCALE));
      const [offered] = isReady(gatherer, own) ? offeredUpgrades(gatherer, own) : [];
      mark.update({
        feet: { x, y },
        facingLeft,
        up,
        // What it wears on its back goes along with everything it does.
        chest: chestMove(poseOf('gatherer', action, phase, 0)),
        ready: offered === undefined ? null : UPGRADES[offered].elements,
        evolved: gatherer.evolved === null ? null : UPGRADES[gatherer.evolved].elements,
        // Not all seeds float in step.
        seconds: seconds + id * 0.37,
      });
      this.#last.set(id, { x, y });
      const site = movement === WORK && gatherer.fortifying === null ? element : null;
      (this.#rings[used] ??= new LearningRing(this.#scene)).update(
        { x, y },
        site && { element: site, share: learningShare(gatherer, site, rules) },
      );
      this.standing.push({ id, x, y, site });
      used += 1;
    };

    waiting(gatherers).forEach((gatherer, i) => {
      // In every colour, because they could still go anywhere.
      const cloak = ELEMENTS[Math.floor(seconds / CLOAK_SECONDS) % ELEMENTS.length] ?? 'fire';
      show(gatherer, cloak, WAITING[i % WAITING.length] ?? PLACES.lodge, false, null, true);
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
      const spot = this.#spotAt(element, gatherer.id);
      show(gatherer, element, spot, spot.x > SITES[element].x);
    }
    for (const gatherer of gatherers) {
      const { id, at, walking, evolving, fortifying } = gatherer;
      if (at === null) continue;
      if (fortifying?.arrived) {
        this.#walks.delete(id);
        show(gatherer, at, atBuilding(fortifying.slot), true);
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
      const ticks = Math.max(1, walkTicks(own, rules));
      const share = 1 - Math.min(1, left / ticks);
      const distance = Math.hypot(target.x - start.x, target.y - start.y);
      const cloak = cloakOf(gatherer, at);
      const gait = gaitOf(distance, ticks / TICK_RATE, sheetOf(cloak).stride);
      const between = (from: number, until: number) => from + (until - from) * share;
      const betweenSites = isHeadingToSite(gatherer) && isSite(walking?.from);
      const bend = betweenSites ? Math.sin(share * Math.PI) * PATH : 0;
      show(
        gatherer,
        cloak,
        { x: between(start.x, target.x), y: between(start.y, target.y) + bend },
        target.x < start.x,
        { gone: share * distance, gait },
      );
    }
    this.#selection.update(this.standing.find(({ id }) => id === selected) ?? null);
    for (const picture of this.#pictures.slice(used)) picture.setVisible(false);
    for (const mark of this.#marks.slice(used)) mark.hide();
    for (const ring of this.#rings.slice(used)) ring.hide();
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
