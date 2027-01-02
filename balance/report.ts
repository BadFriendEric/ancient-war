import {
  PLAYSTYLES,
  OPPONENT_NAMES,
  type OpponentName,
  type Preferences,
} from '../src/ai/opponents';
import {
  BEATS,
  BUD_IDS,
  BUDS,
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
  CHAMPION_FORMS,
  SUMMON_TYPES,
  powerId,
  TICK_RATE,
  BASIC_TYPES,
  UNIT_TYPES,
  type UnitType,
  WILD_CARDS,
} from '../src/sim';
import {
  compareInfusions,
  latePlots,
  lateRate,
  type Surrounding,
  SURROUNDINGS,
} from './lateMatches';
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

/** Healers can't win a fight, and breakers avoid it. Comparing every special unit would take long. */
const COMMON = [...BASIC_TYPES, 'stormcaller'] as const;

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

/** An infusion is only the best choice from this win rate on. Below, it may be luck. */
const CLEARLY = 0.55;

/** A unit with each of its infusions against the other two, in different surroundings. */
function infusions(unit: UnitType, matches: number): string[] {
  const won = new Set<ElementType>();
  const rows = (Object.keys(SURROUNDINGS) as Surrounding[]).map((surrounding) => {
    const rates = compareInfusions(unit, surrounding, matches);
    const most = Math.max(...rates.map(({ rate }) => rate));
    const best = rates.filter(({ rate }) => rate === most).map(({ infusion }) => infusion);
    // If all do about equally well, none of them is the best choice.
    if (most >= CLEARLY) best.forEach((infusion) => won.add(infusion));
    const cells = ELEMENTS.map((element) => {
      const rate = rates.find(({ infusion }) => infusion === element)?.rate;
      return (rate === undefined ? '-' : percent(rate, 1)).padStart(11);
    });
    return `${surrounding.padEnd(11)}${cells.join('')}   best: ${best.join(', ')}`;
  });
  return [
    `INFUSIONS OF ${unit}: three lodges at level 2, win rate of each infusion against the other two (${matches} matches per pair)`,
    ' '.repeat(11) + ELEMENTS.map((element) => element.padStart(11)).join(''),
    ...rows,
    `Best somewhere: ${won.size} of ${rows.length} (should be at least 2)`,
  ];
}

