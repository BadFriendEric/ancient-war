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
export type PlaceId = 'champion' | 'tree' | 'circle' | ElementType | number;

/**
 * The battle is on a plateau, and your village lies below its cliff: where the plateau begins at
 * the back, where it ends, and the foot of the cliff.
 */
export const PLATEAU = { back: 136, edge: 289, foot: 328 } as const;
/** What has just opened is written on the cliff, between the fight and the village. */
export const CLIFF_TEXT = (PLATEAU.edge + PLATEAU.foot) / 2;

/** The whole part of the plateau on which units fight. */
export const ROAD_WIDTH = 126;

/** Your castle, then the enemy's. */
export const CASTLES = [
  { x: 82, y: 192 },
  { x: 1198, y: 192 },
] as const;

/** The foot of the Spirit Tree, in the middle of your village. */
export const TREE: Point = { x: 390, y: 630 };
/** The enemy's, beside their castle. Smaller, because it is far away. */
export const ENEMY_TREE: Point = { x: 1096, y: 152 };

/** Where each element is gathered, on both sides of the tree. */
export const SITES: Readonly<Record<ElementType, Point>> = {
  earth: { x: 104, y: 638 },
  water: { x: 254, y: 640 },
  fire: { x: 526, y: 640 },
  air: { x: 673, y: 638 },
};

/** The meadow of your village, with the tree and the gathering sites. */
export const MEADOW = { x: 6, y: 436, width: 752, height: 280 };

export const PLACES = {
  /** Between the first plot and the meadow. */
  champion: { x: 74, y: 494 },
  /** The middle of the area that reacts to taps: the face of the tree and the crown above it. */
  tree: { x: 396, y: 546 },
  /** Where your gatherers dance, across the river. */
  circle: { x: 925, y: 534 },
  ...SITES,
} as const;

/** The enemy's circle, on the cliff below their castle. Smaller, because it is far away. */
export const ENEMY_CIRCLE = { x: 1085, y: 312, size: 0.42 } as const;

/**
 * War grounds, one for each building slot. They stand in one row at the foot of the cliff, each
 * below the part of the road that it affects. Three are across the river.
 */
export const PLOTS: readonly Point[] = [251, 352, 453, 554, 934, 150, 730, 832].map((x) => ({
  x,
  y: 356,
}));

/** The area that reacts to taps, around the point of a place. */
export const PLACE_AREA = { width: 100, height: 116 };
/** Wider, because gatherers stand on both sides of a site. */
export const SITE_AREA = { width: 144, height: 120 };
/** Taller, because the tree is. It fits between the sites on both sides. */
const TREE_AREA = { width: 116, height: 188 };
/** All of its ground, and the stones that stand on it. */
const CIRCLE_AREA = { width: 212, height: 140 };

/** Where it says what a selected gatherer can do: in the crown, above the face of the tree. */
export const GATHERER_PANEL = { x: 396, bottom: 486 };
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
 * What you have to spend: across the river, above your powers and close to your plots. The top of the
 * screen belongs to the fight.
 */
export const RESOURCES = { x: 992, y: 334, width: 280, height: 122 } as const;

/**
 * Explains a selected gatherer or power. Nothing to tap is across the river below the plots, and it
 * is close to a thumb, so new panels belong here too. Between the plots and your powers.
 */
export const INFO_CORNER = { x: 752, y: 462, width: 520, height: 156 };

/**
 * For the powers you chose, from the right. Each has room for its symbol and its name, because nobody
 * can guess a symbol. One for each Ascension.
 */
export const POWER_ROW = {
  right: 1270,
  y: 620,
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
  if (id === 'circle') return CIRCLE_AREA;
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
    { x: 130, y: 203 },
    { x: 640, y: 203 },
    { x: 1150, y: 203 },
  ]),
  1000,
);

const LAST = ROAD.length - 1;

/** Length of the road in pixels. */
export const ROAD_LENGTH = lengthOf(ROAD);

/** Converts pixels along the road to lane units. */
export const toLane = (pixels: number): number => (pixels / ROAD_LENGTH) * LANE_LENGTH;

/** Flows under the bridge, which is exactly halfway along the road, and falls down the cliff. */
export const RIVER = smooth([
  { x: 640, y: -20 },
  { x: 640, y: 80 },
  roadPoint(0.5),
  { x: 641, y: 324 },
  { x: 643, y: 424 },
  { x: 696, y: 484 },
  { x: 780, y: 546 },
  { x: 802, y: 640 },
  { x: 776, y: 744 },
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
