import { type GameObjects, type Scene, TintModes } from 'phaser';
import {
  type CombatantType,
  type DeepReadonly,
  LANE_LENGTH,
  type PlayerId,
  type PlayerView,
  type Rules,
} from '../../sim';
import { type Point, roadPosition } from '../map';
import { addUnitArt, UNIT_SCALE } from '../unitArt';
import { RISE, showOf } from './abilityShows';
import { isCalm } from './calm';
import { Effects } from './Effects';
import { battleMoments, type Moment, type Snapshot, snapshot, type Use } from './moments';
import { mixOf } from './recipes';

/** Where a unit was last drawn. */
export interface Spot extends Point {
  /** In a large group only some units are drawn. The others share their spots. */
  shown: boolean;
}

/** By unit id, for each player. */
export type Spots = readonly [ReadonlyMap<number, Spot>, ReadonlyMap<number, Spot>];

/** After a pause in drawing, such as a hidden tab, old moments are not worth showing. */
const MOST_WAITING = 60;
/** Blows of the same kind this close together look like one, and would only hide each other. */
const TOGETHER_MS = 90;
const PUSH = { distance: 9, ms: 170 };
const WHITE_MS = 50;
/** Places on each side of the champion where an ability comes out of the ground. */
const STEPS = 4;
/** From the middle of the road to the feet of the units on it. */
const FEET = 14;
/** The colour of a body that falls. */
const SHADE = 0x2a1f33;
const FALL = { ms: 420, distance: 34 };
/** How far a champion falls over before it gets back up, in degrees, and how quickly. */
const DOWN = { angle: 80, ms: 200 };

/** How a unit moves because of what was done to it, besides what the rules say. */
export interface Reaction {
  x: number;
  y: number;
  /** In degrees. */
  tilt: number;
  /** One colour for the whole unit, or `null`. */
  tint: number | null;
}

interface Fallen {
  picture: GameObjects.Image;
  feet: Point;
  away: number;
  age: number;
}

/** Turns what happens on the road into effects. Only looks at the battle, never changes it. */
export class BattleEffects {
  readonly #scene: Scene;
  readonly #effects: Effects;
  readonly #lastBlows = new Map<string, number>();
  /** When each unit was last hit, and whether it may flash white. */
  readonly #hits = new Map<string, { at: number; white: boolean }>();
  /** Units that are in the air because of an ability. */
  readonly #leaps = new Map<string, { at: number; height: number; ms: number }>();
  /** When champions fell that get back up. */
  readonly #rises = new Map<string, number>();
  #before: readonly [Snapshot, Snapshot] | null = null;
  #waiting: Moment[] = [];
  #fallen: Fallen[] = [];
  #now = 0;

  constructor(scene: Scene) {
    this.#scene = scene;
    this.#effects = new Effects(scene);
  }

  get status(): { pieces: number; budget: number } {
    return this.#effects.status;
  }

