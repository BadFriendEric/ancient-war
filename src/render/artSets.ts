import type { CombatantType, PlayerId } from '../sim';
import { type Look, LOOKS } from './drawings/levels';
import { STRIKE } from './drawings/poses';

// A set of pictures that replaces drawn units, such as renders from Blender. Pictures are at
// art/sets/<set>/<unit>/<level>/<movement>/<number>.webp, and docs/art/ART-SETS.md explains them.

/** The folder of each unit. */
const FOLDERS = {
  'ember-dancer': 'melee',
  'wind-slinger': 'ranged',
  'stone-bearer': 'armored',
  'tide-spear': 'antiArmor',
  stormcaller: 'stormcaller',
  champion: 'champion',
  /** Optional. Without it, both players' champions look the same. */
  'champion-enemy': 'champion',
} as const satisfies Record<string, CombatantType>;
type Folder = keyof typeof FOLDERS;

export const MOVEMENTS = ['idle', 'walk', 'attack'] as const;
export type MovementName = (typeof MOVEMENTS)[number];

/** What `unit.json` says. */
export interface UnitInfo {
  /** How tall a whole picture is on the road, in game pixels, with everything empty around it. */
  height: number;
  /** Where its feet are in every picture, in pixels of the picture from the top left. */
  feet: [number, number];
  /** How far it gets on the road with one round of its walk, in game pixels. */
  stride: number;
  /** The picture of the attack in which the blow lands. The first one is 0. */
  blow: number;
}

/** A unit at one level. `Picture` is an address at first, and then the loaded picture. */
export interface UnitPictures<Picture> extends UnitInfo {
  pictures: Record<MovementName, Picture[]>;
}

/** Units by folder and level, such as `ember-dancer/1`. */
export type ArtSet<Picture> = Map<string, UnitPictures<Picture>>;

/** Taller ones would need too much memory. */
const TALLEST = 400;
const PATH = /art\/sets\/([^/]+)\/([^/]+)\/([^/]+)\/(?:([^/]+)\/)?([^/]+)$/;

interface Entry {
  set: string;
  unit: string;
  movement: string | undefined;
  file: string;
}

function entryOf(path: string): Entry | null {
  const [, set, folder, level, movement, file] = PATH.exec(path) ?? [];
  if (set === undefined || file === undefined) return null;
  return { set, unit: `${folder ?? ''}/${level ?? ''}`, movement, file };
}

export function setNames(paths: readonly string[]): string[] {
  return [...new Set(paths.flatMap((path) => entryOf(path)?.set ?? []))].sort();
}

/**
 * Finds the units of a set. Whatever can't be used is left out and named in `problems`, so that
 * one mistake never hides the rest.
 */
export function readSet(
  name: string,
  /** The address of each picture, by its path. */
  pictures: Readonly<Record<string, string>>,
  /** The contents of each `unit.json`, by its path. */
  infos: Readonly<Record<string, unknown>>,
): { units: ArtSet<string>; problems: string[] } {
  const units: ArtSet<string> = new Map();
  const problems: string[] = [];
  const found = new Map<string, Record<MovementName, { number: number; url: string }[]>>();
  for (const [path, url] of Object.entries(pictures)) {
    const entry = entryOf(path);
    if (entry?.set !== name) continue;
    const number = Number(/^(\d+)\.\w+$/.exec(entry.file)?.[1] ?? NaN);
    const movement = MOVEMENTS.find((one) => one === entry.movement);
    if (movement === undefined || Number.isNaN(number)) {
      problems.push(`${path}: must be a number inside a folder named ${MOVEMENTS.join(', ')}`);
      continue;
    }
    const unit = found.get(entry.unit) ?? { idle: [], walk: [], attack: [] };
    unit[movement].push({ number, url });
    found.set(entry.unit, unit);
  }
  const given = new Map(
    Object.entries(infos).flatMap(([path, info]) => {
      const entry = entryOf(path);
      return entry?.set === name ? [[entry.unit, info] as const] : [];
    }),
  );

  for (const unit of new Set([...found.keys(), ...given.keys()])) {
    const problem = (text: string) => problems.push(`${name}/${unit}: ${text}`);
    const [folder = '', level] = unit.split('/');
    if (!(folder in FOLDERS)) {
      problem(`unknown unit. Use ${Object.keys(FOLDERS).join(', ')}`);
      continue;
    }
    if (!LOOKS.some((look) => String(look) === level)) {
      problem(`the level must be ${LOOKS.join(', ')}`);
      continue;
    }
    const listed = found.get(unit);
    if (listed === undefined || listed.idle.length === 0) {
      problem('has no pictures in "idle"');
      continue;
    }
    const inOrder = (movement: MovementName) =>
      listed[movement].sort((a, b) => a.number - b.number).map(({ url }) => url);
    const idle = inOrder('idle');
    const [walk, attack] = [inOrder('walk'), inOrder('attack')];
    const all = {
      idle,
      walk: walk.length > 0 ? walk : idle,
      attack: attack.length > 0 ? attack : idle,
    };
    const info = checkInfo(given.get(unit), attack.length);
    if (typeof info === 'string') problem(`unit.json ${info}`);
    else units.set(unit, { ...info, pictures: all });
  }
  return { units, problems };
}

/** Returns what is wrong as text. */
function checkInfo(info: unknown, attacks: number): UnitInfo | string {
  if (typeof info !== 'object' || info === null) return 'is missing';
  const { height, feet, stride, blow = 0 } = info as Record<string, unknown>;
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

/** The pictures of a unit, or else those of a lower level. Null if it has to be drawn. */
export function findPictures<Picture>(
  units: ArtSet<Picture>,
  type: CombatantType,
  look: Look,
  player: PlayerId,
): { unit: string; pictures: UnitPictures<Picture> } | null {
  const folders = (Object.keys(FOLDERS) as Folder[]).filter((folder) => FOLDERS[folder] === type);
  // The enemy's own champion comes last in the list.
  if (player === 1) folders.reverse();
  else folders.splice(1);
  for (const folder of folders) {
    for (const lower of LOOKS.filter((one) => one <= look).reverse()) {
      const unit = `${folder}/${lower}`;
      const pictures = units.get(unit);
      if (pictures !== undefined) return { unit, pictures };
    }
  }
  return null;
}

/**
 * Which picture to show, with `phase` from 0 up to 1. The rules decide when a blow lands, always at
 * the same share of an attack, so the pictures before and after it are fitted around that moment.
 */
export function pictureAt(action: MovementName, phase: number, count: number, blow: number) {
  if (action !== 'attack') return Math.min(count - 1, Math.floor(phase * count));
  if (phase < STRIKE) return Math.min(count - 1, Math.floor((phase / STRIKE) * blow));
  const after = Math.floor(((phase - STRIKE) / (1 - STRIKE)) * (count - blow));
  return Math.min(count - 1, blow + after);
}
