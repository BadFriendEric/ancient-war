import { offeredAbilities } from './choice';
import type { PlayerId } from './commands';
import type { Ability } from './data/abilities';
import type { ChampionLevels } from './data/champion';
import type { Choice, DeepReadonly, Economy, MatchResult, SimState, Unit } from './state';

/**
 * Everything one player is allowed to know. The screen and the AI use this, never the full
 * state, so nobody sees the enemy's elements, Favor, gatherers, upgrades or buildings.
 */
export type PlayerView = DeepReadonly<{
  player: PlayerId;
  tick: number;
  /** Match time, which stops during a choice. */
  clock: number;
  choice:
    | (Omit<Choice, 'picks'> & {
        offered: Ability[];
        own: Ability | null;
        /** Only known from the reveal on. */
        enemy: Ability | null;
      })
    | null;
  result: MatchResult | null;
  own: Economy & { baseHealth: number; units: Unit[] };
  enemy: {
    baseHealth: number;
    units: Unit[];
    /** Only known while the champion is on the lane. */
    championLevels: ChampionLevels | null;
    /** `lastUsed` stays `null` for a war chest, because its use cannot be seen. */
    abilities: { type: Ability; lastUsed: number | null }[];
  };
}>;

/** A live view: it changes with the state, so copy anything you need to keep. */
export function viewFor(state: DeepReadonly<SimState>, player: PlayerId): PlayerView {
  const own = state.players[player];
  const opponent = player === 0 ? 1 : 0;
  const enemy = state.players[opponent];
  const { choice } = state;
  return {
    player,
    tick: state.tick,
    clock: state.clock,
    choice: choice && {
      phase: choice.phase,
      ticksLeft: choice.ticksLeft,
      offered: offeredAbilities(own.champion),
      own: choice.picks[player],
      enemy: choice.phase === 'reveal' ? choice.picks[opponent] : null,
    },
    result: state.result,
    own: {
      resources: own.resources,
      favor: own.favor,
      gatherers: own.gatherers,
      gatherersBought: own.gatherersBought,
      upgrades: own.upgrades,
      buildings: own.buildings,
      champion: own.champion,
      baseHealth: own.baseHealth,
      units: own.units,
    },
    enemy: {
      baseHealth: enemy.baseHealth,
      units: enemy.units,
      championLevels: enemy.champion.ticksUntilReturn === null ? enemy.champion.levels : null,
      abilities: enemy.champion.abilities.map(({ type, lastUsed }) => ({
        type,
        lastUsed: type === 'warChest' ? null : lastUsed,
      })),
    },
  };
}
