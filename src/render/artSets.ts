import { type Look, LOOKS } from './drawings/levels';
import { STRIKE } from './drawings/poses';

// A set of pictures that replaces what the game draws, such as renders from Blender. Pictures are at
// art/sets/<set>/<folder>/<level>/<movement>/<number>.webp, and docs/art/ART-SETS.md explains them.

const UNIT = { levels: LOOKS, movements: ['idle', 'walk', 'attack'] } as const;
const ONE_LEVEL = [1] as const;
const LODGE = { levels: LOOKS, movements: ['idle'] } as const;
const PLACE = { levels: ONE_LEVEL, movements: ['idle'] } as const;
const GATHERER = { levels: ONE_LEVEL, movements: ['idle', 'walk', 'work', 'wave'] } as const;
const WATCHFIRE = { levels: ONE_LEVEL, movements: ['idle', 'throw'] } as const;
const POOL = { levels: ONE_LEVEL, movements: ['idle', 'heal'] } as const;
/** Marks on the land. `idle` is for no element, and is gold. */
const MARK = {
  levels: ONE_LEVEL,
  movements: ['idle', 'fire', 'water', 'earth', 'air'],
} as const;
/** The egg, from quiet to nearly open. */
const NEST = {
  levels: ONE_LEVEL,
  movements: ['idle', 'warm', 'cracked', 'opening', 'hatch'],
} as const;
const MIRROR = { levels: ONE_LEVEL, movements: ['idle', 'ready', 'copy'] } as const;
const BOUGH = { levels: ONE_LEVEL, movements: ['idle', 'one', 'two', 'three', 'four'] } as const;
/** Closed, then once from closed to open. The last picture stays. */
const BUD = { levels: ONE_LEVEL, movements: ['idle', 'opening'] } as const;
/** `idle` is how it ripens, from the first picture to the last. */
const FRUIT = { levels: ONE_LEVEL, movements: ['idle', 'ripe'] } as const;
/** `idle` is how it fills, from the first picture to the last. */
const BASKET = { levels: ONE_LEVEL, movements: ['idle', 'full'] } as const;
/** What follows once `idle` has reached its end. Without pictures, they hold its last one. */
const HELD = ['ripe', 'full'];
/** How far a storm cloud has grown, and `gone` while it crosses the valley. */
const CLOUD = {
  levels: ONE_LEVEL,
  movements: ['idle', 'growing', 'dark', 'ready', 'gone'],
} as const;
/** How it appears and how it leaves, once each. */
const SUMMON = {
  levels: ONE_LEVEL,
  movements: ['idle', 'walk', 'attack', 'arrive', 'fall'],
} as const;
const GIANT = { levels: ONE_LEVEL, movements: ['idle', 'wake', 'awake'] } as const;

