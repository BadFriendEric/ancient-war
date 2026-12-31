import {
  type Ability,
  ABILITIES,
  buildingStats,
  type BuildingType,
  canApply,
  type Command,
  createRng,
  type DeepReadonly,
  heavyStrikeTargets,
  nextInt,
  type PlayerView,
  rallyHealing,
  type Resource,
  type Resources,
  type RngState,
  type Rules,
  TICK_RATE,
  UNIT_TYPES,
  type UnitType,
} from '../sim';

export const OPPONENT_NAMES = ['rusher', 'economist', 'steady', 'adapter'] as const;

export type OpponentName = (typeof OPPONENT_NAMES)[number];

/** Looks at what its player can see and gives at most one command. Call it on every tick. */
export type Opponent = (view: PlayerView) => Command | null;

export const CHAMPION_PLANS = ['none', 'fighter', 'commander', 'mixed'] as const;

/** Which champion upgrades to buy. Mixed alternates between the two paths. */
export type ChampionPlan = (typeof CHAMPION_PLANS)[number];

/** Which ability to choose first, or `unused` to never use any. */
export type AbilityPlan = Ability | 'unused';

/** Replaces parts of an opponent's normal plan. */
export interface Preferences {
  champion?: ChampionPlan | undefined;
  ability?: AbilityPlan | undefined;
  shrines?: number | undefined;
}

type Purchase = 'harvester' | 'building';

interface Plan {
  /** What to buy first. After this, fill the building slots, then buy harvesters. */
  opening: readonly Purchase[];
  /** Buildings to rotate through. */
  units: readonly UnitType[];
  maxHarvestersBought: number;
  adapts: boolean;
  champion: ChampionPlan;
  /** How many shrines to build in total, spread between the unit buildings. */
  shrines: number;
}

const BALANCED: Omit<Plan, 'adapts'> = {
  champion: 'mixed',
  shrines: 1,
  opening: ['building', 'harvester', 'building', 'harvester', 'building', 'harvester'],
  units: ['melee', 'antiArmor', 'ranged', 'armored'],
  maxHarvestersBought: 6,
};

const PLANS: Record<OpponentName, Plan> = {
  rusher: {
    opening: ['building', 'building', 'building', 'building'],
    units: ['melee', 'ranged'],
    maxHarvestersBought: 3,
    adapts: false,
    champion: 'fighter',
    shrines: 0,
  },
  economist: {
    opening: ['harvester', 'harvester', 'harvester', 'harvester'],
    units: ['armored', 'antiArmor', 'ranged', 'melee'],
    maxHarvestersBought: 8,
    adapts: false,
    champion: 'commander',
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
/** How long to remember enemy units. Long enough to see a few from every building. */
const MEMORY_TICKS = 15 * TICK_RATE;

export function createOpponent(
  name: OpponentName,
  seed: number,
  rules: DeepReadonly<Rules>,
  preferences: Preferences = {},
): Opponent {
  const plan = PLANS[name];
  const championPlan = preferences.champion ?? plan.champion;
  const plannedShrines = preferences.shrines ?? (championPlan === 'none' ? 0 : plan.shrines);
  // The seed varies which building comes first, so matches differ.
  const rng = createRng(seed);
  const firstUnit = nextInt(rng, plan.units.length);
  const favourite = preferences.ability ?? FAVOURITE_ABILITY[championPlan];
  const choose = abilityChooser(favourite, rng, rules);
  let lastSale = -TICKS_BETWEEN_SALES;
  let lastMove = -TICKS_BETWEEN_MOVES;
  /** When each enemy unit was first seen, by ID. */
  const sightings = new Map<number, Sighting>();

  const saveFor = (view: PlayerView, cost: DeepReadonly<Resources>): Command | null => {
    if (view.clock - lastMove < TICKS_BETWEEN_MOVES) return null;
    const move = moveTowards(view, cost);
    if (move !== null) lastMove = view.clock;
    return move;
  };

  return (view) => {
    if (view.choice !== null) return choose(view.choice);
    if (view.clock % DECISION_TICKS !== 0) return null;
    const enemies = recentEnemies(view, sightings);
    const { own } = view;
    const built = own.buildings.filter((building) => building !== null).length;
    const response = plan.adapts ? bestResponse(view, enemies, rules) : null;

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

    const purchase =
      plan.opening[built + own.harvestersBought] ??
      (built < own.buildings.length ? 'building' : 'harvester');

    if (purchase === 'harvester') {
      if (own.harvestersBought >= plan.maxHarvestersBought) return null;
      const resource = own.harvesters.iron * 2 < own.harvesters.food ? 'iron' : 'food';
      return ifPossible(view, { type: 'buyHarvester', resource }, rules);
    }
    const shrines = own.buildings.filter((building) => building?.type === 'shrine').length;
    const empty = own.buildings.length - built;
    const shrineDue = built - shrines >= 2 * (shrines + 1) || empty <= plannedShrines - shrines;
    const nextUnit = plan.units[(firstUnit + built - shrines) % plan.units.length] ?? 'melee';
    const building: BuildingType =
      shrines < plannedShrines && shrineDue ? 'shrine' : (response ?? nextUnit);
    return (
      ifPossible(view, { type: 'build', building, slot: own.buildings.indexOf(null) }, rules) ??
      saveFor(view, buildingStats(building, rules).cost)
    );
  };
}

/** Takes one to three seconds to choose, like a player would. */
function abilityChooser(
  favourite: AbilityPlan | undefined,
  rng: RngState,
  rules: DeepReadonly<Rules>,
) {
  const order = [...ABILITIES];
  for (let last = order.length - 1; last > 0; last--) {
    const other = nextInt(rng, last + 1);
    const swapped = order[other];
    const moved = order[last];
    if (swapped !== undefined && moved !== undefined)
      [order[last], order[other]] = [swapped, moved];
  }
  const thinkingTicks = TICK_RATE + nextInt(rng, 2 * TICK_RATE + 1);

  return ({
    phase,
    ticksLeft,
    offered,
    own,
  }: NonNullable<PlayerView['choice']>): Command | null => {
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

function ifPossible(
  view: PlayerView,
  command: Command,
  rules: DeepReadonly<Rules>,
): Command | null {
  return canApply(view, command, rules) ? command : null;
}

/** Moves a harvester if one resource is ready and the other is still missing. */
function moveTowards({ own }: PlayerView, cost: DeepReadonly<Record<Resource, number>>) {
  const missingFood = own.resources.food < cost.food;
  const missingIron = own.resources.iron < cost.iron;
  if (missingIron && !missingFood && own.harvesters.food > 1) {
    return { type: 'moveHarvester', to: 'iron' } as const;
  }
  if (missingFood && !missingIron && own.harvesters.iron > 0) {
    return { type: 'moveHarvester', to: 'food' } as const;
  }
  return null;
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
  enemies: Record<UnitType, number>,
  rules: DeepReadonly<Rules>,
): UnitType | null {
  if (UNIT_TYPES.every((type) => enemies[type] === 0)) return null;
  const score = (unit: UnitType): number => {
    const built = own.buildings.filter((building) => building?.type === unit).length;
    return matchup(unit, enemies, rules) - built * REPEAT_PENALTY;
  };
  return UNIT_TYPES.reduce((best, unit) => (score(unit) > score(best) ? unit : best));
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
  const cost = rules.units[replacement].buildingCost;
  const affordable = resources.food >= cost.food && resources.iron >= cost.iron;
  if (!affordable || worst >= WORST_KEPT_MATCHUP) return null;
  return { type: 'sell', slot: scores.indexOf(worst) };
}
