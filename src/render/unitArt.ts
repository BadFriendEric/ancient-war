import type { GameObjects, Scene } from 'phaser';
import { type CombatantType, type PlayerId, UNIT_TYPES } from '../sim';
import { type ArtSet, findPictures, MOVEMENTS, pictureAt, type UnitPictures } from './artSets';
import {
  bake,
  bakeLater,
  type Extent,
  type Frame,
  frameAround,
  frameKey,
  type Movement,
} from './bake';
import { drawFigure } from './drawings/drawFigure';
import { drawStormcaller } from './drawings/evolving';
import { type Look, lookOf } from './drawings/levels';
import { drawUnit, type LevelledUnit, strideOfUnit } from './drawings/levelUnits';
import { type Action, poseOf } from './drawings/poses';

/** How large units are on the road. */
export const UNIT_SCALE = 1.3;
/** Makes an ordinary unit about 70 game pixels tall at scale 1. */
const FIGURE_SCALE = 0.35;
/** Texture pixels per game pixel at scale 1. As sharp as the largest units on the road. */
const SHARPNESS = 1.3;
/** The same for pictures from files, which can be sharper on large screens. */
const MOST_SHARPNESS = 1.5;
/** Seconds that the idle movement takes. */
export const IDLE_SECONDS = 2;
/** The cloud of a Stormcaller always takes this long to float up and down. */
const CLOUD_SECONDS = 2;

/** Slow attacks need more pictures. Cloth and flames move for a whole number of seconds. */
const ATTACKS: Record<CombatantType, { count: number; seconds: number }> = {
  melee: { count: 14, seconds: 1 },
  ranged: { count: 18, seconds: 1 },
  armored: { count: 18, seconds: 2 },
  antiArmor: { count: 22, seconds: 2 },
  stormcaller: { count: 14, seconds: 1 },
  champion: { count: 14, seconds: 1 },
};

/** Champions and Stormcallers look the same at every level. */
const SAME: Record<'champion' | 'stormcaller', Extent> = {
  champion: { left: 166, up: 370, right: 220, down: 8 },
  stormcaller: { left: 246, up: 428, right: 360, down: 50 },
};
/**
 * How far each unit reaches in any movement, in the units of its drawing, measured with some room
 * to spare. The large shapes of level 3 would need much more memory if all frames were that big.
 */
const EXTENTS: Record<LevelledUnit, Record<Look, Extent>> = {
  melee: {
    1: { left: 96, up: 221, right: 160, down: 8 },
    2: { left: 174, up: 290, right: 189, down: 17 },
    3: { left: 230, up: 398, right: 250, down: 36 },
  },
  ranged: {
    1: { left: 114, up: 239, right: 166, down: 8 },
    2: { left: 130, up: 272, right: 184, down: 8 },
    3: { left: 188, up: 377, right: 205, down: 13 },
  },
  antiArmor: {
    1: { left: 142, up: 242, right: 230, down: 8 },
    2: { left: 157, up: 283, right: 289, down: 8 },
    3: { left: 219, up: 367, right: 342, down: 26 },
  },
  armored: {
    1: { left: 97, up: 233, right: 139, down: 9 },
    2: { left: 142, up: 294, right: 187, down: 11 },
    3: { left: 184, up: 348, right: 234, down: 31 },
  },
};

function isLevelled(type: CombatantType): type is LevelledUnit {
  return type !== 'champion' && type !== 'stormcaller';
}

interface Sheet {
  key: string;
  frame: Frame;
  /** Texture pixels per unit of the drawing, or per pixel of a file. */
  scale: number;
  movements: () => readonly Movement[];
  /** What a picture is scaled by on the road. */
  size: number;
  /** How far one round of the walk goes on the road, in game pixels. */
  stride: number;
  pictureOf: (action: Action, phase: number) => string;
}

/** Pictures from files, which replace the drawings of some units. */
let artSet: ArtSet<HTMLImageElement> = new Map();

/** Call before the game starts. */
export function useArtSet(units: ArtSet<HTMLImageElement>): void {
  artSet = units;
}

const sheets = new Map<string, Sheet>();

/** Which texture shows a unit at this level. Only champions differ between the players. */
function sheetOf(type: CombatantType, look: Look, player: PlayerId): Sheet {
  const id = `${type}-${look}-${player}`;
  let sheet = sheets.get(id);
  if (sheet === undefined) {
    const found = findPictures(artSet, type, look, player);
    sheet =
      found === null ? drawnSheet(type, look, player) : sheetOfFiles(found.unit, found.pictures);
    sheets.set(id, sheet);
  }
  return sheet;
}

function drawnSheet(type: CombatantType, look: Look, player: PlayerId): Sheet {
  const variant = isLevelled(type) ? `-${look}` : type === 'champion' ? `-${player}` : '';
  const extent = isLevelled(type) ? EXTENTS[type][look] : SAME[type];
  const scale = FIGURE_SCALE * SHARPNESS;
  return {
    key: `unit-${type}${variant}`,
    frame: frameAround(extent, scale),
    scale,
    movements: () => movementsOf(type, look, player),
    size: UNIT_SCALE / SHARPNESS,
    stride: strideOfUnit(type, look) * FIGURE_SCALE * UNIT_SCALE,
    pictureOf: (action, phase) => {
      const count = action === 'attack' ? ATTACKS[type].count : 12;
      return frameKey(action, Math.floor(phase * count));
    },
  };
}

