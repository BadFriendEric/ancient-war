import {
  EVOLVING_PLANS,
  OPPONENT_NAMES,
  type OpponentName,
  type Preferences,
} from '../src/ai/opponents';
import {
  ASCENSIONS,
  createGatherer,
  createSim,
  DEFAULT_RULES,
  ELEMENTS,
  type PlayerId,
  POWER_KINDS,
  TICK_RATE,
  UNIT_TYPES,
  type UnitType,
} from '../src/sim';
import {
  buildOnly,
  createPlayers,
  FREE_BUILDINGS,
  type Match,
  playMatch,
  playOpponents,
} from './scenarios';

const percent = (part: number, whole: number): string =>
  whole === 0 ? '-' : `${((100 * part) / whole).toFixed(1)}%`;

const seconds = (ticks: number): string => `${Math.round(ticks / TICK_RATE)}s`;

const count = <T>(items: readonly T[], test: (item: T) => boolean): number =>
  items.filter(test).length;

const median = (values: readonly number[]): number =>
  [...values].sort((a, b) => a - b)[Math.floor((values.length - 1) / 2)] ?? 0;

/** Alternates sides so that neither side is favoured. */
const sideFor = (seed: number): PlayerId => (seed % 2 === 0 ? 0 : 1);

const winRate = (wins: number, draws: number, matches: number): string =>
  percent(wins + draws / 2, matches);

function table(names: readonly string[], cell: (row: number, column: number) => string): string[] {
  return [
    ' '.repeat(11) + names.map((name) => name.padStart(11)).join(''),
    ...names.map(
      (name, row) =>
        name.padEnd(11) + names.map((_, column) => cell(row, column).padStart(11)).join(''),
    ),
  ];
}

/** Two free buildings each, and no economy. */
function counters(matches: number): string[] {
  return [
    `COUNTERS: win rate of the row unit, buildings free (${matches} matches per pair)`,
    ...table(UNIT_TYPES, (row, column) => {
      const [a, b] = [UNIT_TYPES[row], UNIT_TYPES[column]];
      if (a === undefined || b === undefined || a === b) return '-';
      let wins = 0;
      for (let seed = 0; seed < matches; seed++) {
        const side = sideFor(seed);
        const [left, right] = side === 0 ? [a, b] : [b, a];
        const { state } = playMatch(
          createSim(seed, FREE_BUILDINGS),
          [buildOnly(left, 2), buildOnly(right, 2)],
          FREE_BUILDINGS,
        );
        if (state.result?.winner === side) wins += 1;
      }
      return percent(wins, matches);
    }),
  ];
}

/** Adapter against adapter, differing only in their preferences. */
function comparePreferences<T extends string>(
  options: readonly T[],
  prefer: (option: T) => Preferences,
  matches: number,
): string[] {
  const played = new Map<string, { wins: number; draws: number }>();
  const play = (a: T, b: T) => {
    let wins = 0;
    let draws = 0;
    for (let seed = 0; seed < matches; seed++) {
      for (const side of [0, 1] as const) {
        const [left, right] = side === 0 ? [a, b] : [b, a];
        const preferences = [prefer(left), prefer(right)] as const;
        const players = createPlayers(['adapter', 'adapter'], seed, preferences);
        const { result } = playMatch(createSim(seed), players).state;
        if (result?.winner === side) wins += 1;
        if (result?.winner === null) draws += 1;
      }
    }
    // The other player's result needs no second round of matches.
    played.set(`${b} ${a}`, { wins: 2 * matches - wins - draws, draws });
    return { wins, draws };
  };
  return table(options, (row, column) => {
    const [a, b] = [options[row], options[column]];
    if (a === undefined || b === undefined || a === b) return '-';
    const { wins, draws } = played.get(`${a} ${b}`) ?? play(a, b);
    return winRate(wins, draws, 2 * matches);
  });
}

function powerPlans(matches: number): string[] {
  return [
    `POWERS: adapter against adapter, win rate of always choosing the row's kind (${2 * matches} matches per pair)`,
    ...comparePreferences(POWER_KINDS, (power) => ({ power }), matches),
  ];
}

/** Both players choose at random, so this shows how strong each power is on its own. */
function ascensions(played: readonly Played[]): string[] {
  const rows = ASCENSIONS.flatMap((offered, ascension) => {
    const reached = played.flatMap(({ match }) => {
      const picks = match.picks[ascension];
      return picks === undefined ? [] : [{ picks, result: match.state.result }];
    });
    const chosenDifferently = reached.filter(({ picks: [a, b] }) => a !== b);
    const cells = POWER_KINDS.map((kind) => {
      let chosen = 0;
      let wins = 0;
      let draws = 0;
      for (const { picks, result } of chosenDifferently) {
        const player = picks.indexOf(offered[kind]);
        if (player === -1) continue;
        chosen += 1;
        if (result?.winner === player) wins += 1;
        if (result?.winner === null) draws += 1;
      }
      return `${offered[kind]} ${winRate(wins, draws, chosen)}`.padEnd(21);
    });
    const share = percent(reached.length, played.length);
    return [`${ascension + 1}. ${cells.join('')} reached by ${share} of matches`];
  });
  return [
    'ASCENSIONS: how often each power is on the winning side, all strategies, choosing at random',
    'Only matches where the players chose differently. Draws count as half',
    ...rows,
  ];
}

