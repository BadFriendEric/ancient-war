import { type GameObjects, Math as PhaserMath, type Scene, TintModes } from 'phaser';
import {
  type ChampionStrength,
  type CombatantType,
  combatStats,
  frontOf,
  hasBud,
  isFollower,
  isSwooping,
  unitStats,
  type DeepReadonly,
  isGiant,
  LANE_LENGTH,
  PLOT_PLACES,
  type PlayerId,
  type PlayerView,
  type Rules,
} from '../sim';
import { type Arrival, arrivalOf, arrivalPose, isOver } from './arrivals';
import { BattleEffects, type Spot } from './effects/BattleEffects';
import { isCalm } from './effects/calm';
import type { CheerPose } from './effects/cheer';
import { Beasts } from './effects/Beasts';
import type { FlashLimiter } from './effects/FlashLimiter';
import { wornElement } from './effects/giftMarks';
import { GiftView } from './effects/GiftView';
import { ElementMark } from './ElementMark';
import { type Point, ROAD_WIDTH, roadPosition, roadSection, toLane } from './map';
import { heatOf, ownersOf, type Side as Owner } from './budMoments';
import { flightHeight, looksBack } from './overTheFront';
import { flightOf, specialMove } from './specialMoves';
import { devotionsTo, SacredGround } from './sacredGround';
import { followHealth, type HealthTrail, startTrail } from './healthTrail';
import { depth, formation, type Stack, stackUnits } from './stacks';
import { assign, type Centre, glide, type Places, shareOf, stepTo } from './steps';
import { COLORS, PLAYER_COLORS } from './style';
import {
  addUnitArt,
  IDLE_SECONDS,
  prepareUnitArt,
  showUnit,
  UNIT_SCALE,
  walkLength,
} from './unitArt';
import { type Motion, movementOf, recordMotion, slideOf, swayOf } from './unitMotion';

/** Distance between the rows of a group, and between the units in a row, in pixels. */
const ROW_SPACING = 36;
const SPACING = 26;
const ROW = toLane(ROW_SPACING);
/** From the middle of the road down to the feet of a unit walking there, in pixels. */
const FEET = 14;
/** Labels, from the middle of the road: above your units, and below the enemy's. */
const ABOVE = -94;
const BELOW = 62;
/** Health bars, in pixels: at the feet of a unit, and above a giant. */
const BAR = { width: 30, height: 6, below: 13 };
const GIANT_BAR = { width: 64, height: 9, above: 130 };
const BAR_DEPTH = 0.2;
/** Units grow with their level, so the number above them moves up by this much each time. */
const TALLER = 18;
/** Up to this many units are easy to count without a number. */
const EASY_TO_COUNT = 6;
/** Half the width and height of the ring at a unit's feet. */
const RING = { width: 24, height: 9 };
/** The champion and the armored unit need a wider ring. */
const WIDE = 1.5;
/** A Moss Ram is the largest of all but the beasts. */
const HUGE = 2;
const SPIKES = 9;
const RING_DEPTH = 0.0003;
/** A beast is drawn this much larger than its picture, by its size. */
const BEAST_SIZES = [1.2, 1.45, 1.7];
/** And a giant of the Walking Mountain this much larger than the others of its lodge. */
const MOUNTAIN_SIZE = 1.5;
/** Where someone lands on the road. */
const DUST = 0xfff0cc;
/** How much larger Thick Hides makes a unit. */
const THICK = { wide: 1.3, tall: 1.12 };
/** How far a unit leans back while it is driven back, in degrees. */
const LEAN = 26;

/** Where the road meets each castle. */
const GATES = [gate(0), gate(1)] as const;

type Units = PlayerView['own']['units'];
type MovingUnit = Units[number];
type Strength = DeepReadonly<ChampionStrength>;