function sheetOfFiles(
  unit: string,
  { height, feet: [x, y], stride, blow, pictures }: UnitPictures<HTMLImageElement>,
): Sheet {
  // They all have the same size. Small ones are never enlarged here.
  const [{ width: right, height: down } = { width: 1, height: 1 }] = pictures.idle;
  const scale = Math.min(1, (height * MOST_SHARPNESS) / down);
  return {
    key: `art-${unit}`,
    frame: frameAround({ left: x, up: y, right: right - x, down: down - y }, scale),
    scale,
    movements: () =>
      MOVEMENTS.map((name) => {
        const files = pictures[name];
        const paint = (g: CanvasRenderingContext2D, phase: number) => {
          const file = files[Math.round(phase * files.length)];
          if (file === undefined) return;
          g.imageSmoothingQuality = 'high';
          g.drawImage(file, -x, -y);
        };
        return { name, count: files.length, paint };
      }),
    size: height / down / scale,
    stride,
    pictureOf: (action, phase) => {
      const movement = MOVEMENTS.find((name) => name === action) ?? 'idle';
      return frameKey(movement, pictureAt(movement, phase, pictures[movement].length, blow));
    },
  };
}

function movementsOf(type: CombatantType, look: Look, player: PlayerId): Movement[] {
  return MOVEMENTS.map((action) => {
    const { count, seconds } =
      action === 'attack' ? ATTACKS[type] : { count: 12, seconds: action === 'idle' ? 2 : 1 };
    return {
      name: action,
      count,
      paint: (g, phase) => {
        if (type === 'stormcaller') {
          drawStormcaller(g, action === 'attack' ? phase : null, phase * CLOUD_SECONDS);
        } else if (type === 'champion') {
          drawFigure(g, type, poseOf(type, action, phase, phase * seconds), undefined, player);
        } else drawUnit(g, type, look, action, phase, phase * seconds);
      },
    };
  });
}

/** Draws every movement of all units at level 1. They stay for the whole session. */
export function createUnitArt(scene: Scene): void {
  const draw = (type: CombatantType, player: PlayerId) => {
    const { key, frame, scale, movements } = sheetOf(type, 1, player);
    bake(scene, key, frame, scale, movements());
  };
  for (const type of UNIT_TYPES) draw(type, 0);
  draw('champion', 0);
  draw('champion', 1);
}

/**
 * Starts to draw how a unit looks at this level, if that hasn't happened yet. All of them together
 * would fill the memory of a phone, and most matches don't need them all.
 */
export function prepareUnitArt(scene: Scene, type: CombatantType, level: number): void {
  const look = lookOf(level);
  // Champions are ready from the start.
  if (type === 'champion') return;
  const { key, frame, scale, movements } = sheetOf(type, look, 0);
  bakeLater(scene, key, frame, scale, movements);
}

/** Positioned by its feet, whatever its size. At scale 1 most units are about 70 game pixels tall. */
export function addUnitArt(
  scene: Scene,
  type: CombatantType,
  level: number,
  player: PlayerId,
  scale: number,
): GameObjects.Image {
  const { key, frame } = sheetOf(type, 1, player);
  const picture = scene.add.image(0, 0, key, frameKey('idle', 0)).setFlipX(player === 1);
  standOnFeet(picture, frame);
  const size = showUnit(picture, type, level, 'idle', 0);
  return picture.setScale((size * scale) / UNIT_SCALE);
}

/**
 * Turns a picture into this unit, with `phase` from 0 up to 1 through its movement. While a level
 * is still being drawn, it wears the look of the one below. Apart from champions, both players'
 * units look the same, so the road marks whose they are. The enemy's pictures are flipped. Returns
 * what to scale the picture by on the road, because not all sheets are equally sharp.
 */
export function showUnit(
  picture: GameObjects.Image,
  type: CombatantType,
  level: number,
  action: Action,
  phase: number,
): number {
  const { textures } = picture.scene;
  const player = picture.flipX ? 1 : 0;
  let look = lookOf(level);
  while (look > 1 && !textures.exists(sheetOf(type, look, player).key)) look = lookOf(look - 1);
  const { key, frame, size, pictureOf } = sheetOf(type, look, player);
  if (picture.texture.key !== key) {
    picture.setTexture(key, frameKey('idle', 0));
    standOnFeet(picture, frame);
  }
  picture.setFrame(pictureOf(action, phase), false, false);
  return size;
}

function standOnFeet(picture: GameObjects.Image, { x, y, width, height }: Frame): void {
  // Flipping turns the picture around its middle, so the feet move to the other side.
  picture.setOrigin((picture.flipX ? width - x : x) / width, y / height);
}

/** How many game pixels one repeat of the walk covers. */
export function walkLength(type: CombatantType, level: number, scale: number): number {
  return (sheetOf(type, lookOf(level), 0).stride * scale) / UNIT_SCALE;
}
