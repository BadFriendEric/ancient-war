import type { GameObjects } from 'phaser';
import type { CombatantType, ElementType, Gift, PowerId, PowerKind } from '../sim';
import { type Art, type ArtSet, findArt, type Folder, pictureAt } from './artSets';
import type { BuildTab } from './buildTabs';
import { type Extent, type Frame, frameAround, frameKey, type Movement } from './bake';
import { type ClashDrawings, USUAL_CLASH } from './drawings/clash';
import type { RelicCard } from './drawings/relics';
import type { GiftEffect } from './drawings/fine/giftEffects';
import { useIcons } from './drawings/icons';
import type { Land } from './drawings/land';
import type { Picture } from './drawings/sparks';
import type { Look } from './drawings/levels';
import { FLIGHT_TICKS } from './unitMotion';

/** Pictures from files that are sharper than this on a small screen only take memory. */
const MOST_SHARPNESS = 1.5;

/** One thing in another style that the game draws itself. */
export interface DrawnArt {
  /** How far it reaches in any movement, in the units of its drawing. */
  extent: Extent;
  /** Game pixels per unit of the drawing. */
  scale: number;
  /** Texture pixels per game pixel. */
  sharpness: number;
  /** How far one round of its walk goes, in game pixels. */
  stride: number;
  /** The first one is shown instead of movements that are missing. */
  movements: readonly Movement[];
}

/** The cards of an Ascension, if their pictures are painted ahead instead of again and again. */
export interface RelicArt {
  /** From the top left corner of a card. */
  extent: Extent;
  /** How long one round takes. */
  seconds: number;
  picture: (power: PowerId, kind: PowerKind, element: ElementType | null) => Movement;
  /** Everything around the picture, which shows through it. */
  paintFrame: (g: CanvasRenderingContext2D, card: RelicCard) => void;
}

type Reach = { readonly x: number; readonly up: number };

/** A weapon that flies as one picture of its own, for one type of unit. Lengths are game pixels. */
export interface Thrown {
  /** How many ticks it flies. It leaves that much earlier, so that it arrives with its damage. */
  ticks: number;
  /** Everything it needs, for the texture of all effects. */
  pictures: readonly Picture[];
  /** The name of the picture for a level. With `frames`, a number comes after it. */
  pictureOf: (level: number) => string;
  frames?: number;
  /** Where it leaves the hand, in front of the feet and above them. */
  hand: (level: number) => Reach;
  /** How high it flies above a straight line. */
  high: number;
  /** Degrees in a second. Without it, it points to where it flies. */
  spin?: number;
  /** A streak behind it that ends in the middle of this picture. */
  streak?: string;
  /** It flies back, and is there again this share of the attack after it left. */
  returns?: { after: number; high: number; hand: (level: number) => Reach };
}

/** A whole style of drawings that replaces the usual ones, like a set of files. */
export interface DrawnStyle {
  /** Null for what this style doesn't have. Only units wear a gift, and not in every style. */
  artOf: (folder: Folder, look: Look, gift?: Gift | null) => DrawnArt | null;
  paintLand: (g: CanvasRenderingContext2D, land: Land) => void;
  /** What stands around the Spirit Tree, on top of the land. Without it, the usual village. */
  paintVillage?: (g: CanvasRenderingContext2D) => void;
  /** Pieces of battle effects that replace the usual ones with the same names. */
  effects?: readonly Picture[];
  /** What units throw, if it is a picture of its own instead of the usual effects. */
  thrown?: Partial<Record<CombatantType, Thrown>>;
  /** How far above its feet the health bar of a champion without a relic is, if it isn't as tall as usual. */
  championBar?: number;
  /** What surrounds those with gifts, with the same names as the usual ones. */
  giftEffects?: readonly GiftEffect[];
  clash?: ClashDrawings;
  /** The signs of the elements, 28 tall around the middle. */
  paintIcon?: (g: CanvasRenderingContext2D, element: ElementType) => void;
  /** The signs of the building menu, 52 tall around the middle. */
  paintTabIcon?: (g: CanvasRenderingContext2D, tab: BuildTab) => void;
  relics?: RelicArt;
  /** Heads for cards and small signs, where a whole body would be too small to see. */
  paintPortrait?: (g: CanvasRenderingContext2D, folder: Folder) => void;
  /** An eagle from above that flies to the right, 124 wide. `flap` goes from -1 to 1. */
  paintEagle?: (g: CanvasRenderingContext2D, flap: number) => void;
  /** Only if it is dark: what the stones of a fallen castle are multiplied by. Light on the ground is soft then. */
  night?: { ruin: number };
}

