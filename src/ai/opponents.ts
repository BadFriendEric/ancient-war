import {
  beastSize,
  type BudId,
  type BuildingType,
  BUDS,
  foesNear,
  BEATS,
  buildingStats,
  canBeFortified,
  canApply,
  type ChampionForm,
  type Command,
  createRng,
  type DeepReadonly,
  eachElement,
  ELEMENTS,
  type Elements,
  type ElementType,
  fortifierOf,
  type Gatherer,
  type Growth,
  BUD_IDS,
  nextSeed,
  gathererCost,
  hasBud,
  hasWildCard,
  hutReach,
  infusionCost,
  infusionsFor,
  isFlowing,
  isGiant,
  isHealing,
  isLodge,
  isUnlocked,
  LANE_LENGTH,
  levelCost,
  losesTo,
  mostGatherers,
  nextInt,
  opensAt,
  type PlayerView,
  POWER_KINDS,
  type PowerKind,
  type Rules,
  spotDamage,
  spotTargets,
  swapCost,
  TICK_RATE,
  SPECIAL_TYPES,
  type SpecialType,
  type SummonType,
  UNIT_TYPES,
  unitStats,
  type UnitType,
  HUT_TYPES,
  type HutType,
  isSandbox,
  PLOT_PLACES,
  isFinished,
  isFollower,
  offeredBy,
  type Seed,
  seedOf,
  STORM_ELEMENTS,
  waiting,
  WILD_CARDS,
  workersAt,
} from '../sim';
import { chooseInfusion, INFUSION_ROLLS } from './infusing';
import { formPlan, nextForm } from './forming';
import { nextSummon, wishOf } from './summoning';

export const OPPONENT_NAMES = ['rusher', 'economist', 'steady', 'adapter'] as const;

export type OpponentName = (typeof OPPONENT_NAMES)[number];

/**
 * Looks at what its player can see and gives at most one command. Call it on every tick, with the
 * rules that apply now.
 */
export type Opponent = (view: PlayerView, rules: DeepReadonly<Rules>) => Command | null;

/** The bough of the Spirit Tree that an opponent follows all match long, or `none` to never plant. */
export const PLAYSTYLES = ['none', ...ELEMENTS] as const;

export type Playstyle = (typeof PLAYSTYLES)[number];

/** The huts that suit each playstyle. */
const STYLE_HUTS: Readonly<Record<ElementType, readonly HutType[]>> = {
  fire: ['warDrums', 'beastNest'],
  earth: ['sleepingGiant', 'watchfire'],
  water: ['healingPool', 'mirrorPool'],
  air: ['skySling', 'thunderhead'],
};

/** The great bud that suits each playstyle best, on every bough. On its own bough, it has a favourite. */
const STYLE_GREATS: Readonly<Record<ElementType, readonly BudId[]>> = {
  fire: ['highTide', 'walkingMountain', 'thunder'],
  // Without a Command, Echo is never offered, and they take Thunder after all.
  water: ['bloodlust', 'wallOfAncestors', 'echo'],
  earth: ['burningDrums', 'returnOfTheTide', 'echo'],
  air: ['burningDrums', 'highTide', 'wallOfAncestors'],
};

