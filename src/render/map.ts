import { type ElementType, LANE_LENGTH, type PlayerId } from '../sim';

/**
 * Where everything is on screen. The only place that turns progress along the lane into a
 * position, so nothing else needs to know that the road bends.
 */
export interface Point {
  x: number;
  y: number;
}

/** A place you can tap. Numbers are building slots. */
export type PlaceId = 'champion' | 'tree' | ElementType | number;

export const ROAD_WIDTH = 76;

/** Your castle, then the enemy's. */
export const CASTLES = [
  { x: 82, y: 275 },
  { x: 1198, y: 255 },
] as const;

/** The foot of the Spirit Tree, in the middle of your village. */
export const TREE: Point = { x: 390, y: 600 };
/** The enemy's, beside their castle. Smaller, because it is far away. */
export const ENEMY_TREE: Point = { x: 992, y: 216 };

/** Where each element is gathered, around the tree and each below its own bough. */
export const SITES: Readonly<Record<ElementType, Point>> = {
  earth: { x: 118, y: 556 },
  water: { x: 266, y: 622 },
  fire: { x: 526, y: 622 },
  air: { x: 674, y: 556 },
};

/** The meadow of your village, with the tree and the gathering sites. */
export const MEADOW = { x: 6, y: 462, width: 752, height: 254 };

export const PLACES = {
  /** Between your castle and the meadow. */
  champion: { x: 74, y: 428 },
  /** The middle of the area that reacts to taps: the face of the tree and the crown above it. */
  tree: { x: 396, y: 516 },
  ...SITES,
} as const;

/** War grounds beside the road, one for each building slot. Five above it, then three below. */
export const PLOTS: readonly Point[] = [
  { x: 196, y: 142 },
  { x: 326, y: 138 },
  { x: 456, y: 139 },
  { x: 586, y: 144 },
  { x: 830, y: 150 },
  { x: 196, y: 388 },
  { x: 614, y: 404 },
  { x: 850, y: 425 },
];

/** The area that reacts to taps, around the point of a place. */
export const PLACE_AREA = { width: 116, height: 128 };
/** Wider, because gatherers stand on both sides of a site. */
export const SITE_AREA = { width: 144, height: 128 };
/** Taller, because the tree is. It fits between the sites on both sides. */
const TREE_AREA = { width: 116, height: 188 };

/** Where it says what a selected gatherer can do: in the crown, above the face of the tree. */
export const GATHERER_PANEL = { x: 396, bottom: 466 };
/**
 * The picture of everything that can grow. It covers the village and nothing else: the road, your
 * castle and the powers stay free. What explains a bud is below it, left of the powers.
 */
export const TREE_PANEL = {
  left: 8,
  right: 1272,
  top: 376,
  bottom: 608,
  text: { left: 8, right: 738, bottom: 716 },
} as const;

/**
 * Explains a selected gatherer or power. This corner is empty and close to a thumb, so new panels
 * belong here too. Between the last plot, the enemy castle and the time until the next Ascension.
 */
export const INFO_CORNER = { x: 912, y: 376, width: 358, height: 190 };

/**
 * For the powers you chose, from the right. Each has room for its symbol and its name, because nobody
 * can guess a symbol. One for each Ascension.
 */
export const POWER_ROW = {
  right: 1270,
  y: 614,
  height: 98,
  gap: 10,
  width: 168,
  most: 3,
} as const;

export function isSite(id: PlaceId): id is ElementType {
  return Object.hasOwn(SITES, id);
}

/** How large the area is that reacts to taps on a place. */
export function areaOf(id: PlaceId): { width: number; height: number } {
  if (id === 'tree') return TREE_AREA;
  return isSite(id) ? SITE_AREA : PLACE_AREA;
}

export function placePosition(id: PlaceId): Point {
  if (typeof id !== 'number') return PLACES[id];
  const plot = PLOTS[id];
  if (plot === undefined) throw new Error(`There is no plot ${id}`);
  return plot;
}

/** The road, in even steps from your castle to the enemy's. */
export const ROAD = evenSteps(
  smooth([
    { x: 130, y: 280 },
    { x: 330, y: 245 },
    { x: 560, y: 275 },
    { x: 790, y: 307 },
    { x: 1000, y: 280 },
    { x: 1150, y: 262 },
  ]),
  1000,
);

const LAST = ROAD.length - 1;