/** Everything a set can replace. */
export const FOLDERS = {
  'ember-dancer': UNIT,
  'wind-slinger': UNIT,
  'stone-bearer': UNIT,
  'tide-spear': UNIT,
  stormcaller: { ...UNIT, levels: ONE_LEVEL },
  'ash-hound': { ...UNIT, levels: ONE_LEVEL },
  'spirit-healer': { ...UNIT, levels: ONE_LEVEL },
  'hawk-rider': { ...UNIT, levels: ONE_LEVEL },
  'ram-bearer': { ...UNIT, levels: ONE_LEVEL },
  /** Without these, the enemy's special units look like yours. */
  'ash-hound-enemy': { ...UNIT, levels: ONE_LEVEL },
  'spirit-healer-enemy': { ...UNIT, levels: ONE_LEVEL },
  'hawk-rider-enemy': { ...UNIT, levels: ONE_LEVEL },
  'ram-bearer-enemy': { ...UNIT, levels: ONE_LEVEL },
  champion: { ...UNIT, levels: ONE_LEVEL },
  /** Without it, the enemy's champion looks like yours. */
  'champion-enemy': { ...UNIT, levels: ONE_LEVEL },
  'champion-awake': { ...UNIT, levels: ONE_LEVEL },
  'champion-awake-enemy': { ...UNIT, levels: ONE_LEVEL },
  /** Champions with a relic. */
  'champion-tide-staff': { ...UNIT, levels: ONE_LEVEL },
  'champion-tide-staff-enemy': { ...UNIT, levels: ONE_LEVEL },
  'champion-burning-fists': { ...UNIT, levels: ONE_LEVEL },
  'champion-burning-fists-enemy': { ...UNIT, levels: ONE_LEVEL },
  'champion-great-lance': { ...UNIT, levels: ONE_LEVEL },
  'champion-great-lance-enemy': { ...UNIT, levels: ONE_LEVEL },
  'champion-lightning-spears': { ...UNIT, levels: ONE_LEVEL },
  'champion-lightning-spears-enemy': { ...UNIT, levels: ONE_LEVEL },
  /** What they become, the same for both players. The small golems are this one too. */
  'tide-shaman': SUMMON,
  'magma-golem': SUMMON,
  'mammoth-rider': SUMMON,
  thunderbird: SUMMON,
  'ember-dancer-lodge': LODGE,
  'wind-slinger-lodge': LODGE,
  'stone-bearer-lodge': LODGE,
  'tide-spear-lodge': LODGE,
  'stormcaller-lodge': PLACE,
  'ash-hound-lodge': PLACE,
  'spirit-healer-lodge': PLACE,
  'hawk-rider-lodge': PLACE,
  'ram-bearer-lodge': PLACE,
  'champion-lodge': PLACE,
  castle: PLACE,
  'castle-enemy': PLACE,
  plot: PLACE,
  'fire-site': PLACE,
  'water-site': PLACE,
  'earth-site': PLACE,
  'air-site': PLACE,
  /** Who works at each site. Without a colour of their own, all look like `gatherer`. */
  gatherer: GATHERER,
  'fire-gatherer': GATHERER,
  'water-gatherer': GATHERER,
  'earth-gatherer': GATHERER,
  'air-gatherer': GATHERER,
  /** The trunk, for both players. All layers of the tree share the point where it stands. */
  'spirit-tree': PLACE,
  /** In front of the crown. Yours wakes up while someone evolves inside. */
  'spirit-face': { levels: ONE_LEVEL, movements: ['idle', 'awake', 'roar'] },
  'spirit-face-enemy': PLACE,
  /** A quarter of the crown each, asleep and after one to four open buds. */
  'fire-bough': BOUGH,
  'water-bough': BOUGH,
  'earth-bough': BOUGH,
  'air-bough': BOUGH,
  // Two small buds and two great ones on each bough.
  'fire-army-bud': BUD,
  'fire-army-great-bud': BUD,
  'fire-village-bud': BUD,
  'fire-village-great-bud': BUD,
  'water-army-bud': BUD,
  'water-army-great-bud': BUD,
  'water-village-bud': BUD,
  'water-village-great-bud': BUD,
  'earth-army-bud': BUD,
  'earth-army-great-bud': BUD,
  'earth-village-bud': BUD,
  'earth-village-great-bud': BUD,
  'air-army-bud': BUD,
  'air-army-great-bud': BUD,
  'air-village-bud': BUD,
  'air-village-great-bud': BUD,
  'fire-fruit': FRUIT,
  'water-fruit': FRUIT,
  'earth-fruit': FRUIT,
  /** What makes the village look lived in. All look to the right. */
  'village-flags': PLACE,
  'leaf-ear': { levels: ONE_LEVEL, movements: ['idle', 'hop'] },
  'moss-goat': PLACE,
  butterfly: PLACE,
  bird: PLACE,
  /** One jump, from left to right. */
  'river-fish': PLACE,
  altar: { levels: ONE_LEVEL, movements: ['idle', 'fire', 'water', 'earth', 'air'] },
  /** What is saved for the next gatherer. The first picture is empty, and the last one full. */
  'fire-basket': BASKET,
  'water-basket': BASKET,
  'earth-basket': BASKET,
  'air-basket': BASKET,
  // The buildings from docs/experiments/BUILDINGS.md, and what belongs to them. Without the
  // pictures for the enemy, both players' look the same.
  watchfire: WATCHFIRE,
  'watchfire-enemy': WATCHFIRE,
  /** What it throws, flying to the right. */
  'watchfire-bolt': PLACE,
  'healing-pool': POOL,
  'healing-pool-enemy': POOL,
  'war-drums': { levels: ONE_LEVEL, movements: ['idle', 'beat'] },
  'wind-market': { levels: ONE_LEVEL, movements: ['idle', 'trade'] },
  'beast-nest': NEST,
  'beast-nest-enemy': NEST,
  beast: { ...UNIT, levels: ONE_LEVEL },
  'beast-enemy': { ...UNIT, levels: ONE_LEVEL },
  'mirror-pool': MIRROR,
  'mirror-pool-enemy': MIRROR,
  'sleeping-giant': GIANT,
  'sleeping-giant-enemy': GIANT,
  thunderhead: CLOUD,
  'thunderhead-enemy': CLOUD,
  'sky-sling': { levels: ONE_LEVEL, movements: ['idle', 'throw'] },
  /** The creatures that answer a dance, the same for both players. */
  'frost-spirit': SUMMON,
  'sand-worm': SUMMON,
  'grove-giant': SUMMON,
  /** Their circle, and one of the six stones around it. */
  'ritual-ground': PLACE,
  'ritual-stone': { levels: ONE_LEVEL, movements: ['idle', 'awake'] },
  /** How far a defence reaches: along the edge of the road, and across it at both ends. */
  'reach-mark': MARK,
  'reach-mark-enemy': MARK,
  'reach-end': MARK,
  'reach-end-enemy': MARK,
  /** Around a plot that a building helps, and the links that lead there. */
  'neighbour-mark': MARK,
  'neighbour-link': MARK,
} as const satisfies Record<string, { levels: readonly Look[]; movements: readonly string[] }>;
export type Folder = keyof typeof FOLDERS;

