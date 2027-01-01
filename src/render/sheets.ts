import { Renderer, type Scene, Textures } from 'phaser';
import {
  type Frame,
  frameKey,
  type MovingRecipe,
  type Painted,
  paintSheet,
  paintStill,
  type Recipe,
  type Shot,
  shotsOf,
} from './bake';
import type { Place } from './packing';
import {
  loadPaintedStyle,
  loadPicture,
  type PaintedName,
  type PaintedStyle,
  numbersOf,
  placeAt,
  type Places,
} from './pictures';

// Every sheet of pictures has a texture with a frame for each of them, which stays for the whole session. What those
// frames show comes and goes: nothing, a single still picture, or the whole sheet. So whoever holds a frame never has to
// know about it. Sheets come from files that the build painted ahead. What has no file is drawn here, while the game runs.

type Source = Textures.TextureSource;

interface Sheet {
  recipe: Recipe;
  shots: readonly Shot[];
  texture: Textures.Texture;
  /** In the order of `shots`. */
  frames: Textures.Frame[];
  /** The first picture, if it is shown until the whole sheet is there. */
  still: { source: Source; place: Place } | null;
  whole: Source | null;
  isRequested: boolean;
  /** What the build painted ahead. Null if there is nothing, or if it couldn't be loaded. */
  file: { file: string; places: Places } | null;
}

interface Job {
  sheet: Sheet;
  rank: number;
  /** Only for sheets that are drawn here. */
  steps: ReturnType<typeof paintSheet> | null;
}

/** Textures stay for the whole session, so this does too. A new match goes on where it was. */
const sheets = new Map<string, Sheet>();
/** What is needed, the most important first. */
const jobs: Job[] = [];
/** How many files are on their way, and those that arrived. */
let loading = 0;
const arrived: (() => void)[] = [];
/** More at once would only make the first one later. */
const MOST_LOADING = 4;
/** Before all ranks: pictures that someone is waiting for. */
const URGENT = -1;

/** What the build painted for the chosen style, and the page with everything for the start. */
let painted: { style: PaintedStyle; start: Source } | null = null;

const NOTHING: Place = { x: 0, y: 0, left: 0, top: 0, width: 1, height: 1 };

/**
 * Opens what the build painted ahead for this style. Call it before anything is drawn. Without it, or
 * if it can't be loaded, the game draws everything itself.
 */
export async function openPictures(scene: Scene, name: PaintedName | null): Promise<void> {
  if (name === null || painted !== null) return;
  try {
    const style = await loadPaintedStyle(name);
    if (style === null) return;
    const picture = await loadPicture(style.start.file, isWebGL(scene));
    const texture = scene.textures.create('start', []);
    if (texture !== null) painted = { style, start: upload(scene, texture, picture) };
  } catch (error) {
    console.warn('The pictures could not be loaded, so they are drawn instead.', error);
  }
}

const isWebGL = ({ game: { renderer } }: Scene) => renderer instanceof Renderer.WebGL.WebGLRenderer;

/** Hands pixels to the graphics card, and forgets its own copy of them, which would take as much memory. */
function upload(
  { game: { renderer } }: Scene,
  texture: Textures.Texture,
  picture: HTMLCanvasElement | ImageBitmap | HTMLImageElement,
): Source {
  if (!(renderer instanceof Renderer.WebGL.WebGLRenderer) || picture instanceof HTMLImageElement) {
    return new Textures.TextureSource(texture, picture as HTMLImageElement);
  }
  const { gl } = renderer;
  const { width, height } = picture;
  // `loadPicture` has already turned bitmaps around.
  const isReady = picture instanceof ImageBitmap;
  const made = renderer.createTexture2D(
    0,
    gl.LINEAR,
    gl.LINEAR,
    gl.CLAMP_TO_EDGE,
    gl.CLAMP_TO_EDGE,
    gl.RGBA,
    picture,
    width,
    height,
    !isReady,
    false,
    !isReady,
  );
  // Phaser would keep it to fill the texture again after the browser lost it. `refill` does that.
  made.pixels = null;
  if (isReady) picture.close();
  else picture.width = picture.height = 0;
  return new Textures.TextureSource(texture, made, width, height);
}

