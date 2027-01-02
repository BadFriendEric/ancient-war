import type { Scene } from 'phaser';
import {
  type CombatantType,
  type DeepReadonly,
  hasTrick,
  type OrderName,
  type PlayerId,
  type PlayerView,
  type Rules,
  TICK_MS,
  isGiant,
} from '../../sim';
import { CASTLES, type Point } from '../map';
import type { Shape } from '../championShape';
import { addUnitArt, showFall, showUnit, UNIT_SCALE } from '../unitArt';
import { drawnStyle, flightTicks } from '../fileArt';
import { RISE, UNBROKEN } from './abilityShows';
import { type Blow, BLOW_SIZES, type BlowSize, blowsOf } from './blows';
import { isCalm } from './calm';
import { DamageNumbers } from './DamageNumbers';
import { Cheers } from './cheer';
import { Effects, type Weapon } from './Effects';
import { Falls } from './Falls';
import type { Body } from './falls/body';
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
  /** Champions and beasts. */
  giant: boolean;
  /** Which pictures it has. A champion with a form has others. */
  shape: Shape;
  /** Its picture now, and how large it is drawn. Negative while it is turned around. */
  frame: string;
  size: number;
  /** How far above the road it flies, in game pixels. */
  high: number;
  level: number;
  /** How long one whole attack takes. */
  attackTicks: number;
}

/** By unit id, for each player. */
export type Spots = readonly [ReadonlyMap<number, Spot>, ReadonlyMap<number, Spot>];

/** After a pause in drawing, such as a hidden tab, old moments are not worth showing. */
const MOST_WAITING = 60;
/** Blows of the same kind this close together look like one, and would only hide each other. */
const TOGETHER_MS = 90;
const PUSH_MS = 170;
/** How far each blow knocks a unit back, and up to how many flashes in a second it may cause. */
const PUSHES: Record<BlowSize, { distance: number; flashes: number }> = {
  normal: { distance: 9, flashes: 2 },
  double: { distance: 16, flashes: 3 },
  huge: { distance: 22, flashes: 3 },
};
/** Who throws something that leaves before its damage. */
const THROWERS = ['ranged', 'antiArmor'] as const;
/** Only the first throw at a new target can't leave early, so it is faster. */
const LATE_MS = 50;
/** What a Tide Shaman throws from the back line. */
const WATER_MS = 130;
/** Champions who strike from afar. */
const FAR: readonly Shape[] = ['tideShaman', 'lightningSpears', 'thunderbird'];
/** From a unit's feet, and from the middle of a castle, up to where its number appears. */
const NUMBER_UP = { unit: 74, castle: 40 };
const WHITE_MS = 50;
/** How near a blow of a giant others flinch, in pixels, how far they lean back, and how long. */
const FLINCH = {
  beast: { reach: 170, tilt: 15, back: 9 },
  champion: { reach: 95, tilt: 8, back: 4 },
  ms: 340,
};
/**
 * Dust under each step: how many clouds, and how far ahead of its middle each foot comes down during
 * one round of its walk. A beast has four.
 */
const STEPS = {
  beast: { dust: 3, feet: [-14, 60, -4, 70] },
  champion: { dust: 1, feet: [16, 12] },
};
/** How high each Command throws everyone it hits. */
const LEAPS: Record<OrderName, { height: number; ms: number } | null> = {
  eruption: { height: 42, ms: 450 },
  sacredSprings: null,
  stampede: { height: 24, ms: 450 },
  skysWrath: { height: 14, ms: 450 },
};
/** The colour of a champion that lies on the ground. */
const SHADE = 0x2a1f33;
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

