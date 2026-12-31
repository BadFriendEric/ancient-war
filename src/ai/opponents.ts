import {
  type Ability,
  ABILITIES,
  buildingStats,
  type BuildingType,
  canAfford,
  canApply,
  type Command,
  createRng,
  type DeepReadonly,
  eachElement,
  ELEMENTS,
  type Elements,
  type ElementType,
  gathererPrice,
  heavyStrikeTargets,
  nextInt,
  offeredUpgrades,
  type PlayerView,
  rallyHealing,
  recipe,
  type RngState,
  type Rules,
  TICK_RATE,
  UNIT_TYPES,
  type UnitType,
  UPGRADES,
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

export const CHAMPION_PLANS = ['none', 'fighter', 'commander', 'mixed'] as const;

/** Which champion upgrades to buy. Mixed alternates between the two paths. */
export type ChampionPlan = (typeof CHAMPION_PLANS)[number];

/** Which ability to choose first, or `unused` to never use any. */
export type AbilityPlan = Ability | 'unused';

export const EVOLVING_PLANS = ['none', 'army', 'economy'] as const;

/** Which kind of upgrade a gatherer chooses if both are left, or `none` to never evolve. */
export type EvolvingPlan = (typeof EVOLVING_PLANS)[number];

/** Replaces parts of an opponent's normal plan. */
export interface Preferences {
  champion?: ChampionPlan | undefined;
  ability?: AbilityPlan | undefined;
  shrines?: number | undefined;
  evolving?: EvolvingPlan | undefined;
  /** The only unit types to build. */
  units?: readonly UnitType[] | undefined;
}

type Purchase = 'gatherer' | 'building';

interface Plan {
  /** What to buy first. After this, fill the building slots, then buy gatherers. */
  opening: readonly Purchase[];
  /** Buildings to rotate through. */
  units: readonly UnitType[];
  maxGatherersBought: number;
  adapts: boolean;
  champion: ChampionPlan;
  /** How many shrines to build in total, spread between the unit buildings. */
  shrines: number;
}

const BALANCED: Omit<Plan, 'adapts'> = {
  champion: 'mixed',
  shrines: 1,
  opening: [
    'building',
    'gatherer',
    'gatherer',
    'building',
    'building',
    'gatherer',
    'building',
    'gatherer',
  ],
  units: ['melee', 'antiArmor', 'ranged', 'armored'],
  maxGatherersBought: 4,
};

const PLANS: Record<OpponentName, Plan> = {
  rusher: {
    opening: ['building', 'gatherer', 'building', 'gatherer', 'building', 'building'],
    units: ['melee', 'ranged'],
    maxGatherersBought: 2,
    adapts: false,
    champion: 'fighter',
    shrines: 0,
  },
  economist: {
    opening: ['building', 'gatherer', 'gatherer', 'gatherer', 'gatherer'],
    units: ['armored', 'antiArmor', 'ranged', 'melee'],
    maxGatherersBought: 4,
    adapts: false,
    champion: 'mixed',
    shrines: 2,
  },
  steady: { ...BALANCED, adapts: false },
  adapter: { ...BALANCED, adapts: true },
};

interface Sighting {
  type: UnitType;
  seenAt: number;
}

/** How much each building of a type counts against building another. */
const REPEAT_PENALTY = 4;

/**
 * How much each second of waiting for a recipe counts against it. A good counter soon beats a
 * perfect one much later.
 */
const WAIT_PENALTY = 0.05;

/** Only sell a building with a matchup below this. Selling costs half the building. */
const WORST_KEPT_MATCHUP = -3;

const FAVOURITE_ABILITY: Partial<Record<ChampionPlan, Ability>> = {
  fighter: 'heavyStrike',
  commander: 'rally',
};

/** Below this, an ability is saved for a better moment. */
const MIN_STRIKE_TARGETS = 3;
const MIN_RALLY_HEALING = 100;

const DECISION_TICKS = TICK_RATE;
const TICKS_BETWEEN_SALES = 10 * TICK_RATE;
const TICKS_BETWEEN_MOVES = 5 * TICK_RATE;
/** Only move a gatherer if it makes the next purchase possible this much sooner. */
const WORTHWHILE_SECONDS = 1;
/** Stands for waiting for an element that nobody gathers. */
const FOREVER_SECONDS = 1000;
/** How long to remember enemy units. Long enough to see a few from every building. */
const MEMORY_TICKS = 30 * TICK_RATE;

export function createOpponent(
  name: OpponentName,
  seed: number,
  preferences: Preferences = {},
): Opponent {
  const plan = { ...PLANS[name], units: preferences.units ?? PLANS[name].units };
  const championPlan = preferences.champion ?? plan.champion;
  const plannedShrines = preferences.shrines ?? (championPlan === 'none' ? 0 : plan.shrines);
  // The seed varies which building comes first, so matches differ.
  const rng = createRng(seed);
  const firstUnit = nextInt(rng, plan.units.length);
  const evolvingPlan = preferences.evolving ?? 'army';
  const favourite = preferences.ability ?? FAVOURITE_ABILITY[championPlan];
  const choose = abilityChooser(favourite, rng);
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
    const move = moveTowards(view, cost, rules);
    if (move !== null) lastMove = view.clock;
    return move;
  };

  return (view, rules) => {
    if (view.choice !== null) return choose(view.choice, rules);
    if (view.clock % DECISION_TICKS !== 0) return null;
    const enemies = recentEnemies(view, sightings);
    const { own } = view;
    const built = own.buildings.filter((building) => building !== null).length;
    const response = plan.adapts ? bestResponse(view, plan.units, enemies, rules) : null;

    const ability = favourite === 'unused' ? undefined : usefulAbility(view, rules);
    if (ability !== undefined) return { type: 'useAbility', ability };

    if (response !== null && view.clock - lastSale >= TICKS_BETWEEN_SALES) {
      const sale = sellWeakest(view, response, enemies, rules);
      if (sale !== null) {
        lastSale = view.clock;
        return sale;
      }
    }

    // Favor has no other use, so there is no reason to wait.
    const upgrade = nextUpgrade(view, championPlan, rules);
    if (upgrade !== null) return upgrade;

    const evolution = nextEvolution(view, evolvingPlan, rules);
    if (evolution !== null) return evolution;

    const planned =
      plan.opening[built + own.gatherersBought] ??
      (built < own.buildings.length ? 'building' : 'gatherer');
    const full = own.gatherers.length >= rules.gatherers.most;
    const purchase = full && built < own.buildings.length ? 'building' : planned;

    if (purchase === 'gatherer') {
      if (full || own.gatherersBought >= plan.maxGatherersBought) return null;
      const price = gathererPrice(own.gatherersBought, rules);
      const priceIn = (element: ElementType) => recipe({ [element]: price });
      // Moving is free, so the soonest gatherer is the best one, wherever it starts.
      const element = least(ELEMENTS, (candidate) => workSeconds(own, priceIn(candidate), rules));
      return (
        ifPossible(view, { type: 'buyGatherer', element }, rules) ??
        saveFor(view, priceIn(element), rules)
      );
    }
    const shrines = own.buildings.filter((building) => building?.type === 'shrine').length;
    const empty = own.buildings.length - built;
    const shrineDue = built - shrines >= 2 * (shrines + 1) || empty <= plannedShrines - shrines;
    // The first units decide the start, so they come from whatever is ready soonest.
    const nextUnit =
      built === 0
        ? least(plan.units, (unit) => workSeconds(own, buildingStats(unit, own, rules).cost, rules))
        : (plan.units[(firstUnit + built - shrines) % plan.units.length] ?? 'melee');
    const building: BuildingType =
      shrines < plannedShrines && shrineDue ? 'shrine' : (response ?? nextUnit);
    return (
      ifPossible(view, { type: 'build', building, slot: own.buildings.indexOf(null) }, rules) ??
      saveFor(view, buildingStats(building, own, rules).cost, rules)
    );
  };
}

