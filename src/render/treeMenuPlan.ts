import {
  BUD_IDS,
  type BudId,
  BUDS,
  type Command,
  type DeepReadonly,
  ELEMENTS,
  type ElementType,
  FRUIT_IDS,
  type Growth,
  hasBud,
  isClosed,
  isFinished,
  openBuds,
  planterOf,
  type PlayerView,
  rivalOf,
  type Rules,
  seedOf,
  STORM_ELEMENTS,
  TICK_RATE,
} from '../sim';
import { BUD_NAMES, budLines, plantable, SEED_NAMES, seedName } from './budInfo';
import { type Point, TREE_PANEL } from './map';
import { ELEMENT_NAMES } from './names';
import { wrapText } from './wrapText';

// Everything that can grow on the Spirit Tree, as one picture for planning and planting. It doesn't
// depend on where the tree stands, or on how it is drawn.

/**
 * `open` works for you. `glows` can be planted now. `closed` never opens, because its rival did.
 * `waits` needs a seed, and `far` also needs the bud below it.
 */
export type TileState = 'open' | 'glows' | 'closed' | 'waits' | 'far';

export interface TreeTile extends Point {
  id: Growth;
  state: TileState;
  /** Its name, in one or two lines. */
  name: readonly string[];
}

/** A line that fills with the colour of its element once what it leads to is open. */
export interface TreeLine {
  element: ElementType;
  way: readonly Point[];
  state: 'lit' | 'dark' | 'closed';
}

export interface TreeMenuPlan {
  tiles: readonly TreeTile[];
  lines: readonly TreeLine[];
  /** Between the two blossoms of each bough. */
  ors: readonly Point[];
  /** The name of each bough, at its foot. */
  feet: readonly (Point & { element: ElementType })[];
}

/** From left to right, like the places where they are gathered. Fire and Air are neighbours. */
export const BOUGHS: readonly ElementType[] = ['earth', 'water', 'fire', 'air'];

export const TILE = { width: 122, height: 88 } as const;
/** "Stormcaller" needs more room. */
export const STORM_TILE = { width: 128, height: 88 } as const;
const OR = 28;
const GAP = 8;
/** From the top of the picture to the middle of the blossoms, of the buds, and of the names. */
const ROWS = { great: 50, small: 154, foot: 215 } as const;
/** Between the name of a bough and the lines that leave it. */
const SIDE = 50;
/** How many letters fit into one line of a tile. */
const LETTERS = 9;

const WIDTH = 2 * TILE.width + OR;
/** The left edge of a bough. The storm seed has its place between Fire and Air. */
const leftOf = (element: ElementType): number => {
  const i = BOUGHS.indexOf(element);
  const storm = i > BOUGHS.indexOf('fire') ? STORM_TILE.width + GAP : 0;
  return TREE_PANEL.left + GAP + i * (WIDTH + GAP) + storm;
};
const STORM: Point = {
  x: leftOf('air') - GAP - STORM_TILE.width / 2,
  y: TREE_PANEL.top + ROWS.small,
};

/** The middle of a tile. */
export function tilePlace(id: Growth): Point {
  if (id === 'stormcaller') return STORM;
  const { element, twig, size } = BUDS[id];
  const right = twig === 'army' ? 0 : TILE.width + OR;
  return { x: leftOf(element) + right + TILE.width / 2, y: TREE_PANEL.top + ROWS[size] };
}

/** The other size on the same twig. */
function partner(id: BudId): BudId {
  const { element, twig, size } = BUDS[id];
  const found = BUD_IDS.find(
    (other) =>
      BUDS[other].element === element && BUDS[other].twig === twig && BUDS[other].size !== size,
  );
  if (found === undefined) throw new Error(`${id} is alone on its twig`);
  return found;
}

/**
 * What can be planted now, and who would do it. Of several gatherers with a fitting seed, the first.
 * With `only`, nobody else's seed counts.
 */
export function plantings(
  view: PlayerView,
  rules: DeepReadonly<Rules>,
  only: number | null = null,
): Map<Growth, number> {
  const found = new Map<Growth, number>();
  for (const gatherer of view.own.gatherers) {
    if (only !== null && gatherer.id !== only) continue;
    for (const id of plantable(gatherer, view, rules) ?? [])
      if (!found.has(id)) found.set(id, gatherer.id);
  }
  return found;
}