/** What `info.json` says. */
export interface ArtInfo {
  /** How tall a whole picture is in the game, in game pixels, with everything empty around it. */
  height: number;
  /** Where it touches the ground in every picture, in pixels of the picture from the top left. */
  feet: [number, number];
  /** How far it gets with one round of its walk, in game pixels. Only for those who walk. */
  stride: number;
  /** The picture of the attack in which the blow lands. The first one is 0. Only for units. */
  blow: number;
}

/** Something at one level. `Picture` is an address at first, and then the loaded picture. */
export interface Art<Picture> extends ArtInfo {
  /** By movement. Never empty. */
  pictures: Record<string, Picture[]>;
}

export interface ArtSet<Picture> {
  /** By folder and level, such as `ember-dancer/1`. */
  arts: Map<string, Art<Picture>>;
  /** The whole background. */
  land: Picture | null;
}

/** Taller ones would need too much memory. */
const TALLEST = 400;
const LAND = /art\/sets\/([^/]+)\/land\.\w+$/;
const PATH = /art\/sets\/([^/]+)\/([^/]+)\/([^/]+)\/(?:([^/]+)\/)?([^/]+)$/;

interface Entry {
  set: string;
  id: string;
  movement: string | undefined;
  file: string;
}

function entryOf(path: string): Entry | null {
  const [, set, folder, level, movement, file] = PATH.exec(path) ?? [];
  if (set === undefined || file === undefined) return null;
  return { set, id: `${folder ?? ''}/${level ?? ''}`, movement, file };
}

export function setNames(paths: readonly string[]): string[] {
  return [
    ...new Set(paths.flatMap((path) => entryOf(path)?.set ?? LAND.exec(path)?.[1] ?? [])),
  ].sort();
}

/**
 * Finds everything in a set. Whatever can't be used is left out and named in `problems`, so that
 * one mistake never hides the rest.
 */