/** Takes one to three seconds to choose, like a player would. */
function abilityChooser(favourite: AbilityPlan | undefined, rng: RngState) {
  const order = [...ABILITIES];
  for (let last = order.length - 1; last > 0; last--) {
    const other = nextInt(rng, last + 1);
    const swapped = order[other];
    const moved = order[last];
    if (swapped !== undefined && moved !== undefined)
      [order[last], order[other]] = [swapped, moved];
  }
  const thinkingTicks = TICK_RATE + nextInt(rng, 2 * TICK_RATE + 1);

  return (
    { phase, ticksLeft, offered, own }: NonNullable<PlayerView['choice']>,
    rules: DeepReadonly<Rules>,
  ): Command | null => {
    if (phase !== 'choosing' || own !== null) return null;
    if (ticksLeft > rules.abilities.choiceTicks - thinkingTicks) return null;
    const ability =
      offered.find((offer) => offer === favourite) ??
      order.find((candidate) => offered.includes(candidate));
    return ability === undefined ? null : { type: 'chooseAbility', ability };
  };
}

/** An ability that is ready and would do enough right now. */
function usefulAbility(view: PlayerView, rules: DeepReadonly<Rules>): Ability | undefined {
  const { own, enemy } = view;
  const worthwhile = (ability: Ability): boolean => {
    switch (ability) {
      case 'warChest':
        return true;
      case 'heavyStrike': {
        const targets = heavyStrikeTargets(own, enemy.units, rules);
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

/** The plan's next champion upgrade, if there is enough Favor for it. */
function nextUpgrade(
  view: PlayerView,
  plan: ChampionPlan,
  rules: DeepReadonly<Rules>,
): Command | null {
  if (plan === 'none') return null;
  const { fighter, commander } = view.own.champion.levels;
  const mixed = fighter <= commander ? 'fighter' : 'commander';
  const path = plan === 'mixed' ? mixed : plan;
  return ifPossible(view, { type: 'upgradeChampion', path }, rules);
}

/** Sends the first gatherer who is ready to the great lodge, as soon as it is free. */
function nextEvolution(
  view: PlayerView,
  plan: EvolvingPlan,
  rules: DeepReadonly<Rules>,
): Command | null {
  if (plan === 'none') return null;
  for (const gatherer of view.own.gatherers) {
    const possible = offeredUpgrades(gatherer)
      .map((upgrade) => ({ type: 'evolve', gatherer: gatherer.id, upgrade }) as const)
      .filter((command) => canApply(view, command, rules));
    const preferred = possible.find(({ upgrade }) => UPGRADES[upgrade].kind === plan);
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
  return eachElement((element) => gatherers.filter(({ at }) => at === element).length);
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
  const perSecond = (TICK_RATE / rules.gatherInterval) * Math.max(1, own.gatherers.length);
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
  const working = assigned(own);
  const perSecond = TICK_RATE / rules.gatherInterval;
  const waits = ELEMENTS.map((element) => {
    const missing = (cost[element] - own.resources[element]) / perSecond;
    if (missing <= 0) return 0;
    const arrives = element === move?.to;
    const gatherers = working[element] + (arrives ? 1 : 0) - (element === move?.from ? 1 : 0);
    if (gatherers <= 0) return FOREVER_SECONDS;
    // While the new gatherer walks, it brings in nothing.
    const missed = arrives ? walkTicks(own, rules) / TICK_RATE : 0;
    return Math.min(FOREVER_SECONDS, (missing + missed) / gatherers);
  });
  return Math.max(...waits) + waits.reduce((sum, wait) => sum + wait, 0) / 100;
}

/** Moves the gatherer that makes this cost affordable soonest, if that saves enough time. */
function moveTowards(
  { own }: PlayerView,
  cost: DeepReadonly<Elements>,
  rules: DeepReadonly<Rules>,
): Command | null {
  let best: Command | null = null;
  let shortest = secondsUntil(own, cost, rules) - WORTHWHILE_SECONDS;
  for (const from of ELEMENTS) {
    const gatherer = workersAt(own.gatherers, from)[0];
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

/** How many units of each type the enemy sent recently. Shows which buildings they have. */
function recentEnemies(
  { clock, enemy }: PlayerView,
  sightings: Map<number, Sighting>,
): Record<UnitType, number> {
  for (const { id, type } of enemy.units) {
    if (type !== 'champion' && !sightings.has(id)) sightings.set(id, { type, seenAt: clock });
  }
  const counts = { melee: 0, ranged: 0, armored: 0, antiArmor: 0 };
  for (const sighting of sightings.values()) {
    if (clock - sighting.seenAt <= MEMORY_TICKS) counts[sighting.type] += 1;
  }
  return counts;
}

/** How well a unit type does against these enemies: those it counters, minus its counters. */
function matchup(
  unit: UnitType,
  enemies: Record<UnitType, number>,
  rules: DeepReadonly<Rules>,
): number {
  const counter = UNIT_TYPES.find((type) => rules.units[type].strongAgainst === unit);
  return enemies[rules.units[unit].strongAgainst] - (counter ? enemies[counter] : 0);
}

/** The unit type to build next, or `null` if no enemy was seen. Prefers types not yet built. */
function bestResponse(
  { own }: PlayerView,
  units: readonly UnitType[],
  enemies: Record<UnitType, number>,
  rules: DeepReadonly<Rules>,
): UnitType | null {
  if (UNIT_TYPES.every((type) => enemies[type] === 0)) return null;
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
  enemies: Record<UnitType, number>,
  rules: DeepReadonly<Rules>,
): Command | null {
  const { buildings, resources } = view.own;
  if (buildings.includes(null)) return null;
  const scores = buildings.map((building) =>
    building === null || building.type === 'shrine'
      ? Infinity
      : matchup(building.type, enemies, rules),
  );
  const worst = Math.min(...scores);
  const affordable = canAfford(resources, buildingStats(replacement, view.own, rules).cost);
  if (!affordable || worst >= WORST_KEPT_MATCHUP) return null;
  return { type: 'sell', slot: scores.indexOf(worst) };
}
