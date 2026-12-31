import { createOpponent, type Opponent, type OpponentName } from '../src/ai/opponents';
import {
  createRng,
  createSim,
  DEFAULT_RULES,
  type DeepReadonly,
  nextUint32,
  type PlayerId,
  type Rules,
  type ScheduledCommand,
  type SimState,
  step,
  UNIT_TYPES,
  type UnitType,
  viewFor,
} from '../src/sim';

export interface Match {
  state: SimState;
  commands: ScheduledCommand[];
  /** The player whose base was damaged first, or `null` if neither was or both were. */
  hitFirst: PlayerId | null;
  /** When each player first had every building slot full. */
  slotsFullAt: [number | null, number | null];
}

export type Players = readonly [Opponent, Opponent];

export function playMatch(
  state: SimState,
  players: Players,
  rules: DeepReadonly<Rules> = DEFAULT_RULES,
): Match {
  const match: Match = { state, commands: [], hitFirst: null, slotsFullAt: [null, null] };
  let someoneHit = false;

  while (state.result === null) {
    const commands = ([0, 1] as const).flatMap((player) => {
      const command = players[player](viewFor(state, player));
      return command === null ? [] : [{ tick: state.tick, player, command }];
    });
    match.commands.push(...commands);
    step(state, commands, rules);

    if (!someoneHit) {
      const [a, b] = state.players.map((player) => player.baseHealth < rules.baseHealth);
      someoneHit = a === true || b === true;
      if (a !== b) match.hitFirst = a ? 0 : 1;
    }
    for (const player of [0, 1] as const) {
      if (!state.players[player].buildings.includes(null)) match.slotsFullAt[player] ??= state.tick;
    }
  }
  return match;
}

/** Opponents with their own seeds, so that both playing the same strategy still differ. */
export function createPlayers(
  names: readonly [OpponentName, OpponentName],
  seed: number,
  rules: DeepReadonly<Rules> = DEFAULT_RULES,
): Players {
  const rng = createRng(seed ^ 0x5bd1e995);
  return [
    createOpponent(names[0], nextUint32(rng), rules),
    createOpponent(names[1], nextUint32(rng), rules),
  ];
}

export function playOpponents(
  seed: number,
  names: readonly [OpponentName, OpponentName],
  rules: DeepReadonly<Rules> = DEFAULT_RULES,
): Match {
  return playMatch(createSim(seed, rules), createPlayers(names, seed, rules), rules);
}

/** For testing combat on its own. */
export const FREE_BUILDINGS: Rules = {
  ...DEFAULT_RULES,
  units: Object.fromEntries(
    UNIT_TYPES.map((type) => [
      type,
      { ...DEFAULT_RULES.units[type], buildingCost: { food: 0, iron: 0 } },
    ]),
  ) as Rules['units'],
};

/** One building of the same type per tick, and nothing else. */
export function buildOnly(unit: UnitType, buildings: number): Opponent {
  return ({ tick }) => (tick < buildings ? { type: 'build', unit } : null);
}
