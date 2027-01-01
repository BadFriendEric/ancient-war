import { type GameObjects, type Scene, TintModes } from 'phaser';
import {
  type CombatantType,
  type DeepReadonly,
  hasTrick,
  type OrderName,
  type PlayerId,
  type PlayerView,
  type Rules,
  TICK_MS,
  TICK_RATE,
  isGiant,
} from '../../sim';
import { CASTLES, type Point } from '../map';
import { addUnitArt, UNIT_SCALE } from '../unitArt';
import { FLIGHT_TICKS } from '../unitMotion';
import { RISE, UNBROKEN } from './abilityShows';
import { type Blow, BLOW_SIZES, type BlowSize, blowsOf } from './blows';
import { isCalm } from './calm';
import { DamageNumbers } from './DamageNumbers';
import { Cheers } from './cheer';
import { Effects } from './Effects';
import { type Body, Falls } from './Falls';
import type { FlashLimiter } from './FlashLimiter';
import { Landings } from './Landings';
import { battleMoments, type Moment, type Snapshot, snapshot, type Use } from './moments';
import { mixOf } from './recipes';
import { throwsAhead, type TrickMoment, wallSpans, withTricks } from './trickMoments';
import { type Standing, Tricks } from './Tricks';

/** Where a unit was last drawn. */
export interface Spot extends Point {
  /** In a large group only some units are drawn. The others share their spots. */
  shown: boolean;
  /** Stone Bearers need wider effects. */
  wide: boolean;
  /** Its picture now, and how large it is drawn. */
  frame: string;
  size: number;
}

/** By unit id, for each player. */
export type Spots = readonly [ReadonlyMap<number, Spot>, ReadonlyMap<number, Spot>];

