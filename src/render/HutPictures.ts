import type { GameObjects, Scene } from 'phaser';
import type { HutType, PlayerId } from '../sim';
import type { Folder } from './artSets';
import { type FileSheet, fileSheet, standOnFeet } from './fileArt';
import type { HutMove } from './hutMoves';
import type { Point } from './map';
import { bakeLater, CARD_PICTURE, cardOf, isBaked } from './sheets';
import { SIZES } from './sizes';

const BOLT: Folder = 'watchfire-bolt';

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

/** All huts of both players, and what they throw. */
export function hutSheets(): FileSheet[] {
  const types = Object.keys(FOLDERS) as HutType[];
  const huts = types.flatMap((type) => [sheetOf(type, 0), sheetOf(type, 1)]);
  return [...huts, fileSheet([BOLT])].filter((sheet) => sheet !== null);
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
  const picture = scene.add.image(0, 0, cardOf(scene, sheet), CARD_PICTURE);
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
    this.#prepare(sheet);
    return sheet !== null;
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
    const picture = isBaked(sheet.key)
      ? this.#next(sheet.key, sheet.pictureOf(movement, phase))
      : this.#next(cardOf(this.#scene, sheet), CARD_PICTURE);
    // The enemy's look towards you.
    picture.setFlipX(player === 1);
    standOnFeet(picture, sheet.frame);
    picture
      .setPosition(x, y)
      .setScale(sheet.size * size * SIZES.lodge)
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
    return this.#remember('bolt', () => fileSheet([BOLT]));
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
    bakeLater(this.#scene, sheet);
    return isBaked(sheet.key);
  }
}
