import type { PlayerId } from '../sim';
import type { Point } from './map';

/** Someone on the road, as they are drawn. */
export interface Figure {
  id: number;
  /** Their feet. */
  x: number;
  y: number;
  /** How large they are drawn. 1 is an ordinary unit. */
  size: number;
}

/** Units of one kind who stand together. They share a sign. */
export interface FightGroup {
  player: PlayerId;
  figures: readonly Figure[];
  /** Where their sign is, if they have one. */
  sign: Point | null;
}

/** Around someone's feet, in pixels at size 1. Wide, because fingers are. */
const BODY = { side: 38, up: 108, down: 16 };
const SIGN = { side: 34, up: 24 };
/** Someone's middle, above their feet. */
const MIDDLE = 46;
/** Whoever was pointed at keeps this much more room, so that neighbours don't take turns. */
const KEEPS = 1.25;

function covers({ x, y, size }: Figure, at: Point, more = 1): boolean {
  const room = size * more;
  return (
    Math.abs(at.x - x) <= BODY.side * room &&
    at.y >= y - BODY.up * room &&
    at.y <= y + BODY.down * room
  );
}

/**
 * Whom a finger or the mouse points at: one unit, for its whole group. Signs count too. `before` is
 * whom it pointed at last, who stays chosen as long as they are still below it.
 */
export function pointedAt(
  groups: readonly FightGroup[],
  at: Point,
  before: { player: PlayerId; id: number } | null,
): { player: PlayerId; id: number } | null {
  let best: { player: PlayerId; id: number } | null = null;
  let closest = Infinity;
  for (const { player, figures, sign } of groups) {
    for (const figure of figures) {
      const { id, x, y, size } = figure;
      if (player === before?.player && id === before.id && covers(figure, at, KEEPS)) return before;
      const distance = Math.hypot(at.x - x, (at.y - y + MIDDLE * size) / 2);
      if (covers(figure, at) && distance < closest) {
        closest = distance;
        best = { player, id };
      }
    }
    const [first] = figures;
    const isOnSign =
      sign !== null && Math.abs(at.x - sign.x) <= SIGN.side && Math.abs(at.y - sign.y) <= SIGN.up;
    if (isOnSign && first !== undefined) return { player, id: first.id };
  }
  return best;
}

/** The group someone is in now. */
export const groupOf = (
  groups: readonly FightGroup[],
  who: { player: PlayerId; id: number } | null,
): FightGroup | null =>
  groups.find(
    ({ player, figures }) => player === who?.player && figures.some(({ id }) => id === who.id),
  ) ?? null;