/** What this unit throws in this style, or null if the usual effects show its blow. */
function weaponOf(type: CombatantType, { level, attackTicks }: Spot): Weapon | null {
  const thrown = drawnStyle()?.thrown?.[type];
  return thrown === undefined ? null : { thrown, level, attackMs: attackTicks * TICK_MS };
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
  /** Who threw something ahead of its damage, and until when that counts. */
  readonly #thrown = new Map<string, number>();
  readonly numbers: DamageNumbers;
  /** Units that are in the air because of a Command. */
  readonly #leaps = new Map<string, { at: number; height: number; ms: number }>();
  /** When champions fell that get back up. */
  readonly #rises = new Map<string, number>();
  /** Who flinched from a blow close to them, and when. */
  readonly #flinches = new Map<string, { at: number; tilt: number; back: number }>();
  /** Which foot each giant put down last. */
  readonly #steps = new Map<string, number>();
  #before: readonly [Snapshot, Snapshot] | null = null;
  #waiting: (Moment | TrickMoment)[] = [];
  #blows: Blow[] = [];
  #throws: (Moment | TrickMoment)[] = [];
  #isHuge = false;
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

  /** What effects are made of, for others who share the same budget. */
  get parts(): Effects {
    return this.#effects;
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
        for (const type of THROWERS) {
          const ticks = flightTicks(type);
          if (ticks > 0) this.#throws.push(...throwsAhead(after, ticks, rules, type));
        }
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
    if (hit === undefined) return { ...this.#flinchOf(key), y, tint: null };
    const age = this.#now - hit.at;
    const push = isCalm() ? 0 : Math.max(0, 1 - age / PUSH_MS) * hit.push;
    const tint = hit.white && age < WHITE_MS ? 0xffffff : null;
    return { x: push, y, tilt: 0, tint };
  }

  /** Quickly back, and slowly upright again. */
  #flinchOf(key: string): { x: number; tilt: number } {
    const flinch = this.#flinches.get(key);
    const share = flinch ? (this.#now - flinch.at) / FLINCH.ms : 1;
    if (flinch === undefined || share >= 1 || isCalm()) return { x: 0, tilt: 0 };
    const bent = share < 0.2 ? share / 0.2 : (1 - share) / 0.8;
    return { x: flinch.back * bent, tilt: flinch.tilt * bent };
  }

  /** The small units around a blow of a giant shrink back, whoever they fight for. */
  #flinch(type: 'beast' | 'champion', at: Point, spots: Spots): void {
    const { reach, tilt, back } = FLINCH[type];
    for (const player of [0, 1] as const) {
      for (const [id, { x, y, giant, shown, high }] of spots[player]) {
        const far = Math.hypot(x - at.x, (y - at.y) * 2);
        if (giant || !shown || high > 0 || far > reach) continue;
        const away = (Math.sign(x - at.x) || -facing(player)) * (1 - (far / reach) * 0.5);
        this.#flinches.set(`${player}-${id}`, {
          at: this.#now,
          tilt: away * tilt,
          back: away * back,
        });
      }
    }
  }

  /**
   * Call every frame for each champion and beast, with how far it is through a round of its walk, from
   * 0 to 1, or `null` if it doesn't walk. Every step raises dust.
   */
  step(player: PlayerId, id: number, type: CombatantType, walked: number | null, at: Spot): void {
    const key = `${player}-${id}`;
    const before = this.#steps.get(key);
    if (walked === null) {
      this.#steps.delete(key);
      return;
    }
    const { dust, feet } = STEPS[type === 'beast' ? 'beast' : 'champion'];
    const foot = Math.floor(walked * feet.length);
    this.#steps.set(key, foot);
    if (before === undefined || before === foot || (isCalm() && type !== 'beast')) return;
    const x = at.x + facing(player) * Math.sign(at.size) * (feet[foot] ?? 0);
    this.#effects.stepDust({ x, y: at.y + 4 }, isCalm() ? 1 : dust);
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
    this.#falls.update(elapsed);
    this.cheers.update(elapsed);
    for (const [key, { at }] of this.#hits) {
      if (this.#now - at > PUSH_MS) this.#hits.delete(key);
    }
    for (const [key, { at, ms }] of this.#leaps) {
      if (this.#now - at > ms) this.#leaps.delete(key);
    }

    for (const [key, { at }] of this.#flinches) {
      if (this.#now - at > FLINCH.ms) this.#flinches.delete(key);
    }

    for (const [key, at] of this.#rises) if (this.#now - at > RISE.up) this.#rises.delete(key);

    this.numbers.age(elapsed);
    this.#land(spots);
    this.numbers.draw();
    this.#throwAhead(spots, castles);

    const moments = this.#waiting.slice(-MOST_WAITING);
    this.#waiting = [];
    const landing = landingOn(spots);
    // Only for those you defeat. Your own losses are quieter.
    this.#effects.kills(
      moments.flatMap((one) =>
        (one.kind === 'death' || one.kind === 'lastBlaze') && one.player === 1
          ? fallenAt(spots[1].get(one.id), one.kind === 'death' && isGiant(one.type))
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
      const { shape } = spot;
      const mix = mixOf(shape);
      if (moment.kind === 'attack') {
        const atCastle = moment.targets.length === 0;
        const struck = atCastle ? [castles[enemy]] : landing(enemy, moment.targets);
        const [to, ...others] = struck;
        if (to === undefined || !spot.shown) continue;
        const isNew = this.#isNew(player, type);
        const weapon = weaponOf(type, spot);
        // Everyone's own weapon flies, but those that arrive together share what happens there.
        if (!isNew && weapon === null) continue;
        if (!this.#hasThrown(player, id)) {
          const isFar = FAR.includes(shape);
          const strikes = isFar ? 'ranged' : type;
          const flight = isFar ? WATER_MS : LATE_MS;
          const blow = { type: strikes, mix, from: spot, to, others, flight, weapon };
          this.#effects.strike({ ...blow, isQuiet: !isNew });
        }
        if (!isNew) continue;
        if (atCastle) this.#effects.siege(to);
        else if (type === 'beast' || type === 'champion') this.#flinch(type, to, spots);
      } else if (moment.kind === 'death') {
        this.#steps.delete(`${player}-${id}`);
        this.#falls.add(shape, moment.copy, this.#bodyOf(moment, spot, castles[player]));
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
      const { player, id, type, damage, size, element, fatal, away } = blow;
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
      const up = 'high' in spot ? NUMBER_UP.unit + spot.high : NUMBER_UP.castle;
      const at = { x: spot.x, y: spot.y - up };
      return [{ key, isCastle: id === null, at, damage, size, element, fatal, side }];
    });
    this.numbers.add(landed);
  }

  /** Blades leave the hand early enough to arrive together with their damage. */
  #throwAhead(spots: Spots, castles: readonly [Point, Point]): void {
    const throws = this.#throws.slice(-MOST_WAITING);
    this.#throws = [];
    const landing = landingOn(spots);
    for (const moment of throws) {
      if (moment.kind !== 'attack' && moment.kind !== 'whirlwind') continue;
      const { player, id, targets } = moment;
      const spot = spots[player].get(id);
      if (spot === undefined) continue;
      // Only slingers whirl, which has an effect of its own. Their blade still has to fly.
      const type = moment.kind === 'attack' ? moment.type : 'ranged';
      const isWhirl = moment.kind === 'whirlwind';
      const weapon = weaponOf(type, spot);
      if (isWhirl && weapon === null) continue;
      const flight = flightTicks(type) * TICK_MS;
      if (!isWhirl) this.#thrown.set(`${player}-${id}`, this.#now + 2 * flight);
      const enemy = player === 0 ? 1 : 0;
      const struck = targets.length === 0 ? [castles[enemy]] : landing(enemy, targets);
      const [to, ...others] = struck;
      if (to === undefined || !spot.shown) continue;
      const isNew = !isWhirl && this.#isNew(player, `${type} throws`);
      if (!isNew && weapon === null) continue;
      const blow = { type, mix: mixOf(type), from: spot, to, others, flight, weapon };
      this.#effects.strike({ ...blow, isQuiet: !isNew });
    }
    for (const [key, until] of this.#thrown) {
      if (this.#now > until) this.#thrown.delete(key);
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
    } else if ('targets' in moment) {
      tricks[moment.kind](player, spot, landing(enemy, moment.targets), forward);
    } else tricks.guard(standing(player, id, spot), forward);
  }

  /**
   * Call every frame after the units are drawn, with where they stand now. Shows what each
   * Living Wall protects.
   */
  showLasting(
    { own, enemy }: PlayerView,
    /** How far the feet of each unit are along the road. */
    progress: readonly [ReadonlyMap<number, number>, ReadonlyMap<number, number>],
    rules: DeepReadonly<Rules>,
  ): void {
    const sides = [
      { player: 0, units: own.units, strength: own.champion },
      { player: 1, units: enemy.units, strength: enemy.champion },
    ] as const;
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

  /** Someone comes down on the road after a flight. */
  land(at: Point): void {
    this.#effects.cloud(at, 'dust', isCalm() ? 1 : 5);
    this.#effects.stepDust(at, isCalm() ? 1 : 4);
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
    { player, level, infusion, copy }: Extract<Moment, { kind: 'death' }>,
    { x, y: ground, frame, size, high, shape: type }: Spot,
    home: Point,
  ): Body {
    const y = ground - high;
    const picture = addUnitArt(this.#scene, type, level, player, UNIT_SCALE, infusion);
    if (copy) picture.setTint(showUnit(picture, { type, level, infusion, copy }, 'idle', 0).tint);
    if (picture.texture.has(frame)) picture.setFrame(frame, false, false);
    picture
      .setPosition(x, y)
      .setScale(size, Math.abs(size))
      .setDepth(ground / 10_000);
    const falling = (phase: number) => showFall(picture, { type, infusion }, phase);
    const away = -facing(player);
    return { picture, player, feet: { x, y }, away, level, home, falling };
  }
}

const fallenAt = (spot: Spot | undefined, big: boolean) =>
  spot === undefined ? [] : [{ x: spot.x, y: spot.y, big }];

/** Where an attack lands on units. */
function landingOn(spots: Spots) {
  return (player: PlayerId, targets: readonly number[]): Point[] =>
    targets.flatMap((target) => {
      const spot = spots[player].get(target);
      return spot === undefined ? [] : [{ x: spot.x, y: spot.y }];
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
