import {
  createSim,
  DEFAULT_RULES,
  type SimState,
  step,
  type Unit,
  type UnitType,
} from '../../src/sim';

export function makeUnit(type: UnitType, overrides: Partial<Unit> = {}): Unit {
  return {
    id: 0,
    type,
    health: DEFAULT_RULES.units[type].health,
    progress: 0,
    ticksUntilAttack: 0,
    ...overrides,
  };
}

/** A match with units already on the lane and no buildings. */
export function withUnits(a: Unit[], b: Unit[], seed = 1): SimState {
  const state = createSim(seed);
  state.players[0].units = a;
  state.players[1].units = b;
  return state;
}

/** Two units walk in from their bases and fight. Returns the winner, or null if both die. */
export function duel(a: UnitType, b: UnitType, seed: number): 0 | 1 | null {
  const state = withUnits([makeUnit(a)], [makeUnit(b)], seed);
  const [first, second] = state.players;
  while (first.units.length > 0 && second.units.length > 0) step(state, []);
  if (first.units.length === second.units.length) return null;
  return first.units.length > 0 ? 0 : 1;
}