function stateOf(id: Growth, own: PlayerView['own'], glowing: boolean): TileState {
  if (own.tree.grown.includes(id)) return 'open';
  if (glowing) return 'glows';
  if (id === 'stormcaller') return 'waits';
  if (isClosed(own, id)) return 'closed';
  return BUDS[id].size === 'great' && !hasBud(own, partner(id)) ? 'far' : 'waits';
}

/** What the picture shows now. `only` is the gatherer you came with, if you did. */
export function treeMenuPlan(
  view: PlayerView,
  rules: DeepReadonly<Rules>,
  only: number | null = null,
): TreeMenuPlan {
  const { own } = view;
  const glowing = plantings(view, rules, only);
  const ids: readonly Growth[] = [...BUD_IDS, 'stormcaller'];
  const tiles = ids.map((id) => ({
    id,
    ...tilePlace(id),
    state: stateOf(id, own, glowing.has(id)),
    name: wrapText(BUD_NAMES[id], id === 'stormcaller' ? BUD_NAMES[id].length : LETTERS),
  }));
  const feet = BOUGHS.map((element) => ({
    element,
    x: leftOf(element) + WIDTH / 2,
    y: TREE_PANEL.top + ROWS.foot,
  }));
  const twigs = BUD_IDS.map((id): TreeLine => {
    const { element, size } = BUDS[id];
    const at = tilePlace(id);
    const state = hasBud(own, id) ? 'lit' : isClosed(own, id) ? 'closed' : 'dark';
    const below = { x: at.x, y: at.y + TILE.height / 2 };
    if (size === 'great') {
      const from = { x: at.x, y: tilePlace(partner(id)).y - TILE.height / 2 };
      return { element, state, way: [from, below] };
    }
    const foot = leftOf(element) + WIDTH / 2;
    const y = TREE_PANEL.top + ROWS.foot;
    const start = { x: foot + Math.sign(at.x - foot) * SIDE, y };
    return { element, state, way: [start, { x: at.x, y }, below] };
  });
  const storm = STORM_ELEMENTS.map((element): TreeLine => {
    const side = Math.sign(leftOf(element) - STORM.x);
    const x = STORM.x + side * 12;
    const y = TREE_PANEL.top + ROWS.foot;
    const twig = leftOf(element) + (side < 0 ? WIDTH - TILE.width / 2 : TILE.width / 2);
    const state = own.tree.grown.includes('stormcaller') ? 'lit' : 'dark';
    const top = STORM.y + STORM_TILE.height / 2;
    return {
      element,
      state,
      way: [
        { x: twig, y: y + 9 },
        { x, y: y + 9 },
        { x, y: top },
      ],
    };
  });
  return {
    tiles,
    lines: [...twigs, ...storm],
    ors: BOUGHS.map((element) => ({
      x: leftOf(element) + WIDTH / 2,
      y: TREE_PANEL.top + ROWS.great,
    })),
    feet,
  };
}

/** The tile that a tap is meant for. */
export function tappedTile(tap: Point): Growth | null {
  const ids: readonly Growth[] = [...BUD_IDS, 'stormcaller'];
  const found = ids.find((id) => {
    const { x, y } = tilePlace(id);
    const { width, height } = id === 'stormcaller' ? STORM_TILE : TILE;
    return Math.abs(tap.x - x) <= width / 2 && Math.abs(tap.y - y) <= height / 2;
  });
  return found ?? null;
}

/** What stands below the picture. */
export interface TreeText {
  title: string;
  /** Beside the title. */
  note: string;
  lines: readonly string[];
  /** Plants what you read about, if that is possible now. */
  plant: Command | null;
}

/** Whether a fruit hangs on it once it is open. */
export const hasFruit = (id: Growth): boolean => (FRUIT_IDS as readonly Growth[]).includes(id);

