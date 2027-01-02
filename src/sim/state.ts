import type { PlayerId } from './commands';
import { drawForms } from './ascension';
import type { Form, Offer, Power, PowerKind } from './data/ascensions';
import type { ChampionForm } from './data/forms';
import type { HutType } from './data/huts';
import { DEFAULT_RULES, type Rules } from './data/rules';
import { eachElement, type ElementType, type Elements } from './data/elements';
import type { CombatantType, SummonType, UnitType } from './data/units';
import { FRUIT_IDS, type FruitId, type Growth } from './data/tree';
import { createGatherer } from './gatherers';
import { createRitual } from './ritual';
import { createRng, nextUint32, type RngState } from './rng';
import type { Tuning } from './tuning';

/** A building that sends out units. */
export interface Lodge {
  /** A lodge is named after the unit it sends out. */
  type: UnitType;
  /** From 1 up. The units it sends out have the same. */
  level: number;
  /** The second element of the lodge, from level 2 on. */
  infusion: ElementType | null;
  /** Selling returns a share of this, so a cheaper price can never be turned into a profit. */
  paid: Elements;
  /** Until its next unit. */
  ticksUntilDone: number;
  /** How many times it has sent out units since a Twin Birth. */
  sent: number;
}

/** A building that does something else. `HUTS` has their numbers and `HUT_BEHAVIOUR` what they do. */
export interface Hut {
  type: HutType;
  /** The second element, if it was infused with one. */
  infusion: ElementType | null;
  /** As for a lodge. */
  paid: Elements;
  /** Until it acts next. Always 0 for one without a timer. */
  ticksUntilDone: number;
  /**
   * What everyone can see of it: how far an egg or a cloud has grown. A giant that is awake has 1,
   * and 1 more after each of its blows.
   */
  stage: number;
  /** Its owner tapped it, and it acts on this tick. */
  unleashed: boolean;
  /** How long a giant stays awake, or a storm still crosses the valley. Always 0 for the others. */
  awakeTicks: number;
  /** IDs of the enemies that the latest storm of a Thunderhead has struck. */
  struck: number[];
  /** The same for units of its owner that its healing rain reached. */
  rained: number[];
  /**
   * What it has done so far: damage, health healed, or units. Only for its owner to see, and no rule
   * uses it. Always 0 for those that don't count yet.
   */
  done: number;
  /** Health that its strikes gave back, if they were infused to heal. Also only for its owner to see. */
  healed: number;
}

/** Tell them apart with `isLodge`. */
export type Building = Lodge | Hut;

export interface Unit {
  /** Unique per player, not across players. */
  id: number;
  type: CombatantType;
  /**
   * Both are those of its lodge when it was sent out. Always 1 and `null` for a champion. A beast
   * has one level more than the champion had grown when it hatched.
   */
  level: number;
  infusion: ElementType | null;
  health: number;
  /** Distance travelled from the unit's own base. */
  progress: number;
  ticksUntilAttack: number;
  /** How often it has attacked. */
  attacks: number;
  /** Whether it climbed out of a Mirror Pool. It fights like any other. */
  copy: boolean;
  /** One of the giants of Walking Mountain. */
  mountain: boolean;
  /** Whether Return of the Tide brought it back. That happens only once. */
  risen: boolean;
  /** Ticks until it leaves by itself, as some summons do. `null` for everyone who stays. */
  leavesIn: number | null;
  /** Ticks until someone thrown by a Sky Sling lands. `null` for everyone on the ground. */
  landsIn: number | null;
  /**
   * Its flight over the enemy's front line: whom it goes for, where that ends as progress, and how
   * long it takes. `null` until it takes off. It stays there with 0 ticks left, because nobody
   * flies twice.
   */
  swoop: { target: number; to: number; ticksLeft: number } | null;
  /**
   * Whether it flies above everyone for good, as a Thunderbird does. Units of the front line can't reach
   * it, and it can't hold them up.
   */
  high: boolean;
  /** Only for a beast: how large it is, from 1 to 3, and when it can breathe fire again. */
  beast: { size: number; ticksUntilBreath: number } | null;
  /**
   * A second gift that lasts, from War Drums, a Mirror Pool, or the nest of a beast. `giftsOf` has all
   * gifts of a unit.
   */
  second: ElementType | null;
  /** For each element, how many ticks a borrowed gift still lasts. */
  lent: Elements;
  /** What burns on it. `null` without any. */
  embers: Embers | null;
  /** For how many ticks it has fought in one place. Counts for everyone, but only helps with Rooted. */
  stood: number;
  /** How many ticks of its Gust are left. 0 if it has none. */
  gust: number;
  /**
   * For how many ticks nobody was within reach. Once that is enough for a new fight, it stays until
   * the next attack, which begins a Gust.
   */
  rested: number;
  /** It walks slower by this percentage, for so long. `null` if it doesn't. */
  slowed: { percent: number; ticksLeft: number } | null;
  /** For how many ticks it can't move, attack or heal, because it is frozen. */
  frozen: number;
  /** For how many ticks it still turns into its form. It does nothing then, and nothing hurts it. */
  transforming: number;
  /** Until the power of its form is ready again, such as the wave of a Tide Shaman. */
  ticksUntilPower: number;
  /** Where that last happened, as its own progress: whom a dive struck, or where a charge began. */
  powerAt: number;
}