function evolvingPlans(matches: number): string[] {
  return [
    `EVOLVING: adapter against adapter, win rate of the row's favourite kind of upgrade (${2 * matches} matches per pair)`,
    '"none" never evolves a gatherer, and "storm" trains one for the Stormcaller.',
    ...comparePreferences(EVOLVING_PLANS, (evolving) => ({ evolving }), matches),
  ];
}

/** Whether helping in buildings is worth the lost income. */
function fortifying(matches: number): string[] {
  return [
    `FORTIFYING: adapter against adapter, once every slot is full (${2 * matches} matches)`,
    ...comparePreferences(['help', 'gather'], (does) => ({ fortifies: does === 'help' }), matches),
  ];
}

/** When to buy levels: never, from the second lodge on, or as opponents usually do. */
const LODGES_FIRST = { never: Infinity, early: 1, usual: undefined } as const;

function levelPlans(matches: number): string[] {
  return [
    `LEVELS: adapter against adapter, win rate of when the row buys levels (${2 * matches} matches per pair)`,
    '"never" only buys new lodges, and "early" also buys levels from the second lodge on',
    ...comparePreferences(
      ['never', 'early', 'usual'],
      (when) => ({ lodgesFirst: LODGES_FIRST[when] }),
      matches,
    ),
  ];
}

/** Which recipes work best together, and whether every element is worth gathering. */
function recipes(matches: number, played: readonly Played[]): string[] {
  // Those that everyone can build from the start.
  const units = UNIT_TYPES.filter((type) => DEFAULT_RULES.units[type].needs === null);
  const pairs = new Map<string, UnitType[]>(
    units
      .flatMap((a, i) =>
        units.slice(i + 1).map((b) => [`${a.slice(0, 4)}+${b.slice(0, 4)}`, [a, b]] as const),
      )
      .map(([name, units]) => [name, [...units]]),
  );
  const byAdapter = played.flatMap(({ names, match }) =>
    match.commands.flatMap(({ player, command }) =>
      names[player] === 'adapter' && command.type === 'build' ? [command.building] : [],
    ),
  );
  const gathered = ELEMENTS.map((element) =>
    played.reduce((sum, { match }) => sum + match.gathered[element], 0),
  );
  const total = gathered.reduce((sum, amount) => sum + amount, 0);
  return [
    `RECIPES: adapter limited to two unit types, win rate of the row (${2 * matches} matches per pair)`,
    ...comparePreferences([...pairs.keys()], (name) => ({ units: pairs.get(name) }), matches),
    `Unit buildings of the adapter: ${UNIT_TYPES.map(
      (type) =>
        `${type} ${percent(
          count(byAdapter, (built) => built === type),
          byAdapter.length,
        )}`,
    ).join(', ')}`,
    `Gathered by all strategies: ${ELEMENTS.map(
      (element, i) => `${element} ${percent(gathered[i] ?? 0, total)}`,
    ).join(', ')}`,
  ];
}

interface Played {
  names: readonly [OpponentName, OpponentName];
  match: Match;
}

function playAllPairs(matches: number): Played[] {
  const pairs = OPPONENT_NAMES.flatMap((a) => OPPONENT_NAMES.map((b) => [a, b] as const));
  return pairs.flatMap((names, pair) =>
    // Never the same seed twice, because it also decides which powers are chosen.
    Array.from({ length: matches }, (_, i) => ({
      names,
      match: playOpponents(pair * matches + i, names),
    })),
  );
}

function strategies(played: readonly Played[], matches: number): string[] {
  return [
    `STRATEGIES: win rate of the row, draws count as half (${2 * matches} matches per pair)`,
    ...table(OPPONENT_NAMES, (row, column) => {
      if (row === column) return '-';
      let wins = 0;
      let draws = 0;
      for (const { names, match } of played) {
        const rowSide = names[0] === OPPONENT_NAMES[row] ? 0 : 1;
        if (names[rowSide] !== OPPONENT_NAMES[row]) continue;
        if (names[rowSide === 0 ? 1 : 0] !== OPPONENT_NAMES[column]) continue;
        const winner = match.state.result?.winner ?? null;
        if (winner === rowSide) wins += 1;
        if (winner === null) draws += 1;
      }
      return winRate(wins, draws, 2 * matches);
    }),
  ];
}

