import type { GameObjects, Scene } from 'phaser';
import {
  canDance,
  canPlant,
  type DeepReadonly,
  ELEMENTS,
  type ElementType,
  type Gatherer,
  type PlayerView,
  type Rules,
  ringOf,
  seedOf,
  TICK_RATE,
  waiting,
  workersAt,
} from '../sim';
import { colorsOf } from './budInfo';
import { type Frame, frameKey, type Movement, type MovingRecipe, RANKS } from './bake';
import { drawFigure, strideOf } from './drawings/drawFigure';
import { type GathererAction, poseOf } from './drawings/poses';
import { fileSheet, standOnFeet } from './fileArt';
import { type Gait, gaitOf, leapAt, settling } from './gait';
import { GathererMark, seedSheet, SelectionMark } from './gathererMarks';
import { LearningRing } from './LearningRing';
import { type Spots, updateSpots, wayBend } from './gathererSpots';
import type { Standing } from './gathererTaps';
import { isCalm } from './effects/calm';
import { PLOTS, type Point, SITES, TREE } from './map';
import { CIRCLE, dancePlaces, danceStep } from './circlePlan';
import { ringParts } from './ringParts';
import { bake, bakeStill } from './sheets';
import { SIZES } from './sizes';
import { TREE_SCALE } from './treePicture';
import { seedPlace } from './treePlan';
import { swayOf } from './unitMotion';

const FRAME: Frame = { width: 108, height: 78, x: 54, y: 68 };
/** With this, `BODY` in `gathererTaps.ts` is the middle of a gatherer. */
export const GATHERER_SCALE = 0.36;
/** Many small pictures, because everyone looks at the few gatherers for the whole match. */
const WORK = { action: 'attack', count: 36, seconds: 1.6 } as const;
const WALK = { action: 'walk', count: 18 } as const;
const WAIT = { action: 'idle', count: 18, seconds: 2 } as const;
/** Whoever wants to come to your village, which `Baskets` shows. Dancers raise their arms like that too. */
const WAVE = { action: 'wave', count: 18 } as const;
const DANCE_SECONDS = 0.6;
/** Above the shade and the light of `DancerCall`, and below seeds. */
const IN_THE_LIGHT = 0.0097;
/** Whoever wants to be chosen hops this high, in pixels. */
const hopAt = (phase: number): number => 4 * 11 * phase * (1 - phase);
/** Nobody works at quite the same speed, or neighbours would dig in step. */
const PACES = [1, 1.09, 0.94, 1.04, 0.9];
/** Those who wait change their cloak this often, in seconds. */
export const CLOAK_SECONDS = 1.2;
/** How far one repeat of the walk goes when nobody hurries, in pixels. */
const STRIDE = strideOf('gatherer') * GATHERER_SCALE * SIZES.gatherer;
/** Where they stand at a site, from its middle to their feet. As far apart as possible. */
const PLACES_AT_SITE = [
  { x: -57, y: 4 },
  { x: 57, y: 4 },
  { x: -31, y: 21 },
  { x: 31, y: 21 },
  { x: 0, y: 34 },
] as const;
/** Where they drum for a building, from the middle of its plot. */
const AT_BUILDING: Point = { x: 36, y: 40 };
/** Where they wait to be sent: on both sides of the Spirit Tree's jaws, and beside its baskets. */
const WAITING: readonly Point[] = [
  { x: TREE.x - 40, y: TREE.y + 42 },
  { x: TREE.x + 40, y: TREE.y + 42 },
  { x: TREE.x - 88, y: 711 },
  { x: TREE.x + 88, y: 711 },
];
/** Where they go in and come out. */
export const DOOR: Point = { x: TREE.x, y: TREE.y + 34 };

interface Sheet extends MovingRecipe {
  /** What a picture is scaled by in the game. */
  size: number;
  /** How far one repeat of the walk goes when nobody hurries, in pixels. */
  stride: number;
  pictureOf: (action: GathererAction, phase: number) => string;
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
      const { count } = [WORK, WALK, WAIT, WAVE].find((one) => one.action === action) ?? WAIT;
      return frameKey(action, Math.floor(phase * count));
    },
  };
}

