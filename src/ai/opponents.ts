import {
  type Ability,
  ASCENSIONS,
  BEATS,
  buildingStats,
  canAfford,
  canApply,
  type Command,
  createRng,
  type DeepReadonly,
  eachElement,
  ELEMENTS,
  type Elements,
  type ElementType,
  fortifierOf,
  type Gatherer,
  gathererCost,
  infusionsFor,
  isTaken,
  isUnlocked,
  levelCost,
  losesTo,
  nextInt,
  offeredUpgrades,
  type PlayerView,
  POWER_KINDS,
  type PowerKind,
  rallyHealing,
  type Rules,
  strikeTargets,
  TICK_RATE,
  type UnitType,
  UPGRADES,
  waiting,
  walkTicks,
  workersAt,
} from '../sim';

export const OPPONENT_NAMES = ['rusher', 'economist', 'steady', 'adapter'] as const;

export type OpponentName = (typeof OPPONENT_NAMES)[number];

/**
 * Looks at what its player can see and gives at most one command. Call it on every tick, with the
 * rules that apply now.
 */
export type Opponent = (view: PlayerView, rules: DeepReadonly<Rules>) => Command | null;

export const EVOLVING_PLANS = ['none', 'army', 'economy', 'storm'] as const;

/**
 * Which kind of upgrade a gatherer chooses if both are left, or `none` to never evolve. With
 * `storm`, the first gatherer learns two elements to unlock the Stormcaller, and the others prefer
 * the army.
 */
export type EvolvingPlan = (typeof EVOLVING_PLANS)[number];

/** Replaces parts of an opponent's normal plan. */
export interface Preferences {
  /** What to choose at every Ascension, instead of something random each time. */
  power?: PowerKind | undefined;
  evolving?: EvolvingPlan | undefined;
  /** Whether evolved gatherers help in buildings once every slot is full. */
  fortifies?: boolean | undefined;
  /**
   * After this many lodges, buy one level for each further lodge. Once every slot is full, only
   * levels. With `Infinity`, never buy any.
   */
  lodgesFirst?: number | undefined;
  /** The only unit types to build. */
  units?: readonly UnitType[] | undefined;
  /** Whether to call a gatherer before the first lodge. */
  growsFirst?: boolean | undefined;
  /** The element of the first lodge, where the first gatherer starts. Otherwise random. */
  opening?: ElementType | undefined;
  /** What to infuse the lodges of a type with. Otherwise random for each slot. */
  infusions?: Partial<Record<UnitType, ElementType>> | undefined;
}

type Purchase = 'gatherer' | 'building';

interface Plan {
  /** What to buy first. After this, fill the building slots, then buy gatherers. */
  opening: readonly Purchase[];
  /** Buildings to rotate through. */
  units: readonly UnitType[];
  maxGatherersBought: number;
  /** Whether to call a gatherer before the first lodge. `null` is random. */
  growsFirst: boolean | null;
  adapts: boolean;
}

const BALANCED: Omit<Plan, 'adapts'> = {
  opening: [
    'building',
    'gatherer',
    'building',
    'building',
    'building',
    'gatherer',
    'building',
    'building',
    'gatherer',
  ],
  units: ['melee', 'antiArmor', 'ranged', 'armored'],
  maxGatherersBought: 4,
  growsFirst: null,
};

const PLANS: Record<OpponentName, Plan> = {
  rusher: {
    opening: ['building', 'gatherer', 'building', 'gatherer', 'building', 'building'],
    units: ['melee', 'ranged'],
    maxGatherersBought: 2,
    growsFirst: false,
    adapts: false,
  },
  economist: {
    opening: ['building', 'gatherer', 'building', 'gatherer', 'building', 'gatherer', 'building'],
    units: ['armored', 'antiArmor', 'ranged', 'melee'],
    maxGatherersBought: 4,
    growsFirst: true,
    adapts: false,
  },
  steady: { ...BALANCED, adapts: false },
  adapter: { ...BALANCED, adapts: true },
};

