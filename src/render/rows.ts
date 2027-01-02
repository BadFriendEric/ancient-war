import type { CombatantType } from '../sim';
import { PLATEAU, toLane } from './map';

/**
 * The rows in which units stand on the road, by how many pixels they are below its middle. Only for
 * the eye: the rules know nothing but how far along the road someone is. The first one is used first.
 */
export const ROWS = [0, 54, -54, 27, -27] as const;
/** Whoever is taller than all others stays out of the row at the back, where the top of the screen is close. */
const NOT_AT_THE_BACK = ROWS.filter((row) => row !== Math.min(...ROWS));

/** More units than this on one side are not drawn one by one. */
export const MOST_DRAWN = 60;

/** How much of the road someone needs for themselves, in pixels. */
const WIDTH = 56;
const WIDTHS: Partial<Record<CombatantType, number>> = {
  champion: 92,
  beast: 130,
  ramBearer: 104,
  ashHound: 92,
  armored: 64,
  hawkRider: 80,
};
const MOUNTAIN = 1.5;
/** How much of that they need beside someone in the same row, the next one, and any other. */
const SHARES = { same: 1, next: 0.5, other: 0.12 };
/** Rows closer than this are next to each other. */
const NEXT = 30;
/** Nobody changes their row to come closer to their real place by less than this, in pixels. */
const LOYAL = 30;

export interface Standing {
  id: number;
  type: CombatantType;
  progress: number;
  /** A giant of the Walking Mountain. */
  mountain?: boolean;
}

/** Where someone stands: how far along the road, and which row. */
export interface RowPlace {
  progress: number;
  row: number;
}

/**
 * Gives everyone a place where as little of them as possible is hidden. Those in front choose
 * first. Everyone stays as close to their real place as they can, never in front of it, and keeps
 * the row from `before` unless another one is clearly better.
 */
export function standInRows(
  units: readonly Standing[],
  before: ReadonlyMap<number, RowPlace>,
): Map<number, RowPlace> {
  /** Who was last in each row, and the width of them. */
  const last = new Map<number, { progress: number; wide: number }>();
  const places = new Map<number, RowPlace>();
  const inOrder = [...units].sort((a, b) => b.progress - a.progress || a.id - b.id);
  for (const { id, type, progress, mountain = false } of inOrder) {
    const wide = (WIDTHS[type] ?? WIDTH) * (mountain ? MOUNTAIN : 1);
    const placeIn = (row: number): number => {
      let place = progress;
      for (const [other, { progress: ahead, wide: theirs }] of last) {
        const apart = Math.abs(other - row);
        const share = apart === 0 ? SHARES.same : apart < NEXT ? SHARES.next : SHARES.other;
        place = Math.min(place, ahead - toLane(((wide + theirs) / 2) * share));
      }
      return place;
    };
    const isTall = type === 'champion' || type === 'beast' || mountain;
    const rows: readonly number[] = isTall ? NOT_AT_THE_BACK : ROWS;
    let best: RowPlace = { row: 0, progress: -Infinity };
    for (const row of rows) {
      const place = placeIn(row);
      if (place > best.progress + 1) best = { row, progress: place };
    }
    const old = before.get(id);
    if (old !== undefined && rows.includes(old.row)) {
      const place = placeIn(old.row);
      if (place >= best.progress - toLane(LOYAL)) best = { row: old.row, progress: place };
    }
    last.set(best.row, { progress: best.progress, wide });
    places.set(id, best);
  }
  return places;
}

/** From the feet of the one who is furthest back up to the sign of a group, in pixels. */
const SIGN_UP = 118;
/** Below everything at the top of the screen. */
const HIGHEST = PLATEAU.back - 96;
/** Units of one kind this close to each other share a sign, in pixels. */
const TOGETHER = 110;
/** Signs closer than this would cover each other. */
const COVERS = { x: 54, y: 28 };
const STEP = 14;

export interface Sign<Kind> {
  kind: Kind;
  x: number;
  y: number;
  count: number;
}

/** One sign above each group of the same kind, with how many they are. */
export function signsAbove<Kind>(
  units: readonly { kind: Kind; x: number; y: number }[],
): Sign<Kind>[] {
  const signs: Sign<Kind>[] = [];
  for (const { kind, x, y } of [...units].sort((a, b) => a.x - b.x)) {
    const near = signs.find((one) => one.kind === kind && Math.abs(one.x - x) < TOGETHER);
    if (near === undefined) {
      signs.push({ kind, x, y, count: 1 });
    } else {
      near.x = (near.x * near.count + x) / (near.count + 1);
      near.y = Math.min(near.y, y);
      near.count += 1;
    }
  }
  return signs.map((sign) => ({ ...sign, y: Math.max(HIGHEST, sign.y - SIGN_UP) }));
}

/** Moves a sign towards its own castle until it covers none of those that are already there. */
export function keepClear(
  { x, y }: { x: number; y: number },
  taken: readonly { x: number; y: number }[],
  way: 1 | -1,
): { x: number; y: number } {
  const at = { x, y };
  while (
    taken.some((one) => Math.abs(one.x - at.x) < COVERS.x && Math.abs(one.y - at.y) < COVERS.y)
  ) {
    at.x += STEP * way;
  }
  return at;
}