function sheetFor(scene: Scene, recipe: Recipe): Sheet | null {
  const { key } = recipe;
  const known = sheets.get(key);
  if (known !== undefined) return known;
  const texture = scene.textures.create(key, []);
  if (texture === null) return null;
  const shots = shotsOf(recipe);
  texture.source = [emptySource(scene)];
  const frames = shots.flatMap(
    ({ name, frame }) => texture.add(name, 0, 0, 0, frame.width, frame.height) ?? [],
  );
  const file = painted?.style.sheets[key] ?? null;
  const sheet: Sheet = {
    ...{ recipe, shots, texture, frames, still: null, whole: null, isRequested: false },
    file: file?.places.length === shots.length * 6 ? file : null,
  };
  sheets.set(key, sheet);
  const start = painted?.style.start.places[key];
  const place = placeAt(start, 0);
  if (painted !== null && start !== undefined && place !== null) {
    sheet.still = { source: painted.start, place };
    if (start.length === shots.length * 6) showWhole(sheet, painted.start, start);
  }
  if (sheet.whole === null) showStill(scene, sheet);
  return sheet;
}

/** Phaser has an empty picture for everyone. */
function emptySource({ textures }: Scene): Source {
  const [source] = textures.get('__DEFAULT').source;
  if (source === undefined) throw new Error('Phaser has no empty texture.');
  return source;
}

/** Lets a frame show this part of a texture, as if nothing had been cut off. */
function cut(
  part: Textures.Frame,
  source: Source,
  { x, y, left, top, width, height }: Place,
  whole: Frame,
): void {
  part.source = source;
  part.setSize(width, height, x, y);
  part.setTrim(whole.width, whole.height, left, top, width, height);
}

function showStill(scene: Scene, { frames, still, shots }: Sheet): void {
  const source = still?.source ?? emptySource(scene);
  frames.forEach((part, i) => {
    const whole = shots[i]?.frame;
    if (whole) cut(part, source, still?.place ?? NOTHING, whole);
  });
}

function showWhole(sheet: Sheet, source: Source, places: Places): void {
  sheet.whole = source;
  sheet.frames.forEach((part, i) => {
    const whole = sheet.shots[i]?.frame;
    if (whole) cut(part, source, placeAt(places, i) ?? NOTHING, whole);
  });
}

function showPainted(scene: Scene, sheet: Sheet, made: Painted): void {
  if (sheet.whole !== null) return;
  showWhole(sheet, upload(scene, sheet.texture, made.canvas), numbersOf(made.places));
}

function request(sheet: Sheet, rank: number): void {
  if (sheet.isRequested || sheet.whole !== null) return;
  sheet.isRequested = true;
  // Behind everything that is at least as important.
  const at = jobs.findIndex((one) => one.rank > rank);
  jobs.splice(at === -1 ? jobs.length : at, 0, { sheet, rank, steps: null });
}

/** Whether a sheet has anything to show: the whole sheet, or its still picture until then. */
export function isBaked(key: string): boolean {
  const sheet = sheets.get(key);
  return sheet !== undefined && (sheet.whole !== null || sheet.still !== null);
}

/** Whether all pictures of a sheet are there. */
export const isWhole = (key: string): boolean => (sheets.get(key)?.whole ?? null) !== null;

/**
 * For what has to be there at once. It is drawn now, unless the build painted it. Then it may take a
 * moment to load: `isWhole` tells when it is there.
 */
export function bake(scene: Scene, recipe: Recipe): void {
  const sheet = sheetFor(scene, recipe);
  if (sheet === null || sheet.whole !== null) return;
  if (sheet.file !== null) {
    request(sheet, URGENT);
    return;
  }
  const steps = paintSheet(recipe);
  let step = steps.next();
  while (step.done !== true) step = steps.next();
  if (step.value !== null) showPainted(scene, sheet, step.value);
}