interface Sighting {
  type: UnitType;
  seenAt: number;
}

/** How much each building of a type counts against building another. */
const REPEAT_PENALTY = 1;

/**
 * How much each second of waiting for a recipe counts against it. A good counter soon beats a
 * perfect one much later.
 */
const WAIT_PENALTY = 0.2;

/** Only sell a building with a matchup below this. Selling costs half the building. */
const WORST_KEPT_MATCHUP = -3;

/** Below this, an ability is saved for a better moment. */
const MIN_STRIKE_TARGETS = 3;
const MIN_RALLY_HEALING = 100;

/** What the storm plan trains its first gatherer for. */
const STORM = 'stormcaller';
/** How many of these to build once they are unlocked, before anything else. */
const STORM_BUILDINGS = 3;

const LODGES_FIRST = 4;
/** How much each level counts against selling a lodge. */
const LEVEL_BONUS = 2;

const DECISION_TICKS = TICK_RATE;
const TICKS_BETWEEN_SALES = 10 * TICK_RATE;
const TICKS_BETWEEN_MOVES = 5 * TICK_RATE;
/** Only move a gatherer if it makes the next purchase possible this much sooner. */
const WORTHWHILE_SECONDS = 1;
/** Stands for waiting for an element that nobody gathers. */
const FOREVER_SECONDS = 1000;
/** How long to remember enemy units. Long enough to see a few from every building. */
const MEMORY_TICKS = 40 * TICK_RATE;