/** Burning on a unit or a castle. The damage comes once a second. */
export interface Embers {
  /** From 1 to 5. The more, the hotter each of them burns. */
  count: number;
  /** In percent. The hottest ember decides for the whole pile. */
  heat: number;
  /** All go out together. */
  ticksLeft: number;
}

/** A power that can be used again and again. */
export interface Order {
  element: ElementType;
  ticksUntilReady: number;
}

export interface Placing {
  element: ElementType;
  spotsLeft: number;
  ticksLeft: number;
  /** Match time from which the next spot may land. */
  nextLanding: number;
}

/** Where an order strikes the road, or where a spring flows. */
export interface Spot {
  element: ElementType;
  /** Distance from the castle of the player who gave the order. */
  at: number;
  /** Match time. Until then, it can be seen coming. */
  landsAt: number;
}

/** What a champion has become, for the rest of the match. */
export interface TakenForm {
  type: ChampionForm;
  /** Until then, it only carries the relic of that form. */
  transformed: boolean;
}

/** What decides how strong a champion is. Everyone may know this. */
export interface ChampionStrength {
  /** How many times it has grown. */
  growth: number;
  /** Everything chosen at an Ascension, in order. */
  powers: Power[];
  /** Nothing is the same as `null`: the usual champion. */
  form?: TakenForm | null;
}

export interface Champion extends ChampionStrength {
  form: TakenForm | null;
  /** `null` while it is on the lane, where it is one of the player's units, or while pieces of it are. */
  ticksUntilReturn: number | null;
}

export interface Gatherer {
  /** Unique per player, and never changes. */
  id: number;
  /**
   * Where it works or is going, or where it will go after the tree or a building. `null` until it is
   * sent to a site for the first time.
   */
  at: ElementType | null;
  /** `null` unless it is on its way to `at`. It brings in nothing until it arrives. */
  walking: { from: ElementType | 'tree' | 'building' | 'circle'; ticksLeft: number } | null;
  /**
   * Its ring: what it learned from each element, in hundredths, so that it can grow at any speed. All
   * together never more than a full ring. `seedOf` says which seed that is.
   */
  experience: Elements;
  /** Decides between equal parts. */
  lastLearned: ElementType | null;
  /** What its seed will open once it reaches the tree. `null` otherwise. */
  planting: { bud: Growth; ticksLeft: number } | null;
  /** The building it helps in or is walking to. `null` otherwise. */
  fortifying: { slot: number; walkTicksLeft: number; arrived: boolean } | null;
  /**
   * It dances at the ritual circle once it has arrived there. Afterwards it goes back to the building
   * on the slot that it `helped`, or to `at`. `null` otherwise.
   */
  dancing: { walkTicksLeft: number; helped: number | null } | null;
}

export interface Tree {
  /** In the order in which it opened. It lasts for the whole match. */
  grown: Growth[];
  /** It takes the next seed once this is 0. */
  ticksUntilReady: number;
  /** One for each open bud that bears fruit. */
  fruit: Fruit[];
  /** How much longer each kind of fruit does what it does, in ticks. */
  atWork: Record<FruitId, number>;
  /** Where the latest Wall of Ancestors rose, as distance from its owner's castle. */
  wallAt: number;
  /** Since their bud opened: units sent out for Walking Mountain, units that fell, and hits. */
  sent: number;
  fallen: number;
  hits: number;
  /** Whom Thunder struck last, by ID, and the match time of that. */
  lightning: { clock: number; struck: number[] } | null;
}

export interface Fruit {
  bud: FruitId;
  /** Ripe at 0. */
  ripensIn: number;
  /** Only counts down while it is ripe. At 0, it is used as soon as it would do something. */
  waitsFor: number;
  /** Its owner tapped it, and it is used on this tick. */
  picked: boolean;
}

/** The ritual circle of a player. */
export interface Ritual {
  /** How many of its stones are awake. */
  stones: number;
  /** Until the next one wakes, once the circle is open. Stands still while all are awake. */
  nextStoneIn: number;
  /** What is being called, from the first dancer until it arrives. */
  rite: {
    summon: SummonType;
    /** How much was danced already. `danceShare` turns this into a share. */
    danced: number;
    /** The circle glows for so long until the creature arrives. `null` until the dance is over. */
    comesIn: number | null;
    /** How long it has waited for an enemy since then. */
    waited: number;
  } | null;
}

/** What a player owns besides units. */
export interface Economy {
  resources: Elements;
  /** Those who left or arrived last are at the end. */
  gatherers: Gatherer[];
  gatherersBought: number;
  /** How many of the next ones cost nothing. */
  freeGatherers: number;
  /** What gatherers brought in since the start, in hundredths. Decides which element is yours. */
  gathered: Elements;
  /** What the seeds of gatherers brought to the whole village. */
  tree: Tree;
  /** A fixed number of slots. `null` is empty. */
  buildings: (Building | null)[];
  /** How many of them were turned into another type. */
  reforged: number;
  /** In the order they were chosen. */
  orders: Order[];
  /** The order that waits for its spots now. */
  placing: Placing | null;
  champion: Champion;
  ritual: Ritual;
}

