import { type GameObjects, Math as PhaserMath, type Scene, TintModes } from 'phaser';
import {
  type ChampionStrength,
  type ElementType,
  combatStats,
  frontOf,
  hasBud,
  isFollower,
  isSwooping,
  type SummonType,
  unitStats,
  type DeepReadonly,
  CHAMPION_FORMS,
  isGiant,
  LANE_LENGTH,
  PLOT_PLACES,
  type PlayerId,
  type PlayerView,
  type Rules,
} from '../sim';
import { drawnStyle, flightTicks } from './fileArt';
import { emerging, gathering, type Shape, shapeFor } from './championShape';
import { type Arrival, arrivalOf, arrivalPose, isOver } from './arrivals';
import { BattleEffects, type Spot } from './effects/BattleEffects';
import { isCalm } from './effects/calm';
import type { CheerPose } from './effects/cheer';
import { Beasts } from './effects/Beasts';
import type { FlashLimiter } from './effects/FlashLimiter';
import { wornElement } from './effects/giftMarks';
import { GiftView } from './effects/GiftView';
import { ElementMark } from './ElementMark';
import type { FightGroup, Figure } from './fightGroups';
import { type Point, ROAD_WIDTH, roadPosition, roadSection, toLane } from './map';
import { heatOf, ownersOf, type Side as Owner } from './budMoments';
import { diveOf, flightHeight, looksBack } from './overTheFront';
import { flightOf, specialMove } from './specialMoves';
import { devotionsTo, SacredGround } from './sacredGround';
import { followHealth, type HealthTrail, startTrail } from './healthTrail';
import { keepClear, MOST_DRAWN, type RowPlace, signsAbove, standInRows } from './rows';
import { SideLight } from './SideLight';
import { unitSize } from './sizes';
import { driftTo, type Floating, glide, type Places, shareOf } from './steps';
import { COLORS, PLAYER_COLORS } from './style';
import {
  addUnitArt,
  IDLE_SECONDS,
  prepareUnitArt,
  showUnit,
  UNIT_SCALE,
  walkLength,
} from './unitArt';
import { type Motion, attackTicks, movementOf, recordMotion, slideOf, swayOf } from './unitMotion';

/** The front of a picture, not its middle, is where the unit really is. */
const FRONT = toLane(18);
/** From the middle of the road down to the feet of a unit walking there, in pixels. */
const FEET = 14;
/** Health bars, in pixels: at the feet of a unit, and above a giant. */
const BAR = { width: 30, height: 6, below: 13 };
const GIANT_BAR = { width: 64, height: 9, above: 130 };
const BAR_DEPTH = 0.2;
/** The sign of a group goes on from one that was this close in the last frame, in pixels. */
const SIGN_REACH = 72;
/** Half the width and height of the ring at a unit's feet. */
const RING = { width: 24, height: 9 };
/** The champion and the armored unit need a wider ring. */
const WIDE = 1.5;
/** A Moss Ram is the largest of all but the beasts. */
const HUGE = 2;
/** How high the health bar of a creature from a dance is, at its usual size. */
const SUMMON_BARS: Record<SummonType, number> = {
  frostSpirit: 186,
  sandWorm: 172,
  groveGiant: 284,
};
const FORM_BAR = 178;
/** How far down a Thunderbird comes when it strikes. */
const DIVES = 70;
/** In the last moments before it changes, a champion is nothing but light. */
const LIT = {
  from: 0.72,
  tideShaman: 0xd4f5ff,
  magmaGolem: 0xffd596,
  mammothRider: 0xe2f5b0,
  thunderbird: 0xe2dcff,
};
/** Until then it rises, grows and trembles more and more, in pixels. */
const GATHERS = { up: 20, grows: 0.16, trembles: 6 };
/** What is frozen: its colour, and the ice at its feet. */
const FROST = { tint: 0x86ccf6, ice: 0xdff6ff, shade: 0x6db9ea };
const SPIKES = 9;
const RING_DEPTH = 0.0003;
/** A beast is drawn this much larger than its picture, by its size. */
const BEAST_SIZES = [1.2, 1.45, 1.7];
/** And a giant of the Walking Mountain this much larger than the others of its lodge. */
const MOUNTAIN_SIZE = 1.3;
/** Where someone lands on the road. */
const DUST = 0xfff0cc;
/** How much larger Thick Hides makes a unit. */
const THICK = { wide: 1.3, tall: 1.12 };
/** How far a unit leans back while it is driven back, in degrees. */
const LEAN = 26;

