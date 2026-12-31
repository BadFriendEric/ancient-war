import { randomBuildOrder } from '../src/demo/buildOrders';
import { createRng, DEFAULT_RULES, type SimState, TICK_RATE, UNIT_TYPES } from '../src/sim';
import { delay, type Orders, playMatch } from './scenarios';

const percent = (part: number, whole: number): string =>
  whole === 0 ? '-' : `${((100 * part) / whole).toFixed(1)}%`;

const seconds = (ticks: number): string => `${Math.round(ticks / TICK_RATE)}s`;

const swap = ([a, b]: Orders): Orders => [b, a];

const count = <T>(items: readonly T[], test: (item: T) => boolean): number =>
  items.filter(test).length;

function randomPairs(matches: number): Orders[] {
  const rng = createRng(2024);
  return Array.from({ length: matches }, () => [randomBuildOrder(rng), randomBuildOrder(rng)]);
}

/** Every unit type against every other, two buildings each, half the matches on each side. */
function counters(matches: number): string[] {
  const order = (unit: (typeof UNIT_TYPES)[number]) => [
    { tick: 0, unit },
    { tick: 0, unit },
  ];
  const rows = UNIT_TYPES.map((row) => {
    const cells = UNIT_TYPES.map((column) => {
      if (row === column) return '-'.padStart(11);
      let wins = 0;
      for (let seed = 0; seed < matches; seed++) {
        const side = seed % 2 === 0 ? 0 : 1;
        const orders: Orders = [order(row), order(column)];
        const { result } = playMatch(seed, side === 0 ? orders : swap(orders));
        if (result?.winner === side) wins += 1;
      }
      return percent(wins, matches).padStart(11);
    });
    return row.padEnd(11) + cells.join('');
  });
  return [
    `COUNTERS: win rate of the row unit (${matches} matches per pair)`,
    ' '.repeat(11) + UNIT_TYPES.map((unit) => unit.padStart(11)).join(''),
    ...rows,
  ];
}

function endings(pairs: readonly Orders[]): string[] {
  const states = pairs.flatMap((orders, seed) => [
    playMatch(seed, orders),
    playMatch(seed, swap(orders)),
  ]);
  const total = states.length;
  const onTime = states.filter((state) => state.result?.reason === 'time');
  const untouched = (state: SimState): boolean =>
    state.players.every((player) => player.baseHealth === DEFAULT_RULES.baseHealth);
  const decided = states.filter((state) => state.result?.winner !== null);
  const flawless = (state: SimState): boolean =>
    state.players.some((player) => player.baseHealth === DEFAULT_RULES.baseHealth);
  const lengths = states.map((state) => state.tick).sort((a, b) => a - b);
  const lengthAt = (fraction: number): string =>
    seconds(lengths[Math.floor(fraction * (total - 1))] ?? 0);

  return [
    `RANDOM BUILD ORDERS: four buildings each (${total} matches)`,
    `Ended by base loss     ${percent(total - onTime.length, total)}`,
    `Ran out of time        ${percent(onTime.length, total)}`,
    `  both bases untouched ${percent(count(onTime, untouched), onTime.length)} of those`,
    `Draws                  ${percent(
      count(states, (state) => state.result?.winner === null),
      total,
    )}`,
    `Winner's base untouched ${percent(count(decided, flawless), decided.length)} of decided matches`,
    `Length                 median ${lengthAt(0.5)}, middle half ${lengthAt(0.25)} to ${lengthAt(0.75)}`,
    `Left side wins         ${percent(
      count(states, (state) => state.result?.winner === 0),
      count(states, (state) => state.result?.winner !== null),
    )} of decided matches (should be near 50%)`,
  ];
}

function headStarts(pairs: readonly Orders[]): string[] {
  const rows = [0, 5, 10, 20].map((lead) => {
    let wins = 0;
    let draws = 0;
    let timeouts = 0;
    pairs.forEach(([order], seed) => {
      const side = seed % 2 === 0 ? 0 : 1;
      const orders: Orders = [order, delay(order, lead * TICK_RATE)];
      const { result } = playMatch(seed, side === 0 ? orders : swap(orders));
      if (result?.winner === side) wins += 1;
      if (result?.winner === null) draws += 1;
      if (result?.reason === 'time') timeouts += 1;
    });
    return (
      `${lead}s earlier`.padEnd(14) +
      percent(wins, pairs.length - draws).padStart(10) +
      percent(timeouts, pairs.length).padStart(14)
    );
  });
  return [
    `HEAD START: same builds, one side earlier (${pairs.length} matches per row)`,
    'Win rate is for the earlier side, ignoring draws',
    ' '.repeat(14) + 'Win rate'.padStart(10) + 'Out of time'.padStart(14),
    ...rows,
  ];
}

/** The better build is the one that wins when luck is turned off. */
function luck(pairs: readonly Orders[]): string[] {
  const winners = (damageVariancePercent: number) =>
    pairs.map(
      (orders, seed) =>
        playMatch(seed, orders, { ...DEFAULT_RULES, damageVariancePercent }).result?.winner ?? null,
    );
  const withoutLuck = winners(0);
  const decided = count(withoutLuck, (winner) => winner !== null);
  const rows = [10, 30].map((variance) => {
    const upsets = winners(variance).filter(
      (winner, i) => withoutLuck[i] !== null && winner !== withoutLuck[i],
    ).length;
    return `+/-${variance}% damage`.padEnd(14) + percent(upsets, decided).padStart(8);
  });
  return [
    `LUCK: how often the better build fails to win (${decided} matches per row)`,
    'The better build is the one that wins with luck turned off',
    ...rows,
  ];
}

export function createReport(matches: number): string {
  const pairs = randomPairs(matches);
  return [counters(Math.ceil(matches / 10)), endings(pairs), headStarts(pairs), luck(pairs)]
    .map((section) => section.join('\n'))
    .join('\n\n');
}