/** Replaces parts of an opponent's normal plan. */
export interface Preferences {
  /** What to choose at every Ascension, instead of something random each time. */
  power?: PowerKind | undefined;
  /** Whether to choose where Commands land, instead of leaving it to the game. */
  aims?: boolean | undefined;
  /** Otherwise random. */
  playstyle?: Playstyle | undefined;
  /** Whether it trains someone for the Stormcaller. Otherwise random, if that suits its playstyle. */
  storm?: boolean | undefined;
  /** Whether gatherers help in buildings once every slot is full. */
  fortifies?: boolean | undefined;
  /**
   * After this many lodges, buy one level for each further lodge. Once every slot is full, only
   * levels. With `Infinity`, never buy any.
   */
  lodgesFirst?: number | undefined;
  /** Whether to do nothing but gather and choose powers. */
  asleep?: boolean | undefined;
  /** Whether to build huts now and then. Not with `units`, which are then all it builds. */
  huts?: boolean | undefined;
  /** Builds this hut again and again, between its lodges. */
  favourite?: HutType | undefined;
  /** The only unit types to build. */
  units?: readonly UnitType[] | undefined;
  /** The special unit to add to its army, or `null` for none. Otherwise random. Not with `units`. */
  special?: SpecialType | null | undefined;
  /** The only creature it calls with its ritual circle, or `null` for none. Otherwise all of them. */
  summon?: SummonType | null | undefined;
  /** The form of its champion, or `null` for none. By default, one that suits its playstyle. */
  form?: ChampionForm | null | undefined;
  /** Whether to call a gatherer before the first lodge. */
  growsFirst?: boolean | undefined;
  /** The element of the first lodge, where the first gatherer starts. Otherwise random. */
  opening?: ElementType | undefined;
  /** What to infuse the buildings of a type with. Otherwise whatever suits them, or itself. */
  infusions?: Partial<Record<BuildingType, ElementType>> | undefined;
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

/** Only replace a building with a matchup below this, because the new one starts from nothing. */
const WORST_KEPT_MATCHUP = -3;

/** A Command waits until its first spot would do this much, as a multiple of the champion's attack. */
const WORTHWHILE_SPOT = 5;
/** Someone needs this long to look at the road before placing the first spot. */
const AIMING_TICKS = 1.5 * TICK_RATE;
/** Only change the type of a lodge if its matchup gets this much better. */
const WORTHWHILE_REFORGE = 2;

/** Comes with a seed of two elements. */
const STORM = 'stormcaller';
/** How many of these to build once they are unlocked, before anything else. */
const STORM_BUILDINGS = 3;

/** By how many lodges of a special unit it has: after how many buildings it adds another. */
const SPECIALS_AFTER = [2, 5];
/** Any number, so that this roll is unlike the others. */
const SPECIAL_SEED = 0x510e527f;

/** From this building on, some are huts instead of lodges: one of this many. */
const HUTS_AFTER = 3;
const HUT_CHANCE = 4;
/** Any number, so that these rolls are unlike the others. */
const HUT_SEED = 0x2b7e1516;
/** The same for its playstyle. */
const STYLE_SEED = 0x3c6ef372;
/** How much better a lodge of its own element seems to it. */
const STYLE_BONUS = 1;
/** From this many gatherers on, one only works on the element of its playstyle. */
const SPECIALIST_AFTER = 3;
/** From this many on, a second one works on its second bough, or towards a storm seed. */
const SECOND_AFTER = 4;
/** Any number, so that this roll is unlike the others. */
const PATH_SEED = 0x6a09e667;
/** Any number, so that these rolls are unlike the others. */
const INFUSION_SEED = 0x428a2f98;
/** Its units are in need below this share of their health. */
const WORN = 0.5;
/** Once an enemy has come this far, it raises a wall. */
const WALL_AT = 45_000;
/** So many always gather, and the others may help in buildings. */
const MOST_NEEDED_AT_WORK = 3;
/** Any number, so that how long it waits doesn't depend on its other choices. */
const PATIENCE_SEED = 0x1f83d9ab;
/** It releases a storm for this many on the whole road. */
const WORTH_A_STORM = 5;
/** Once an enemy has come this far, it no longer waits for a larger egg. */
const THREAT_AT = 60_000;
/** Defences go as close to here as possible, where most fights happen. */
const DEFENCE_AT = 0.45 * LANE_LENGTH;
/** In the sandbox, where everything is free, it buys only one thing in this time. */
const SANDBOX_TICKS = 10 * TICK_RATE;

const LODGES_FIRST = 4;
/** How much each level counts against selling a lodge. */
const LEVEL_BONUS = 2;

const DECISION_TICKS = TICK_RATE;
const TICKS_BETWEEN_SWAPS = 10 * TICK_RATE;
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
  const styleRng = createRng(seed ^ STYLE_SEED);
  const someStyle = ELEMENTS[nextInt(styleRng, ELEMENTS.length)] ?? 'fire';
  const playstyle = preferences.playstyle ?? someStyle;
  const style = playstyle === 'none' ? null : playstyle;
  const prefers = nextInt(styleRng, 3) === 0 ? 'village' : 'army';
  const pathRng = createRng(seed ^ PATH_SEED);
  const others = ELEMENTS.filter((element) => element !== style);
  const second = others[nextInt(pathRng, others.length)] ?? 'water';
  const isStormy = style !== null && STORM_ELEMENTS.some((element) => element === style);
  const wantsStorm = preferences.storm ?? (nextInt(pathRng, 2) === 0 && isStormy);
  const path: Path | null = style && { style, second, wantsStorm, prefers };
  // Its playstyle shows from the first gatherer and the first lodge on.
  const opening = preferences.opening ?? style ?? undefined;
  const lodgesFirst = preferences.lodgesFirst ?? LODGES_FIRST;
  const fortifies = preferences.fortifies ?? true;
  const aims = preferences.aims ?? true;
  // Takes one to three seconds to choose, like a player would.
  const thinkingTicks = TICK_RATE + nextInt(rng, 2 * TICK_RATE + 1);
  const kinds = WILD_CARDS.map(
    () => preferences.power ?? POWER_KINDS[nextInt(rng, POWER_KINDS.length)] ?? 'devotion',
  );
  /** One choice for each slot, kept so that it can gather for it. */
  const infusionRng = createRng(seed ^ INFUSION_SEED);
  const rolls = PLOT_PLACES.map(() => nextInt(infusionRng, INFUSION_ROLLS));
  const infusionFor: InfusionFor = (type, slot, rules) =>
    preferences.infusions?.[type] ??
    chooseInfusion(type, infusionsFor(type, rules), style, rolls[slot] ?? 0);
  const coin = nextInt(rng, 2) === 1;
  const growsFirst = preferences.growsFirst ?? plan.growsFirst ?? coin;
  const purchases = growsFirst ? gathererFirst(plan.opening) : plan.opening;
  const hutRng = createRng(seed ^ HUT_SEED);
  const { favourite } = preferences;
  const buildsHuts = preferences.huts ?? preferences.units === undefined;
  /** By how many buildings it has: the hut to build next, or `null` for a lodge. */
  const hutPlan = Array.from({ length: PLOT_PLACES.length }, (_, built) => {
    const roll = nextInt(hutRng, HUT_CHANCE);
    const suitable = style === null ? HUT_TYPES : STYLE_HUTS[style];
    const hut = suitable[nextInt(hutRng, suitable.length)] ?? null;
    if (favourite !== undefined) return built % 2 === 1 ? favourite : null;
    return buildsHuts && built >= HUTS_AFTER && roll === 0 ? hut : null;
  });
  // Half of them have none.
  const some = SPECIAL_TYPES[nextInt(createRng(seed ^ SPECIAL_SEED), 2 * SPECIAL_TYPES.length)];
  const favoured = preferences.special === undefined ? (some ?? null) : preferences.special;
  const special = preferences.units === undefined ? favoured : null;
  const taken = formPlan(seed, style);
  const forming = { ...taken, form: preferences.form ?? taken.form };
  /** The size of beast it waits for. */
  const patience = 1 + nextInt(createRng(seed ^ PATIENCE_SEED), 3);
  let lastPurchase = -SANDBOX_TICKS;
  let lastSwap = -TICKS_BETWEEN_SWAPS;
  let lastMove = -TICKS_BETWEEN_MOVES;
  /** When each enemy unit was first seen, by ID. */
  const sightings = new Map<number, Sighting>();

