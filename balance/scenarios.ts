import {
  createOpponent,
  type Opponent,
  type OpponentName,
  type Preferences,
} from '../src/ai/opponents';
import {
  createEffects,
  createRng,
  createSim,
  DEFAULT_RULES,
  type DeepReadonly,
  eachElement,
  ELEMENTS,
  FRUIT_IDS,
  gathererCost,
  type Elements,
  type ElementType,
  nextUint32,
  type PlayerCommand,
  type PlayerId,
  type Power,
  recipe,
  type ChampionForm,
  type SummonType,
  type Rules,
  type SimState,
  step,
  unitStats,
  UNIT_TYPES,
  type UnitType,
  isLodge,
  viewFor,
  workersAt,
} from '../src/sim';

export interface Match {
  state: SimState;
  commands: PlayerCommand[];
  /** The player whose base was damaged first, or `null` if neither was or both were. */
  hitFirst: PlayerId | null;
  /** Match time when each player first had every building slot full. */
  slotsFullAt: [number | null, number | null];
  championDeaths: number;
  /** Match time of each player's first building. */
  firstBuildingAt: [number | null, number | null];
  /** Match time at which each player called each gatherer. */
  calledAt: [number[], number[]];
  /** For each of those, how many ticks before it only one element was missing. */
  heldUpBy: [number[], number[]];
  /** Match time at which each bud opened, for each player. */
  plantedAt: [number[], number[]];
  /** What each player called with its ritual circle. */
  summoned: [SummonType[], SummonType[]];
  /** The form of each champion, and the match time of its relic and its transformation. */
  formed: [Formed, Formed];
  /** How often each player used a fruit, by hand or not. */
  fruitUsed: [number, number];
  /** Match time when each player's first lodge reached level 2, and then level 3. */
  levelsAt: [(number | null)[], (number | null)[]];
  /** The most units on the road at once, of both players together. */
  mostUnits: number;
  /** What both players chose at each Ascension. */
  picks: [Power, Power][];
  /** Everything both players gathered. */
  gathered: Elements;
}

export interface Formed {
  form: ChampionForm | null;
  relicAt: number | null;
  transformedAt: number | null;
}

export type Players = readonly [Opponent, Opponent];

export function playMatch(
  state: SimState,
  players: Players,
  rules: DeepReadonly<Rules> = DEFAULT_RULES,
): Match {
  const match: Match = {
    state,
    commands: [],
    hitFirst: null,
    slotsFullAt: [null, null],
    championDeaths: 0,
    firstBuildingAt: [null, null],
    calledAt: [[], []],
    heldUpBy: [[], []],
    plantedAt: [[], []],
    summoned: [[], []],
    formed: [
      { form: null, relicAt: null, transformedAt: null },
      { form: null, relicAt: null, transformedAt: null },
    ],
    fruitUsed: [0, 0],
    levelsAt: [
      [null, null],
      [null, null],
    ],
    mostUnits: 0,
    picks: [],
    gathered: eachElement(() => 0),
  };
  let someoneHit = false;
  const heldUp: [number, number] = [0, 0];

  while (state.result === null) {
    const commands = ([0, 1] as const).flatMap((player) => {
      const command = players[player](viewFor(state, player), rules);
      return command === null ? [] : [{ tick: state.tick, player, command }];
    });
    match.commands.push(...commands);
    const onLane = state.players.map(({ champion }) => champion.ticksUntilReturn === null);
    const before = state.players.map(({ tree }) => ({ ...tree.atWork }));
    const rites = state.players.map(({ ritual }) => ritual.rite);
    step(state, commands, rules);
    for (const player of [0, 1] as const) {
      const { atWork } = state.players[player].tree;
      const begun = FRUIT_IDS.filter((id) => atWork[id] > (before[player]?.[id] ?? 0));
      match.fruitUsed[player] += begun.length;
      const { rite } = state.players[player].ritual;
      if (rite !== null && rites[player] === null) match.summoned[player].push(rite.summon);
    }
    state.players.forEach(({ champion: { form } }, player) => {
      const formed = match.formed[player];
      if (form === null || formed === undefined) return;
      formed.form = form.type;
      formed.relicAt ??= state.clock;
      if (form.transformed) formed.transformedAt ??= state.clock;
    });
    state.players.forEach(({ champion }, player) => {
      if (onLane[player] && champion.ticksUntilReturn !== null) match.championDeaths += 1;
    });

    if (state.choice?.phase === 'reveal') {
      const { ascension, offered, picks } = state.choice;
      const [a, b] = picks;
      if (a !== null && b !== null) match.picks[ascension] = [offered[0][a], offered[1][b]];
    }

    const [left, right] = state.players;
    match.mostUnits = Math.max(match.mostUnits, left.units.length + right.units.length);
    if (!someoneHit) {
      const [a, b] = state.players.map((player) => player.baseHealth < rules.baseHealth);
      someoneHit = a === true || b === true;
      if (a !== b) match.hitFirst = a ? 0 : 1;
    }
    for (const player of [0, 1] as const) {
      const own = state.players[player];
      const { buildings, gatherers, tree, resources, gatherersBought } = own;
      if (gatherersBought > match.calledAt[player].length) {
        match.calledAt[player].push(state.clock);
        match.heldUpBy[player].push(heldUp[player]);
        heldUp[player] = 0;
      }
      const cost = gathererCost(own, rules);
      const missing = ELEMENTS.filter((element) => resources[element] < cost[element]);
      if (missing.length === 1 && state.choice === null && state.countdown === 0) {
        heldUp[player] += 1;
      }
      if (tree.grown.length > match.plantedAt[player].length) {
        match.plantedAt[player].push(state.clock);
      }
      const highest = Math.max(
        ...buildings.map((one) => (one !== null && isLodge(one) ? one.level : 0)),
      );
      for (const [i, level] of [2, 3].entries()) {
        if (highest >= level) match.levelsAt[player][i] ??= state.clock;
      }
      if (!buildings.includes(null)) match.slotsFullAt[player] ??= state.clock;
      if (buildings.some((building) => building !== null)) {
        match.firstBuildingAt[player] ??= state.clock;
      }
      if (
        state.choice === null &&
        state.countdown === 0 &&
        state.clock % rules.gatherInterval === 0
      ) {
        for (const element of ELEMENTS)
          match.gathered[element] += workersAt(gatherers, element).length;
      }
    }
  }
  return match;
}