/** How much of their light everyone else loses while you look at one group, and how soon. */
const DIMMED = 0.6;
const DIM_MS = 160;
/** The ring around everyone in that group, compared with the usual one. */
const CHOSEN = { size: 1.35, line: 4 };

/** Where the road meets each castle. */
const GATES = [gate(0), gate(1)] as const;

type Units = PlayerView['own']['units'];
type MovingUnit = Units[number] & { shape: Shape };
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
  /** The row of each unit, and where it is drawn while it steps to a new place. */
  rows: Map<number, RowPlace>;
  places: Places;
  /** Everyone who is drawn, in groups of one kind. */
  groups: FightGroup[];
  /** The signs above the groups in the last frame, before they made room for each other. */
  signs: Floating[];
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
  readonly #light: SideLight;
  /** The group you look at, and how much that shows, from 0 to 1. */
  #chosen: FightGroup | null = null;
  #dim = 0;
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
    this.#light = new SideLight(scene);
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
    this.#light.begin();
    this.#gifts.begin(elapsed);
    const progress = [new Map<number, number>(), new Map<number, number>()] as const;
    /** Where signs already are, of both sides. */
    const taken: Point[] = [];
    for (const [side, { units, champion }] of this.#withUnits(view)) {
      const moving = units.map((one) => {
        const shape = shapeFor(one, champion, rules);
        const unit = { ...one, shape, infusion: wornElement(one) };
        const { id } = unit;
        const motion = side.motions.get(id);
        if (motion === undefined) return unit;
        const { previous, current } = motion;
        const { ahead } = slideOf(motion, alpha);
        const between = previous + (current - previous) * alpha + ahead;
        return { ...unit, progress: between };
      });
      for (const unit of moving) progress[side.player].set(unit.id, unit.progress - FRONT);
      for (const [id, arrival] of side.arrivals) {
        arrival.age += elapsed;
        if (isOver(arrival)) side.arrivals.delete(id);
      }
      const front = frontOf(moving);
      if (front > 0) this.#paintRoad(side.player, 0, front, PLAYER_COLORS[side.player], 0.22);
      this.#drawUnits(side, moving, champion, alpha, elapsed, taken);
      this.#drawHealth(side, units, champion, elapsed);
    }
    this.#sacred.finish();
    this.#light.end();
    this.#gifts.showCastles(view);
    this.#gifts.end();
    this.effects.showLasting(view, progress, rules);
    return this.#sides.flatMap(({ spots }) => [...spots.values()].map(({ x, y }) => ({ x, y })));
  }

  /** The groups in the fight, as they were drawn last. */
  get groups(): FightGroup[] {
    return this.#sides.flatMap(({ groups }) => groups);
  }

  /** Lights up one group and dims everyone else, or nobody. `delta` is real time. */
  choose(group: FightGroup | null, delta: number): void {
    // While it fades out, the last one stays lit.
    if (group !== null) this.#chosen = group;
    const change = delta / DIM_MS;
    this.#dim = Math.min(1, Math.max(0, this.#dim + (group === null ? -change : change)));
    if (this.#dim === 0) this.#chosen = null;
  }

  /** Where the feet of each unit were drawn last, yours first. */
  get spots() {
    return [this.#sides[0].spots, this.#sides[1].spots] as const;
  }

  #withUnits({ own, enemy }: Pick<PlayerView, 'own' | 'enemy'>) {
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
      rows: new Map(),
      places: new Map(),
      groups: [],
      signs: [],
      spots: new Map(),
    };
  }

  /** Colours part of the road, between two distances from a player's castle. */
  #paintRoad(player: PlayerId, from: number, to: number, color: number, alpha: number): void {
    strokeLine(this.#ground, roadSection(player, from, to), ROAD_WIDTH, color, alpha);
  }

  /**
   * `elapsed` is play time since the last frame, in milliseconds. `taken` is where signs already
   * are, and those of this side are added.
   */
  #drawUnits(
    side: Side,
    units: readonly MovingUnit[],
    strength: Strength,
    alpha: number,
    elapsed: number,
    taken: Point[],
  ): void {
    const { player, pictures, marks } = side;
    const places: Places = new Map();
    side.spots.clear();
    // Those in the air don't push the others aside, and come down in the row where they started.
    side.rows = new Map([
      ...standInRows(
        units.filter((unit) => !isSwooping(unit)),
        side.rows,
      ),
      ...units
        .filter(isSwooping)
        .map(({ id, progress }) => [id, { progress, row: side.rows.get(id)?.row ?? 0 }] as const),
    ]);
    const inFront = [...units].sort((a, b) => b.progress - a.progress || a.id - b.id);
    const drawn: Spot[] = [];
    const ready = new Set<string>();
    const signed: (Figure & { kind: string })[] = [];
    const chosen = new Set(
      this.#chosen?.player === player ? this.#chosen.figures.map(({ id }) => id) : [],
    );
    const meanings = new Map<string, { element: ElementType; infusion: ElementType | null }>();
    inFront.slice(0, MOST_DRAWN).forEach((unit, i) => {
      const { type, shape, level, infusion, copy, risen } = unit;
      // In case it wasn't ready yet, such as for an enemy who has just arrived.
      const needed = [shape, level, infusion, copy || risen].join();
      if (!ready.has(needed)) {
        ready.add(needed);
        prepareUnitArt(this.#scene, shape, level, { player, infusion, copy: copy || risen });
      }
      const element = isGiant(type) ? null : this.#rules.units[type].element;
      const heavy = type === 'armored' || type === 'ramBearer';
      const picture = (pictures[i] ??= addUnitArt(this.#scene, shape, level, player, UNIT_SCALE));
      const { progress, row } = side.rows.get(unit.id) ?? { progress: unit.progress, row: 0 };
      const to = { back: unit.progress - progress + FRONT, across: row };
      const place = driftTo(side.places, unit.id, to, elapsed);
      places.set(unit.id, place);
      const { x, y } = roadPosition(player, unit.progress - place.back, place.across);
      const spot = { x, y: y + FEET };
      const reaction = this.effects.reaction(player, unit.id);
      const motion = side.motions.get(unit.id);
      const lean = (motion ? slideOf(motion, alpha).lean : 0) * (player === 0 ? -LEAN : LEAN);
      const power = gathering(unit.transforming, this.#rules.forms.transformTicks, alpha);
      const lit = power !== null && power > LIT.from && strength.form;
      const tint = lit ? LIT[lit.type] : reaction.tint;
      const cheer = this.effects.cheers.poseOf(player, unit.id, isCalm());
      const motionNow = this.#animate(picture, side, unit, alpha, cheer);
      const { tilt: sway, tint: usual, worn, walked } = motionNow;
      const { name: frame } = picture.frame;
      const high = flightHeight(unit, this.#rules, alpha);
      const giant = isGiant(type);
      const dive = diveOf(unit, strength, this.#rules, alpha);
      const target = dive > 0 ? roadPosition(player, unit.powerAt).x : 0;
      const standsAt = {
        ...spot,
        shown: true,
        wide: heavy || unit.mountain,
        giant,
        shape,
        frame,
        size: picture.scaleX,
        high,
        level,
        attackTicks: motion ? attackTicks(type, motion.interval) : 0,
      };
      if (giant) this.effects.step(player, unit.id, type, walked, standsAt);
      side.spots.set(unit.id, standsAt);
      drawn.push(standsAt);
      const arrival = this.#arrive(side, unit.id, spot);
      const feet = {
        x:
          spot.x +
          reaction.x +
          arrival.x +
          tremble(power, this.#scene.time.now) +
          (target - spot.x) * dive,
        y:
          spot.y +
          DIVES * dive +
          reaction.y +
          arrival.y -
          high -
          (cheer?.hop ?? 0) -
          GATHERS.up * (power ?? 0) ** 2,
      };
      const isChosen = chosen.has(unit.id);
      const light = isChosen || this.#chosen === null ? 1 : 1 - DIMMED * this.#dim;
      picture
        .setAlpha(arrival.alpha)
        .setPosition(feet.x, feet.y)
        // Whoever stands lower on the screen is closer, so they are drawn in front.
        .setDepth(y / 10_000)
        .setAngle(reaction.tilt + arrival.tilt + (isCalm() ? 0 : lean + sway))
        .setTint(darker(tint ?? usual, light))
        .setTintMode(tint === null ? TintModes.MULTIPLY : TintModes.FILL)
        .setVisible(true);
      const size = sizeOf(unit);
      const shown = { player, unit, picture, size, feet, worn };
      this.#gifts.show(shown, strength, this.#rules);
      const large = heavy || giant || unit.mountain ? size * WIDE : size;
      this.#light.show(player, spot, high, large, arrival.alpha * light, isChosen ? this.#dim : 0);
      this.#drawRing(player, spot, shape, size);
      if (isChosen) this.#drawChosen(spot, large);
      if (unit.frozen > 0) this.#drawIce(feet, large, unit);
      this.#drawTarget(player, unit, alpha);
      if (arrival.touches) this.effects.land(spot);
      const figure = { id: unit.id, x, y: spot.y - high, size: large };
      if (element === null) {
        signed.push({ kind: type, ...figure });
        return;
      }
      this.#sacred.show(spot, element, devotionsTo(element, strength), unit.id, heavy);
      // Whoever wears the gift needs no sign for it.
      const gift = worn ? null : infusion;
      const kind = `${type}-${gift ?? 'none'}`;
      meanings.set(kind, { element, infusion: gift });
      signed.push({ kind, ...figure });
    });
    // The rest of a very large army shares the spots of those who are drawn.
    inFront.slice(MOST_DRAWN).forEach(({ id }, i) => {
      const spot = drawn[i % drawn.length];
      if (spot !== undefined) side.spots.set(id, { ...spot, shown: false });
    });
    const share = shareOf(elapsed);
    const groups = signsAbove<string, (typeof signed)[number]>(signed);
    // Champions and beasts are groups of one without a sign.
    side.groups = groups
      .filter(({ kind }) => !meanings.has(kind))
      .map(({ units: figures }) => ({ player, figures, sign: null }));
    const signs = groups
      .filter(({ kind }) => meanings.has(kind))
      .map((sign) => glide(side.signs, sign, SIGN_REACH, share));
    signs.forEach((sign, i) => {
      const meaning = meanings.get(sign.kind);
      if (meaning === undefined) return;
      const at = keepClear(sign, taken, player === 0 ? -1 : 1);
      taken.push(at);
      const mark = (marks[i] ??= new ElementMark(this.#scene, 0.2));
      side.groups.push({ player, figures: sign.units, sign: at });
      const number = sign.units.length > 1 ? String(sign.units.length) : '';
      mark.show(at, meaning.element, meaning.infusion, number, PLAYER_COLORS[player]);
    });
    // Whoever is gone, or no longer drawn, has no place any more.
    side.places = places;
    side.signs = signs;
    for (const picture of pictures.slice(drawn.length)) picture.setVisible(false);
    for (const mark of marks.slice(signs.length)) mark.hide();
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
    // Before anyone transforms, and for the golems it breaks into.
    for (const [side, { champion }] of this.#withUnits({ own, enemy })) {
      if (champion.form)
        prepareUnitArt(this.#scene, champion.form.type, 1, { player: side.player });
    }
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
    const { id, type, shape, level, transforming } = unit;
    const motion = side.motions.get(id);
    const stride = toLane(walkLength(shape, level, UNIT_SCALE) * sizeOf(unit));
    const usually = motion && movementOf(motion, alpha, stride, type, flightTicks(type));
    const special = specialMove(unit, {
      rules: this.#rules,
      alpha,
      arrival: usually?.action === 'attack' ? undefined : side.arrivals.get(id),
      foes: side.foes,
      walk: usually?.action === 'walk' ? usually.phase : null,
    });
    const power = gathering(transforming, this.#rules.forms.transformTicks, alpha);
    const risen = emerging(transforming, alpha);
    // Neighbours breathe at different moments.
    const breath = (this.#scene.time.now / 1000 / IDLE_SECONDS + id * 0.37) % 1;
    const [action, phase] =
      unit.frozen > 0
        ? (['idle', 0] as const)
        : risen !== null
          ? (['arrive', risen] as const)
          : power !== null
            ? // Drawn back with its jaws open.
              (['attack', 0.18 + 0.16 * Math.min(1, power * 3)] as const)
            : cheer !== null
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
      { ...unit, type: shape, copy: unit.copy || unit.risen },
      action,
      phase,
    );
    const size = usual * sizeOf(unit) * (1 + GATHERS.grows * (power ?? 0));
    const isUsual = action === 'idle' || action === 'walk';
    const { stretch, tilt } =
      unit.frozen > 0 ? { stretch: 1, tilt: 0 } : swayOf(isUsual ? action : 'attack', phase);
    const thick = hasBud(this.#owners[side.player], 'thickHides') && isFollower(unit);
    const [wide, tall] = thick ? [THICK.wide, THICK.tall] : [1, 1];
    // The flip already says whose picture it is, so a unit turns around by its scale.
    const facing = side.turned.has(id) ? -1 : 1;
    picture.setScale(facing * size * wide, size * tall * (isCalm() ? 1 : stretch));
    const heat = heatOf(unit, this.#owners[side.player], this.#rules);
    const walked = action === 'walk' ? phase : null;
    const shown = unit.frozen > 0 ? FROST.tint : heat > 0 ? warm(tint, heat) : tint;
    return { tilt, tint: shown, worn, walked };
  }

  /** Shows whose unit it is, by shape as well as colour: smooth for you, jagged for the enemy. */
  #drawRing(player: PlayerId, { x, y }: Point, type: Shape, size: number): void {
    const usual =
      type === 'beast' || type === 'groveGiant'
        ? WIDE * WIDE
        : ['ramBearer', 'sandWorm', 'magmaGolem', 'smallGolem', 'mammothRider'].includes(type)
          ? HUGE
          : [
                'champion',
                'awakened',
                'tideStaff',
                'burningFists',
                'greatLance',
                'lightningSpears',
                'tideShaman',
                'thunderbird',
                'frostSpirit',
                'armored',
              ].includes(type)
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

  /** Ice that holds the feet of someone frozen. It sinks during their last moments in it. */
  #drawIce({ x, y }: Point, size: number, { id, frozen }: MovingUnit): void {
    const tall = Math.min(1, frozen / 10);
    const g = this.#bars;
    for (const [i, dx] of [-24, -11, 2, 14, 26].entries()) {
      const up = (18 + ((id * 7 + i * 13) % 17)) * size * tall;
      const [left, wide] = [x + dx * size, 9 * size];
      g.fillStyle(FROST.shade, 0.95).fillTriangle(
        left - wide,
        y + 7,
        left + wide,
        y + 7,
        left,
        y - up,
      );
      g.fillStyle(FROST.ice, 0.95).fillTriangle(left - wide, y + 7, left, y + 7, left, y - up);
    }
  }

  /** A golden ring around the feet of everyone in the group you look at. */
  #drawChosen({ x, y }: Point, size: number): void {
    const [width, height] = [RING.width * CHOSEN.size * size, RING.height * CHOSEN.size * size];
    this.#rings
      .lineStyle(CHOSEN.line, COLORS.highlight, this.#dim)
      .strokeEllipse(x, y, width * 2, height * 2);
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
      const shape = shapeFor(unit, strength, this.#rules);
      const { width, height } = giant ? GIANT_BAR : BAR;
      const size = sizeOf({ ...unit, shape });
      const y = spot.y + (giant ? -barAbove(shape) * size : BAR.below) - height / 2;
      const x = spot.x - width / 2;
      g.fillStyle(COLORS.shade).fillRect(x - 2, y - 2, width + 4, height + 4);
      g.fillStyle(COLORS.lost).fillRect(x, y, width * trail.pale, height);
      g.fillStyle(PLAYER_COLORS[player]).fillRect(x, y, width * trail.shown, height);
    }
  }
}

function barAbove(shape: Shape): number {
  if (shape in SUMMON_BARS) return SUMMON_BARS[shape as SummonType];
  const isForm = shape === 'smallGolem' || CHAMPION_FORMS.some((form) => form === shape);
  if (isForm) return FORM_BAR;
  const isUsual = shape === 'champion' || shape === 'awakened';
  return (isUsual ? drawnStyle()?.championBar : undefined) ?? GIANT_BAR.above;
}

/** To the side, more and more while a champion gathers its power. */
const tremble = (power: number | null, now: number): number =>
  power === null || isCalm() ? 0 : Math.sin(now / 11) * GATHERS.trembles * power;

/** The same colour with less green and blue, as if the unit glowed. */
function warm(tint: number, heat: number): number {
  const green = Math.round(((tint >> 8) & 0xff) * (1 - 0.35 * heat));
  const blue = Math.round((tint & 0xff) * (1 - 0.65 * heat));
  return (tint & 0xff0000) | (green << 8) | blue;
}

/** The same colour with less light. 1 keeps all of it. */
function darker(tint: number, light: number): number {
  if (light >= 1) return tint;
  const part = (shift: number) => Math.round(((tint >> shift) & 0xff) * light) << shift;
  return part(16) | part(8) | part(0);
}

/** How large a unit is drawn, compared with its picture. */
function sizeOf({
  shape,
  beast,
  mountain,
}: Pick<MovingUnit, 'shape' | 'beast' | 'mountain'>): number {
  const size = unitSize(shape) * (mountain ? MOUNTAIN_SIZE : 1);
  return beast === null ? size : size * (BEAST_SIZES[beast.size - 1] ?? 1);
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
