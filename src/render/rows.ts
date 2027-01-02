import { type CombatantType, isGiant } from '../sim';
import { toLane } from './map';

/**
 * The rows in which units stand on the road, by how many pixels they are below its middle. Only for
 * the eye: the rules know nothing but how far along the road someone is.
 */
export const ROWS = [0, 54, -54, 27, -27] as const;
/** Whoever is taller than all others stays out of the row at the back, where the top of the screen is close. */
const NOT_AT_THE_BACK = ROWS.filter((row) => row !== Math.min(...ROWS));

/**
 * Where each kind likes to stand, in pixels below the middle of the road. Large ones are further
 * back and small ones in front of them, so that nobody hides the others.
 */
const HOMES: Record<CombatantType, number> = {
  champion: -27,
  beast: -27,
  ramBearer: -27,
  armored: -54,
  stormcaller: -27,
  hawkRider: 0,
  antiArmor: 0,
  spiritHealer: 27,
  ranged: 27,
  melee: 54,
  ashHound: 54,
  frostSpirit: -27,
  sandWorm: 27,
  // So tall that its tree would leave the screen further back.
  groveGiant: 27,
  smallGolem: 27,
};
/** Someone would rather queue this many pixels further back than stand one pixel further from home. */
const HOMESICK = 0.9;
/** But nobody likes a long queue: one of this many pixels feels twice as long as it is. */
const LONG = 60;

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
  frostSpirit: 92,
  sandWorm: 130,
  groveGiant: 130,
  smallGolem: 74,
};
const MOUNTAIN = 1.5;
/** How much of that they need beside someone in the same row, the next one, and any other. */
const SHARES = { same: 1, next: 0.5, other: 0.12 };
/** Rows closer than this are next to each other. */
const NEXT = 30;
/** Nobody changes their row for a place that is better by less than this, in pixels. */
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
 * first. Everyone stays as close to their real place and to the row of their kind as they can, never
 * in front of their real place, and keeps the row from `before` unless another one is clearly better.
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
    const isTall = isGiant(type) || mountain;
    const rows: readonly number[] = isTall ? NOT_AT_THE_BACK : ROWS;
    const home = mountain ? HOMES.beast : HOMES[type];
    const old = before.get(id)?.row;
    let best: RowPlace = { row: home, progress };
    let least = Infinity;
    for (const row of rows) {
      const place = placeIn(row);
      const queue = (progress - place) / toLane(1);
      const away = HOMESICK * Math.abs(row - home) - (row === old ? LOYAL : 0);
      const worse = queue * (1 + queue / LONG) + away;
      if (worse < least - 0.01) [best, least] = [{ row, progress: place }, worse];
    }
    last.set(best.row, { progress: best.progress, wide });
    places.set(id, best);
  }
  return places;
}

/** From the feet of the one who is furthest back up to the sign of a group, in pixels. */
const SIGN_UP = 118;
/** So that signs stay on the screen. */
const HIGHEST = 22;
/** Units of one kind this close to each other share a sign, in pixels. */
const TOGETHER = 110;
/** Signs closer than this would cover each other. */
const COVERS = { x: 54, y: 28 };
const STEP = 14;

export interface Sign<Unit, Kind> {
  kind: Kind;
  x: number;
  y: number;
  /** Everyone below it. */
  units: Unit[];
}

/** One sign above each group of the same kind, with everyone in it. */
export function signsAbove<Kind, Unit extends { kind: Kind; x: number; y: number }>(
  units: readonly Unit[],
): Sign<Unit, Kind>[] {
  const signs: Sign<Unit, Kind>[] = [];
  for (const unit of [...units].sort((a, b) => a.x - b.x)) {
    const { kind, x, y } = unit;
    const near = signs.find((one) => one.kind === kind && Math.abs(one.x - x) < TOGETHER);
    if (near === undefined) {
      signs.push({ kind, x, y, units: [unit] });
    } else {
      const { length } = near.units;
      near.x = (near.x * length + x) / (length + 1);
      near.y = Math.min(near.y, y);
      near.units.push(unit);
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