export function createOpponent(
  name: OpponentName,
  seed: number,
  preferences: Preferences = {},
): Opponent {
  const plan = { ...PLANS[name], units: preferences.units ?? PLANS[name].units };
  // The seed varies which building comes first, and so where the first gatherer starts.
  const rng = createRng(seed);
  const randomUnit = nextInt(rng, plan.units.length);
  const evolvingPlan = preferences.evolving ?? 'army';
  const { opening } = preferences;
  const lodgesFirst = preferences.lodgesFirst ?? LODGES_FIRST;
  const fortifies = preferences.fortifies ?? true;
  // Takes one to three seconds to choose, like a player would.
  const thinkingTicks = TICK_RATE + nextInt(rng, 2 * TICK_RATE + 1);
  const kinds = ASCENSIONS.map(
    () => preferences.power ?? POWER_KINDS[nextInt(rng, POWER_KINDS.length)] ?? 'active',
  );
  /** One choice for each slot, kept so that it can gather for it. */
  const picks: number[] = [];
  const infusionFor = (type: UnitType, slot: number, rules: DeepReadonly<Rules>) => {
    const possible = infusionsFor(type, rules);
    if (possible.length === 0) return null;
    const pick = (picks[slot] ??= nextInt(rng, possible.length));
    return preferences.infusions?.[type] ?? possible[pick % possible.length] ?? null;
  };
  const coin = nextInt(rng, 2) === 1;
  const growsFirst = preferences.growsFirst ?? plan.growsFirst ?? coin;
  const purchases = growsFirst ? gathererFirst(plan.opening) : plan.opening;
  let lastSale = -TICKS_BETWEEN_SALES;
  let lastMove = -TICKS_BETWEEN_MOVES;
  /** When each enemy unit was first seen, by ID. */
  const sightings = new Map<number, Sighting>();

  const saveFor = (
    view: PlayerView,
    cost: DeepReadonly<Elements>,
    rules: DeepReadonly<Rules>,
  ): Command | null => {
    if (view.clock - lastMove < TICKS_BETWEEN_MOVES) return null;
    const move = moveTowards(view, cost, rules, trainee(view.own, evolvingPlan));
    if (move !== null) lastMove = view.clock;
    return move;
  };

  return (view, rules) => {
    if (view.choice !== null) {
      const { ascension, phase, ticksLeft, offered } = view.choice;
      // A command counts on the next tick, so with little time, the last chance is 1 tick before.
      const latest = Math.max(1, rules.ascensions.choiceTicks - thinkingTicks);
      if (phase !== 'choosing' || ticksLeft > latest) return null;
      const power = offered[kinds[ascension] ?? 'active'];
      return ifPossible(view, { type: 'choosePower', power }, rules);
    }
    if (view.clock % DECISION_TICKS !== 0) return null;
    const enemies = recentEnemies(view, rules, sightings);
    const { own } = view;
    const wanted = plan.units.findIndex((unit) => rules.units[unit].element === opening);
    const firstUnit = wanted === -1 ? randomUnit : wanted;
    const [idle] = waiting(own.gatherers);
    if (idle !== undefined) {
      const first = opening ?? rules.units[plan.units[firstUnit] ?? 'melee'].element;
      const to = own.gatherersBought === 0 ? first : mostNeeded(own);
      return { type: 'moveGatherer', gatherer: idle.id, to };
    }
    if (view.countdown > 0) return null;
    const built = own.buildings.filter((building) => building !== null).length;
    const response = plan.adapts ? bestResponse(view, plan.units, enemies, rules) : null;

    const ability = usefulAbility(view, rules);
    if (ability !== undefined) return { type: 'useAbility', ability };

    if (response !== null && view.clock - lastSale >= TICKS_BETWEEN_SALES) {
      const sale = sellWeakest(view, response, enemies, rules);
      if (sale !== null) {
        lastSale = view.clock;
        return sale;
      }
    }

    const evolution = nextEvolution(view, evolvingPlan, rules);
    if (evolution !== null) return evolution;
    const lesson = nextLesson(trainee(own, evolvingPlan));
    if (lesson !== null) return lesson;

    const storms = own.buildings.filter((building) => building?.type === STORM).length;
    if (isUnlocked(STORM, own, rules) && storms < STORM_BUILDINGS) {
      const { cost } = buildingStats(STORM, own, rules);
      const slot = own.buildings.indexOf(null);
      if (canAfford(own.resources, cost)) {
        return slot === -1
          ? { type: 'sell', slot: weakest(view, enemies, rules).slot }
          : { type: 'build', building: STORM, slot };
      }
      return saveFor(view, cost, rules);
    }

    const help = fortifies ? nextHelper(view, rules) : null;
    if (help !== null) return help;

    const levels = own.buildings.reduce((sum, one) => sum + (one === null ? 0 : one.level - 1), 0);
    const noSlots = built === own.buildings.length;
    if (levels < built - lodgesFirst || (noSlots && lodgesFirst !== Infinity)) {
      const next = nextLevel(view, plan.adapts ? enemies : null, infusionFor, rules);
      if (next !== null) {
        return ifPossible(view, next.command, rules) ?? saveFor(view, next.cost, rules);
      }
    }

    const planned = purchases[built + own.gatherersBought] ?? (noSlots ? 'gatherer' : 'building');
    const full = own.gatherers.length >= rules.gatherers.most;
    const purchase = full && !noSlots ? 'building' : planned;

    if (purchase === 'gatherer') {
      if (full || own.gatherersBought >= plan.maxGatherersBought) return null;
      return (
        ifPossible(view, { type: 'buyGatherer' }, rules) ??
        saveFor(view, gathererCost(own.gatherersBought, rules), rules)
      );
    }
    const nextUnit = plan.units[(firstUnit + built) % plan.units.length] ?? 'melee';
    // The first lodge follows the opening, whatever the enemy sends.
    const building = built === 0 ? nextUnit : (response ?? nextUnit);
    return (
      ifPossible(view, { type: 'build', building, slot: own.buildings.indexOf(null) }, rules) ??
      saveFor(view, buildingStats(building, own, rules).cost, rules)
    );
  };
}

/** The same purchases, but starting with a gatherer. */
function gathererFirst(purchases: readonly Purchase[]): Purchase[] {
  const first = purchases.indexOf('gatherer');
  return ['gatherer', ...purchases.filter((_, i) => i !== first)];
}