  const saveFor = (
    view: PlayerView,
    cost: DeepReadonly<Elements>,
    rules: DeepReadonly<Rules>,
  ): Command | null => {
    if (view.clock - lastMove < TICKS_BETWEEN_MOVES) return null;
    const move = moveTowards(view, cost, rules, students(view.own, path, rules));
    if (move !== null) lastMove = view.clock;
    return move;
  };

  const decide: Opponent = (view, rules) => {
    if (view.choice !== null) {
      const { ascension, phase, ticksLeft } = view.choice;
      // A command counts on the next tick, so with little time, the last chance is 1 tick before.
      const latest = Math.max(1, rules.ascensions.choiceTicks - thinkingTicks);
      if (phase !== 'choosing' || ticksLeft > latest) return null;
      const kind = kinds[ascension] ?? 'devotion';
      return ifPossible(view, { type: 'choosePower', kind }, rules);
    }
    if (view.clock % DECISION_TICKS !== 0) return null;
    const enemies = recentEnemies(view, rules, sightings);
    const { own } = view;
    const wanted = plan.units.findIndex((unit) => rules.units[unit].element === opening);
    const firstUnit = wanted === -1 ? randomUnit : wanted;
    const [idle] = waiting(own.gatherers);
    if (idle !== undefined) {
      const first = opening ?? rules.units[plan.units[firstUnit] ?? 'melee'].element;
      return { type: 'moveGatherer', gatherer: idle.id, to: first };
    }
    if (view.countdown > 0 || preferences.asleep === true) return null;
    const built = own.buildings.filter((building) => building !== null).length;
    const response = plan.adapts ? bestResponse(view, plan.units, enemies, style, rules) : null;

    const order = own.placing === null ? nextOrder(view, rules) : null;
    if (order !== null) return order;
    const aimed = own.placing && rules.orders.placeTicks - own.placing.ticksLeft >= AIMING_TICKS;
    if (aims && aimed === true) {
      const spot = nextSpot(view, rules);
      if (spot !== null) return spot;
    }
    const call = { type: 'buyGatherer', to: mostNeeded(own) } as const;
    if (own.freeGatherers > 0 && canApply(view, call, rules)) return call;
    const unleashed = nextUnleash(view, patience, rules);
    if (unleashed !== null) return unleashed;
    const reforged = nextReforge(view, enemies, rules);
    if (reforged !== null) return reforged;

    if (response !== null && view.clock - lastSwap >= TICKS_BETWEEN_SWAPS) {
      const swap = swapWeakest(view, response, enemies, rules);
      if (swap !== null) {
        lastSwap = view.clock;
        return swap;
      }
    }

    const fruit = nextFruit(view, rules);
    if (fruit !== null) return fruit;
    const planting = path === null ? null : nextPlanting(view, path, rules);
    if (planting !== null) return planting;
    const learning = students(own, path, rules);
    const lost = learning.find(({ gatherer, goal }) => gatherer.at !== goal);
    if (lost !== undefined) {
      return { type: 'moveGatherer', gatherer: lost.gatherer.id, to: lost.goal };
    }

    const storms = own.buildings.filter((building) => building?.type === STORM).length;
    if (isUnlocked(STORM, own, rules) && storms < STORM_BUILDINGS) {
      const slot = own.buildings.indexOf(null);
      const next =
        slot === -1
          ? replaceWeakest(view, STORM, enemies, rules)
          : ({
              command: { type: 'build', building: STORM, slot },
              cost: buildingStats(STORM, rules).cost,
            } as const);
      if (next !== null) {
        return ifPossible(view, next.command, rules) ?? saveFor(view, next.cost, rules);
      }
    }

    if (preferences.form !== null) {
      const step = nextForm(view, forming, rules);
      if (step !== null) {
        return step.cost === null ? step.command : saveFor(view, step.cost, rules);
      }
    }

    if (preferences.summon !== null) {
      const wish = preferences.summon ?? wishOf(seed, view.clock);
      const busy = learning.map(({ gatherer }) => gatherer.id);
      const summon = nextSummon(view, wish, busy, rules);
      if (summon !== null) {
        return summon.cost === null ? summon.command : saveFor(view, summon.cost, rules);
      }
    }

    const help = fortifies ? nextHelper(view, learning, rules) : null;
    if (help !== null) return help;

    const levels = own.buildings.reduce((sum, one) => {
      if (one === null) return sum;
      return sum + (isLodge(one) ? one.level - 1 : one.infusion === null ? 0 : 1);
    }, 0);
    const noSlots = built === own.buildings.length;
    const specials = own.buildings.filter((building) => building?.type === special).length;
    const isOpen = special !== null && view.clock >= opensAt(special, rules);
    if (isOpen && noSlots && specials === 0) {
      const next = replaceWeakest(view, special, enemies, rules);
      if (next !== null) {
        return ifPossible(view, next.command, rules) ?? saveFor(view, next.cost, rules);
      }
    }
    if (levels < built - lodgesFirst || (noSlots && lodgesFirst !== Infinity)) {
      const next = nextLevel(view, plan.adapts ? enemies : null, infusionFor, rules);
      if (next !== null) {
        return ifPossible(view, next.command, rules) ?? saveFor(view, next.cost, rules);
      }
    }

    const planned = purchases[built + own.gatherersBought] ?? (noSlots ? 'gatherer' : 'building');
    const full = own.gatherers.length >= mostGatherers(own, rules);
    const purchase = full && !noSlots ? 'building' : planned;

    if (purchase === 'gatherer') {
      const more = hasWildCard(own.champion, 'sixthSoul') ? rules.wildCards.sixthSoulGatherers : 0;
      const mostBought = plan.maxGatherersBought + more;
      if (full || own.gatherersBought >= mostBought) return null;
      return ifPossible(view, call, rules) ?? saveFor(view, gathererCost(own, rules), rules);
    }
    const hut = hutPlan[built] ?? null;
    if (hut !== null && view.clock >= opensAt(hut, rules)) {
      const command = { type: 'build', building: hut, slot: hutSlot(own, hut, rules) } as const;
      return (
        ifPossible(view, command, rules) ?? saveFor(view, buildingStats(hut, rules).cost, rules)
      );
    }
    const nextUnit = plan.units[(firstUnit + built) % plan.units.length] ?? 'melee';
    // The first lodge follows the opening, whatever the enemy sends.
    const addsSpecial = isOpen && built >= (SPECIALS_AFTER[specials] ?? Infinity);
    const usual = built === 0 ? nextUnit : (response ?? nextUnit);
    const building = addsSpecial ? special : usual;
    return (
      ifPossible(view, { type: 'build', building, slot: own.buildings.indexOf(null) }, rules) ??
      saveFor(view, buildingStats(building, rules).cost, rules)
    );
  };

