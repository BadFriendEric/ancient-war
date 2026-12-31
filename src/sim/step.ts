import { fight, march } from './combat';
import type { ScheduledCommand } from './commands';
import { DEFAULT_RULES, type Rules } from './data/rules';
import type { DeepReadonly, MatchResult, PlayerState, SimState } from './state';

/**
 * Advances the state by exactly one tick, in place. Commands apply in array order.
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
    applyCommand(state, scheduled, rules);
  }
  for (const player of state.players) spawnUnits(player, rules);
  fight(state.players, rules);
  march(state.players, rules);
  state.tick += 1;
  state.result = findResult(state, rules);
}

function applyCommand(
  state: SimState,
  { player, command }: ScheduledCommand,
  rules: DeepReadonly<Rules>,
): void {
  // Turn this into a switch on command.type once there is more than one command.
  command.type satisfies 'build';
  state.players[player].buildings.push({
    unit: command.unit,
    ticksUntilSpawn: rules.units[command.unit].spawnInterval,
  });
}

function spawnUnits(player: PlayerState, rules: DeepReadonly<Rules>): void {
  for (const building of player.buildings) {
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

function findResult({ tick, players }: SimState, rules: DeepReadonly<Rules>): MatchResult | null {
  const [a, b] = players;
  const baseFell = a.baseHealth <= 0 || b.baseHealth <= 0;
  if (!baseFell && tick < rules.matchTicks) return null;

  const winner = a.baseHealth === b.baseHealth ? null : a.baseHealth > b.baseHealth ? 0 : 1;
  return { winner, reason: baseFell ? 'base' : 'time' };
}
