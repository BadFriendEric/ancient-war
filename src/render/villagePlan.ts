import type { Point } from './map';

// Where everything stands that only makes the village look lived in. Nothing of it does anything,
// so it keeps away from every area that reacts to taps.

export type Furniture =
  'hut' | 'logs' | 'rack' | 'pots' | 'seats' | 'garden' | 'boat' | 'fence' | 'mat' | 'stones';

export interface Piece extends Point {
  what: Furniture;
  size: number;
  /** Which hide a hut has. */
  kind: number;
}

const piece = (what: Furniture, x: number, y: number, size: number, kind = 0): Piece => ({
  what,
  x,
  y,
  size,
  kind,
});

/** By the point where each touches the ground. */
export const FURNITURE: readonly Piece[] = [
  piece('hut', 20, 706, 0.9),
  piece('hut', 748, 706, 0.9, 2),
  piece('rack', 604, 704, 0.9),
  piece('logs', 176, 706, 0.8),
  piece('pots', 300, 560, 0.8),
  piece('mat', 490, 566, 0.9),
  piece('fence', 640, 520, 0.8),
  piece('stones', 190, 540, 0.8),
  piece('boat', 824, 640, 0.8),
  piece('garden', 236, 520, 0.7),
];

/** Ways between the tree, the sites and the plots, worn by feet. */
export const WAYS: readonly (readonly (readonly [x: number, y: number])[])[] = [
  [
    [330, 676],
    [260, 668],
    [110, 664],
  ],
  [
    [450, 676],
    [520, 668],
    [670, 664],
  ],
  [
    [330, 660],
    [200, 590],
    [80, 560],
  ],
  [
    [440, 660],
    [560, 580],
    [560, 462],
  ],
];

/** Leaf-ears hop between these places, and stay a while at each. */
export const HOPPERS: readonly (readonly Point[])[] = [
  [at(150, 556), at(186, 570), at(214, 556)],
  [at(614, 566), at(656, 560), at(700, 568)],
  [at(146, 708), at(118, 712), at(136, 704)],
  [at(690, 540), at(712, 516), at(668, 500)],
];

/** Moss goats stand and eat, looking to the right or the left. */
export const GOATS: readonly (Point & { isLeft: boolean })[] = [
  { ...at(290, 506), isLeft: false },
  { ...at(520, 508), isLeft: true },
  { ...at(706, 486), isLeft: true },
];

/** Butterflies flutter around these points. */
export const FLOWERS: readonly Point[] = [at(478, 536), at(716, 536), at(160, 500), at(310, 524)];

/** Where a fish jumps out of the river. */
export const LEAP = at(796, 596);

/** Lines of small flags, from a pole towards the tree. */
export const FLAGS: readonly (Point & { isLeft: boolean })[] = [
  { ...at(236, 584), isLeft: false },
  { ...at(556, 584), isLeft: true },
];

function at(x: number, y: number): Point {
  return { x, y };
}

/** Seconds that a leaf-ear needs for one place and the way to the next. */
const STAY = 5;
/** The share of that time that it sits still. */
const SITS = 0.62;
/** Pixels of one hop. */
const HOP = 17;

/** Where a leaf-ear is. `hop` is how far its jump is, from 0 to 1, or null while it sits. */
export function hopper(
  places: readonly Point[],
  seconds: number,
): { at: Point; hop: number | null; isLeft: boolean } {
  const time = Math.max(0, seconds) / STAY;
  const i = Math.floor(time);
  const from = places[i % places.length] ?? at(0, 0);
  const to = places[(i + 1) % places.length] ?? from;
  const isLeft = to.x < from.x;
  const go = (time - i - SITS) / (1 - SITS);
  if (go <= 0) return { at: from, hop: null, isLeft };
  const hops = Math.max(2, Math.round(Math.hypot(to.x - from.x, to.y - from.y) / HOP));
  const done = Math.floor(go * hops);
  // A short rest between two hops.
  const hop = Math.min(1, (go * hops - done) * 1.35);
  const share = Math.min(1, (done + hop) / hops);
  return {
    at: at(from.x + (to.x - from.x) * share, from.y + (to.y - from.y) * share),
    hop,
    isLeft,
  };
}