  return (view, rules) => {
    const command = decide(view, rules);
    if (command === null || !isSandbox(rules) || !PURCHASES.includes(command.type)) return command;
    if (view.clock - lastPurchase < SANDBOX_TICKS) return null;
    lastPurchase = view.clock;
    return command;
  };
}

const PURCHASES: readonly Command['type'][] = [
  'build',
  'levelUp',
  'buyGatherer',
  'swap',
  'infuse',
  'summon',
  'takeForm',
];

/** A building that is ready, if now is a good moment. */
function nextUnleash(
  view: PlayerView,
  patience: number,
  rules: DeepReadonly<Rules>,
): Command | null {
  const isThreatened = view.enemy.units.some(({ progress }) => progress >= THREAT_AT);
  for (const [slot, building] of view.own.buildings.entries()) {
    const command = { type: 'unleash', slot } as const;
    if (building === null || isLodge(building) || !canApply(view, command, rules)) continue;
    const reach = hutReach(building.type, hasBud(view.own, 'longArms'), rules);
    const isGood =
      building.type === 'beastNest'
        ? beastSize(building.stage) >= patience
        : building.type === 'thunderhead'
          ? view.enemy.units.length >= WORTH_A_STORM
          : foesNear(reach, slot, view.own.units, view.enemy.units).length >=
            rules.huts.sleepingGiant.wakesFor - 1;
    if (isThreatened || isGood) return command;
  }
  return null;
}