/** Opponents with their own seeds, so that both playing the same strategy still differ. */
export function createPlayers(
  names: readonly [OpponentName, OpponentName],
  seed: number,
  preferences: readonly [Preferences?, Preferences?] = [],
): Players {
  const rng = createRng(seed ^ 0x5bd1e995);
  return [
    createOpponent(names[0], nextUint32(rng), preferences[0]),
    createOpponent(names[1], nextUint32(rng), preferences[1]),
  ];
}

export function playOpponents(
  seed: number,
  names: readonly [OpponentName, OpponentName],
  rules: DeepReadonly<Rules> = DEFAULT_RULES,
): Match {
  return playMatch(createSim(seed, rules), createPlayers(names, seed), rules);
}

/** For testing combat between units on its own, without champions, Ascensions or unlocking. */
export const FREE_BUILDINGS: Rules = {
  ...DEFAULT_RULES,
  // Otherwise `buildOnly` would build before anything can be built.
  countdownTicks: 0,
  champion: { ...DEFAULT_RULES.champion, returnTicks: DEFAULT_RULES.matchTicks + 1 },
  ascensions: { ...DEFAULT_RULES.ascensions, times: [] },
  units: Object.fromEntries(
    UNIT_TYPES.map((type) => [
      type,
      { ...DEFAULT_RULES.units[type], specialCost: recipe({}), needs: null },
    ]),
  ) as Rules['units'],
};

/** How many units the same amount of elements brings in the same time, for a usual lodge of 100. */
export function unitsFor(type: UnitType, ticks: number): number {
  const { specialCost, spawnInterval, pack } = DEFAULT_RULES.units[type];
  const price =
    specialCost === null
      ? DEFAULT_RULES.lodgePrice
      : ELEMENTS.reduce((sum, element) => sum + specialCost[element], 0);
  const share = DEFAULT_RULES.lodgePrice / price;
  return Math.max(1, Math.round((share * ticks * pack) / spawnInterval));
}

/** Two groups walk into each other, all at once. Returns who is left, or `null` if nobody is. */
export function groupFight(
  groups: readonly [Group, Group],
  seed: number,
  rules: DeepReadonly<Rules> = FREE_BUILDINGS,
): PlayerId | null {
  const state = createSim(seed, rules);
  groups.forEach(({ type, count, level = 1, infusion = null }, side) => {
    const player = state.players[side === 0 ? 0 : 1];
    const { health } = unitStats({ type, level, infusion }, player, rules);
    player.units = Array.from({ length: count }, (_, id) => ({
      id,
      type,
      level,
      infusion,
      health,
      // Close behind each other, about as they march.
      progress: 30_000 - id * 1_200,
      ticksUntilAttack: 0,
      attacks: 0,
      ...createEffects(),
      copy: false,
      mountain: false,
      risen: false,
      landsIn: null,
      swoop: null,
      beast: null,
    }));
  });
  const [a, b] = state.players;
  while (a.units.length > 0 && b.units.length > 0 && state.result === null) step(state, [], rules);
  if (a.units.length > 0 === b.units.length > 0) return null;
  return a.units.length > 0 ? 0 : 1;
}

export interface Group {
  type: UnitType;
  count: number;
  level?: number;
  infusion?: ElementType | null;
}

/** One building of the same type per tick, and nothing else. */
export function buildOnly(unit: UnitType, buildings: number): Opponent {
  return ({ tick }) => (tick < buildings ? { type: 'build', building: unit, slot: tick } : null);
}