function endings(played: readonly Played[]): string[] {
  const results = played.map(({ match }) => match);
  const decided = results.filter(({ state }) => state.result?.winner !== null);
  const lengths = results.map(({ state }) => state.clock);
  const untouched = ({ state }: Match): boolean =>
    state.players.some((player) => player.baseHealth === DEFAULT_RULES.baseHealth);
  const comeback = ({ state, hitFirst }: Match): boolean =>
    hitFirst !== null && state.result?.winner === hitFirst;
  const full = results.flatMap(({ slotsFullAt }) => slotsFullAt.filter((tick) => tick !== null));
  const unspent = results.flatMap(({ state }) =>
    state.players.map(({ resources }) =>
      ELEMENTS.reduce((sum, element) => sum + resources[element], 0),
    ),
  );
  const evolved = results.flatMap(({ evolvedAt }) => evolvedAt);
  const levels = results.flatMap(({ state }) =>
    state.players.flatMap(({ buildings }) => buildings.flatMap((lodge) => lodge?.level ?? [])),
  );
  const levelRows = [1, 2, 3].map((level) => {
    const share = percent(
      count(levels, (one) => one === level),
      levels.length,
    );
    const times = results.flatMap(({ levelsAt }) =>
      levelsAt.flatMap((first) => first[level - 2] ?? []),
    );
    const reached = `reached by ${percent(times.length, 2 * results.length)} of players, median ${seconds(median(times))}`;
    return `Level ${level}                  ${share} of lodges at the end${level === 1 ? '' : `, ${reached}`}`;
  });
  const mostUnits = results.map((match) => match.mostUnits);
  const deaths = results.reduce((sum, { championDeaths }) => sum + championDeaths, 0);
  const first = results.flatMap(({ firstBuildingAt }) =>
    firstBuildingAt.filter((tick) => tick !== null),
  );
  const total = results.length;

  return [
    `ALL STRATEGY MATCHES (${total} matches)`,
    `Ended by base loss       ${percent(
      count(results, ({ state }) => state.result?.reason === 'base'),
      total,
    )}`,
    `Draws                    ${percent(total - decided.length, total)}`,
    `Median length            ${seconds(median(lengths))}`,
    `Winner's base untouched  ${percent(count(decided, untouched), decided.length)} of decided matches`,
    `Comebacks                ${percent(count(decided, comeback), decided.length)} won by the player whose base was hit first`,
    `Left side wins           ${percent(
      count(decided, ({ state }) => state.result?.winner === 0),
      decided.length,
    )} of decided matches (should be near 50%)`,
    `First building           median ${seconds(median(first))}`,
    `All slots full           ${percent(full.length, 2 * total)} of players, median ${seconds(median(full))}`,
    ...levelRows,
    `Most units on the road   median ${median(mostUnits)}, at most ${Math.max(...mostUnits)}`,
    `Unspent at the end       median ${median(unspent)} elements`,
    `Evolved gatherers        median ${median(evolved.map((times) => times.length))} per player, the first at ${seconds(
      median(evolved.flatMap(([first]) => (first === undefined ? [] : [first]))),
    )}`,
    `Champion deaths          ${(deaths / total).toFixed(1)} per match, both sides together`,
  ];
}

function earlyLeads(matches: number): string[] {
  const advantages = {
    'No advantage': { gatherers: 0, delay: 0 },
    '1 gatherer': { gatherers: 1, delay: 0 },
    '2 gatherers': { gatherers: 2, delay: 0 },
    '10s head start': { gatherers: 0, delay: 10 * TICK_RATE },
  };
  const rows = Object.entries(advantages).map(([label, { gatherers, delay }]) => {
    let wins = 0;
    let draws = 0;
    for (let seed = 0; seed < matches; seed++) {
      const side = sideFor(seed);
      const state = createSim(seed);
      // Spread out, so that no recipe is favoured.
      ELEMENTS.slice(0, gatherers).forEach((_, i) => {
        const element = ELEMENTS[(seed + 2 * i) % ELEMENTS.length];
        const { gatherers } = state.players[side];
        if (element) gatherers.push(createGatherer(gatherers.length, element));
      });
      const [left, right] = createPlayers(['adapter', 'adapter'], seed);
      const late = (player: typeof left): typeof left => {
        return (view, rules) => (view.clock < delay ? null : player(view, rules));
      };
      playMatch(state, side === 0 ? [left, late(right)] : [late(left), right]);
      if (state.result?.winner === side) wins += 1;
      if (state.result?.winner === null) draws += 1;
    }
    return label.padEnd(16) + winRate(wins, draws, matches).padStart(8);
  });
  return [
    `EARLY LEAD: adapter against adapter (${matches} matches per row)`,
    'Win rate of the side with the advantage, draws count as half',
    ...rows,
  ];
}

export function createReport(matches: number): string {
  const perPair = Math.ceil(matches / 5);
  const played = playAllPairs(perPair);
  return [
    counters(Math.ceil(matches / 10)),
    powerPlans(perPair),
    ascensions(played),
    evolvingPlans(perPair),
    fortifying(perPair),
    levelPlans(perPair),
    recipes(perPair, played),
    strategies(played, perPair),
    endings(played),
    earlyLeads(matches),
  ]
    .map((section) => section.join('\n'))
    .join('\n\n');
}
