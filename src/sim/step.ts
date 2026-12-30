import type { ScheduledCommand } from './commands';
import { LANE_LENGTH } from './constants';
import { nextInt } from './rng';
import type { SimState } from './state';

/** Advances the state by exactly one tick, in place. Commands apply in array order. */
export function step(state: SimState, commands: readonly ScheduledCommand[]): void {
  for (const scheduled of commands) {
    if (scheduled.tick !== state.tick) {
      throw new Error(`Command for tick ${scheduled.tick} applied at tick ${state.tick}`);
    }
    applyCommand(state, scheduled);
  }
  moveMarker(state);
  state.tick += 1;
}

function applyCommand(state: SimState, { player, command }: ScheduledCommand): void {
  // Turn this into a switch on command.type once there is more than one command.
  command.type satisfies 'ping';
  state.pings[player] += 1;
}

function moveMarker(state: SimState): void {
  const { marker, rng } = state;
  marker.position += marker.direction * (4 + nextInt(rng, 5));
  if (marker.position >= LANE_LENGTH) {
    marker.position = LANE_LENGTH;
    marker.direction = -1;
  } else if (marker.position <= 0) {
    marker.position = 0;
    marker.direction = 1;
  }
}