/** About one bud, or about the whole tree. */
export function treeText(
  id: Growth | null,
  view: PlayerView,
  rules: DeepReadonly<Rules>,
  only: number | null = null,
): TreeText {
  if (id === null) return aboutTree(view, rules, only);
  const { own } = view;
  const gatherer = plantings(view, rules, only).get(id);
  const state = stateOf(id, own, gatherer !== undefined);
  return {
    title: BUD_NAMES[id],
    note: `${kindOf(id)}, ${statusOf(id, state, own, rules)}`,
    lines: [
      effectOf(id, rules),
      id === 'stormcaller' ? stormNeeds(rules) : staysAndCloses(id, own),
    ],
    plant: gatherer === undefined ? null : { type: 'plant', gatherer, bud: id },
  };
}

function aboutTree(view: PlayerView, rules: DeepReadonly<Rules>, only: number | null): TreeText {
  const { own } = view;
  const isDone = ELEMENTS.every((element) => isFinished(own, element));
  const canPlant = plantings(view, rules, only).size > 0;
  return {
    title: 'The Spirit Tree',
    note: isDone ? 'all boughs are finished' : (growing(own) ?? 'takes a seed now'),
    lines: [
      canPlant
        ? 'What glows can be planted now. Tap it to read more.'
        : 'Tap any bud to read more.',
      'Buds stay. Each bough opens only one of its two blossoms.',
    ],
    plant: null,
  };
}

/** Why the tree takes no seed now, or null if it does. */
function growing(own: PlayerView['own']): string | null {
  if (planterOf(own) !== undefined) return 'a seed is on its way';
  const { ticksUntilReady } = own.tree;
  return ticksUntilReady > 0 ? `takes a seed in ${Math.ceil(ticksUntilReady / TICK_RATE)} s` : null;
}

/** Small ones are buds, and great ones blossoms. */
function kindOf(id: Growth): string {
  if (id === 'stormcaller') return 'Storm seed';
  const { element, size } = BUDS[id];
  return `${ELEMENT_NAMES[element]} ${size === 'great' ? 'blossom' : 'bud'}`;
}

function statusOf(
  id: Growth,
  state: TileState,
  own: PlayerView['own'],
  rules: DeepReadonly<Rules>,
): string {
  if (state === 'open') return 'open';
  if (planterOf(own)?.planting?.bud === id) return 'its seed is on the way';
  if (state === 'glows') return 'can be planted now';
  if (id === 'stormcaller') return 'not planted yet';
  if (state === 'closed') return 'closed for good';
  if (state === 'far') return `needs ${BUD_NAMES[partner(id)]} first`;
  const { element } = BUDS[id];
  // Only Echo, which would do nothing without one.
  if (!openBuds(own, element).includes(id)) return 'needs a Command first';
  const carries = own.gatherers.some(
    (gatherer) => gatherer.planting === null && seedOf(gatherer, own, rules) === element,
  );
  const wait = carries ? growing(own) : null;
  return wait === null ? `needs ${seedName(element)}` : `the tree ${wait}`;
}

function effectOf(id: Growth, rules: DeepReadonly<Rules>): string {
  if (id === 'stormcaller') return 'Lets you build the Stormcaller.';
  return `${budLines(id, rules).join(' ')}.`;
}

/** What stays open, and what you give up. */
function staysAndCloses(id: BudId, own: PlayerView['own']): string {
  if (BUDS[id].size === 'small') {
    const great = partner(id);
    const canFollow = !hasBud(own, great) && !isClosed(own, great);
    return canFollow ? `Stays for good. ${BUD_NAMES[great]} can follow.` : 'Stays for good.';
  }
  const rival = rivalOf(id);
  const other = rival === null ? '' : BUD_NAMES[rival];
  if (isClosed(own, id)) return `${other} closed it.`;
  const small = `${BUD_NAMES[partner(id)]} stays.`;
  return hasBud(own, id) ? `${small} ${other} is closed.` : `${small} Closes ${other}.`;
}

/** What a storm seed takes. */
function stormNeeds({ gatherers, tree }: DeepReadonly<Rules>): string {
  const each = Math.ceil((gatherers.learnedAt * tree.stormPercent) / 100);
  const both = STORM_ELEMENTS.map((element) => `${each} ${SEED_NAMES[element]}`).join(' and ');
  return `Needs one gatherer that learns ${both}.`;
}