/** Length of the road in pixels. */
export const ROAD_LENGTH = lengthOf(ROAD);

/** Converts pixels along the road to lane units. */
export const toLane = (pixels: number): number => (pixels / ROAD_LENGTH) * LANE_LENGTH;

/** Flows under the bridge, which is exactly halfway along the road. */
export const RIVER = smooth([
  { x: 745, y: -20 },
  { x: 695, y: 110 },
  { x: 655, y: 215 },
  roadPoint(0.5),
  { x: 690, y: 400 },
  { x: 775, y: 510 },
  { x: 815, y: 620 },
  { x: 790, y: 740 },
]);

/** The position of a unit, `across` pixels to the side of the middle of the road. */
export function roadPosition(player: PlayerId, progress: number, across = 0): Point {
  const share = progress / LANE_LENGTH;
  const fromLeft = player === 0 ? share : 1 - share;
  const { x, y } = roadPoint(fromLeft);
  const angle = roadAngle(fromLeft);
  return { x: x - Math.sin(angle) * across, y: y + Math.cos(angle) * across };
}

/** The part of the road between two distances from a player's castle. */
export function roadSection(player: PlayerId, from: number, to: number): Point[] {
  const steps = Math.max(1, Math.ceil(((to - from) / LANE_LENGTH) * 60));
  return Array.from({ length: steps + 1 }, (_, i) =>
    roadPosition(player, from + ((to - from) * i) / steps),
  );
}

/** The closest point in the middle of the road, as progress from your castle. */
export function nearestOnRoad(point: Point): { at: number; distance: number } {
  let best = { at: 0, distance: Infinity };
  ROAD.forEach(({ x, y }, i) => {
    const distance = Math.hypot(x - point.x, y - point.y);
    if (distance < best.distance) best = { at: (i / LAST) * LANE_LENGTH, distance };
  });
  return best;
}

/** Direction of the road in radians, at a share of its length from your castle. */
export function roadAngle(share: number): number {
  const before = roadPoint(share - 0.004);
  const after = roadPoint(share + 0.004);
  return Math.atan2(after.y - before.y, after.x - before.x);
}

function roadPoint(share: number): Point {
  const at = Math.min(1, Math.max(0, share)) * LAST;
  const from = ROAD[Math.floor(at)];
  const to = ROAD[Math.ceil(at)];
  if (from === undefined || to === undefined) throw new Error('The road has no points');
  return between(from, to, at - Math.floor(at));
}

function between(a: Point, b: Point, share: number): Point {
  return { x: a.x + (b.x - a.x) * share, y: a.y + (b.y - a.y) * share };
}

function lengthOf(points: readonly Point[]): number {
  return points.reduce((sum, { x, y }, i) => {
    const previous = points[i - 1];
    return previous === undefined ? 0 : sum + Math.hypot(x - previous.x, y - previous.y);
  }, 0);
}

/** A curve through every point (Catmull-Rom). */
function smooth(route: readonly Point[]): Point[] {
  const curve: Point[] = [];
  route.forEach((b, i) => {
    const c = route[i + 1];
    if (c === undefined) return;
    const a = route[i - 1] ?? b;
    const d = route[i + 2] ?? c;
    const blend = (t: number, axis: 'x' | 'y') =>
      0.5 *
      (2 * b[axis] +
        (c[axis] - a[axis]) * t +
        (2 * a[axis] - 5 * b[axis] + 4 * c[axis] - d[axis]) * t * t +
        (3 * b[axis] - a[axis] - 3 * c[axis] + d[axis]) * t * t * t);
    for (let step = 0; step < 50; step++) {
      curve.push({ x: blend(step / 50, 'x'), y: blend(step / 50, 'y') });
    }
  });
  const end = route.at(-1);
  return end === undefined ? curve : [...curve, end];
}

/** The same line, as `steps` pieces of equal length. */
function evenSteps(points: readonly Point[], steps: number): Point[] {
  const size = lengthOf(points) / steps;
  const even: Point[] = [];
  let travelled = 0;
  points.forEach((point, i) => {
    const previous = points[i - 1];
    if (previous === undefined) return;
    const length = Math.hypot(point.x - previous.x, point.y - previous.y);
    while (even.length < steps && even.length * size <= travelled + length) {
      even.push(between(previous, point, (even.length * size - travelled) / length));
    }
    travelled += length;
  });
  const end = points.at(-1);
  return end === undefined ? even : [...even, end];
}