interface Side {
  player: PlayerId;
  /** Reused every frame, for any unit. */
  pictures: GameObjects.Image[];
  marks: ElementMark[];
  /** What the health bar of each unit shows. */
  health: Map<number, HealthTrail>;
  /** What each unit did on the last two ticks, for smooth movement. */
  motions: Map<number, Motion>;
  /** Those who just appeared away from their castle. */
  arrivals: Map<number, Arrival & { seen: boolean }>;
  /** Those in the air over the enemy's front line. */
  flying: Set<number>;
  /** Those who fight someone behind them. */
  turned: Set<number>;
  /** The enemies, as of the last tick. */
  foes: Units;
  /** Where each unit is drawn in its group, so that it can step to a new place. */
  places: Places;
  /** The middle of each group in the last frame. */
  centres: Centre[];
  /** Where the feet of each unit were drawn in the last frame, for the effects. */
  spots: Map<number, Spot>;
}

/** Draws the battle on the road. A unit's distance from its castle is all that matters. */
export class RoadView {
  readonly #scene: Scene;
  readonly #ground: GameObjects.Graphics;
  readonly #sides: readonly [Side, Side];
  readonly #beasts: Beasts;
  readonly #gifts: GiftView;
  readonly #sacred: SacredGround;
  /** Whose unit it is. Above what shines on the ground. */
  readonly #rings: GameObjects.Graphics;
  readonly #bars: GameObjects.Graphics;
  readonly effects: BattleEffects;
  #rules!: DeepReadonly<Rules>;
  /** What is known of both players' buds. */
  #owners!: readonly [Owner, Owner];

  constructor(scene: Scene, flashes: FlashLimiter) {
    this.#scene = scene;
    // Below the castles, which stand on the ends of the road.
    this.#ground = scene.add.graphics({ lineJoin: 'round' }).setDepth(-0.5);
    this.#sides = [this.#createSide(0), this.#createSide(1)];
    this.#beasts = new Beasts(scene);
    this.#sacred = new SacredGround(scene);
    this.#rings = scene.add.graphics({ lineJoin: 'round' }).setDepth(RING_DEPTH);
    this.#bars = scene.add.graphics().setDepth(BAR_DEPTH);
    this.effects = new BattleEffects(scene, flashes);
    this.#gifts = new GiftView(scene, this.effects.parts);
  }

  /** Call after every simulation tick. */
  recordTick(view: PlayerView, rules: DeepReadonly<Rules>): void {
    this.effects.recordTick(view, rules);
    this.#prepareGuests(view, rules);
    for (const [side, { units }] of this.#withUnits(view)) {
      for (const unit of units) {
        const kind = side.motions.has(unit.id) ? null : arrivalOf(unit);
        if (kind !== null) side.arrivals.set(unit.id, { kind, age: 0, seen: false });
        else if (side.flying.has(unit.id) && !isSwooping(unit)) {
          side.arrivals.set(unit.id, { kind: 'land', age: 0, seen: false });
        }
      }
      side.flying = new Set(units.filter(isSwooping).map(({ id }) => id));
      const foes = side.player === 0 ? view.enemy.units : view.own.units;
      side.foes = foes;
      const { champion } = side.player === 0 ? view.own : view.enemy;
      const back = units.filter((unit) =>
        looksBack(unit, foes, combatStats(unit, champion, rules).range),
      );
      side.turned = new Set(back.map(({ id }) => id));
      side.motions = new Map(
        units.map((unit) => [unit.id, recordMotion(unit, side.motions.get(unit.id))]),
      );
    }
  }