/** Where a new gatherer helps most: the fewest work there, and then the least is left. */
function mostNeeded(own: PlayerView['own']): ElementType {
  const working = assigned(own);
  const fewest = Math.min(...ELEMENTS.map((element) => working[element]));
  return least(
    ELEMENTS.filter((element) => working[element] === fewest),
    (element) => own.resources[element],
  );
}

/** An ability that is ready and would do enough right now. */
function usefulAbility(view: PlayerView, rules: DeepReadonly<Rules>): Ability | undefined {
  const { own, enemy } = view;
  const worthwhile = (ability: Ability): boolean => {
    switch (ability) {
      case 'heavyStrike':
      case 'stampede': {
        const targets = strikeTargets(own, enemy.units, rules);
        return (
          targets.length >= MIN_STRIKE_TARGETS || targets.some(({ type }) => type === 'champion')
        );
      }
      case 'rally': {
        const healing = own.units.reduce((sum, unit) => sum + rallyHealing(own, unit, rules), 0);
        return healing >= MIN_RALLY_HEALING;
      }
    }
  };
  return own.champion.abilities
    .map(({ type }) => type)
    .find(
      (ability) => canApply(view, { type: 'useAbility', ability }, rules) && worthwhile(ability),
    );
}

/** The best lodge to raise: soon affordable, and good against these enemies. */
function nextLevel(
  { own }: PlayerView,
  enemies: Elements | null,
  infusionFor: (type: UnitType, slot: number, rules: DeepReadonly<Rules>) => ElementType | null,
  rules: DeepReadonly<Rules>,
): { command: Command; cost: Elements } | null {
  const possible = own.buildings.flatMap((building, slot) => {
    if (building === null) return [];
    const infusion = building.infusion === null ? infusionFor(building.type, slot, rules) : null;
    const cost = levelCost(building, infusion, own, rules);
    if (cost === null) return [];
    const fits = enemies === null ? 0 : matchup(building.type, enemies, rules);
    const score = fits - workSeconds(own, cost, rules) * WAIT_PENALTY;
    return [{ command: { type: 'levelUp', slot, infusion } as const, cost, score }];
  });
  const [first] = possible;
  if (first === undefined) return null;
  return possible.reduce((best, one) => (one.score > best.score ? one : best), first);
}

type Own = PlayerView['own'];

/** Whoever learns two elements for the storm plan, until it goes to the great lodge. */
function trainee(own: Own, plan: EvolvingPlan): DeepReadonly<Gatherer> | undefined {
  if (plan !== 'storm' || isTaken(own, STORM)) return undefined;
  return own.gatherers.find(({ id, evolved }) => id === 0 && evolved === null);
}

/** Sends it to the first element it still has to learn. */
function nextLesson(gatherer: DeepReadonly<Gatherer> | undefined): Command | null {
  if (gatherer === undefined) return null;
  const { id, at, learned } = gatherer;
  const to = UPGRADES[STORM].elements.find((element) => !learned.includes(element));
  return to === undefined || to === at ? null : { type: 'moveGatherer', gatherer: id, to };
}

/** With every slot full there is little left to buy, so evolved gatherers help in buildings. */
function nextHelper(view: PlayerView, rules: DeepReadonly<Rules>): Command | null {
  const { own } = view;
  if (own.buildings.includes(null)) return null;
  const gatherer = own.gatherers.find(
    ({ evolved, walking, fortifying }) =>
      evolved !== null && walking === null && fortifying === null,
  );
  if (gatherer === undefined) return null;
  const free = own.buildings.flatMap((building, slot) =>
    building === null || fortifierOf(own, slot) !== undefined
      ? []
      : [{ slot, worth: ELEMENTS.reduce((sum, element) => sum + building.paid[element], 0) }],
  );
  const best = free.reduce<(typeof free)[number] | undefined>(
    (top, one) => (top === undefined || one.worth > top.worth ? one : top),
    undefined,
  );
  if (best === undefined) return null;
  return ifPossible(view, { type: 'fortify', gatherer: gatherer.id, slot: best.slot }, rules);
}