/** Gets a sheet during the next frames. Until then `isBaked` is false. Asking again does nothing. */
export function bakeLater(scene: Scene, recipe: Recipe, rank: number = URGENT): void {
  const sheet = sheetFor(scene, recipe);
  if (sheet !== null) request(sheet, rank);
}

/**
 * Shows only the first picture now, also for all the others until the whole sheet is there. So the
 * game starts quickly, and everything begins to move soon after. A lower `rank` has its turn earlier.
 */
export function bakeStill(scene: Scene, recipe: Recipe, rank: number): void {
  const sheet = sheetFor(scene, recipe);
  if (sheet === null) return;
  if (!isBaked(recipe.key)) {
    const made = paintStill(recipe);
    const [place] = made?.places ?? [];
    if (made && place) {
      // Small, so Phaser may keep its copy.
      const source = new Textures.TextureSource(sheet.texture, made.canvas);
      sheet.still = { source, place };
      showStill(scene, sheet);
    }
  }
  request(sheet, rank);
}

/** Resolves once all pictures of this sheet are there. */
export async function wholeSheet(scene: Scene, recipe: Recipe): Promise<void> {
  bake(scene, recipe);
  while (sheets.has(recipe.key) && !isWhole(recipe.key)) {
    work(scene, 50);
    await new Promise((resolve) => setTimeout(resolve, 4));
  }
}

/** Call every frame. Gets at least one waiting sheet further, and stops after about this long. */
export function bakeWaiting(scene: Scene, ms: number): void {
  work(scene, ms);
}

function work(scene: Scene, ms: number): void {
  loadNext(scene);
  const finish = arrived.shift();
  if (finish !== undefined) {
    // Handing over a texture takes a while, so that is enough for this frame.
    finish();
    return;
  }
  const until = performance.now() + ms;
  do {
    const job = jobs.find(({ sheet }) => sheet.file === null);
    if (job === undefined) return;
    job.steps ??= paintSheet(job.sheet.recipe);
    const step = job.steps.next();
    if (step.done === true) {
      jobs.splice(jobs.indexOf(job), 1);
      job.sheet.isRequested = false;
      if (step.value !== null) showPainted(scene, job.sheet, step.value);
      return;
    }
  } while (performance.now() < until);
}

/** Starts to load the next files, if not enough are on their way. */
function loadNext(scene: Scene): void {
  while (loading < MOST_LOADING) {
    const at = jobs.findIndex(({ sheet }) => sheet.file !== null);
    const [job] = at === -1 ? [] : jobs.splice(at, 1);
    if (job === undefined) return;
    loading += 1;
    void load(scene, job);
  }
}

async function load(scene: Scene, { sheet, rank }: Job): Promise<void> {
  const { file } = sheet;
  if (file === null) return;
  try {
    const picture = await loadPicture(file.file, isWebGL(scene));
    arrived.push(() => {
      sheet.isRequested = false;
      if (sheet.whole === null) {
        showWhole(sheet, upload(scene, sheet.texture, picture), file.places);
      }
    });
  } catch (error) {
    console.warn(`${sheet.recipe.key} could not be loaded, so it is drawn instead.`, error);
    sheet.file = null;
    sheet.isRequested = false;
    request(sheet, rank);
  } finally {
    loading -= 1;
  }
}

/** A sheet with only the first picture of another one, for cards. */
export function cardRecipe(recipe: MovingRecipe): MovingRecipe {
  const movements = () => {
    const all = recipe.movements();
    const one = all.find(({ name }) => name === 'idle') ?? all[0];
    return one === undefined ? [] : [{ ...one, name: CARD, count: 1 }];
  };
  return { ...recipe, key: `${recipe.key}-card`, movements };
}
const CARD = 'card';
/** The only picture of a card. */
export const CARD_PICTURE = frameKey(CARD, 0);

/** The key of a texture with only the first picture of a sheet. */
export function cardOf(scene: Scene, recipe: MovingRecipe): string {
  const card = cardRecipe(recipe);
  bake(scene, card);
  return card.key;
}
