import type { PlayerId } from './commands';
import type { ChampionLevels } from './data/champion';
import type { DeepReadonly, Economy, MatchResult, SimState, Unit } from './state';

/**
 * Everything one player is allowed to know. The screen and the AI use this, never the full
 * state, so nobody sees the enemy's resources, harvesters or buildings.
 */
export type PlayerView = DeepReadonly<{
  player: PlayerId;
  tick: number;
  result: MatchResult | null;
  own: Economy & { baseHealth: number; units: Unit[] };
  enemy: {
    baseHealth: number;
    units: Unit[];
    /** Only known while the champion is on the lane. */
    championLevels: ChampionLevels | null;
  };
}>;

/** A live view: it changes with the state, so copy anything you need to keep. */
export function viewFor(state: DeepReadonly<SimState>, player: PlayerId): PlayerView {
  const own = state.players[player];
  const enemy = state.players[player === 0 ? 1 : 0];
  return {
    player,
    tick: state.tick,
    result: state.result,
    own: {
      resources: own.resources,
      harvesters: own.harvesters,
      harvestersBought: own.harvestersBought,
      buildings: own.buildings,
      champion: own.champion,
      baseHealth: own.baseHealth,
      units: own.units,
    },
    enemy: {
      baseHealth: enemy.baseHealth,
      units: enemy.units,
      championLevels: enemy.champion.ticksUntilReturn === null ? enemy.champion.levels : null,
    },
  };
}
