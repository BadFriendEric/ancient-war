import {
  canApply,
  type Command,
  createRng,
  type DeepReadonly,
  nextInt,
  type PlayerView,
  type Resource,
  type Rules,
  TICK_RATE,
  UNIT_TYPES,
  type UnitType,
} from '../sim';

export const OPPONENT_NAMES = ['rusher', 'economist', 'steady', 'adapter'] as const;

export type OpponentName = (typeof OPPONENT_NAMES)[number];

/** Looks at what its player can see and gives at most one command. Call it on every tick. */
export type Opponent = (view: PlayerView) => Command | null;

type Purchase = 'harvester' | 'building';

interface Plan {
  /** What to buy first. After this, fill the building slots, then buy harvesters. */
  opening: readonly Purchase[];
  /** Buildings to rotate through. */
  units: readonly UnitType[];
  maxHarvestersBought: number;
  adapts: boolean;
}

const BALANCED: Omit<Plan, 'adapts'> = {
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
  },
  economist: {
    opening: ['harvester', 'harvester', 'harvester', 'harvester'],
    units: ['armored', 'antiArmor', 'ranged', 'melee'],
    maxHarvestersBought: 8,
    adapts: false,
  },
  steady: { ...BALANCED, adapts: false },
  adapter: { ...BALANCED, adapts: true },
};

const DECISION_TICKS = TICK_RATE;
const TICKS_BETWEEN_SALES = 10 * TICK_RATE;

export function createOpponent(
  name: OpponentName,
  seed: number,
  rules: DeepReadonly<Rules>,
): Opponent {
  const plan = PLANS[name];
  // The seed varies which building comes first, so matches differ.
  const firstUnit = nextInt(createRng(seed), plan.units.length);
  let lastSale = -TICKS_BETWEEN_SALES;

  return (view) => {
    if (view.tick % DECISION_TICKS !== 0) return null;
    const { own } = view;
    const built = own.buildings.filter((building) => building !== null).length;
    const response = plan.adapts ? bestResponse(view, rules) : null;

    if (response !== null && view.tick - lastSale >= TICKS_BETWEEN_SALES) {
      const sale = sellWeakest(view, response, rules);
      if (sale !== null) {
        lastSale = view.tick;
        return sale;
      }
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
      moveTowards(view, rules.units[unit].buildingCost)
    );
  };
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

/** How well a unit type does against the enemy units on the lane: counters minus countered. */
function matchup(unit: UnitType, { enemy }: PlayerView, rules: DeepReadonly<Rules>): number {
  let score = 0;
  for (const { type } of enemy.units) {
    if (rules.units[unit].strongAgainst === type) score += 1;
    if (rules.units[type].strongAgainst === unit) score -= 1;
  }
  return score;
}

/** The unit type to build next, or `null` if no enemy is visible. Prefers types not yet built. */
function bestResponse(view: PlayerView, rules: DeepReadonly<Rules>): UnitType | null {
  if (view.enemy.units.length === 0) return null;
  const score = (unit: UnitType): number => {
    const built = view.own.buildings.filter((building) => building?.unit === unit).length;
    return matchup(unit, view, rules) / (1 + built);
  };
  return UNIT_TYPES.reduce((best, unit) => (score(unit) > score(best) ? unit : best));
}

/** Once every slot is full, sells the worst building if its replacement is affordable. */
function sellWeakest(
  view: PlayerView,
  replacement: UnitType,
  rules: DeepReadonly<Rules>,
): Command | null {
  const { buildings, resources } = view.own;
  if (buildings.includes(null)) return null;
  const scores = buildings.map((building) =>
    building === null ? Infinity : matchup(building.unit, view, rules),
  );
  const worst = Math.min(...scores);
  const cost = rules.units[replacement].buildingCost;
  const affordable = resources.food >= cost.food && resources.iron >= cost.iron;
  if (!affordable || worst >= 0) return null;
  return { type: 'sell', slot: scores.indexOf(worst) };
}