/** Sends the first gatherer who is ready to the great lodge, as soon as it is free. */
function nextEvolution(
  view: PlayerView,
  plan: EvolvingPlan,
  rules: DeepReadonly<Rules>,
): Command | null {
  if (plan === 'none') return null;
  const learning = trainee(view.own, plan);
  const favourite = plan === 'storm' ? 'army' : plan;
  for (const gatherer of view.own.gatherers) {
    const possible = offeredUpgrades(gatherer, view.own)
      // It waits for the one upgrade it is trained for.
      .filter((upgrade) => gatherer.id !== learning?.id || upgrade === STORM)
      .map((upgrade) => ({ type: 'evolve', gatherer: gatherer.id, upgrade }) as const)
      .filter((command) => canApply(view, command, rules));
    const preferred = possible.find(({ upgrade }) => UPGRADES[upgrade].kind === favourite);
    const command = preferred ?? possible[0];
    if (command !== undefined) return command;
  }
  return null;
}

function ifPossible(
  view: PlayerView,
  command: Command,
  rules: DeepReadonly<Rules>,
): Command | null {
  return canApply(view, command, rules) ? command : null;
}

/** Gatherers on each element, including those on their way. */
function assigned({ gatherers }: PlayerView['own']): Elements {
  return eachElement(
    (element) =>
      gatherers.filter(({ at, fortifying }) => at === element && fortifying === null).length,
  );
}

function least<T>(items: readonly T[], value: (item: T) => number): T {
  return items.reduce((best, item) => (value(item) < value(best) ? item : best));
}

/**
 * About how long all gatherers together need for this cost, if they go wherever they are needed.
 * Unlike `secondsUntil`, this can compare recipes that nobody gathers for yet.
 */
function workSeconds(
  own: PlayerView['own'],
  cost: DeepReadonly<Elements>,
  rules: DeepReadonly<Rules>,
): number {
  const working = assigned(own);
  const each = TICK_RATE / rules.gatherInterval;
  const free = (each * rules.freeIncomePercent) / 100;
  const perSecond = each * Math.max(1, own.gatherers.length) + free;
  return ELEMENTS.reduce((sum, element) => {
    const missing = Math.max(0, cost[element] - own.resources[element]);
    const walk = missing > 0 && working[element] === 0 ? walkTicks(own, rules) / TICK_RATE : 0;
    return sum + missing / perSecond + walk;
  }, 0);
}

/**
 * How long until this cost is affordable, optionally after moving a gatherer. Mostly the wait for
 * the slowest element. The others only break ties.
 */
function secondsUntil(
  own: PlayerView['own'],
  cost: DeepReadonly<Elements>,
  rules: DeepReadonly<Rules>,
  move?: { from: ElementType; to: ElementType },
): number {
  const sent = assigned(own);
  const perSecond = TICK_RATE / rules.gatherInterval;
  const waits = ELEMENTS.map((element) => {
    // In seconds of work for one gatherer.
    const missing = (cost[element] - own.resources[element]) / perSecond;
    if (missing <= 0) return 0;
    const arrives = element === move?.to;
    const gatherers = sent[element] + (arrives ? 1 : 0) - (element === move?.from ? 1 : 0);
    // As if a part of a gatherer always worked there.
    const working = gatherers + rules.freeIncomePercent / 100;
    if (working <= 0) return FOREVER_SECONDS;
    // While the new gatherer walks, it brings in nothing.
    const missed = arrives ? walkTicks(own, rules) / TICK_RATE : 0;
    return Math.min(FOREVER_SECONDS, (missing + missed) / working);
  });
  return Math.max(...waits) + waits.reduce((sum, wait) => sum + wait, 0) / 100;
}