/** Whether special lodges keep up late, and with which infusion. */
function latePlotRates(matches: number): string[] {
  return [
    `LATE PLOTS: six basic lodges at level 3 and the row's two, against eight basic lodges at level 3 (${matches} matches each)`,
    ...latePlots().map(
      ({ name, two }) => name.padEnd(24) + percent(lateRate(two, matches), 1).padStart(8),
    ),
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
  const rows = COMMON.flatMap((type) =>
    COMMON.filter(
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
    ...table(COMMON, (row, column) => {
      const [a, b] = [COMMON[row], COMMON[column]];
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

function playstyles(matches: number): string[] {
  return [
    `PLAYSTYLES: adapter against adapter, win rate of the row's bough of the Spirit Tree (${2 * matches} matches per pair)`,
    '"none" never plants a seed.',
    ...comparePreferences(PLAYSTYLES, (playstyle) => ({ playstyle }), matches),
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
  const units = BASIC_TYPES;
  const options = ['mixed', ...ELEMENTS] as const;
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

/** How often each bud opens and wins, and how alike two trees are in the end. */
function treeBuds(played: readonly Played[]): string[] {
  const matches = played.map(({ match }) => match);
  const grownBy = ({ state }: Match) => state.players.map(({ tree }) => tree.grown);
  const players = matches.flatMap((match) =>
    grownBy(match).map((grown, player) => ({
      grown,
      times: match.plantedAt[player] ?? [],
      other: grownBy(match)[1 - player] ?? [],
      won:
        match.state.result?.winner === null ? 0.5 : match.state.result?.winner === player ? 1 : 0,
    })),
  );
  const outside: string[] = [];
  const rows = [...BUD_IDS, 'stormcaller' as const].map((id) => {
    const open = players.filter(({ grown }) => grown.includes(id));
    // If both have it, both win as often as not.
    const alone = open.filter(({ other }) => !other.includes(id));
    const won = alone.reduce((sum, one) => sum + one.won, 0);
    const share = won / alone.length;
    if (share < 0.4 || share > 0.6) outside.push(`${id} ${percent(won, alone.length)}`);
    const at = median(open.flatMap(({ grown, times }) => times[grown.indexOf(id)] ?? []));
    return (
      id.padEnd(17) +
      percent(open.length, players.length).padStart(10) +
      seconds(at).padStart(10) +
      `${percent(won, alone.length)} (${alone.length})`.padStart(18)
    );
  });
  // Early ones are few, so shares say more than numbers.
  const alike = (pairs: readonly Match[]) => {
    const shares = pairs.flatMap((match) => {
      const [a = [], b = []] = grownBy(match);
      const fewer = Math.min(a.length, b.length);
      const isGreat = (id: string) =>
        BUD_IDS.some((one) => one === id && BUDS[one].size === 'great');
      const greats = [a, b].map((grown) => grown.filter(isGreat).length);
      const shared = a.filter((id) => b.includes(id)).length;
      return fewer === 0
        ? []
        : [
            {
              shared,
              share: shared / fewer,
              great: a.filter((id) => isGreat(id) && b.includes(id)).length,
              greats: Math.min(...greats),
            },
          ];
    });
    const mean = (values: readonly number[]) =>
      values.reduce((sum, value) => sum + value, 0) / Math.max(1, values.length);
    const shared = mean(shares.map((one) => one.shared)).toFixed(1);
    const share = (100 * mean(shares.map((one) => one.share))).toFixed(0);
    const great = mean(shares.map((one) => one.great)).toFixed(1);
    const greats = mean(shares.map((one) => one.greats)).toFixed(1);
    return (
      `${shared} buds, ${share}% of the smaller tree, and ` +
      `${great} of ${greats} great ones (${shares.length} matches)`
    );
  };
  // An opponent opens its own bough first.
  const styleOf = (grown: readonly string[]) => {
    const first = BUD_IDS.find((id) => id === grown.find((one) => one !== 'stormcaller'));
    return first === undefined ? null : BUDS[first].element;
  };
  const isSame = (match: Match) => {
    const [a = [], b = []] = grownBy(match);
    return styleOf(a) === styleOf(b);
  };
  const fruit = matches.flatMap(({ fruitUsed }) => fruitUsed);
  return [
    'TREE: how often each bud opens, when, and how often it wins if only one player has it',
    `${' '.repeat(17)}${'opened'.padStart(10)}${'median'.padStart(10)}${'wins'.padStart(18)}`,
    ...rows,
    `Outside 40 to 60%: ${outside.join(', ') || 'none'}`,
    `Shared at the end, same playstyle:       ${alike(matches.filter(isSame))}`,
    `Shared at the end, different playstyles: ${alike(matches.filter((match) => !isSame(match)))}`,
    `Fruit used: median ${median(fruit)} per player, at most ${Math.max(...fruit)}`,
  ];
}

/** How often each summon is called, and how often whoever calls it wins. */
function summoning(played: readonly Played[]): string[] {
  const players = played.flatMap(({ match }) =>
    ([0, 1] as const).map((player) => {
      const winner = match.state.result?.winner ?? null;
      return {
        called: match.summoned[player],
        other: match.summoned[player === 0 ? 1 : 0],
        won: winner === null ? 0.5 : winner === player ? 1 : 0,
      };
    }),
  );
  const total = players.reduce((sum, { called }) => sum + called.length, 0);
  const rows = SUMMON_TYPES.map((summon) => {
    const times = players.reduce(
      (sum, { called }) => sum + count(called, (one) => one === summon),
      0,
    );
    const alone = players.filter(
      ({ called, other }) => called.includes(summon) && !other.includes(summon),
    );
    const won = alone.reduce((sum, one) => sum + one.won, 0);
    return (
      summon.padEnd(17) +
      percent(times, total).padStart(10) +
      (times / players.length).toFixed(2).padStart(12) +
      `${percent(won, alone.length)} (${alone.length})`.padStart(18)
    );
  });
  return [
    'SUMMONS: how often each is called, per player, and how often it wins if only one player called it',
    `${' '.repeat(17)}${'share'.padStart(10)}${'per player'.padStart(12)}${'wins'.padStart(18)}`,
    ...rows,
  ];
}

/** The same opponent with and without its circle, or with only one of the creatures. */
function summonPlans(matches: number): string[] {
  const plans = ['none', 'all', ...SUMMON_TYPES] as const;
  return [
    `RITUAL CIRCLE: adapter against adapter, win rate of what the row calls (${2 * matches} matches per pair)`,
    ...comparePreferences(
      plans,
      (plan) => ({ summon: plan === 'none' ? null : plan === 'all' ? undefined : plan }),
      matches,
    ),
  ];
}

/** How often each form is bought, when, and how often its owner wins. */
function championForms(played: readonly Played[]): string[] {
  const players = played.flatMap(({ match }) =>
    ([0, 1] as const).map((player) => {
      const winner = match.state.result?.winner ?? null;
      return {
        ...match.formed[player],
        other: match.formed[player === 0 ? 1 : 0].form,
        won: winner === null ? 0.5 : winner === player ? 1 : 0,
      };
    }),
  );
  const median = (times: (number | null)[]) => {
    const sorted = times.filter((time) => time !== null).sort((a, b) => a - b);
    const middle = sorted[Math.floor(sorted.length / 2)];
    return middle === undefined ? '-' : `${Math.round(middle / TICK_RATE)} s`;
  };
  return [
    'CHAMPION FORMS: how many players get the relic and the form, when, and how often it wins against another one or none',
    `${' '.repeat(13)}${['relic', 'at', 'form', 'at', 'wins'].map((one) => one.padStart(12)).join('')}`,
    ...CHAMPION_FORMS.map((form) => {
      const all = players.filter((one) => one.form === form);
      const done = all.filter(({ transformedAt }) => transformedAt !== null);
      const alone = all.filter(({ other }) => other !== form);
      const won = alone.reduce((sum, one) => sum + one.won, 0);
      const cells = [
        percent(all.length, players.length),
        median(all.map(({ relicAt }) => relicAt)),
        percent(done.length, players.length),
        median(done.map(({ transformedAt }) => transformedAt)),
        percent(won, alone.length),
      ];
      return form.padEnd(13) + cells.map((cell) => cell.padStart(12)).join('');
    }),
  ];
}

/** The same opponent without a form, or with one of them. */
function formPlans(matches: number): string[] {
  const plans = ['none', ...CHAMPION_FORMS] as const;
  return [
    `FORMS AGAINST EACH OTHER: adapter against adapter, win rate of the row (${2 * matches} matches per pair)`,
    ...comparePreferences(plans, (plan) => ({ form: plan === 'none' ? null : plan }), matches),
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
  const planted = results.flatMap(({ plantedAt }) => plantedAt);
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
    `Open buds                median ${median(planted.map((times) => times.length))} per player, the first at ${seconds(
      median(planted.flatMap(([first]) => (first === undefined ? [] : [first]))),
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
  ...Object.fromEntries(
    UNIT_TYPES.filter((type) => infusionsFor(type, DEFAULT_RULES).length > 0).map((type) => [
      `infusions ${type}`,
      (matches: number) => [infusions(type, Math.ceil(matches / 10))],
    ]),
  ),
  late: (matches) => [latePlotRates(Math.ceil(matches / 10))],
  calling: (matches) => [calling(Math.ceil(matches / 5))],
  openings: (matches) => [openings(Math.ceil(matches / 5))],
  played: (matches) => {
    const perPair = Math.ceil(matches / 5);
    const played = playAllPairs(perPair);
    return [
      singleElements(perPair, played),
      cards(played),
      treeBuds(played),
      summoning(played),
      championForms(played),
      strategies(played, perPair),
      endings(played),
    ];
  },
  powers: (matches) => [cardPlans(Math.ceil(matches / 5))],
  playstyles: (matches) => [playstyles(Math.ceil(matches / 5))],
  circle: (matches) => [summonPlans(Math.ceil(matches / 5))],
  forms: (matches) => [formPlans(Math.ceil(matches / 2))],
  fortifying: (matches) => [fortifying(Math.ceil(matches / 5))],
  levels: (matches) => [levelPlans(Math.ceil(matches / 5))],
  leads: (matches) => [earlyLeads(matches)],
};

export function createPart(part: string, matches: number): string {
  return (PARTS[part]?.(matches) ?? []).map((section) => section.join('\n')).join('\n\n');
}
