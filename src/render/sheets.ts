import { type Scene, Textures } from 'phaser';
import {
  type Frame,
  frameKey,
  type Painted,
  paintSheet,
  paintStill,
  picturesOf,
  type Recipe,
} from './bake';
import type { Place } from './packing';

// Every sheet of pictures has a texture with a frame for each of them, which stays for the whole session. What those
// frames show comes and goes: nothing, a single still picture, or the whole sheet. So whoever holds a frame never has to
// know about it.

interface Sheet {
  recipe: Recipe;
  texture: Textures.Texture;
  /** In the order of `picturesOf`. */
  frames: Textures.Frame[];
  /** The first picture, if it is shown until the whole sheet is there. */
  still: { source: Textures.TextureSource; place: Place } | null;
  whole: Textures.TextureSource | null;
  isRequested: boolean;
}

interface Job {
  sheet: Sheet;
  rank: number;
  steps: Generator<undefined, Painted | null>;
}

/** Textures stay for the whole session, so this does too. A new match goes on where it was. */
const sheets = new Map<string, Sheet>();
/** The one that is being drawn comes first. */
const jobs: Job[] = [];
/** Before all ranks: pictures that someone is waiting for. */
const URGENT = -1;

const NOTHING: Place = { x: 0, y: 0, left: 0, top: 0, width: 1, height: 1 };

function sheetFor(scene: Scene, recipe: Recipe): Sheet | null {
  const { key, frame } = recipe;
  const known = sheets.get(key);
  if (known !== undefined) return known;
  const empty = emptySource(scene);
  const texture = scene.textures.create(key, []);
  if (texture === null || empty === undefined) return null;
  texture.source = [empty];
  const frames = picturesOf(recipe.movements()).flatMap(
    (name) => texture.add(name, 0, 0, 0, frame.width, frame.height) ?? [],
  );
  const sheet = { recipe, texture, frames, still: null, whole: null, isRequested: false };
  sheets.set(key, sheet);
  showStill(scene, sheet);
  return sheet;
}

/** Phaser has an empty picture for everyone. */
const emptySource = ({ textures }: Scene) => textures.get('__DEFAULT').source[0];

/** Lets a frame show this part of a texture, as if nothing had been cut off. */
function cut(
  part: Textures.Frame,
  source: Textures.TextureSource,
  { x, y, left, top, width, height }: Place,
  whole: Frame,
): void {
  part.source = source;
  part.setSize(width, height, x, y);
  part.setTrim(whole.width, whole.height, left, top, width, height);
}

function showStill(scene: Scene, { frames, still, recipe }: Sheet): void {
  const source = still?.source ?? emptySource(scene);
  if (source === undefined) return;
  for (const part of frames) cut(part, source, still?.place ?? NOTHING, recipe.frame);
}

function showWhole(sheet: Sheet, { canvas, places }: Painted): void {
  const source = new Textures.TextureSource(sheet.texture, canvas);
  sheet.whole = source;
  sheet.frames.forEach((part, i) => {
    cut(part, source, places[i] ?? NOTHING, sheet.recipe.frame);
  });
}

function request(sheet: Sheet, rank: number): void {
  if (sheet.isRequested) return;
  sheet.isRequested = true;
  const job = { sheet, rank, steps: paintSheet(sheet.recipe) };
  // Behind everything that is at least as important.
  const at = jobs.findIndex((one) => one.rank > rank);
  jobs.splice(at === -1 ? jobs.length : at, 0, job);
}

/** Whether a sheet has anything to show: the whole sheet, or its still picture until then. */
export function isBaked(key: string): boolean {
  const sheet = sheets.get(key);
  return sheet !== undefined && (sheet.whole !== null || sheet.still !== null);
}

/** Draws a sheet at once, if nobody has done that yet. */
export function bake(scene: Scene, recipe: Recipe): void {
  const sheet = sheetFor(scene, recipe);
  if (sheet === null || sheet.whole !== null) return;
  sheet.isRequested = true;
  const steps = paintSheet(recipe);
  let step = steps.next();
  while (step.done !== true) step = steps.next();
  if (step.value !== null) showWhole(sheet, step.value);
}

/** Draws a sheet during the next frames. Until then `isBaked` is false. Asking again does nothing. */
export function bakeLater(scene: Scene, recipe: Recipe): void {
  const sheet = sheetFor(scene, recipe);
  if (sheet !== null) request(sheet, URGENT);
}

/**
 * Draws only the first picture now, and shows it for all the others until they are drawn during the
 * next frames. So the game starts quickly, and everything begins to move soon after. A lower `rank`
 * has its turn earlier.
 */
export function bakeStill(scene: Scene, recipe: Recipe, rank: number): void {
  const sheet = sheetFor(scene, recipe);
  if (sheet === null || isBaked(recipe.key)) return;
  const painted = paintStill(recipe);
  const [place] = painted?.places ?? [];
  if (painted && place) {
    sheet.still = { source: new Textures.TextureSource(sheet.texture, painted.canvas), place };
    showStill(scene, sheet);
  }
  request(sheet, rank);
}

/** Call every frame. Draws at least one waiting picture, and stops after about this long. */
export function bakeWaiting(ms: number): void {
  const until = performance.now() + ms;
  do {
    const [job] = jobs;
    if (job === undefined) return;
    const step = job.steps.next();
    if (step.done === true) {
      jobs.splice(jobs.indexOf(job), 1);
      if (step.value !== null && job.sheet.whole === null) showWhole(job.sheet, step.value);
      // Handing over a texture takes a while too, so that is enough for this frame.
      return;
    }
  } while (performance.now() < until);
}

/** A texture with only the first picture of a sheet, for cards. Returns its key. */
export function cardOf(scene: Scene, recipe: Recipe): string {
  const key = `${recipe.key}-card`;
  const movements = () => {
    const all = recipe.movements();
    const one = all.find(({ name }) => name === 'idle') ?? all[0];
    return one === undefined ? [] : [{ ...one, name: CARD, count: 1 }];
  };
  bake(scene, { ...recipe, key, movements });
  return key;
}
const CARD = 'card';
/** The only picture of a card. */
export const CARD_PICTURE = frameKey(CARD, 0);