/** The free slot where a hut does most. */
function hutSlot(own: PlayerView['own'], hut: HutType, rules: DeepReadonly<Rules>): number {
  const free = own.buildings.flatMap((building, slot) => (building === null ? [slot] : []));
  if (free.length === 0 || rules.huts[hut].kind === 'village') return free[0] ?? -1;
  return least(free, (slot) => Math.abs((PLOT_PLACES[slot] ?? 0) - DEFENCE_AT));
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

/** How much a spot would do now: damage, or health given back while the spring flows. */
function spotWorth(
  { own, enemy, clock }: PlayerView,
  element: ElementType,
  at: number,
  rules: DeepReadonly<Rules>,
): number {
  const targets = spotTargets({ element, at }, own.units, enemy.units, rules);
  if (!isHealing(element)) {
    const damage = spotDamage(element, own.champion, rules);
    return targets.reduce((sum, { health }) => sum + Math.min(health, damage), 0);
  }
  const { reach, springPercent, springTicks } = rules.orders;
  const springs = own.spots.filter(
    (spot) => isHealing(spot.element) && isFlowing(spot, clock, rules),
  );
  return targets.reduce((sum, unit) => {
    if (springs.some((spring) => Math.abs(spring.at - unit.progress) <= reach)) return sum;
    const { health: full } = unitStats(unit, own, rules);
    // Also worth something for those who are not hurt yet.
    const most = (full * springPercent * springTicks) / (100 * TICK_RATE);
    return sum + Math.min(most, full - unit.health + full / 10);
  }, 0);
}

/** Where a spot would do most now. */
function bestSpot(
  view: PlayerView,
  element: ElementType,
  rules: DeepReadonly<Rules>,
): { at: number; worth: number } {
  const places = isHealing(element)
    ? view.own.units.map(({ progress }) => progress)
    : view.enemy.units.map(({ progress }) => LANE_LENGTH - progress);
  return places
    .map((at) => ({ at, worth: spotWorth(view, element, at, rules) }))
    .reduce((best, one) => (one.worth > best.worth ? one : best), { at: 0, worth: 0 });
}

/** A Command that is ready and would do enough right now. */
function nextOrder(view: PlayerView, rules: DeepReadonly<Rules>): Command | null {
  const enough = WORTHWHILE_SPOT * rules.champion.stats.attack;
  for (const { element } of view.own.orders) {
    const command = { type: 'giveOrder', element } as const;
    if (!canApply(view, command, rules)) continue;
    if (bestSpot(view, element, rules).worth >= enough) return command;
  }
  return null;
}

/** The next spot, where it does most. If it would do nothing, better wait. */
function nextSpot(view: PlayerView, rules: DeepReadonly<Rules>): Command | null {
  const { placing } = view.own;
  if (placing === null) return null;
  const { at, worth } = bestSpot(view, placing.element, rules);
  return worth === 0 ? null : ifPossible(view, { type: 'placeSpot', at }, rules);
}

/** The lodge that gains most from another type, if that is enough. */
function nextReforge(
  view: PlayerView,
  enemies: Elements,
  rules: DeepReadonly<Rules>,
): Command | null {
  if (!hasWildCard(view.own.champion, 'reforge')) return null;
  const changes = view.own.buildings.flatMap((building, slot) =>
    building === null || !isLodge(building)
      ? []
      : UNIT_TYPES.map((to) => ({
          command: { type: 'reforge', slot, to } as const,
          gain: matchup(to, enemies, rules) - matchup(building.type, enemies, rules),
        })),
  );
  const [best] = changes
    .filter(({ command, gain }) => gain >= WORTHWHILE_REFORGE && canApply(view, command, rules))
    .sort((one, other) => other.gain - one.gain);
  return best?.command ?? null;
}

/** What it wants to infuse the building on a slot with. */
type InfusionFor = (
  type: BuildingType,
  slot: number,
  rules: DeepReadonly<Rules>,
) => ElementType | null;

/** The best lodge to raise or hut to infuse: soon affordable, and good against these enemies. */
function nextLevel(
  { own }: PlayerView,
  enemies: Elements | null,
  infusionFor: InfusionFor,
  rules: DeepReadonly<Rules>,
): { command: Command; cost: Elements } | null {
  type Option = { command: Command; cost: Elements; score: number };
  const possible = own.buildings.flatMap((building, slot): Option[] => {
    if (building === null) return [];
    const infusion = building.infusion === null ? infusionFor(building.type, slot, rules) : null;
    if (!isLodge(building)) {
      const cost = infusion && infusionCost(building, infusion, rules);
      if (infusion === null || cost === null) return [];
      const score = -workSeconds(own, cost, rules) * WAIT_PENALTY;
      return [{ command: { type: 'infuse', slot, element: infusion } as const, cost, score }];
    }
    const cost = levelCost(building, infusion, rules);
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

/** How an opponent wants its tree to grow. */
interface Path {
  style: ElementType;
  /** The bough it turns to after its own. */
  second: ElementType;
  wantsStorm: boolean;
  /** Which twig it opens first on its own bough, and so which great bud. */
  prefers: 'army' | 'village';
}

/** Someone who only works towards a certain seed, and where. */
interface Student {
  gatherer: DeepReadonly<Gatherer>;
  goal: ElementType;
}

/** Those who learn for its path, as long as their boughs have a bud left. */
function students(own: Own, path: Path | null, rules: DeepReadonly<Rules>): Student[] {
  if (path === null) return [];
  const { gatherers } = own;
  const { style, second, wantsStorm } = path;
  const next = [style, second].filter((element) => !isFinished(own, element));
  const find = (id: number) => gatherers.find((gatherer) => gatherer.id === id);
  const first = gatherers.length >= SPECIALIST_AFTER ? find(0) : undefined;
  const other = gatherers.length >= SECOND_AFTER ? find(1) : undefined;
  const storms = wantsStorm && offeredBy(own, 'storm').length > 0 ? other : undefined;
  const [goal, later = goal] = next;
  return [
    ...(first !== undefined && goal !== undefined ? [{ gatherer: first, goal }] : []),
    ...(storms !== undefined
      ? [{ gatherer: storms, goal: stormSite(storms, rules) }]
      : other !== undefined && later !== undefined
        ? [{ gatherer: other, goal: later }]
        : []),
  ];
}

/** Half of the ring with each element of a storm seed. */
function stormSite({ experience }: DeepReadonly<Gatherer>, rules: DeepReadonly<Rules>) {
  const half = rules.gatherers.learnedAt * 50;
  return STORM_ELEMENTS.find((element) => experience[element] < half) ?? STORM_ELEMENTS[0];
}

/** With every slot full there is little left to buy, so some gatherers help in buildings. */
function nextHelper(
  view: PlayerView,
  learning: readonly Student[],
  rules: DeepReadonly<Rules>,
): Command | null {
  const { own } = view;
  if (own.buildings.includes(null)) return null;
  const gatherer = own.gatherers.find(
    ({ id, walking, planting, fortifying, dancing }) =>
      !learning.some(({ gatherer }) => gatherer.id === id) &&
      walking === null &&
      planting === null &&
      fortifying === null &&
      dancing === null,
  );
  const working = own.gatherers.filter(
    ({ fortifying, dancing }) => fortifying === null && dancing === null,
  ).length;
  if (gatherer === undefined || working <= MOST_NEEDED_AT_WORK) return null;
  const free = own.buildings.flatMap((building, slot) =>
    building === null || !canBeFortified(building, rules) || fortifierOf(own, slot) !== undefined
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

/**
 * Plants a seed as soon as the tree takes one. Seeds for its path come first. It only plants others
 * if none of its path will be ready by the time the tree could take the next one.
 */
function nextPlanting(view: PlayerView, path: Path, rules: DeepReadonly<Rules>): Command | null {
  const { own } = view;
  const wanted: readonly Seed[] = [
    path.style,
    ...(path.wantsStorm ? (['storm'] as const) : []),
    path.second,
  ];
  const seeds = own.gatherers.flatMap((gatherer) => {
    const seed = seedOf(gatherer, own, rules);
    return seed === null ? [] : [{ id: gatherer.id, seed }];
  });
  const suited = wanted.flatMap((seed) => seeds.filter((one) => one.seed === seed));
  const isLate = students(own, path, rules).every(({ gatherer }) => {
    const next = nextSeed(gatherer, own, rules);
    return next === null || next.ticks > rules.tree.growTicks;
  });
  const [chosen] = suited.length > 0 || !isLate ? suited : seeds;
  if (chosen === undefined) return null;
  const bud = bestGrowth(offeredBy(own, chosen.seed), path);
  return bud && ifPossible(view, { type: 'plant', gatherer: chosen.id, bud }, rules);
}

/** What suits its playstyle: the favourite twig of its own bough, or the way to a suitable great bud. */
function bestGrowth(options: readonly Growth[], path: Path): Growth | null {
  const worth = (id: Growth) => {
    if (id === 'stormcaller') return 3;
    const { element, twig, size } = BUDS[id];
    const great = BUD_IDS.find(
      (one) =>
        BUDS[one].size === 'great' && BUDS[one].element === element && BUDS[one].twig === twig,
    );
    const suits =
      element === path.style
        ? twig === path.prefers
        : great !== undefined && STYLE_GREATS[path.style].includes(great);
    // Never the great bud that doesn't suit it, as long as there is another way.
    // A great one rather than another small one, so that its boughs get finished.
    return suits ? (size === 'great' ? 3 : 2) : size === 'small' ? 1 : 0;
  };
  const [first] = options;
  return first === undefined
    ? null
    : options.reduce((best, one) => (worth(one) > worth(best) ? one : best), first);
}

/** A ripe fruit, if now is a good moment. Otherwise the tree uses it by itself. */
function nextFruit(view: PlayerView, rules: DeepReadonly<Rules>): Command | null {
  const { own, enemy } = view;
  for (const { bud } of own.tree.fruit) {
    const command = { type: 'useFruit', bud } as const;
    if (!canApply(view, command, rules)) continue;
    const worn = own.units.filter(
      (unit) => isFollower(unit) && unit.health < WORN * unitStats(unit, own, rules).health,
    ).length;
    const isGood =
      bud === 'burningDrums' ||
      (bud === 'highTide' ? worn >= 2 : enemy.units.some(({ progress }) => progress >= WALL_AT));
    if (isGood) return command;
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
      gatherers.filter(
        ({ at, fortifying, dancing }) => at === element && fortifying === null && dancing === null,
      ).length,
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
    const walk = missing > 0 && working[element] === 0 ? rules.gathererWalkTicks / TICK_RATE : 0;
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
    const missed = arrives ? rules.gathererWalkTicks / TICK_RATE : 0;
    return Math.min(FOREVER_SECONDS, (missing + missed) / working);
  });
  return Math.max(...waits) + waits.reduce((sum, wait) => sum + wait, 0) / 100;
}

/** Moves the gatherer that makes this cost affordable soonest, if that saves enough time. */
function moveTowards(
  { own }: PlayerView,
  cost: DeepReadonly<Elements>,
  rules: DeepReadonly<Rules>,
  /** They stay where they are. */
  learning: readonly Student[],
): Command | null {
  let best: Command | null = null;
  let shortest = secondsUntil(own, cost, rules) - WORTHWHILE_SECONDS;
  for (const from of ELEMENTS) {
    const gatherer = workersAt(own.gatherers, from).find(
      ({ id }) => !learning.some((student) => student.gatherer.id === id),
    );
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
  for (const { id, type, copy } of enemy.units) {
    if (!isGiant(type) && !copy && !sightings.has(id)) sightings.set(id, { type, seenAt: clock });
  }
  const counts = eachElement(() => 0);
  for (const sighting of sightings.values()) {
    if (clock - sighting.seenAt <= MEMORY_TICKS) {
      const { element, spawnInterval, pack } = rules.units[sighting.type];
      counts[element] += spawnInterval / pack / MEMORY_TICKS;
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
  style: ElementType | null,
  rules: DeepReadonly<Rules>,
): UnitType | null {
  if (ELEMENTS.every((element) => enemies[element] === 0)) return null;
  const score = (unit: UnitType): number => {
    const built = own.buildings.filter((building) => building?.type === unit).length;
    const wait = workSeconds(own, buildingStats(unit, rules).cost, rules);
    const suits = rules.units[unit].element === style ? STYLE_BONUS : 0;
    return matchup(unit, enemies, rules) + suits - built * REPEAT_PENALTY - wait * WAIT_PENALTY;
  };
  return units.reduce((best, unit) => (score(unit) > score(best) ? unit : best));
}

/** Once every slot is full, replaces the worst building if that is bad enough and affordable. */
function swapWeakest(
  view: PlayerView,
  replacement: UnitType,
  enemies: Elements,
  rules: DeepReadonly<Rules>,
): Command | null {
  if (view.own.buildings.includes(null)) return null;
  if (weakest(view, enemies, rules).score >= WORST_KEPT_MATCHUP) return null;
  const next = replaceWeakest(view, replacement, enemies, rules);
  return next && ifPossible(view, next.command, rules);
}

/** How to put this in the place of the worst building, or `null` if it wants to keep all. */
function replaceWeakest(
  view: PlayerView,
  building: UnitType,
  enemies: Elements,
  rules: DeepReadonly<Rules>,
): { command: Command; cost: Elements } | null {
  const { slot, score } = weakest(view, enemies, rules);
  const old = view.own.buildings[slot] ?? null;
  if (old === null || score === Infinity) return null;
  return { command: { type: 'swap', slot, building }, cost: swapCost(old, building, rules) };
}

/**
 * The building with the worst matchup. Never one that it has for another reason: a rare one, or one
 * with special units.
 */
function weakest(
  { own }: PlayerView,
  enemies: Elements,
  rules: DeepReadonly<Rules>,
): { slot: number; score: number } {
  const scores = own.buildings.map((building) =>
    building === null ||
    !isLodge(building) ||
    rules.units[building.type].needs !== null ||
    SPECIAL_TYPES.some((type) => type === building.type)
      ? Infinity
      : matchup(building.type, enemies, rules) + (building.level - 1) * LEVEL_BONUS,
  );
  const score = Math.min(...scores);
  return { slot: scores.indexOf(score), score };
}
