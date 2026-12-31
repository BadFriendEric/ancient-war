import { resolveAbilities } from './abilities';
import { advanceChoice, startChoice } from './choice';
import { combatStats, fight, march } from './combat';
import type { ScheduledCommand } from './commands';
import { DEFAULT_RULES, type Rules } from './data/rules';
import { applyCommand, collectIncome } from './economy';
import type { DeepReadonly, MatchResult, PlayerState, SimState } from './state';

/**
 * Advances the state by exactly one tick, in place. Commands apply in array order.
 * Commands that are not possible, such as unaffordable ones, are ignored.
 * While players choose an ability, only their choices apply and nothing else moves.
 * Does nothing once the match has a result.
 */
export function step(
  state: SimState,
  commands: readonly ScheduledCommand[],
  rules: DeepReadonly<Rules> = DEFAULT_RULES,
): void {
  if (state.result !== null) return;

  for (const scheduled of commands) {
    if (scheduled.tick !== state.tick) {
      throw new Error(`Command for tick ${scheduled.tick} applied at tick ${state.tick}`);
    }
    applyCommand(state, scheduled.player, scheduled.command, rules);
  }
  state.tick += 1;
  if (state.choice !== null) {
    advanceChoice(state, rules);
    return;
  }

  if ((state.clock + 1) % rules.harvestInterval === 0) state.players.forEach(collectIncome);
  for (const player of state.players) {
    spawnUnits(player, rules);
    returnChampion(player, rules);
  }
  resolveAbilities(state, rules);
  fight(state.players, rules);
  march(state.players, rules);
  state.players.forEach(coolDownAbilities);
  state.clock += 1;
  state.result = findResult(state, rules);
  if (state.result === null) startChoice(state, rules);
}

function spawnUnits(player: PlayerState, rules: DeepReadonly<Rules>): void {
  for (const building of player.buildings) {
    if (building === null) continue;
    // Checked before counting down, so the first unit takes one full interval.
    if (building.ticksUntilSpawn === 0) {
      const stats = rules.units[building.unit];
      player.units.push({
        id: player.nextUnitId,
        type: building.unit,
        health: stats.health,
        progress: 0,
        ticksUntilAttack: 0,
      });
      player.nextUnitId += 1;
      building.ticksUntilSpawn = stats.spawnInterval;
    }
    building.ticksUntilSpawn -= 1;
  }
}

function returnChampion(player: PlayerState, rules: DeepReadonly<Rules>): void {
  const { champion } = player;
  if (champion.ticksUntilReturn === null) return;
  if (champion.ticksUntilReturn > 0) {
    champion.ticksUntilReturn -= 1;
    return;
  }
  champion.ticksUntilReturn = null;
  player.units.push({
    id: player.nextUnitId,
    type: 'champion',
    health: combatStats('champion', champion.levels, rules).health,
    progress: 0,
    ticksUntilAttack: 0,
  });
  player.nextUnitId += 1;
}

function coolDownAbilities({ champion }: PlayerState): void {
  for (const ability of champion.abilities) {
    if (ability.ticksUntilReady > 0) ability.ticksUntilReady -= 1;
  }
}

function findResult({ clock, players }: SimState, rules: DeepReadonly<Rules>): MatchResult | null {
  const [a, b] = players;
  const baseFell = a.baseHealth <= 0 || b.baseHealth <= 0;
  if (!baseFell && clock < rules.matchTicks) return null;

  const winner = a.baseHealth === b.baseHealth ? null : a.baseHealth > b.baseHealth ? 0 : 1;
  return { winner, reason: baseFell ? 'base' : 'time' };
}
