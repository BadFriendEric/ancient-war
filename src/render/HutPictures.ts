import type { GameObjects, Scene } from 'phaser';
import type { HutType, PlayerId } from '../sim';
import type { Folder } from './artSets';
import { bake, bakeLater } from './bake';
import { type FileSheet, fileSheet, standOnFeet } from './fileArt';
import type { HutMove } from './hutMoves';
import type { Point } from './map';

/** Without a picture for the enemy, both players' look the same. */
const FOLDERS: Readonly<Record<HutType, readonly [Folder, Folder?]>> = {
  watchfire: ['watchfire', 'watchfire-enemy'],
  healingPool: ['healing-pool', 'healing-pool-enemy'],
  warDrums: ['war-drums'],
  thunderhead: ['thunderhead', 'thunderhead-enemy'],
  beastNest: ['beast-nest', 'beast-nest-enemy'],
  sleepingGiant: ['sleeping-giant', 'sleeping-giant-enemy'],
  mirrorPool: ['mirror-pool', 'mirror-pool-enemy'],
  skySling: ['sky-sling'],
};

function sheetOf(type: HutType, player: PlayerId): FileSheet | null {
  const [own, enemy] = FOLDERS[type];
  return fileSheet(player === 1 && enemy !== undefined ? [enemy, own] : [own]);
}

const CARD = 'card';

/**
 * Draws one picture of a hut at once, and returns its key. Cards need no more, because the rest
 * take much memory and most huts are never built. On the land it stands in until the rest is drawn.
 */
function cardOf(scene: Scene, { key, frame, scale, movements }: FileSheet): string | null {
  const card = `${key}-card`;
  if (scene.textures.exists(card)) return card;
  const all = movements();
  const idle = all.find(({ name }) => name === 'idle') ?? all[0];
  if (idle === undefined) return null;
  bake(scene, card, frame, scale, [{ name: CARD, count: 1, paint: idle.paint }]);
  return card;
}

/** A hut for its card, at most this tall and wide, or `null` if the chosen style has no picture. */
export function addHutPicture(
  scene: Scene,
  type: HutType,
  tall: number,
  wide: number,
): GameObjects.Image | null {
  const sheet = sheetOf(type, 0);
  if (sheet === null) return null;
  const { frame } = sheet;
  const key = cardOf(scene, sheet);
  if (key === null) return null;
  const picture = scene.add.image(0, 0, key, `${CARD}0`);
  picture.setScale(Math.min(tall / frame.y, wide / frame.width));
  standOnFeet(picture, frame);
  return picture;
}

/**
 * Shows huts with the pictures of the chosen style, if it has any. Every frame, call `begin`, then
 * `show` and `bolt` for all there is, and then `end`.
 */
export class HutPictures {
  readonly #scene: Scene;
  readonly #sheets = new Map<string, FileSheet | null>();
  readonly #pictures: GameObjects.Image[] = [];
  #used = 0;

  constructor(scene: Scene) {
    this.#scene = scene;
  }

  begin(): void {
    this.#used = 0;
  }

  end(): void {
    for (const picture of this.#pictures.slice(this.#used)) picture.setVisible(false);
  }

  /** Whether the style has pictures of this hut. If they aren't drawn yet, this starts it. */
  isReady(type: HutType, player: PlayerId): boolean {
    if (type === 'watchfire') this.#prepare(this.#bolt());
    const sheet = this.#sheet(type, player);
    return this.#prepare(sheet) || (sheet !== null && cardOf(this.#scene, sheet) !== null);
  }

  /** Call only when `isReady`. `x` and `y` are its foot. */
  show(
    type: HutType,
    player: PlayerId,
    { x, y }: Point,
    size: number,
    { movement, phase }: HutMove,
    depth: number,
  ): void {
    const sheet = this.#sheet(type, player);
    if (sheet === null) return;
    const picture = this.#scene.textures.exists(sheet.key)
      ? this.#next(sheet.key, sheet.pictureOf(movement, phase))
      : this.#next(`${sheet.key}-card`, `${CARD}0`);
    // The enemy's look towards you.
    picture.setFlipX(player === 1);
    standOnFeet(picture, sheet.frame);
    picture
      .setPosition(x, y)
      .setScale(sheet.size * size)
      .setRotation(0)
      .setDepth(depth);
  }

  /** The fire that a Watchfire throws. Returns whether there is a picture of it. */
  bolt({ x, y }: Point, turn: number, phase: number, size: number, depth: number): boolean {
    const sheet = this.#bolt();
    if (sheet === null || !this.#prepare(sheet)) return false;
    const picture = this.#next(sheet.key, sheet.pictureOf('idle', phase)).setFlipX(false);
    standOnFeet(picture, sheet.frame);
    picture
      .setPosition(x, y)
      .setScale(sheet.size * size)
      .setRotation(turn)
      .setDepth(depth);
    return true;
  }

  #next(key: string, frame: string): GameObjects.Image {
    const picture = (this.#pictures[this.#used] ??= this.#scene.add.image(0, 0, key));
    this.#used += 1;
    return picture.setTexture(key, frame).setVisible(true);
  }

  #sheet(type: HutType, player: PlayerId): FileSheet | null {
    return this.#remember(`${type}-${player}`, () => sheetOf(type, player));
  }

  #bolt(): FileSheet | null {
    return this.#remember('bolt', () => fileSheet(['watchfire-bolt']));
  }

  #remember(id: string, find: () => FileSheet | null): FileSheet | null {
    let sheet = this.#sheets.get(id);
    if (sheet === undefined) {
      sheet = find();
      this.#sheets.set(id, sheet);
    }
    return sheet;
  }

  #prepare(sheet: FileSheet | null): boolean {
    if (sheet === null) return false;
    const { key, frame, scale, movements } = sheet;
    if (this.#scene.textures.exists(key)) return true;
    bakeLater(this.#scene, key, frame, scale, movements);
    return false;
  }
}
