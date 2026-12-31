import {
  canApply,
  type ChampionPath,
  type Command,
  createRng,
  type DeepReadonly,
  nextInt,
  type PlayerView,
  type Resource,
  type Resources,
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

type Purchase = 'harvester' | 'building';

interface Plan {
  /** What to buy first. After this, fill the building slots, then buy harvesters. */
  opening: readonly Purchase[];
  /** Buildings to rotate through. */
  units: readonly UnitType[];
  maxHarvestersBought: number;
  adapts: boolean;
  champion: ChampionPlan;
}

const BALANCED: Omit<Plan, 'adapts'> = {
  champion: 'mixed',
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
  },
  economist: {
    opening: ['harvester', 'harvester', 'harvester', 'harvester'],
    units: ['armored', 'antiArmor', 'ranged', 'melee'],
    maxHarvestersBought: 8,
    adapts: false,
    champion: 'commander',
  },
  steady: { ...BALANCED, adapts: false },
  adapter: { ...BALANCED, adapts: true },
};

interface Sighting {
  type: UnitType;
  tick: number;
}

/** How much each building of a type counts against building another. */
const REPEAT_PENALTY = 2;

const DECISION_TICKS = TICK_RATE;
const TICKS_BETWEEN_SALES = 10 * TICK_RATE;
const TICKS_BETWEEN_MOVES = 5 * TICK_RATE;
/** How long to remember enemy units. Long enough to see a few from every building. */
const MEMORY_TICKS = 25 * TICK_RATE;

export function createOpponent(
  name: OpponentName,
  seed: number,
  rules: DeepReadonly<Rules>,
  championPlan: ChampionPlan = PLANS[name].champion,
): Opponent {
  const plan = PLANS[name];
  // The seed varies which building comes first, so matches differ.
  const firstUnit = nextInt(createRng(seed), plan.units.length);
  let lastSale = -TICKS_BETWEEN_SALES;
  let lastMove = -TICKS_BETWEEN_MOVES;
  /** When each enemy unit was first seen, by ID. */
  const sightings = new Map<number, Sighting>();

  const saveFor = (view: PlayerView, cost: DeepReadonly<Resources>): Command | null => {
    if (view.tick - lastMove < TICKS_BETWEEN_MOVES) return null;
    const move = moveTowards(view, cost);
    if (move !== null) lastMove = view.tick;
    return move;
  };

  return (view) => {
    if (view.tick % DECISION_TICKS !== 0) return null;
    const enemies = recentEnemies(view, sightings);
    const { own } = view;
    const built = own.buildings.filter((building) => building !== null).length;
    const response = plan.adapts ? bestResponse(view, enemies, rules) : null;

    if (response !== null && view.tick - lastSale >= TICKS_BETWEEN_SALES) {
      const sale = sellWeakest(view, response, enemies, rules);
      if (sale !== null) {
        lastSale = view.tick;
        return sale;
      }
    }

    const upgrade = nextUpgrade(view, championPlan, rules);
    if (upgrade !== null) {
      return (
        ifPossible(view, { type: 'upgradeChampion', path: upgrade.path }, rules) ??
        saveFor(view, upgrade.cost)
      );
    }

    const purchase =
      plan.opening[built + own.harvestersBought] ??
      (built < own.buildings.length ? 'building' : 'harvester');

    if (purchase === 'harvester') {
      if (own.harvestersBought >= plan.maxHarvestersBought) return null;
      const resource = own.harvesters.iron * 2 < own.harvesters.food ? 'iron' : 'food';
      return ifPossible(view, { type: 'buyHarvester', resource }, rules);
    }
    const planned = plan.units[(firstUnit + built) % plan.units.length] ?? 'melee';
    const unit = response ?? planned;
    return (
      ifPossible(view, { type: 'build', unit }, rules) ??
      saveFor(view, rules.units[unit].buildingCost)
    );
  };
}

/** One upgrade for every two buildings, then the rest once every slot is full. */
function nextUpgrade(
  { own }: PlayerView,
  plan: ChampionPlan,
  rules: DeepReadonly<Rules>,
): { path: ChampionPath; cost: DeepReadonly<Resources> } | null {
  if (plan === 'none') return null;
  const { levels } = own.champion;
  const built = own.buildings.filter((building) => building !== null).length;
  const slotsFull = built === own.buildings.length;
  if (!slotsFull && levels.fighter + levels.commander >= Math.floor(built / 2)) return null;

  const mixed = levels.fighter <= levels.commander ? 'fighter' : 'commander';
  const path = plan === 'mixed' ? mixed : plan;
  const cost = rules.champion.upgradeCosts[levels[path]];
  return cost === undefined ? null : { path, cost };
}

function ifPossible(
  view: PlayerView,
  command: Command,
  rules: DeepReadonly<Rules>,
): Command | null {
  return canApply(view.own, command, rules) ? command : null;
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
  { tick, enemy }: PlayerView,
  sightings: Map<number, Sighting>,
): Record<UnitType, number> {
  for (const { id, type } of enemy.units) {
    if (type !== 'champion' && !sightings.has(id)) sightings.set(id, { type, tick });
  }
  const counts = { melee: 0, ranged: 0, armored: 0, antiArmor: 0 };
  for (const sighting of sightings.values()) {
    if (tick - sighting.tick <= MEMORY_TICKS) counts[sighting.type] += 1;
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
    const built = own.buildings.filter((building) => building?.unit === unit).length;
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
    building === null ? Infinity : matchup(building.unit, enemies, rules),
  );
  const worst = Math.min(...scores);
  const cost = rules.units[replacement].buildingCost;
  const affordable = resources.food >= cost.food && resources.iron >= cost.iron;
  if (!affordable || worst >= 0) return null;
  return { type: 'sell', slot: scores.indexOf(worst) };
}