/** After a pause in drawing, such as a hidden tab, old moments are not worth showing. */
const MOST_WAITING = 60;
/** Blows of the same kind this close together look like one, and would only hide each other. */
const TOGETHER_MS = 90;
/** Shots break on the slabs of Stone Skin, this far in front of the bearer. */
const SLABS = 38;
const PUSH_MS = 170;
/** How far each blow knocks a unit back, and up to how many flashes in a second it may cause. */
const PUSHES: Record<BlowSize, { distance: number; flashes: number }> = {
  normal: { distance: 9, flashes: 2 },
  double: { distance: 16, flashes: 3 },
  huge: { distance: 22, flashes: 3 },
};
/** Blades leave before the damage. Only the first at a new target can't, so it is faster. */
const FLIGHT_MS = { ahead: FLIGHT_TICKS * TICK_MS, late: 50 };
/** From a unit's feet, and from the middle of a castle, up to where its number appears. */
const NUMBER_UP = { unit: 74, castle: 40 };
const WHITE_MS = 50;
/** How high each Command throws everyone it hits. */
const LEAPS: Record<OrderName, { height: number; ms: number } | null> = {
  eruption: { height: 42, ms: 450 },
  sacredSprings: null,
  stampede: { height: 24, ms: 450 },
  skysWrath: { height: 14, ms: 450 },
};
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
  readonly #falls: Falls;
  readonly cheers = new Cheers();
  readonly #tricks: Tricks;
  readonly #landings: Landings;
  readonly #lastBlows = new Map<string, number>();
  /** When each unit was last hit, and whether it may flash white. */
  readonly #hits = new Map<string, { at: number; white: boolean; push: number }>();
  /** When each unit last threw something ahead of its damage. */
  readonly #thrown = new Map<string, number>();
  readonly numbers: DamageNumbers;
  /** Units that are in the air because of a Command. */
  readonly #leaps = new Map<string, { at: number; height: number; ms: number }>();
  /** When champions fell that get back up. */
  readonly #rises = new Map<string, number>();
  #before: readonly [Snapshot, Snapshot] | null = null;
  #waiting: (Moment | TrickMoment)[] = [];
  #blows: Blow[] = [];
  #throws: (Moment | TrickMoment)[] = [];
  #isHuge = false;
  #fallen: Fallen[] = [];
  #now = 0;

  constructor(scene: Scene, flashes: FlashLimiter) {
    this.#scene = scene;
    this.#effects = new Effects(scene, flashes);
    this.#falls = new Falls(scene, this.#effects);
    this.#tricks = new Tricks(scene, this.#effects, flashes);
    this.#landings = new Landings(scene, flashes);
    this.numbers = new DamageNumbers(scene);
  }

  /** Whether something huge landed since the last call. */
  takeHuge(): boolean {
    const isHuge = this.#isHuge;
    this.#isHuge = false;
    return isHuge;
  }

  get status(): { pieces: number; budget: number } {
    return this.#effects.status;
  }

  /** Call after every simulation tick. */
  recordTick(view: PlayerView, rules: DeepReadonly<Rules>): void {
    const after = snapshot(view);
    if (this.#before !== null) {
      const moments = battleMoments(this.#before, after, rules);
      this.#waiting.push(...withTricks(moments, this.#before, after, rules));
      this.#blows.push(...blowsOf(this.#before, after, moments, rules));
      // While the match stands still, everyone would throw again and again.
      if (this.#before[0].clock !== after[0].clock) {
        this.#throws.push(...throwsAhead(after, FLIGHT_TICKS, rules));
        this.cheers.record(after, this.#before, moments);
      }
    }
    this.#before = after;
    this.#landings.record(view);
  }

  /** Call every frame after `play`. `time` is match time in ticks, smooth between them. */
  showSpots(rules: DeepReadonly<Rules>, time: number): void {
    this.#landings.draw(rules, time);
  }

  reaction(player: PlayerId, id: number): Reaction {
    const key = `${player}-${id}`;
    const rise = this.#rises.get(key);
    if (rise !== undefined) return rising(player, this.#now - rise);
    const y = -this.#heightOf(key);
    const hit = this.#hits.get(key);
    if (hit === undefined) return { x: 0, y, tilt: 0, tint: null };
    const age = this.#now - hit.at;
    const push = isCalm() ? 0 : Math.max(0, 1 - age / PUSH_MS) * hit.push;
    const tint = hit.white && age < WHITE_MS ? 0xffffff : null;
    return { x: push, y, tilt: 0, tint };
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
    this.#tricks.update(elapsed);
    this.#fall(elapsed);
    this.#falls.update(elapsed);
    this.cheers.update(elapsed);
    for (const [key, { at }] of this.#hits) {
      if (this.#now - at > PUSH_MS) this.#hits.delete(key);
    }
    for (const [key, { at, ms }] of this.#leaps) {
      if (this.#now - at > ms) this.#leaps.delete(key);
    }

    for (const [key, at] of this.#rises) if (this.#now - at > RISE.up) this.#rises.delete(key);

    this.numbers.age(elapsed);
    this.#land(spots);
    this.numbers.draw();
    this.#throwAhead(spots, castles);

    const moments = this.#waiting.slice(-MOST_WAITING);
    this.#waiting = [];
    const landing = landingOn(spots, moments);
    // Only for those you defeat. Your own losses are quieter.
    this.#effects.kills(
      moments.flatMap((one) =>
        (one.kind === 'death' || one.kind === 'lastBlaze') && one.player === 1
          ? (spots[1].get(one.id) ?? [])
          : [],
      ),
    );
    for (const moment of moments) {
      if (moment.kind === 'use') {
        this.#use(moment, spots);
        continue;
      }
      if (!('type' in moment)) {
        this.#trick(moment, spots, landing, rules);
        continue;
      }
      const { player, id, type } = moment;
      const enemy = player === 0 ? 1 : 0;
      const spot = spots[player].get(id);
      if (spot === undefined) continue;
      const mix = mixOf(type);
      if (moment.kind === 'attack') {
        const atCastle = moment.targets.length === 0;
        const struck = atCastle ? [castles[enemy]] : landing(enemy, moment.targets);
        const [to, ...others] = struck;
        if (to === undefined || !spot.shown || !this.#isNew(player, type)) continue;
        if (!this.#hasThrown(player, id)) {
          this.#effects.strike({ type, mix, from: spot, to, others, flight: FLIGHT_MS.late });
        }
        if (atCastle) this.#effects.siege(to);
      } else if (moment.kind === 'death') {
        const fell = this.#falls.add(type, () => this.#bodyOf(moment, spot));
        if (fell) continue;
        this.#effects.death(spot, mix, isGiant(type));
        this.#addFallen(moment, spot);
      }
    }
  }

  /** Everything that happens the moment a blow lands: the jolt, the white flash and the number. */
  #land(spots: Spots): void {
    const blows = this.#blows
      .slice(-MOST_WAITING)
      .sort((a, b) => BLOW_SIZES.indexOf(b.size) - BLOW_SIZES.indexOf(a.size));
    this.#blows = [];
    const landed = blows.flatMap((blow) => {
      const { player, id, type, damage, size, tone, fatal, away } = blow;
      const key = `${player}-${id ?? 'castle'}`;
      const side = -facing(player) * away;
      const spot = id === null ? CASTLES[player] : spots[player].get(id);
      if (spot === undefined) return [];
      if (size === 'huge') this.#isHuge = true;
      if (type !== null && !fatal) {
        const { distance, flashes } = PUSHES[size];
        const white = this.#effects.hit(spot, mixOf(type), flashes);
        this.#hits.set(key, { at: this.#now, white, push: side * distance });
      }
      // Only what you deal. In a large group, only those who are drawn have a number.
      if (player === 0 || ('shown' in spot && !spot.shown)) return [];
      const at = { x: spot.x, y: spot.y - (id === null ? NUMBER_UP.castle : NUMBER_UP.unit) };
      return [{ key, at, damage, size, tone, fatal, side }];
    });
    this.numbers.add(landed);
  }

  /** Blades leave the hand early enough to arrive together with their damage. */
  #throwAhead(spots: Spots, castles: readonly [Point, Point]): void {
    const throws = this.#throws.slice(-MOST_WAITING);
    this.#throws = [];
    const landing = landingOn(spots, throws);
    for (const moment of throws) {
      if (moment.kind !== 'attack' && moment.kind !== 'twinBlades') continue;
      const { player, id, targets } = moment;
      const spot = spots[player].get(id);
      if (spot === undefined) continue;
      this.#thrown.set(`${player}-${id}`, this.#now);
      const enemy = player === 0 ? 1 : 0;
      const flight = FLIGHT_MS.ahead;
      const struck = targets.length === 0 ? [castles[enemy]] : landing(enemy, targets);
      if (!('type' in moment)) {
        this.#tricks.twinBlades(player, spot, struck, facing(player), flight);
        continue;
      }
      const [to, ...others] = struck;
      const { type } = moment;
      if (to === undefined || !spot.shown || !this.#isNew(player, `${type} throws`)) continue;
      this.#effects.strike({ type, mix: mixOf(type), from: spot, to, others, flight });
    }
    for (const [key, at] of this.#thrown) {
      if (this.#now - at > 2 * FLIGHT_MS.ahead) this.#thrown.delete(key);
    }
  }

  #hasThrown(player: PlayerId, id: number): boolean {
    return this.#thrown.has(`${player}-${id}`);
  }

  #trick(
    moment: TrickMoment,
    spots: Spots,
    landing: (player: PlayerId, targets: readonly number[]) => Point[],
    rules: DeepReadonly<Rules>,
  ): void {
    const { player, id } = moment;
    const spot = spots[player].get(id);
    if (spot === undefined) return;
    const enemy = player === 0 ? 1 : 0;
    const forward = facing(player);
    const tricks = this.#tricks;
    if (moment.kind === 'lastBlaze') {
      const reached = moment.reached.flatMap((one) => spots[enemy].get(one) ?? []);
      tricks.lastBlaze(spot, forward, reached, rules.tricks.nearby);
    } else if (moment.kind === 'twinBlades') {
      if (this.#hasThrown(player, id)) return;
      const targets = landing(enemy, moment.targets);
      tricks.twinBlades(player, spot, targets, forward, FLIGHT_MS.late);
    } else if ('targets' in moment) {
      tricks[moment.kind](player, spot, landing(enemy, moment.targets), forward);
    } else if (moment.kind === 'stoneSkin') tricks.stoneSkin(standing(player, id, spot), forward);
    else tricks.guard(standing(player, id, spot), forward);
  }

  /**
   * Call every frame after the units are drawn, with where they stand now. Shows the tricks that
   * last: who burns, and what each Living Wall protects.
   */
  showLasting(
    { own, enemy }: PlayerView,
    /** How far the feet of each unit are along the road. */
    progress: readonly [ReadonlyMap<number, number>, ReadonlyMap<number, number>],
    spots: Spots,
    rules: DeepReadonly<Rules>,
  ): void {
    const sides = [
      { player: 0, units: own.units, strength: own.champion },
      { player: 1, units: enemy.units, strength: enemy.champion },
    ] as const;
    this.#tricks.kindle(
      sides.flatMap(({ player, units }) =>
        units.flatMap(({ id, burning }) => {
          const spot = spots[player].get(id);
          if (burning === null || spot?.shown !== true) return [];
          const ms = (burning.ticksLeft * 1000) / TICK_RATE;
          return [{ ...standing(player, id, spot), ms }];
        }),
      ),
    );
    this.#tricks.walls(
      sides.flatMap(({ player, units, strength }) => {
        const bearers = units
          .filter((unit) => hasTrick(unit, strength, 'livingWall', rules))
          .map((unit) => progress[player].get(unit.id) ?? unit.progress);
        return wallSpans(bearers, rules.tricks.nearby).map((span) => ({ player, ...span }));
      }),
    );
  }

  /** A spot landed. What breaks out of the road follows match time, in `Landings`. */
  #use({ ability, player, progress, touched }: Use, spots: Spots): void {
    const owner = ability === 'sacredSprings' ? player : player === 0 ? 1 : 0;
    const leap = LEAPS[ability];
    const struck = touched.flatMap((id) => {
      const key = `${owner}-${id}`;
      if (leap !== null) this.#leaps.set(key, { at: this.#now, ...leap });
      const spot = spots[owner].get(id);
      return spot?.shown === true ? [spot] : [];
    });
    this.#landings.strike(player, progress, struck);
  }

  /** A champion falls, and gets back up. Not used for now, but the power may come back. */
  rise(player: PlayerId, id: number, spots: Spots): void {
    const spot = spots[player].get(id);
    if (spot === undefined) return;
    this.#rises.set(`${player}-${id}`, this.#now);
    this.#effects.ability(UNBROKEN, spot, facing(player));
  }

  #isNew(player: PlayerId, type: CombatantType | `${CombatantType} throws`): boolean {
    const key = `${player}-${type}`;
    if (this.#now - (this.#lastBlows.get(key) ?? -Infinity) < TOGETHER_MS) return false;
    this.#lastBlows.set(key, this.#now);
    return true;
  }

  /** Someone who fell, just as they were drawn last. */
  #bodyOf(
    { player, type, level, infusion }: Extract<Moment, { kind: 'death' }>,
    { x, y, frame, size }: Spot,
  ): Body {
    const picture = addUnitArt(this.#scene, type, level, player, UNIT_SCALE, infusion);
    if (picture.texture.has(frame)) picture.setFrame(frame, false, false);
    picture
      .setPosition(x, y)
      .setScale(size)
      .setDepth(y / 10_000);
    return { picture, feet: { x, y }, away: -facing(player), level };
  }

  /** The body is thrown back as a dark shape while its elements burst out. */
  #addFallen(
    { player, type, level, infusion }: Extract<Moment, { kind: 'death' }>,
    { x, y }: Point,
  ): void {
    const picture = addUnitArt(this.#scene, type, level, player, UNIT_SCALE, infusion)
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

/** Where an attack lands on units. Shots stop at the slabs of those with Stone Skin. */
function landingOn(spots: Spots, moments: readonly (Moment | TrickMoment)[]) {
  const slabs = new Set(
    moments.flatMap((one) => (one.kind === 'stoneSkin' ? `${one.player}-${one.id}` : [])),
  );
  return (player: PlayerId, targets: readonly number[]): Point[] =>
    targets.flatMap((target) => {
      const spot = spots[player].get(target);
      if (spot === undefined) return [];
      const stops = slabs.has(`${player}-${target}`) ? facing(player) * SLABS : 0;
      return [{ x: spot.x + stops, y: spot.y }];
    });
}

/** Your units look to the right. */
const facing = (player: PlayerId) => (player === 0 ? 1 : -1);

function standing(player: PlayerId, id: number, { x, y, wide }: Spot): Standing {
  return { key: `${player}-${id}`, x, y, big: wide };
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