  /** Call after every simulation tick. */
  recordTick(view: PlayerView, rules: DeepReadonly<Rules>): void {
    const after = snapshot(view);
    if (this.#before !== null) this.#waiting.push(...battleMoments(this.#before, after, rules));
    this.#before = after;
  }

  reaction(player: PlayerId, id: number): Reaction {
    const key = `${player}-${id}`;
    const rise = this.#rises.get(key);
    if (rise !== undefined) return rising(player, this.#now - rise);
    const y = -this.#heightOf(key);
    const hit = this.#hits.get(key);
    if (hit === undefined) return { x: 0, y, tilt: 0, tint: null };
    const age = this.#now - hit.at;
    const push = isCalm() ? 0 : Math.max(0, 1 - age / PUSH.ms) * PUSH.distance;
    const tint = hit.white && age < WHITE_MS ? 0xffffff : null;
    return { x: player === 0 ? -push : push, y, tilt: 0, tint };
  }

  #heightOf(key: string): number {
    const leap = this.#leaps.get(key);
    if (leap === undefined || isCalm()) return 0;
    const { height, ms } = leap;
    const share = (this.#now - leap.at) / ms;
    return share < 1 ? Math.sin(share * Math.PI) * height : 0;
  }

  /**
   * Call every frame before the units are drawn, with where they stood in the last frame, so that
   * the dead are still there. `elapsed` is play time in milliseconds.
   */
  play(
    spots: Spots,
    castles: readonly [Point, Point],
    rules: DeepReadonly<Rules>,
    elapsed: number,
  ): void {
    this.#now += elapsed;
    this.#effects.update(elapsed);
    this.#fall(elapsed);
    for (const [key, { at }] of this.#hits) {
      if (this.#now - at > PUSH.ms) this.#hits.delete(key);
    }
    for (const [key, { at, ms }] of this.#leaps) {
      if (this.#now - at > ms) this.#leaps.delete(key);
    }

    for (const [key, at] of this.#rises) if (this.#now - at > RISE.up) this.#rises.delete(key);

    const moments = this.#waiting.slice(-MOST_WAITING);
    this.#waiting = [];
    for (const moment of moments) {
      const { player, id, type } = moment;
      const enemy = player === 0 ? 1 : 0;
      const spot = spots[player].get(id);
      if (spot === undefined) continue;
      const mix = mixOf(type, rules);
      if (moment.kind === 'use') {
        this.#use(moment, spot, spots, rules);
      } else if (moment.kind === 'attack') {
        const atCastle = moment.targets.length === 0;
        const reached = moment.targets.flatMap((target) => spots[enemy].get(target) ?? []);
        const struck: readonly Point[] = atCastle ? [castles[enemy]] : reached;
        const [to, ...others] = struck;
        if (to === undefined || !spot.shown || !this.#isNew(player, type)) continue;
        this.#effects.strike({ type, mix, from: spot, to, others });
        if (atCastle) this.#effects.siege(to);
      } else if (moment.kind === 'hit') {
        const white = this.#effects.hit(spot, mix);
        this.#hits.set(`${player}-${id}`, { at: this.#now, white });
      } else {
        this.#effects.death(spot, mix, type === 'champion');
        this.#addFallen(player, type, spot);
      }
    }
  }

  #use(use: Use, champion: Point, spots: Spots, rules: DeepReadonly<Rules>): void {
    const { ability, player, progress, touched } = use;
    const show = showOf(ability);
    if (show === undefined) return;
    const { range } = rules.abilities;
    const forward = player === 0 ? 1 : -1;
    // Along the road in both directions, as far as the ability reaches.
    const places = Array.from({ length: STEPS }, (_, i) => (i + 1) / STEPS).flatMap((share) =>
      [-1, 1]
        .map((side) => progress + side * share * range)
        .filter((at) => at >= 0 && at <= LANE_LENGTH)
        .map((at) => {
          const { x, y } = roadPosition(player, at);
          return { x, y: y + FEET, share };
        }),
    );
    const owner = show.touches === 'enemies' ? (player === 0 ? 1 : 0) : player;
    const reached = touched.flatMap((id) => {
      const key = `${owner}-${id}`;
      if (show.leap !== null) this.#leaps.set(key, { at: this.#now, ...show.leap });
      if (show.touches === 'itself') this.#rises.set(key, this.#now);
      const spot = spots[owner].get(id);
      return spot?.shown === true ? [spot] : [];
    });
    this.#effects.ability(show, champion, forward, places, reached);
  }

  #isNew(player: PlayerId, type: CombatantType): boolean {
    const key = `${player}-${type}`;
    if (this.#now - (this.#lastBlows.get(key) ?? -Infinity) < TOGETHER_MS) return false;
    this.#lastBlows.set(key, this.#now);
    return true;
  }

  /** The body is thrown back as a dark shape while its elements burst out. */
  #addFallen(player: PlayerId, type: CombatantType, { x, y }: Point): void {
    const picture = addUnitArt(this.#scene, type, player, UNIT_SCALE)
      .setDepth(y / 10_000)
      .setTint(SHADE)
      .setTintMode(TintModes.FILL);
    this.#fallen.push({ picture, feet: { x, y }, away: player === 0 ? -1 : 1, age: 0 });
  }

  #fall(elapsed: number): void {
    this.#fallen = this.#fallen.filter((fallen) => {
      fallen.age += elapsed;
      const { picture, feet, away, age } = fallen;
      const share = age / FALL.ms;
      if (share >= 1) {
        picture.destroy();
        return false;
      }
      const eased = 1 - (1 - share) * (1 - share);
      picture
        .setPosition(feet.x + away * FALL.distance * eased, feet.y - Math.sin(share * Math.PI) * 14)
        .setAngle(away * 75 * eased)
        .setAlpha(0.8 * (1 - share));
      return true;
    });
  }
}

/** Falls like the dead do, lies there as a dark shape, and jumps back to its feet. */
function rising(player: PlayerId, age: number): Reaction {
  const fallen = Math.min(1, age / DOWN.ms);
  const risen = Math.max(0, (age - RISE.down) / (RISE.up - RISE.down));
  const tint = risen > 0 ? null : SHADE;
  // The calm version only shows the colour.
  if (isCalm()) return { x: 0, y: 0, tilt: 0, tint };
  const down = fallen * fallen * (1 - risen * risen);
  return {
    x: 0,
    y: -Math.sin(Math.min(1, risen) * Math.PI) * 26,
    tilt: (player === 0 ? -1 : 1) * DOWN.angle * down,
    tint,
  };
}