  /**
   * Call every frame. `alpha` is how far time is between the last tick and the next, and
   * `elapsed` the milliseconds of play since the last frame. Returns where the units are on screen.
   */
  draw(view: PlayerView, rules: DeepReadonly<Rules>, alpha: number, elapsed: number): Point[] {
    this.#rules = rules;
    this.#owners = ownersOf(view);
    const { spots } = this;
    this.effects.play(spots, GATES, rules, elapsed);
    // Match time stands still during an Ascension, but the time between ticks does not.
    const time = view.clock - 1 + (view.choice === null ? alpha : 1);
    this.effects.showSpots(rules, time);
    this.#beasts.draw(view, rules, time, elapsed);
    this.#ground.clear();
    this.#rings.clear();
    this.#bars.clear();
    this.#sacred.start();
    this.#gifts.begin(elapsed);
    const progress = [new Map<number, number>(), new Map<number, number>()] as const;
    const points = this.#withUnits(view).flatMap(([side, { units }]) => {
      const moving = units.map((one) => {
        const unit = { ...one, infusion: wornElement(one) };
        const { id } = unit;
        const motion = side.motions.get(id);
        if (motion === undefined) return unit;
        const { previous, current } = motion;
        const { ahead } = slideOf(motion, alpha);
        const between = previous + (current - previous) * alpha + ahead;
        return { ...unit, progress: between };
      });
      // Where their feet are drawn: half a row behind their front.
      for (const unit of moving) progress[side.player].set(unit.id, unit.progress - ROW / 2);
      // Those in the air don't push the others aside.
      const stacks = [
        ...stackUnits(
          moving.filter((unit) => !isSwooping(unit)),
          ROW,
        ),
        ...stackUnits(moving.filter(isSwooping), ROW),
      ];
      for (const [id, arrival] of side.arrivals) {
        arrival.age += elapsed;
        if (isOver(arrival)) side.arrivals.delete(id);
      }
      const isOwn = side.player === 0;
      const { champion } = isOwn ? view.own : view.enemy;

      const front = frontOf(moving);
      if (front > 0) this.#paintRoad(side.player, 0, front, PLAYER_COLORS[side.player], 0.22);
      this.#drawStacks(side, stacks, champion, alpha, shareOf(elapsed));
      this.#drawHealth(side, units, champion, elapsed);
      return stacks.map(({ progress }) => roadPosition(side.player, progress));
    });
    this.#sacred.finish();
    this.#gifts.showCastles(view);
    this.#gifts.end();
    this.effects.showLasting(view, progress, rules);
    return points;
  }

  /** Where the feet of each unit were drawn last, yours first. */
  get spots() {
    return [this.#sides[0].spots, this.#sides[1].spots] as const;
  }

  #withUnits({ own, enemy }: PlayerView) {
    return [
      [this.#sides[0], own],
      [this.#sides[1], enemy],
    ] as const;
  }

  #createSide(player: PlayerId): Side {
    return {
      player,
      pictures: [],
      marks: [],
      health: new Map(),
      motions: new Map(),
      arrivals: new Map(),
      flying: new Set(),
      turned: new Set(),
      foes: [],
      places: new Map(),
      centres: [],
      spots: new Map(),
    };
  }

  /** Colours part of the road, between two distances from a player's castle. */
  #paintRoad(player: PlayerId, from: number, to: number, color: number, alpha: number): void {
    strokeLine(this.#ground, roadSection(player, from, to), ROAD_WIDTH, color, alpha);
  }

  /** `share` is how much of the way to a new place in their group units go in this frame. */
  #drawStacks(
    side: Side,
    stacks: readonly Stack<MovingUnit>[],
    strength: Strength,
    alpha: number,
    share: number,
  ): void {
    const { player, pictures, marks } = side;
    const places: Places = new Map();
    const centres: Centre[] = [];
    let used = 0;
    let marked = 0;
    side.spots.clear();
    for (const stack of stacks) {
      const { type, level, infusion, count, progress, units } = stack;
      const drawn: Spot[] = [];
      const element = isGiant(type) ? null : this.#rules.units[type].element;
      const devotions = element === null ? 0 : devotionsTo(element, strength);
      const heavy = type === 'armored' || type === 'ramBearer';
      // In case it wasn't ready yet, such as for an enemy who has just arrived.
      prepareUnitArt(this.#scene, type, level, {
        player,
        infusion,
        copy: units.some(({ copy, risen }) => copy || risen),
      });
      let wearsGift = false;
      const standing = assign(units, formation(count, type), side.places);
      for (const { unit, back, across } of standing) {
        const picture = (pictures[used] ??= addUnitArt(
          this.#scene,
          type,
          level,
          player,
          UNIT_SCALE,
        ));
        used += 1;
        // The front of the picture, not its middle, is where the unit really is.
        const middle = progress - (back + depth({ type, count: 1 }) / 2) * ROW;
        const place = stepTo(side.places, unit.id, { back: unit.progress - middle, across }, share);
        places.set(unit.id, place);
        const { x, y } = roadPosition(player, unit.progress - place.back, place.across * SPACING);
        // Whoever stands lower on the screen is closer, so they are drawn in front.
        const reaction = this.effects.reaction(player, unit.id);
        const motion = side.motions.get(unit.id);
        const lean = (motion ? slideOf(motion, alpha).lean : 0) * (player === 0 ? -LEAN : LEAN);
        const { tint } = reaction;
        const spot = { x, y: y + FEET };
        const cheer = this.effects.cheers.poseOf(player, unit.id, isCalm());
        const motionNow = this.#animate(picture, side, unit, alpha, cheer);
        const { tilt: sway, tint: usual, worn, walked } = motionNow;
        const { name: frame } = picture.frame;
        const size = picture.scaleX;
        const high = flightHeight(unit, this.#rules, alpha);
        const giant = isGiant(type);
        const standsAt = {
          ...spot,
          shown: true,
          wide: heavy || unit.mountain,
          giant,
          frame,
          size,
          high,
        };
        if (giant) this.effects.step(player, unit.id, type, walked, standsAt);
        side.spots.set(unit.id, standsAt);
        drawn.push(standsAt);
        wearsGift = worn;
        const arrival = this.#arrive(side, unit.id, spot);
        const feet = {
          x: x + reaction.x + arrival.x,
          y: y + FEET + reaction.y + arrival.y - high - (cheer?.hop ?? 0),
        };
        picture
          .setAlpha(arrival.alpha)
          .setPosition(feet.x, feet.y)
          .setDepth(y / 10_000)
          .setAngle(reaction.tilt + arrival.tilt + (isCalm() ? 0 : lean + sway))
          .setTint(tint ?? usual)
          .setTintMode(tint === null ? TintModes.MULTIPLY : TintModes.FILL)
          .setVisible(true);
        const shown = { player, unit, picture, size: sizeOf(unit), feet, worn };
        this.#gifts.show(shown, strength, this.#rules);
        if (element !== null) this.#sacred.show(spot, element, devotions, unit.id, heavy);
        this.#drawRing(player, spot, type, sizeOf(unit));
        this.#drawTarget(player, unit, alpha);
        if (arrival.touches) this.effects.land(spot);
      }
      // The rest of a large group shares the spots of those who are drawn.
      units.slice(drawn.length).forEach(({ id }, i) => {
        const spot = drawn[i % drawn.length];
        if (spot !== undefined) side.spots.set(id, { ...spot, shown: false });
      });
      const at = progress - (depth(stack) * ROW) / 2;
      const centre: Centre = { type, level, infusion, at };
      centre.at = glide(side.centres, centre, 2 * ROW, share);
      centres.push(centre);
      const { x, y: onRoad } = roadPosition(player, centre.at);
      if (element === null) continue;
      const mark = (marks[marked] ??= new ElementMark(this.#scene, 0.2));
      marked += 1;
      // Above the road for you and below it for the enemy, so that they never overlap.
      const y = onRoad + (player === 0 ? ABOVE - (level - 1) * TALLER : BELOW + 22);
      const number = count > EASY_TO_COUNT ? String(count) : '';
      // Whoever wears the gift needs no sign for it.
      mark.show({ x, y }, element, wearsGift ? null : infusion, number);
    }
    // Whoever is gone, or no longer drawn, has no place any more.
    side.places = places;
    side.centres = centres;
    for (const picture of pictures.slice(used)) picture.setVisible(false);
    for (const mark of marks.slice(marked)) mark.hide();
  }

  /** Gets pictures ready for those who don't come from a lodge, before they appear. */
  #prepareGuests({ own, enemy }: PlayerView, rules: DeepReadonly<Rules>): void {
    const yours = own.buildings.map((building, slot) => ({
      type: building?.type,
      infusion: building?.infusion ?? null,
      slot,
    }));
    const both = [
      { player: 0, huts: yours, foes: enemy.units },
      { player: 1, huts: enemy.huts, foes: own.units },
    ] as const;
    for (const { player, huts, foes } of both) {
      for (const { type, slot, infusion: gift } of huts) {
        if (type === 'beastNest') {
          prepareUnitArt(this.#scene, 'beast', 1, { player, infusion: gift });
        }
        if (type !== 'mirrorPool') continue;
        // Whoever comes close is likely to be copied.
        const near = 2 * (rules.huts.mirrorPool.reach ?? 0);
        const place = LANE_LENGTH - (PLOT_PLACES[slot] ?? 0);
        for (const foe of foes) {
          if (isGiant(foe.type) || Math.abs(foe.progress - place) > near) continue;
          const { type, level, infusion } = foe;
          prepareUnitArt(this.#scene, type, level, { player, copy: true, infusion });
        }
      }
    }
  }

  /** How a unit that just appeared is drawn, with a ring where it comes out or lands. */
  #arrive({ player, arrivals }: Side, id: number, { x, y }: Point) {
    const arrival = arrivals.get(id);
    if (arrival === undefined) return { x: 0, y: 0, tilt: 0, alpha: 1, touches: false };
    // Only in its first frame.
    const touches = arrival.kind === 'land' && !arrival.seen;
    arrival.seen = true;
    const pose = arrivalPose(arrival, player);
    const { splash } = pose;
    if (splash > 0 && splash < 1) {
      const color = arrival.kind === 'climb' ? COLORS.water : DUST;
      this.#rings
        .lineStyle(14 * (1 - splash), color, 1 - splash)
        .strokeEllipse(x, y, 40 + 150 * splash, 16 + 56 * splash);
    }
    // The calm version only fades in.
    return { ...pose, ...(isCalm() && { x: 0, y: 0, tilt: 0 }), touches };
  }

  /** Shows the right movement, and returns how far the unit sways, in degrees, and its colour. */
  #animate(
    picture: GameObjects.Image,
    side: Side,
    unit: MovingUnit,
    alpha: number,
    cheer: CheerPose | null,
  ): { tilt: number; tint: number; worn: boolean; walked: number | null } {
    const { id, type, level } = unit;
    const motion = side.motions.get(id);
    const stride = toLane(walkLength(type, level, UNIT_SCALE) * sizeOf(unit));
    const usually = motion && movementOf(motion, alpha, stride, type);
    const special = specialMove(unit, {
      rules: this.#rules,
      alpha,
      arrival: usually?.action === 'attack' ? undefined : side.arrivals.get(id),
      foes: side.foes,
      walk: usually?.action === 'walk' ? usually.phase : null,
    });
    // Neighbours breathe at different moments.
    const breath = (this.#scene.time.now / 1000 / IDLE_SECONDS + id * 0.37) % 1;
    const [action, phase] =
      cheer !== null
        ? (['cheer', cheer.phase] as const)
        : special !== null
          ? ([special.movement, special.phase] as const)
          : ([usually?.action ?? 'idle', usually?.phase ?? breath] as const);
    const {
      size: usual,
      tint,
      worn,
    } = showUnit(
      picture,
      // Whoever the Return of the Tide brought back is made of water too.
      { ...unit, copy: unit.copy || unit.risen },
      action,
      phase,
    );
    const size = usual * sizeOf(unit);
    const isUsual = action === 'idle' || action === 'walk';
    const { stretch, tilt } = swayOf(isUsual ? action : 'attack', phase);
    const thick = hasBud(this.#owners[side.player], 'thickHides') && isFollower(unit);
    const [wide, tall] = thick ? [THICK.wide, THICK.tall] : [1, 1];
    // The flip already says whose picture it is, so a unit turns around by its scale.
    const facing = side.turned.has(id) ? -1 : 1;
    picture.setScale(facing * size * wide, size * tall * (isCalm() ? 1 : stretch));
    const heat = heatOf(unit, this.#owners[side.player], this.#rules);
    const walked = action === 'walk' ? phase : null;
    return { tilt, tint: heat > 0 ? warm(tint, heat) : tint, worn, walked };
  }

  /** Shows whose unit it is, by shape as well as colour: smooth for you, jagged for the enemy. */
  #drawRing(player: PlayerId, { x, y }: Point, type: CombatantType, size: number): void {
    const usual =
      type === 'beast'
        ? WIDE * WIDE
        : type === 'ramBearer'
          ? HUGE
          : isGiant(type) || type === 'armored'
            ? WIDE
            : 1;
    const wide = usual * size;
    const [width, height] = [RING.width * wide, RING.height * wide];
    const ground = this.#rings.fillStyle(COLORS.shade, 0.35).lineStyle(3, PLAYER_COLORS[player]);
    if (player === 0) {
      ground.fillEllipse(x, y, width * 2, height * 2).strokeEllipse(x, y, width * 2, height * 2);
      return;
    }
    const points = Array.from({ length: SPIKES * 2 }, (_, i) => {
      const angle = (i * Math.PI) / SPIKES;
      const size = i % 2 === 0 ? 1.25 : 0.85;
      return new PhaserMath.Vector2(
        x + Math.cos(angle) * width * size,
        y + Math.sin(angle) * height * size,
      );
    });
    ground.fillPoints(points, true).strokePoints(points, true, true);
  }

  /** Where a Hawk Rider is about to land: rings that close in on the spot while it comes down. */
  #drawTarget(player: PlayerId, unit: MovingUnit, alpha: number): void {
    const flight = flightOf(unit, this.#rules, alpha);
    if (flight === null || unit.swoop === null) return;
    const near = Math.max(0, (flight - 0.3) / 0.7);
    if (near === 0) return;
    const { x, y } = roadPosition(player, unit.swoop.to);
    const g = this.#rings.fillStyle(COLORS.shade, 0.4 * near);
    g.fillEllipse(x, y + FEET, RING.width * 2.6 * near, RING.height * 2.6 * near);
    for (const more of [0, 0.9]) {
      const size = 1.2 + (1 + more) * 1.9 * (1 - near);
      g.lineStyle(4, PLAYER_COLORS[player], Math.min(1, near * 2));
      g.strokeEllipse(x, y + FEET, RING.width * 2 * size, RING.height * 2 * size);
    }
  }

  /** A bar for everyone who is wounded and drawn. Those who are unhurt have none. */
  #drawHealth(side: Side, units: Units, strength: Strength, elapsed: number): void {
    const { player, spots } = side;
    const owner = { ...this.#owners[player], champion: strength };
    const g = this.#bars;
    const before = side.health;
    side.health = new Map();
    for (const unit of units) {
      const { health: full } = unitStats(unit, owner, this.#rules);
      const share = Math.min(1, unit.health / full);
      const old = before.get(unit.id);
      const trail = old ? followHealth(old, share, elapsed) : startTrail(share);
      side.health.set(unit.id, trail);
      const spot = spots.get(unit.id);
      if (trail.shown >= 1 || spot?.shown !== true) continue;
      const giant = isGiant(unit.type);
      const { width, height } = giant ? GIANT_BAR : BAR;
      const size = sizeOf(unit);
      const y = spot.y + (giant ? -GIANT_BAR.above * size : BAR.below) - height / 2;
      const x = spot.x - width / 2;
      g.fillStyle(COLORS.shade).fillRect(x - 2, y - 2, width + 4, height + 4);
      g.fillStyle(COLORS.lost).fillRect(x, y, width * trail.pale, height);
      g.fillStyle(PLAYER_COLORS[player]).fillRect(x, y, width * trail.shown, height);
    }
  }
}

/** The same colour with less green and blue, as if the unit glowed. */
function warm(tint: number, heat: number): number {
  const green = Math.round(((tint >> 8) & 0xff) * (1 - 0.35 * heat));
  const blue = Math.round((tint & 0xff) * (1 - 0.65 * heat));
  return (tint & 0xff0000) | (green << 8) | blue;
}

/** How much larger than others of its kind a unit is drawn. */
function sizeOf({ beast, mountain }: Pick<MovingUnit, 'beast' | 'mountain'>): number {
  if (mountain) return MOUNTAIN_SIZE;
  return beast === null ? 1 : (BEAST_SIZES[beast.size - 1] ?? 1);
}

function gate(player: PlayerId): Point {
  const { x, y } = roadPosition(player, 0);
  return { x, y: y + FEET };
}

/** Draws a line through points. */
function strokeLine(
  g: GameObjects.Graphics,
  points: readonly Point[],
  width: number,
  color: number,
  alpha = 1,
): void {
  g.lineStyle(width, color, alpha).beginPath();
  points.forEach(({ x, y }, i) => (i === 0 ? g.moveTo(x, y) : g.lineTo(x, y)));
  g.strokePath();
}
