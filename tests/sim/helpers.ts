import {
  BEATS,
  type Building,
  eachElement,
  type HutType,
  type CombatantType,
  combatStats,
  createEffects,
  createGatherer,
  createSim as createWithCountdown,
  DEFAULT_RULES,
  type DeepReadonly,
  ELEMENTS,
  type Elements,
  type Gatherer,
  type SimState,
  step,
  type Unit,
  type Rules,
  UNIT_TYPES,
  type UnitType,
  withStats,
} from '../../src/sim';

/** A match whose countdown is already over. */
export function createSim(seed: number, rules: DeepReadonly<Rules> = DEFAULT_RULES): SimState {
  return createWithCountdown(seed, withStats(rules, { countdownTicks: 0 }));
}

/** A champion that just arrived. */
const NEW = { growth: 0, powers: [] };

export function makeUnit(type: CombatantType, overrides: Partial<Unit> = {}): Unit {
  const { level = 1, infusion = null, beast = null } = overrides;
  return {
    id: 0,
    type,
    level,
    infusion,
    health: combatStats({ type, level, infusion, beast }, NEW, DEFAULT_RULES).health,
    progress: 0,
    ticksUntilAttack: 0,
    attacks: 0,
    copy: false,
    mountain: false,
    risen: false,
    landsIn: null,
    swoop: null,
    beast: null,
    ...createEffects(),
    ...overrides,
  };
}

export function hut(type: HutType, ticksUntilDone = 0): Building {
  const paid = eachElement(() => 0);
  const rest = {
    stage: 0,
    unleashed: false,
    awakeTicks: 0,
    struck: [],
    rained: [],
    done: 0,
    healed: 0,
  };
  return { type, infusion: null, paid, ticksUntilDone, ...rest };
}

/** One gatherer for each of these numbers, already at work. */
export function createGatherers(counts: DeepReadonly<Elements>): Gatherer[] {
  const sites = ELEMENTS.flatMap((element) =>
    Array.from({ length: counts[element] }, () => element),
  );
  return sites.map((at, id) => createGatherer(id, at));
}

/** A match in which both players already sent their first gatherer to Fire. */
export function createStarted(seed: number): SimState {
  const state = createSim(seed);
  for (const player of state.players) player.gatherers = [createGatherer(0, 'fire')];
  return state;
}

/** What came in of each element by itself after this many ticks. */
export function freeIncome(ticks: number): number {
  const { gatherInterval, freeIncomePercent } = DEFAULT_RULES;
  return Math.floor((Math.floor(ticks / gatherInterval) * freeIncomePercent) / 100);
}

/** The unit available from the start whose element this one beats. */
export function beatenBy(type: UnitType): UnitType {
  const { units } = DEFAULT_RULES;
  const beaten = UNIT_TYPES.find(
    (other) => units[other].needs === null && units[other].element === BEATS[units[type].element],
  );
  if (beaten === undefined) throw new Error('No such unit');
  return beaten;
}

/** Steps once. During an Ascension, both players choose a Command, which does nothing by itself. */
export function stepWithoutGifts(state: SimState): void {
  const { tick, choice } = state;
  const commands = ([0, 1] as const).map((player) => ({
    tick,
    player,
    command: { type: 'choosePower', kind: 'order' } as const,
  }));
  step(state, choice === null ? [] : commands);
}

/** A match with units already on the lane and no buildings. */
export function withUnits(a: Unit[], b: Unit[], seed = 1): SimState {
  const state = createSim(seed);
  state.players[0].units = a;
  state.players[1].units = b;
  for (const { units, champion } of state.players) {
    if (units.some((unit) => unit.type === 'champion')) champion.ticksUntilReturn = null;
  }
  return state;
}

/** Two units walk in from their bases and fight. Returns the winner, or null if both die. */
export function duel(a: UnitType, b: UnitType, seed: number): 0 | 1 | null {
  const state = withUnits([makeUnit(a)], [makeUnit(b)], seed);
  const [first, second] = state.players;
  // Keep champions out of it.
  for (const { champion } of state.players) champion.ticksUntilReturn = Infinity;
  while (first.units.length > 0 && second.units.length > 0) stepWithoutGifts(state);
  if (first.units.length === second.units.length) return null;
  return first.units.length > 0 ? 0 : 1;
}

export function mirrored({
  tick,
  clock,
  countdown,
  choice,
  draw,
  players: [a, b],
  tuning,
  result,
}: SimState): SimState {
  const winner = result?.winner;
  return {
    tick,
    clock,
    countdown,
    choice: choice && {
      ...choice,
      picks: [choice.picks[1], choice.picks[0]],
      offered: [choice.offered[1], choice.offered[0]],
    },
    draw,
    players: [b, a],
    tuning,
    result: result && { ...result, winner: winner === 0 ? 1 : winner === 1 ? 0 : null },
  };
}