const movementsOf = (element: ElementType): Movement[] =>
  [WORK, WALK, WAIT, WAVE].map(({ action, count }) => ({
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
    bakeStill(scene, sheetOf(element), RANKS.figures);
  }
  bake(scene, seedSheet(GATHERER_SCALE));
}

/** What a gatherer does now, and since when in seconds. */
interface Doing {
  action: GathererAction;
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
  #dancing: ReadonlyMap<number, number> = new Map();
  /** Everyone on screen now, to find out who was tapped. */
  standing: Standing[] = [];
  readonly #walks = new Map<
    number,
    { to: ElementType | 'tree' | 'circle' | number; start: Point }
  >();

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
    /** Whether everyone who could dance waves at you, and stands in front of the dark land. */
    callsDancers: boolean,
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
      /** How high they hop in a dance, and whether their arms are up. */
      dance: { up: number; raises: boolean } | null = null,
    ) => {
      const { id } = gatherer;
      const steps = dance?.raises === false;
      const called = callsDancers && canDance(gatherer);
      const movement = walk !== null || steps ? WALK : dance || called ? WAVE : waits ? WAIT : WORK;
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
          : dance !== null || movement === WAVE
            ? (seconds / DANCE_SECONDS) % 1
            : ((age * pace) / (waits ? WAIT : WORK).seconds) % 1;
      const { key, frame, size, pictureOf } = sheetOf(element);
      const picture = (this.#pictures[used] ??= this.#scene.add.image(0, 0, key));
      const calm = isCalm();
      const { stretch, tilt } = calm
        ? { stretch: 1, tilt: 0 }
        : swayOf(action === 'wave' ? 'idle' : action, phase);
      const up = calm
        ? 0
        : walk !== null
          ? leapAt(walk.gait, phase)
          : (dance?.up ?? (called ? hopAt(phase) : 0));
      picture
        .setTexture(key, pictureOf(action, phase))
        .setPosition(x, y - up)
        .setScale(
          size * SIZES.gatherer,
          size * SIZES.gatherer * stretch * (calm ? 1 : settling(age * 1000)),
        )
        .setAngle(tilt)
        .setFlipX(facingLeft)
        .setDepth(called ? IN_THE_LIGHT + y / 10_000_000 : y / 100_000)
        .setVisible(true);
      standOnFeet(picture, frame);
      const mark = (this.#marks[used] ??= new GathererMark(this.#scene));
      mark.update({
        feet: { x, y },
        up,
        seed: seedOf(gatherer, own, rules),
        ready: canPlant(gatherer, own, rules),
        // Not all seeds float in step.
        seconds: seconds + id * 0.37,
      });
      this.#last.set(id, { x, y });
      const works = walk === null && dance === null && !waits;
      const site = works && gatherer.fortifying === null ? element : null;
      (this.#rings[used] ??= new LearningRing(this.#scene)).update(
        { x, y },
        // Everywhere, to show that nobody loses what they learned by walking away.
        // At the circle, it would only hide the dance.
        dance !== null || (site === null && ringOf(gatherer) === 0)
          ? null
          : ringParts(gatherer.experience, own, rules),
      );
      this.standing.push({ id, x, y, site });
      used += 1;
    };

    waiting(gatherers).forEach((gatherer, i) => {
      // In every colour, because they could still go anywhere.
      const cloak = ELEMENTS[Math.floor(seconds / CLOAK_SECONDS) % ELEMENTS.length] ?? 'fire';
      show(gatherer, cloak, WAITING[i % WAITING.length] ?? DOOR, false, null, true);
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
    this.#dancing = dancePlaces(
      this.#dancing,
      gatherers.flatMap(({ id, dancing }) => (dancing === null ? [] : [id])),
    );
    const danced = (id: number) => danceStep(this.#dancing.get(id) ?? 0, seconds, isCalm());
    for (const gatherer of gatherers) {
      const { id, at, walking, planting, fortifying, dancing } = gatherer;
      const cloak = cloakOf(gatherer);
      if (fortifying?.arrived) {
        this.#walks.delete(id);
        show(gatherer, cloak, atBuilding(fortifying.slot), true);
        continue;
      }
      if (dancing?.walkTicksLeft === 0) {
        this.#walks.delete(id);
        const step = danced(id);
        const spot = { x: CIRCLE.x + step.x, y: CIRCLE.y + step.y };
        show(gatherer, cloak, spot, step.facingLeft, null, false, step);
        continue;
      }
      const ticksLeft =
        dancing?.walkTicksLeft ??
        walking?.ticksLeft ??
        planting?.ticksLeft ??
        fortifying?.walkTicksLeft;
      const seed = planting && colorsOf(planting.bud);
      const to = dancing !== null ? 'circle' : (fortifying?.slot ?? (seed === null ? at : 'tree'));
      if (ticksLeft === undefined || to === null) {
        this.#walks.delete(id);
        continue;
      }
      let walk = this.#walks.get(id);
      if (walk?.to !== to) {
        walk = { to, start: this.#last.get(id) ?? DOOR };
        this.#walks.set(id, walk);
      }
      const { start } = walk;
      const target =
        to === 'tree'
          ? atRoots(seed ?? 'fire')
          : to === 'circle'
            ? { x: CIRCLE.x + danced(id).x, y: CIRCLE.y + danced(id).y }
            : typeof to === 'number'
              ? atBuilding(to)
              : this.#spotAt(to, id);
      // Drawn between the last two ticks, like the units on the road.
      const left = ticksLeft + 1 - alpha;
      const ticks = Math.max(1, rules.gathererWalkTicks);
      const share = 1 - Math.min(1, left / ticks);
      const distance = Math.hypot(target.x - start.x, target.y - start.y);
      const gait = gaitOf(distance, ticks / TICK_RATE, sheetOf(cloak).stride);
      const between = (from: number, until: number) => from + (until - from) * share;
      const bend = typeof to === 'number' ? 0 : Math.sin(share * Math.PI) * wayBend(start, target);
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

const isHeadingToSite = ({ walking }: DeepReadonly<Gatherer>): boolean => walking !== null;

/** Where a seed of this element goes into the ground. */
function atRoots(element: ElementType): Point {
  const [x, y] = seedPlace(element);
  return { x: TREE.x + x * TREE_SCALE, y: TREE.y + y * TREE_SCALE };
}

function atBuilding(slot: number): Point {
  const { x, y } = PLOTS[slot] ?? DOOR;
  return { x: x + AT_BUILDING.x, y: y + AT_BUILDING.y };
}

/** The element whose colours someone wears away from a site. */
function cloakOf({ at, walking, planting, lastLearned }: DeepReadonly<Gatherer>): ElementType {
  if (planting !== null) return colorsOf(planting.bud);
  const from = walking?.from;
  if (from !== undefined && from !== 'tree' && from !== 'building' && from !== 'circle')
    return from;
  return at ?? lastLearned ?? 'fire';
}
