import {
  EVOLVING_PLANS,
  OPPONENT_NAMES,
  type OpponentName,
  type Preferences,
} from '../src/ai/opponents';
import {
  BEATS,
  createGatherer,
  createSim,
  DEFAULT_RULES,
  ELEMENTS,
  type ElementType,
  FORMS,
  infusionsFor,
  isLodge,
  type PlayerId,
  POWER_KINDS,
  powerId,
  TICK_RATE,
  UNIT_TYPES,
  WILD_CARDS,
} from '../src/sim';
import {
  buildOnly,
  createPlayers,
  FREE_BUILDINGS,
  groupFight,
  type Match,
  playMatch,
  playOpponents,
  unitsFor,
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

/** For each unit, adapter against adapter, differing only in what they infuse its lodges with. */
function infusions(matches: number): string[] {
  const rows = UNIT_TYPES.flatMap((type) => {
    const options = infusionsFor(type, DEFAULT_RULES);
    if (options.length === 0) return [];
    const wins = new Map<ElementType, number>();
    comparePreferences(
      options,
      (infusion) => ({ infusions: { [type]: infusion } }),
      matches,
      (a, b, won) => {
        wins.set(a, (wins.get(a) ?? 0) + won);
        wins.set(b, (wins.get(b) ?? 0) + 2 * matches - won);
      },
    );
    const played = 2 * matches * (options.length - 1);
    const cells = ELEMENTS.map((element) => {
      const won = wins.get(element);
      return (won === undefined ? '-' : percent(won, played)).padStart(11);
    });
    return [type.padEnd(11) + cells.join('')];
  });
  return [
    `INFUSIONS: adapter against adapter, win rate of each infusion against the unit's other two (${4 * matches} matches each)`,
    ' '.repeat(11) + ELEMENTS.map((element) => element.padStart(11)).join(''),
    ...rows,
  ];
}

/** When gatherers are called, and whether it pays to call one before the first lodge. */
function calling(matches: number): string[] {
  const names = ['lodge first', 'grow first'] as const;
  const winners = comparePreferences(
    names,
    (name) => ({ growsFirst: name === 'grow first' }),
    matches,
  );
  const played = Array.from({ length: matches }, (_, seed) =>
    playOpponents(seed, ['adapter', 'adapter']),
  );
  const calledAt = played.flatMap((match) => match.calledAt);
  const heldUpBy = played.flatMap((match) => match.heldUpBy);
  const rows = Array.from({ length: DEFAULT_RULES.gatherers.most - 1 }, (_, i) => {
    const times = calledAt.flatMap((all) => all[i] ?? []);
    const waits = heldUpBy.flatMap((all) => all[i] ?? []);
    const often = percent(
      count(waits, (ticks) => ticks >= 5 * TICK_RATE),
      waits.length,
    );
    return `Gatherer ${i + 2}   called by ${percent(times.length, calledAt.length)}, median ${seconds(median(times))}. Held up by one element for 5s or more: ${often}, median ${seconds(median(waits))}`;
  });
  return [
    `CALLING: adapter against adapter, win rate of the row's opening (${2 * matches} matches per pair)`,
    ...winners,
    ...rows,
  ];
}

/** Every unit against those it beats: one against one, and as many as the same amount pays for. */
function wheelFights(matches: number): string[] {
  const TICKS = 3_000;
  const rows = UNIT_TYPES.flatMap((type) =>
    UNIT_TYPES.filter(
      (other) => BEATS[DEFAULT_RULES.units[type].element] === DEFAULT_RULES.units[other].element,
    ).map((other) => {
      const rate = (a: number, b: number) => {
        const left = Array.from({ length: matches }, (_, seed) =>
          groupFight(
            [
              { type, count: a },
              { type: other, count: b },
            ],
            seed,
          ),
        );
        return percent(
          count(left, (side) => side === 0),
          matches,
        );
      };
      const [a, b] = [unitsFor(type, TICKS), unitsFor(other, TICKS)];
      return (
        `${type} > ${other}`.padEnd(26) +
        rate(1, 1).padStart(8) +
        `${rate(a, b)}  (${a} against ${b})`.padStart(30)
      );
    }),
  );
  return [
    `WHEEL: how often each unit beats the one it should (${matches} fights each)`,
    `${' '.repeat(26)}   alone   groups of equal cost, all at once`,
    ...rows,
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
  /** Called once for each pair, with the wins of `a`. Draws count as half. */
  onPair?: (a: T, b: T, wins: number) => void,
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
    onPair?.(a, b, wins + draws / 2);
    return { wins, draws };
  };
  return table(options, (row, column) => {
    const [a, b] = [options[row], options[column]];
    if (a === undefined || b === undefined || a === b) return '-';
    const { wins, draws } = played.get(`${a} ${b}`) ?? play(a, b);
    return winRate(wins, draws, 2 * matches);
  });
}

/** Always choosing the same kind. "left over" never says where a Command lands. */
const CARD_PLANS = {
  devotion: { power: 'devotion' },
  command: { power: 'order' },
  'left over': { power: 'order', aims: false },
  'wild card': { power: 'wildCard' },
} satisfies Record<string, Preferences>;

function cardPlans(matches: number): string[] {
  const names = Object.keys(CARD_PLANS) as (keyof typeof CARD_PLANS)[];
  return [
    `CARD PLANS: adapter against adapter, win rate of always choosing the row's kind (${2 * matches} matches per pair)`,
    '"left over" chooses Commands, but lets all spots land by themselves. It should win a little less often than Devotions',
    ...comparePreferences(names, (name) => CARD_PLANS[name], matches),
  ];
}

/** Both players choose at random, so this shows how strong each card is on its own. */
function cards(played: readonly Played[]): string[] {
  const chosen = played.flatMap(({ match }) =>
    match.picks.flatMap((picks, ascension) => {
      // With the same kind, both have about the same.
      if (picks[0].kind === picks[1].kind) return [];
      const winner = match.state.result?.winner ?? null;
      return picks.map((power, player) => ({
        power,
        ascension,
        won: winner === null ? 0.5 : winner === player ? 1 : 0,
      }));
    }),
  );
  type Chosen = (typeof chosen)[number];
  const outside: string[] = [];
  const cell = (name: string, test: (one: Chosen) => boolean): string => {
    const all = chosen.filter(test);
    const won = all.reduce((sum, one) => sum + one.won, 0);
    const share = won / all.length;
    if (share < 0.4 || share > 0.6) outside.push(`${name} ${percent(won, all.length)}`);
    return `${percent(won, all.length)} (${all.length})`.padStart(16);
  };
  const row = (name: string, tests: ((one: Chosen) => boolean)[], labels: readonly string[]) =>
    name.padEnd(16) + tests.map((test, i) => cell(`${name} ${labels[i] ?? ''}`, test)).join('');
  const times = ['first', 'second', 'third'];
  const columns = [...times, 'all'];
  const at = [0, 1, 2].map((ascension) => (one: Chosen) => one.ascension === ascension);
  const heading = (names: readonly string[]) =>
    ' '.repeat(16) + names.map((name) => name.padStart(16)).join('');
  const tests = (test: (one: Chosen) => boolean) => [
    ...at.map((when) => (one: Chosen) => when(one) && test(one)),
    test,
  ];
  const byTime = [
    ...POWER_KINDS.map((kind) =>
      row(
        kind,
        tests(({ power }) => power.kind === kind),
        columns,
      ),
    ),
    ...FORMS.map((form) =>
      row(
        form,
        tests(({ power }) => powerId(power) === form),
        columns,
      ),
    ),
  ];
  const byElement = [...FORMS, 'order' as const].map((id) =>
    row(
      id === 'order' ? 'commands' : id,
      ELEMENTS.map(
        (element) =>
          ({ power }: Chosen) =>
            power.kind !== 'wildCard' &&
            power.element === element &&
            (id === 'order' ? power.kind === 'order' : powerId(power) === id),
      ),
      ELEMENTS,
    ),
  );
  return [
    'CARDS: how often each is on the winning side, all strategies, choosing at random',
    'Only when the players chose different kinds. Draws count as half. In brackets, how often it was chosen',
    heading(columns),
    ...byTime,
    '',
    heading(ELEMENTS),
    ...byElement,
    `Outside 40 to 60%: ${outside.join(', ') || 'none'}`,
    `Wild cards in order: ${WILD_CARDS.join(', ')}`,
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

/** Adapters that open with a certain element, and what that decides. */
function openings(matches: number): string[] {
  let decided = 0;
  let won = 0;
  const table = comparePreferences(
    ELEMENTS,
    (opening) => ({ opening }),
    matches,
    (a, b, wins) => {
      if (BEATS[a] !== b && BEATS[b] !== a) return;
      decided += 2 * matches;
      won += BEATS[a] === b ? wins : 2 * matches - wins;
    },
  );
  return [
    `OPENINGS: adapter against adapter, win rate of the row's first element (${2 * matches} matches per pair)`,
    ...table,
    `Opening with the element that beats the enemy's wins ${percent(won, decided)}. 50% would mean that it never matters.`,
  ];
}

/** Whether one element can do without the others. */
function singleElements(matches: number, played: readonly Played[]): string[] {
  const units = UNIT_TYPES.filter((type) => DEFAULT_RULES.units[type].needs === null);
  const options = ['mixed', ...units.map((type) => DEFAULT_RULES.units[type].element)] as const;
  const unitsOf = (option: string) =>
    option === 'mixed'
      ? undefined
      : units.filter((type) => DEFAULT_RULES.units[type].element === option);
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
    `SINGLE ELEMENTS: adapter that only builds one kind of lodge, win rate of the row (${2 * matches} matches per pair)`,
    '"mixed" may build all of them, and looks at what the enemy sends',
    ...comparePreferences(options, (option) => ({ units: unitsOf(option) }), matches),
    `Lodges the adapter builds: ${UNIT_TYPES.map(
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
    state.players.flatMap(({ buildings }) =>
      buildings.flatMap((one) => (one !== null && isLodge(one) ? one.level : [])),
    ),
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
    `Longer than 7 minutes    ${percent(
      count(lengths, (ticks) => ticks > 420 * TICK_RATE),
      total,
    )} (should be at least half)`,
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
      // Spread out, so that no element is favoured.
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

/** Independent of each other, so `run.mjs` can work on several at the same time. */
export const PARTS: Readonly<Record<string, (matches: number) => string[][]>> = {
  units: (matches) => [wheelFights(Math.ceil(matches / 5)), counters(Math.ceil(matches / 10))],
  infusions: (matches) => [infusions(Math.ceil(matches / 10))],
  calling: (matches) => [calling(Math.ceil(matches / 5))],
  openings: (matches) => [openings(Math.ceil(matches / 5))],
  played: (matches) => {
    const perPair = Math.ceil(matches / 5);
    const played = playAllPairs(perPair);
    return [
      singleElements(perPair, played),
      cards(played),
      strategies(played, perPair),
      endings(played),
    ];
  },
  powers: (matches) => [cardPlans(Math.ceil(matches / 5))],
  evolving: (matches) => [evolvingPlans(Math.ceil(matches / 5))],
  fortifying: (matches) => [fortifying(Math.ceil(matches / 5))],
  levels: (matches) => [levelPlans(Math.ceil(matches / 5))],
  leads: (matches) => [earlyLeads(matches)],
};

export function createPart(part: string, matches: number): string {
  return (PARTS[part]?.(matches) ?? []).map((section) => section.join('\n')).join('\n\n');
}