export function readSet(
  name: string,
  /** The address of each picture, by its path. */
  pictures: Readonly<Record<string, string>>,
  /** The contents of each `info.json`, by its path. */
  infos: Readonly<Record<string, unknown>>,
): { set: ArtSet<string>; problems: string[] } {
  const arts = new Map<string, Art<string>>();
  let land: string | null = null;
  const problems: string[] = [];
  const found = new Map<string, Map<string, { number: number; url: string }[]>>();
  for (const [path, url] of Object.entries(pictures)) {
    if (LAND.exec(path)?.[1] === name) land = url;
    const entry = entryOf(path);
    if (entry?.set !== name) continue;
    const number = Number(/^(\d+)\.\w+$/.exec(entry.file)?.[1] ?? NaN);
    if (entry.movement === undefined || Number.isNaN(number)) {
      problems.push(`${path}: must be a number inside the folder of a movement`);
      continue;
    }
    const movements = found.get(entry.id) ?? new Map<string, { number: number; url: string }[]>();
    movements.set(entry.movement, [...(movements.get(entry.movement) ?? []), { number, url }]);
    found.set(entry.id, movements);
  }
  const given = new Map(
    Object.entries(infos).flatMap(([path, info]) => {
      const entry = entryOf(path);
      return entry?.set === name ? [[entry.id, info] as const] : [];
    }),
  );

  for (const id of new Set([...found.keys(), ...given.keys()])) {
    const problem = (text: string) => problems.push(`${name}/${id}: ${text}`);
    const [folder = '', level] = id.split('/');
    if (!isFolder(folder)) {
      problem(`unknown folder. Use ${Object.keys(FOLDERS).join(', ')}`);
      continue;
    }
    const { levels, movements }: { levels: readonly Look[]; movements: readonly string[] } =
      FOLDERS[folder];
    if (!levels.some((one) => String(one) === level)) {
      problem(`the level must be ${levels.join(', ')}`);
      continue;
    }
    const listed = found.get(id) ?? new Map<string, { number: number; url: string }[]>();
    const unknown = [...listed.keys()].filter((one) => !movements.includes(one));
    if (unknown.length > 0) {
      problem(`has no movement ${unknown.join(', ')}. Use ${movements.join(', ')}`);
    }
    const inOrder = (movement: string) =>
      (listed.get(movement) ?? []).sort((a, b) => a.number - b.number).map(({ url }) => url);
    const idle = inOrder('idle');
    if (idle.length === 0) {
      problem('has no pictures in "idle"');
      continue;
    }
    const all = Object.fromEntries(
      movements.map((movement) => {
        const urls = inOrder(movement);
        if (urls.length > 0) return [movement, urls];
        return [movement, HELD.includes(movement) ? idle.slice(-1) : idle];
      }),
    );
    const info = checkInfo(given.get(id), movements.includes('walk'), inOrder('attack').length);
    if (typeof info === 'string') problem(`info.json ${info}`);
    else arts.set(id, { ...info, pictures: all });
  }
  return { set: { arts, land }, problems };
}

const isFolder = (name: string): name is Folder => Object.hasOwn(FOLDERS, name);

/** Returns what is wrong as text. */
function checkInfo(info: unknown, walks: boolean, attacks: number): ArtInfo | string {
  if (typeof info !== 'object' || info === null) return 'is missing';
  const { height, feet, stride = walks ? null : 1, blow = 0 } = info as Record<string, unknown>;
  const isPositive = (value: unknown): value is number => typeof value === 'number' && value > 0;
  if (!isPositive(height) || height > TALLEST) return `needs a "height" of up to ${TALLEST}`;
  if (!isPositive(stride)) return 'needs a "stride" above 0';
  const [x, y] = Array.isArray(feet) ? (feet as unknown[]) : [];
  if (typeof x !== 'number' || typeof y !== 'number') return 'needs "feet" as [x, y]';
  if (typeof blow !== 'number' || !Number.isInteger(blow) || blow < 0) {
    return 'needs a whole number as "blow"';
  }
  if (attacks > 0 && blow >= attacks) return `has no picture ${blow} for the "blow"`;
  return { height, feet: [x, y], stride, blow };
}

/** The first of these folders that the set has, at this level or a lower one. Null if none. */
export function findArt<Picture>(
  { arts }: ArtSet<Picture>,
  folders: readonly Folder[],
  look: Look,
): { id: string; art: Art<Picture> } | null {
  for (const folder of folders) {
    for (const lower of LOOKS.filter((one) => one <= look).reverse()) {
      const id = `${folder}/${lower}`;
      const art = arts.get(id);
      if (art !== undefined) return { id, art };
    }
  }
  return null;
}

/**
 * Which picture to show, with `phase` from 0 up to 1. The rules decide when a blow lands, always at
 * the same share of an attack, so the pictures before and after it are fitted around that moment.
 */
export function pictureAt(action: string, phase: number, count: number, blow: number): number {
  if (action !== 'attack') return Math.min(count - 1, Math.floor(phase * count));
  if (phase < STRIKE) return Math.min(count - 1, Math.floor((phase / STRIKE) * blow));
  const after = Math.floor(((phase - STRIKE) / (1 - STRIKE)) * (count - blow));
  return Math.min(count - 1, blow + after);
}
