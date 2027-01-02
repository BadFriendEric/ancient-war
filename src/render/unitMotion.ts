import { type CombatantType, isSwooping, type PlayerView } from '../sim';
import { type Action, STRIKE } from './drawings/poses';

type Unit = PlayerView['own']['units'][number];

/** How long one whole attack takes, in ticks, if there is time for it. */
const ATTACK_TICKS: Record<CombatantType, number> = {
  melee: 22,
  // Twirls in the air before it throws.
  ranged: 28,
  armored: 38,
  // Coils up slowly.
  antiArmor: 44,
  stormcaller: 18,
  ashHound: 18,
  // Its drop grows slowly.
  spiritHealer: 36,
  hawkRider: 20,
  ramBearer: 40,
  champion: 18,
  beast: 18,
  // These three are slow enough to be seen coming.
  frostSpirit: 26,
  sandWorm: 28,
  groveGiant: 36,
  smallGolem: 24,
};
/** A blade leaves the hand this many ticks before its damage lands, so that both arrive together. */
export const FLIGHT_TICKS = 3;
/** How long a unit slides after it was driven back or carried forward. The rules move it at once. */
const SHOVE_TICKS = 10;
/** Nobody walks this far in one tick, in lane units, so a wave carried them. */
const CARRIED = 1_200;

/** What a unit did on the last two ticks. */
export interface Motion {
  previous: number;
  current: number;
  ticksUntilAttack: number;
  /** Null until its first attack. */
  ticksSinceAttack: number | null;
  /** From its last attack to the next one. Shorter than usual during a Gust. */
  interval: number;
  /**
   * How far it was driven back, or carried forward if that is negative, and how many ticks ago. Null
   * once it has come to a stop.
   */
  shove: { distance: number; ticks: number } | null;
}

/** Call every tick with the result of the tick before. */
export function recordMotion(unit: Unit, before: Motion | undefined): Motion {
  const { progress, ticksUntilAttack } = unit;
  const since = before?.ticksSinceAttack ?? null;
  // The countdown only jumps up when the unit attacks.
  const attacked = before !== undefined && ticksUntilAttack > before.ticksUntilAttack;
  // Units only ever march forward, so something drove it back.
  const moved = before === undefined ? 0 : before.current - progress;
  const isCarried = moved < -CARRIED && !isSwooping(unit);
  const driven = moved > 0 || isCarried ? moved : 0;
  const old = before?.shove ?? null;
  const sliding = old !== null && old.ticks + 1 < SHOVE_TICKS ? old : null;
  return {
    previous: driven !== 0 ? progress : (before?.current ?? progress),
    current: progress,
    ticksUntilAttack,
    ticksSinceAttack: attacked ? 0 : since === null ? null : since + 1,
    interval: attacked ? ticksUntilAttack : (before?.interval ?? ticksUntilAttack),
    shove:
      driven !== 0
        ? { distance: driven, ticks: 0 }
        : sliding && { ...sliding, ticks: sliding.ticks + 1 },
  };
}

/**
 * How a unit that was driven back slides: how much further forward it still is, in lane units, and
 * how far it leans back, from 0 to 1. Whoever is carried forward is still behind, and leans forward.
 */
export function slideOf({ shove }: Motion, alpha: number): { ahead: number; lean: number } {
  if (shove === null) return { ahead: 0, lean: 0 };
  const left = 1 - Math.min(1, (shove.ticks + alpha) / SHOVE_TICKS);
  // Fast at first, then it finds its feet.
  return {
    ahead: shove.distance * left * left,
    lean: Math.sign(shove.distance) * Math.sin(left * Math.PI),
  };
}

/** How long a unit takes for one attack. Never longer than the time until its next one. */
export function attackTicks(type: CombatantType, attackInterval: number): number {
  return Math.max(1, Math.min(ATTACK_TICKS[type], attackInterval));
}

/**
 * Which movement to show, and how far through it. The rules deal the damage the moment a unit
 * attacks, so the blow is timed to land then, and the unit draws back before it. Whoever throws
 * does so a little earlier.
 */
export function movementOf(
  motion: Motion,
  alpha: number,
  /** How far one repeat of the walk goes, in lane units. */
  stride: number,
  type: CombatantType,
  /** How many ticks before its damage it throws something. */
  flight = type === 'ranged' ? FLIGHT_TICKS : 0,
): { action: Exclude<Action, 'idle'>; phase: number } | null {
  const { previous, current, ticksUntilAttack, ticksSinceAttack, interval, shove } = motion;
  if (shove !== null) return null;
  if (current !== previous) {
    const progress = previous + (current - previous) * alpha;
    return { action: 'walk', phase: (progress / stride) % 1 };
  }
  if (ticksSinceAttack === null) return null;
  const length = attackTicks(type, interval);
  const lead = Math.min(flight, length / 4);
  const after = STRIKE + (ticksSinceAttack + alpha + lead) / length;
  if (after < 1) return { action: 'attack', phase: after };
  const before = STRIKE - (Math.max(0, ticksUntilAttack - alpha) - lead) / length;
  // Once its next attack is overdue, it has nobody left to fight.
  if (before > 0 && ticksSinceAttack < interval) return { action: 'attack', phase: before };
  return null;
}

/** How much taller a unit gets while it breathes in, and with every step. */
const BREATH = 0.018;
const STEP = 0.024;
/** How far it rocks from foot to foot, in degrees. */
const ROCK = 1.4;

/**
 * Moves a little on every frame, between the few pictures that each movement has. The feet stay
 * where they are. Attacks have enough pictures, and must hit their target.
 */
export function swayOf(action: Action, phase: number): { stretch: number; tilt: number } {
  const turn = phase * Math.PI * 2;
  if (action === 'idle') return { stretch: 1 + Math.sin(turn) * BREATH, tilt: 0 };
  // Lowest when a foot lands, twice in every walk.
  if (action === 'walk')
    return { stretch: 1 - Math.cos(turn * 2) * STEP, tilt: Math.sin(turn) * ROCK };
  return { stretch: 1, tilt: 0 };
}