/** Moves the gatherer that makes this cost affordable soonest, if that saves enough time. */
function moveTowards(
  { own }: PlayerView,
  cost: DeepReadonly<Elements>,
  rules: DeepReadonly<Rules>,
  /** Stays where it is. */
  except?: DeepReadonly<Gatherer>,
): Command | null {
  let best: Command | null = null;
  let shortest = secondsUntil(own, cost, rules) - WORTHWHILE_SECONDS;
  for (const from of ELEMENTS) {
    const gatherer = workersAt(own.gatherers, from).find(({ id }) => id !== except?.id);
    if (gatherer === undefined) continue;
    for (const to of ELEMENTS) {
      if (from === to) continue;
      const seconds = secondsUntil(own, cost, rules, { from, to });
      if (seconds >= shortest) continue;
      shortest = seconds;
      best = { type: 'moveGatherer', gatherer: gatherer.id, to };
    }
  }
  return best;
}

/**
 * About how many lodges of each element the enemy has, from the units it sent recently. Single
 * units say little, because some lodges send out three times as many as others.
 */
function recentEnemies(
  { clock, enemy }: PlayerView,
  rules: DeepReadonly<Rules>,
  sightings: Map<number, Sighting>,
): Elements {
  for (const { id, type } of enemy.units) {
    if (type !== 'champion' && !sightings.has(id)) sightings.set(id, { type, seenAt: clock });
  }
  const counts = eachElement(() => 0);
  for (const sighting of sightings.values()) {
    if (clock - sighting.seenAt <= MEMORY_TICKS) {
      const { element, spawnInterval } = rules.units[sighting.type];
      counts[element] += spawnInterval / MEMORY_TICKS;
    }
  }
  return counts;
}

/** How well a unit type does against these enemies: those it beats, minus those that beat it. */
function matchup(unit: UnitType, enemies: Elements, rules: DeepReadonly<Rules>): number {
  const { element } = rules.units[unit];
  return enemies[BEATS[element]] - enemies[losesTo(element)];
}

/** The unit type to build next, or `null` if no enemy was seen. Prefers types not yet built. */
function bestResponse(
  { own }: PlayerView,
  units: readonly UnitType[],
  enemies: Elements,
  rules: DeepReadonly<Rules>,
): UnitType | null {
  if (ELEMENTS.every((element) => enemies[element] === 0)) return null;
  const score = (unit: UnitType): number => {
    const built = own.buildings.filter((building) => building?.type === unit).length;
    const wait = workSeconds(own, buildingStats(unit, own, rules).cost, rules);
    return matchup(unit, enemies, rules) - built * REPEAT_PENALTY - wait * WAIT_PENALTY;
  };
  return units.reduce((best, unit) => (score(unit) > score(best) ? unit : best));
}

/** Once every slot is full, sells the worst building if its replacement is affordable. */
function sellWeakest(
  view: PlayerView,
  replacement: UnitType,
  enemies: Elements,
  rules: DeepReadonly<Rules>,
): Command | null {
  const { buildings, resources } = view.own;
  if (buildings.includes(null)) return null;
  const { slot, score: worst } = weakest(view, enemies, rules);
  const affordable = canAfford(resources, buildingStats(replacement, view.own, rules).cost);
  if (!affordable || worst >= WORST_KEPT_MATCHUP) return null;
  return { type: 'sell', slot };
}

/** The building with the worst matchup. Never a rare one, which took a whole plan to unlock. */
function weakest(
  { own }: PlayerView,
  enemies: Elements,
  rules: DeepReadonly<Rules>,
): { slot: number; score: number } {
  const scores = own.buildings.map((building) =>
    building === null || rules.units[building.type].needs !== null
      ? Infinity
      : matchup(building.type, enemies, rules) + (building.level - 1) * LEVEL_BONUS,
  );
  const score = Math.min(...scores);
  return { slot: scores.indexOf(score), score };
}
