import type { PlayerView } from '../sim';
import { type Action, STRIKE } from './drawings/poses';

type Unit = PlayerView['own']['units'][number];

/** One whole attack, in ticks. Shorter than the time between any unit's attacks. */
const ATTACK_TICKS = 18;
/** A unit that has not attacked for this long is no longer in a fight. */
const FIGHT_TICKS = 40;

/** What a unit did on the last two ticks. */
export interface Motion {
  previous: number;
  current: number;
  ticksUntilAttack: number;
  /** Null until its first attack. */
  ticksSinceAttack: number | null;
}

/** Call every tick with the result of the tick before. */
export function recordMotion(unit: Unit, before: Motion | undefined): Motion {
  const { progress, ticksUntilAttack } = unit;
  const since = before?.ticksSinceAttack ?? null;
  // The countdown only jumps up when the unit attacks.
  const attacked = before !== undefined && ticksUntilAttack > before.ticksUntilAttack;
  return {
    previous: before?.current ?? progress,
    current: progress,
    ticksUntilAttack,
    ticksSinceAttack: attacked ? 0 : since === null ? null : since + 1,
  };
}

/**
 * Which movement to show, and how far through it. The rules deal the damage the moment a unit
 * attacks, so the blow is timed to land then, and the unit draws back before it.
 */
export function movementOf(
  motion: Motion,
  alpha: number,
  /** How far one repeat of the walk goes, in lane units. */
  stride: number,
): { action: Exclude<Action, 'idle'>; phase: number } | null {
  const { previous, current, ticksUntilAttack, ticksSinceAttack } = motion;
  if (current !== previous) {
    const progress = previous + (current - previous) * alpha;
    return { action: 'walk', phase: (progress / stride) % 1 };
  }
  if (ticksSinceAttack === null) return null;
  const after = STRIKE + (ticksSinceAttack + alpha) / ATTACK_TICKS;
  if (after < 1) return { action: 'attack', phase: after };
  const before = STRIKE - Math.max(0, ticksUntilAttack - alpha) / ATTACK_TICKS;
  if (before > 0 && ticksSinceAttack < FIGHT_TICKS) return { action: 'attack', phase: before };
  return null;
}
