import { toLane } from './map';

/** How quickly the sign of a group follows. After three times this long, 95% of the way is done. */
const GLIDE_MS = 70;
/**
 * About how long units take to find a better place on the road, in seconds, and how fast they may
 * get, in pixels a second. Slow on purpose: nobody should seem to hurry only to be seen better.
 */
const DRIFT = { seconds: 1.5, back: 26, across: 16 };
/** A frame that took longer than this counts as several, in seconds. */
const LONGEST = 0.1;

/** Where a unit is drawn, and how fast that changes, each second. */
export interface Place {
  /** How far behind its real position, in lane units. Negative in front of it. */
  back: number;
  /** From the middle of the road, in pixels. */
  across: number;
  speed: { back: number; across: number };
}

/** Where each unit is drawn now, by ID. */
export type Places = Map<number, Place>;

/** The share of a remaining distance to cover in this time, whatever the frame rate. */
export const shareOf = (elapsed: number): number => 1 - Math.exp(-Math.max(0, elapsed) / GLIDE_MS);

/**
 * Lets a unit drift towards its place in this time, in milliseconds, and returns where it is now.
 * It sets off and arrives gently. Newcomers start in the middle of the road, where the gates are.
 */
export function driftTo(
  places: Places,
  id: number,
  to: Pick<Place, 'back' | 'across'>,
  elapsed: number,
): Place {
  let now = places.get(id) ?? { back: to.back, across: 0, speed: { back: 0, across: 0 } };
  const parts = Math.ceil(elapsed / 1000 / LONGEST);
  for (let i = 0; i < parts; i++) {
    const seconds = elapsed / 1000 / parts;
    const back = ease(now.back, to.back, now.speed.back, toLane(DRIFT.back), seconds);
    const across = ease(now.across, to.across, now.speed.across, DRIFT.across, seconds);
    now = {
      back: back.at,
      across: across.at,
      speed: { back: back.speed, across: across.speed },
    };
  }
  places.set(id, now);
  return now;
}

/** A spring that never swings past its end, with a top speed. */
function ease(from: number, to: number, speed: number, top: number, seconds: number) {
  const pull = 2 / DRIFT.seconds;
  const left = Math.min(top * DRIFT.seconds, Math.max(-top * DRIFT.seconds, from - to));
  const end = from - left;
  const push = (speed + pull * left) * seconds;
  const fades = Math.exp(-pull * seconds);
  return { at: end + (left + push) * fades, speed: (speed - pull * push) * fades };
}

/** A sign above a group, in pixels. */
export interface Floating {
  kind: string;
  x: number;
  y: number;
}

/**
 * Lets the sign of a group glide as well. Groups have no identity, so it goes on from the closest
 * sign of the same kind in the last frame, if that was within `reach`.
 */
export function glide<Sign extends Floating>(
  before: readonly Floating[],
  sign: Sign,
  reach: number,
  share: number,
): Sign {
  let from: Point = sign;
  let closest = reach;
  for (const other of before) {
    const distance = Math.abs(other.x - sign.x);
    if (other.kind === sign.kind && distance < closest) {
      closest = distance;
      from = other;
    }
  }
  return {
    ...sign,
    x: from.x + (sign.x - from.x) * share,
    y: from.y + (sign.y - from.y) * share,
  };
}

interface Point {
  x: number;
  y: number;
}