/** Something from a set or another style, ready to be put into a texture like a drawing. */
export interface FileSheet {
  key: string;
  frame: Frame;
  /** Texture pixels per pixel of the file. */
  scale: number;
  movements: () => readonly Movement[];
  /** What a picture is scaled by in the game. */
  size: number;
  stride: number;
  /** Whether it has pictures of its own for a movement. */
  has: (movement: string) => boolean;
  /** How many pictures a movement has. */
  count: (movement: string) => number;
  /** The name of the picture to show, with `phase` from 0 up to 1. */
  pictureOf: (movement: string, phase: number) => string;
}

/** Replaces drawings. Empty unless someone chose a set in testing mode. */
let current: ArtSet<HTMLImageElement> = { arts: new Map(), land: null };

let style: DrawnStyle | null = null;

/** Call before the game starts. */
export function useArtSet(set: ArtSet<HTMLImageElement>): void {
  current = set;
}

/** The same for a style that the game draws itself. Null for the drawings of version 1. */
export function useDrawnStyle(chosen: DrawnStyle | null): void {
  style = chosen;
  useIcons(chosen?.paintIcon ?? null);
}

export const drawnStyle = (): DrawnStyle | null => style;

/** How many ticks before its damage a unit throws its weapon. 0 for everyone who doesn't. */
export const flightTicks = (type: CombatantType): number =>
  style?.thrown?.[type]?.ticks ?? (type === 'ranged' ? FLIGHT_TICKS : 0);

export const clashDrawings = (): ClashDrawings => style?.clash ?? USUAL_CLASH;

/** The background of the set, or null if the land has to be drawn. */
export const landFile = (): HTMLImageElement | null => current.land;

/** The first of these that the set has, or null if it has to be drawn. */
export function fileSheet(folders: readonly Folder[], look: Look = 1): FileSheet | null {
  for (const folder of style === null ? [] : folders) {
    const art = style?.artOf(folder, look) ?? null;
    if (art !== null) return drawnSheet(`${folder}/${look}`, art);
  }
  const found = findArt(current, folders, look);
  return found === null ? null : sheetOf(found.id, found.art);
}

/** Whoever has this gift, or null if nobody wears gifts in this style. Then a sign has to show it. */
export function giftedSheet(folder: Folder, look: Look, gift: Gift): FileSheet | null {
  const art = style?.artOf(folder, look, gift) ?? null;
  return art === null ? null : drawnSheet(`${folder}/${look}/${gift}`, art);
}

/** Something in this style, whichever one was chosen. */
export function sheetIn(
  { artOf }: DrawnStyle,
  folder: Folder,
  gift: Gift | null = null,
): FileSheet | null {
  const art = artOf(folder, 1, gift);
  const id = gift === null ? `${folder}/1` : `${folder}/1/${gift}`;
  return art === null ? null : drawnSheet(id, art);
}

function drawnSheet(
  id: string,
  { extent, scale, sharpness, stride, movements }: DrawnArt,
): FileSheet {
  const find = (name: string) => movements.find((one) => one.name === name);
  const of = (name: string) => find(name) ?? movements[0] ?? { name, count: 1 };
  return {
    key: `style-${id}`,
    frame: frameAround(extent, scale * sharpness),
    scale: scale * sharpness,
    movements: () => movements,
    size: 1 / sharpness,
    stride,
    has: (movement) => find(movement) !== undefined,
    count: (movement) => of(movement).count,
    pictureOf: (movement, phase) => {
      const { name, count } = of(movement);
      return frameKey(name, Math.min(count - 1, Math.floor(phase * count)));
    },
  };
}

function sheetOf(
  id: string,
  { height, feet: [x, y], stride, blow, pictures }: Art<HTMLImageElement>,
): FileSheet {
  const of = (movement: string) => pictures[movement] ?? pictures['idle'] ?? [];
  // They all have the same size. Small ones are never enlarged here.
  const [{ width: right, height: down } = { width: 1, height: 1 }] = of('idle');
  const scale = Math.min(1, (height * MOST_SHARPNESS) / down);
  return {
    key: `art-${id}`,
    frame: frameAround({ left: x, up: y, right: right - x, down: down - y }, scale),
    scale,
    movements: () =>
      Object.entries(pictures).map(([name, files]) => ({
        name,
        count: files.length,
        paint: (g, phase) => {
          const file = files[Math.round(phase * files.length)];
          if (file === undefined) return;
          g.imageSmoothingQuality = 'high';
          g.drawImage(file, -x, -y);
        },
      })),
    size: height / down / scale,
    stride,
    has: (movement) => pictures[movement] !== undefined,
    count: (movement) => of(movement).length,
    pictureOf: (movement, phase) =>
      frameKey(movement, pictureAt(movement, phase, of(movement).length, blow)),
  };
}

/** Places a picture by where it touches the ground, also when it is flipped. */
export function standOnFeet(picture: GameObjects.Image, { x, y, width, height }: Frame): void {
  // Flipping turns the picture around its middle, so the feet move to the other side.
  picture.setOrigin((picture.flipX ? width - x : x) / width, y / height);
}
