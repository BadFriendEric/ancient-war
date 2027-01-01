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
  piece('hut', 30, 654, 1),
  piece('hut', 88, 696, 1.06, 1),
  piece('hut', 716, 672, 1.05, 2),
  piece('garden', 176, 698, 0.8),
  piece('rack', 630, 696, 1),
  piece('logs', 28, 702, 0.9),
  piece('boat', 768, 612, 0.9),
  piece('seats', 672, 700, 0.75),
  piece('pots', 306, 526, 0.9),
  piece('mat', 480, 532, 1),
  piece('pots', 752, 694, 0.85),
  piece('rack', 512, 520, 0.85),
  piece('logs', 152, 470, 0.8),
  piece('fence', 20, 560, 0.7),
  piece('fence', 712, 482, 0.9),
  piece('stones', 560, 486, 0.9),
  piece('mat', 134, 652, 0.9),
  piece('pots', 250, 510, 0.75),
];

/** Worn by many feet: from the tree to everything else. */
export const WAYS: readonly (readonly (readonly [x: number, y: number])[])[] = [
  [
    [330, 628],
    [300, 560],
    [214, 556],
    [146, 590],
  ],
  [
    [462, 628],
    [494, 560],
    [580, 556],
    [646, 590],
  ],
  [
    [346, 660],
    [300, 668],
    [266, 664],
  ],
  [
    [446, 660],
    [494, 668],
    [526, 664],
  ],
  [
    [240, 556],
    [150, 506],
    [86, 470],
  ],
  [
    [272, 552],
    [222, 490],
    [198, 424],
  ],
  [
    [520, 552],
    [580, 500],
    [614, 442],
  ],
  [
    [284, 552],
    [292, 440],
    [286, 300],
  ],
];

/** Leaf-ears hop between these places, and stay a while at each. */
export const HOPPERS: readonly (readonly Point[])[] = [
  [at(222, 512), at(252, 530), at(212, 536)],
  [at(614, 642), at(656, 650), at(630, 664)],
  [at(146, 676), at(118, 668), at(136, 712)],
  [at(590, 486), at(572, 520), at(560, 500)],
];

/** Moss goats stand and eat, looking to the right or the left. */
export const GOATS: readonly (Point & { isLeft: boolean })[] = [
  { ...at(140, 712), isLeft: false },
  { ...at(224, 712), isLeft: true },
  { ...at(690, 470), isLeft: true },
];

/** Butterflies flutter around these points. */
export const FLOWERS: readonly Point[] = [at(478, 500), at(700, 470), at(60, 634), at(300, 480)];

/** Where a fish jumps out of the river. */
export const LEAP = at(806, 560);

/** Lines of small flags, from a pole towards the tree. */
export const FLAGS: readonly (Point & { isLeft: boolean })[] = [
  { ...at(236, 536), isLeft: false },
  { ...at(556, 536), isLeft: true },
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
