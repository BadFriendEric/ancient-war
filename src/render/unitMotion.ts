import type { PlayerView } from '../sim';
import { type Action, STRIKE } from './drawings/poses';

type Unit = PlayerView['own']['units'][number];

/** One whole attack, in ticks. Shorter than the time between any unit's attacks. */
const ATTACK_TICKS = 18;
/** A unit that has not attacked for this long is no longer in a fight. */
const FIGHT_TICKS = 40;
/** How long a unit slides after it was driven back. The rules move it at once. */
const SHOVE_TICKS = 10;

/** What a unit did on the last two ticks. */
export interface Motion {
  previous: number;
  current: number;
  ticksUntilAttack: number;
  /** Null until its first attack. */
  ticksSinceAttack: number | null;
  /** How far it was driven back, and how many ticks ago. Null once it has come to a stop. */
  shove: { distance: number; ticks: number } | null;
}

/** Call every tick with the result of the tick before. */
export function recordMotion(unit: Unit, before: Motion | undefined): Motion {
  const { progress, ticksUntilAttack } = unit;
  const since = before?.ticksSinceAttack ?? null;
  // The countdown only jumps up when the unit attacks.
  const attacked = before !== undefined && ticksUntilAttack > before.ticksUntilAttack;
  // Units only ever march forward, so something drove it back.
  const driven = before === undefined ? 0 : Math.max(0, before.current - progress);
  const old = before?.shove ?? null;
  const sliding = old !== null && old.ticks + 1 < SHOVE_TICKS ? old : null;
  return {
    previous: driven > 0 ? progress : (before?.current ?? progress),
    current: progress,
    ticksUntilAttack,
    ticksSinceAttack: attacked ? 0 : since === null ? null : since + 1,
    shove:
      driven > 0
        ? { distance: driven, ticks: 0 }
        : sliding && { ...sliding, ticks: sliding.ticks + 1 },
  };
}

/**
 * How a unit that was driven back slides: how much further forward it still is, in lane units, and
 * how far it leans back, from 0 to 1.
 */
export function slideOf({ shove }: Motion, alpha: number): { ahead: number; lean: number } {
  if (shove === null) return { ahead: 0, lean: 0 };
  const left = 1 - Math.min(1, (shove.ticks + alpha) / SHOVE_TICKS);
  // Fast at first, then it finds its feet.
  return { ahead: shove.distance * left * left, lean: Math.sin(left * Math.PI) };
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
  const { previous, current, ticksUntilAttack, ticksSinceAttack, shove } = motion;
  if (shove !== null) return null;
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