export interface PlayerState extends Economy {
  /** What gatherers brought in beyond whole numbers, in hundredths. */
  fractions: Elements;
  baseHealth: number;
  /** What burns on the castle. */
  baseEmbers: Embers | null;
  /** Ground that a Magma Golem set on fire, as distance from its owner's castle. */
  burning: { at: number; ticksLeft: number }[];
  /** In spawn order. */
  units: Unit[];
  nextUnitId: number;
  /** Those on their way, those that landed on the last tick, and springs that still flow. */
  spots: Spot[];
  /** This player's luck. Separate, so one player's hits never change the other's rolls. */
  rng: RngState;
}

export interface MatchResult {
  /** `null` is a draw. */
  winner: PlayerId | null;
  reason: 'base' | 'time';
}

/**
 * An Ascension: the match is stopped for a clash that only the screen shows, while both players
 * choose a power, and while both choices are shown.
 */
export interface Choice {
  /** Which one, counted from 0. */
  ascension: number;
  phase: 'clash' | 'choosing' | 'reveal';
  ticksLeft: number;
  offered: [Offer, Offer];
  /** Can change until choosing ends. */
  picks: [PowerKind | null, PowerKind | null];
}

/** The whole match. Must stay plain JSON data: no classes, functions, Maps or undefined. */
export interface SimState {
  /** Number of completed ticks, including pauses. Commands and replays use this. */
  tick: number;
  /** Match time: ticks without pauses. Rules use this. */
  clock: number;
  /** Ticks until match time begins. */
  countdown: number;
  /** `null` unless the match is stopped for a choice. */
  choice: Choice | null;
  /** What chance decides for both players alike, with its own sequence. */
  draw: { rng: RngState; forms: Form[] };
  players: [PlayerState, PlayerState];
  /** Rules changed during the match, by path. Empty unless testing mode changed something. */
  tuning: Tuning;
  /** `null` while the match is running. */
  result: MatchResult | null;
}

export type DeepReadonly<T> = T extends object
  ? { readonly [K in keyof T]: DeepReadonly<T[K]> }
  : T;

export function createTree(): Tree {
  return {
    grown: [],
    ticksUntilReady: 0,
    fruit: [],
    atWork: Object.fromEntries(FRUIT_IDS.map((id) => [id, 0])) as Record<FruitId, number>,
    wallAt: 0,
    sent: 0,
    fallen: 0,
    hits: 0,
    lightning: null,
  };
}

/** What nobody has yet who just entered the road. */
export function createEffects(
  rules: DeepReadonly<Rules> = DEFAULT_RULES,
): Pick<
  Unit,
  | 'second'
  | 'lent'
  | 'embers'
  | 'stood'
  | 'gust'
  | 'rested'
  | 'slowed'
  | 'frozen'
  | 'leavesIn'
  | 'transforming'
  | 'ticksUntilPower'
  | 'powerAt'
  | 'high'
> {
  return {
    second: null,
    lent: eachElement(() => 0),
    embers: null,
    stood: 0,
    gust: 0,
    // Whoever comes fresh has rested enough.
    rested: rules.tricks.gustRestTicks,
    slowed: null,
    frozen: 0,
    leavesIn: null,
    transforming: 0,
    ticksUntilPower: 0,
    powerAt: 0,
    high: false,
  };
}

/** Any number, so that the draw is unlike every player's luck. */
const DRAW_SEED = 0x6f4a91c3;

export function createSim(seed: number, rules: DeepReadonly<Rules> = DEFAULT_RULES): SimState {
  const seeds = createRng(seed);
  const createPlayer = (): PlayerState => ({
    baseHealth: rules.baseHealth,
    baseEmbers: null,
    burning: [],
    resources: eachElement(() => rules.startingAmount),
    fractions: eachElement(() => 0),
    gatherers: Array.from({ length: rules.startingGatherers }, (_, id) => createGatherer(id, null)),
    gatherersBought: 0,
    freeGatherers: 0,
    gathered: eachElement(() => 0),
    tree: createTree(),
    buildings: Array.from({ length: rules.buildingSlots }, () => null),
    reforged: 0,
    orders: [],
    placing: null,
    champion: {
      growth: 0,
      powers: [],
      form: null,
      ticksUntilReturn: rules.ascensions.times[0] ?? rules.champion.returnTicks,
    },
    ritual: createRitual(rules),
    units: [],
    nextUnitId: 0,
    spots: [],
    rng: createRng(nextUint32(seeds)),
  });
  const drawRng = createRng(seed ^ DRAW_SEED);
  return {
    tick: 0,
    clock: 0,
    countdown: rules.countdownTicks,
    choice: null,
    draw: { forms: drawForms(drawRng, rules), rng: drawRng },
    players: [createPlayer(), createPlayer()],
    tuning: {},
    result: null,
  };
}
