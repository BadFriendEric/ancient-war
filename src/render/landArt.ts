import type { GameObjects, Scene } from 'phaser';
import {
  ELEMENTS,
  type ElementType,
  isSpecial,
  SPECIAL_TYPES,
  type SpecialType,
  UNIT_TYPES,
  type UnitType,
} from '../sim';
import type { Folder } from './artSets';
import { BUILD_TABS, type BuildTab } from './buildTabs';
import {
  type Extent,
  type Frame,
  frameAround,
  frameKey,
  type Movement,
  type MovingRecipe,
  RANKS,
} from './bake';
import {
  drawChampionLodge,
  drawEmptyPlot,
  drawStronghold,
  LOOP_SECONDS,
} from './drawings/buildings';
import { drawStormLodge } from './drawings/evolving';
import { drawIcon } from './drawings/icons';
import { drawLevelLodge } from './drawings/levelLodges';
import { type Look, lookOf, LOOKS } from './drawings/levels';
import { drawTabIcon } from './drawings/marks';
import type { LevelledUnit } from './drawings/levelUnits';
import { FINE } from './drawings/fine/set';
import { drawSite } from './drawings/sites';
import { drawnStyle, fileSheet, sheetIn } from './fileArt';
import { SIZES } from './sizes';
import { bake, bakeLater, bakeStill, isBaked } from './sheets';

type LodgePicture = `${LevelledUnit}-${Look}` | 'stormcaller' | SpecialType;
export type LandPicture =
  LodgePicture | ElementType | 'championLodge' | 'castle0' | 'castle1' | 'emptyPlot';

/** The name of the only movement, also in an art set. */
const LOOP = 'idle';
const LOOP_FRAMES = 16;
const iconKey = (icon: ElementType) => `icon-${icon}`;

const PLOT: Frame = { width: 160, height: 136, x: 74, y: 118 };
/** How large lodges are drawn. */
export const LODGE_SCALE = 0.35;
/** How far each lodge reaches from its doorstep, in the units of its drawing, with room to spare. */
const PLAIN: Extent = { left: 158, up: 212, right: 158, down: 36 };
const EXTENTS: Record<LevelledUnit, Record<Look, Extent>> = {
  melee: {
    1: PLAIN,
    2: { left: 186, up: 307, right: 186, down: 36 },
    3: { left: 198, up: 340, right: 198, down: 36 },
  },
  ranged: {
    1: PLAIN,
    2: { left: 186, up: 284, right: 190, down: 36 },
    3: { left: 209, up: 343, right: 201, down: 36 },
  },
  antiArmor: {
    1: PLAIN,
    2: { left: 200, up: 274, right: 200, down: 38 },
    3: { left: 283, up: 342, right: 211, down: 40 },
  },
  armored: {
    1: PLAIN,
    2: { left: 194, up: 262, right: 194, down: 36 },
    3: { left: 212, up: 348, right: 212, down: 36 },
  },
};
/** Its thundercloud floats high above it. */
const STORM: Extent = { left: 186, up: 354, right: 186, down: 36 };
const LODGES = new Map<LandPicture, Frame>([
  ['stormcaller', frameAround(STORM, LODGE_SCALE)],
  ...(['melee', 'ranged', 'antiArmor', 'armored'] as const).flatMap((type) =>
    LOOKS.map(
      (look) => [`${type}-${look}`, frameAround(EXTENTS[type][look], LODGE_SCALE)] as const,
    ),
  ),
]);
const SITE: Frame = { width: 136, height: 122, x: 66, y: 100 };
const CASTLE: Frame = { width: 190, height: 162, x: 95, y: 142 };
export const CASTLE_SCALE = 0.4;
const ICON: Frame = { width: 72, height: 72, x: 36, y: 36 };
/** Texture pixels per game pixel, so that they stay sharp on large screens. */
const ICON_SHARPNESS = 2;
/** The symbols of the building menu's tabs are about 52 game pixels tall. */
const TAB_ICON = frameAround({ left: 32, up: 32, right: 32, down: 32 }, ICON_SHARPNESS);
const tabKey = (tab: BuildTab) => `tab-${tab}`;

type Paint = (g: CanvasRenderingContext2D, time: number) => void;

const loop = (paint: Paint, count = LOOP_FRAMES): Movement[] => [
  {
    name: LOOP,
    count,
    paint: (g, phase) => {
      paint(g, phase * LOOP_SECONDS);
    },
  },
];

function addLoop(scene: Scene, key: string, count = LOOP_FRAMES): void {
  if (scene.anims.exists(key)) return;
  scene.anims.create({
    key,
    frames: Array.from({ length: count }, (_, i) => ({ key, frame: frameKey(LOOP, i) })),
    duration: LOOP_SECONDS * 1000,
    repeat: -1,
  });
}

/** Where an art set has these pictures. */
const LODGE_FILES: Record<UnitType, Folder> = {
  melee: 'ember-dancer-lodge',
  ranged: 'wind-slinger-lodge',
  armored: 'stone-bearer-lodge',
  antiArmor: 'tide-spear-lodge',
  stormcaller: 'stormcaller-lodge',
  ashHound: 'ash-hound-lodge',
  spiritHealer: 'spirit-healer-lodge',
  hawkRider: 'hawk-rider-lodge',
  ramBearer: 'ram-bearer-lodge',
};

interface Sheet extends MovingRecipe {
  count: number;
  /** What the picture is scaled by in the game. */
  size: number;
}

const sheets = new Map<LandPicture, Sheet>();

function sheetOf(picture: LandPicture): Sheet {
  let sheet = sheets.get(picture);
  if (sheet === undefined) {
    const { file, look = 1, scale, paint, count = LOOP_FRAMES } = sourceOf(picture);
    // The lodges of special units only have one style of their own.
    const isOnlyThere = SPECIAL_TYPES.some((type) => type === picture);
    const files = fileSheet([file], look) ?? (isOnlyThere ? sheetIn(FINE, file) : null);
    sheet =
      files === null
        ? {
            key: `land-${picture}`,
            frame: frameOf(picture),
            scale,
            movements: () => loop(paint, count),
            count,
            size: 1,
          }
        : { ...files, count: files.count(LOOP) };
    sheets.set(picture, sheet);
  }
  return sheet;
}

interface Source {
  file: Folder;
  look?: Look;
  scale: number;
  paint: Paint;
  count?: number;
}

function sourceOf(picture: LandPicture): Source {
  switch (picture) {
    case 'championLodge':
      return { file: 'champion-lodge', scale: 0.33, paint: drawChampionLodge };
    case 'emptyPlot':
      return { file: 'plot', scale: LODGE_SCALE, paint: drawEmptyPlot, count: 1 };
    case 'castle0':
    case 'castle1': {
      const player = picture === 'castle0' ? 0 : 1;
      return {
        file: player === 0 ? 'castle' : 'castle-enemy',
        scale: CASTLE_SCALE,
        paint: (g, time) => {
          drawStronghold(g, player, time);
        },
      };
    }
    case 'fire':
    case 'water':
    case 'earth':
    case 'air':
      return {
        file: `${picture}-site`,
        scale: 0.52,
        paint: (g, time) => {
          drawSite(g, picture, time);
        },
      };
    default: {
      for (const type of UNIT_TYPES) {
        for (const look of LOOKS) {
          if (lodgePicture(type, look) !== picture) continue;
          return {
            file: LODGE_FILES[type],
            look,
            scale: LODGE_SCALE,
            paint: lodgePaint(type, look),
          };
        }
      }
      throw new Error(`There is no picture of ${picture}`);
    }
  }
}

/** Draws only the first picture now, and the others during the next frames. */
function prepare(scene: Scene, picture: LandPicture): void {
  const sheet = sheetOf(picture);
  bakeStill(scene, sheet, RANKS.land);
  addLoop(scene, sheet.key, sheet.count);
}

/**
 * Prepares buildings, gathering sites and icons once. They stay for the whole session. Lodges that
 * most matches never see follow once someone builds them.
 */
export function createLandArt(scene: Scene): void {
  for (const picture of AT_START) prepare(scene, picture);
  for (const symbol of symbolSheets()) bake(scene, symbol);
}

const AT_START: readonly LandPicture[] = [
  ...(['melee', 'ranged', 'antiArmor', 'armored'] as const).map((type) => lodgePicture(type, 1)),
  ...(['championLodge', 'emptyPlot', 'castle0', 'castle1'] as const),
  ...ELEMENTS,
];

/** Everything on the land that is there from the start, and the lodges that may follow. */
export function landSheets(): { start: MovingRecipe[]; later: MovingRecipe[] } {
  const lodges = UNIT_TYPES.flatMap((type) => LOOKS.map((look) => lodgePicture(type, look)));
  const later = [...new Set(lodges)].filter((picture) => !AT_START.includes(picture));
  return { start: AT_START.map(sheetOf), later: later.map(sheetOf) };
}

/** The icons of the elements, and the symbols of the building menu's tabs. */
export const symbolSheets = (): MovingRecipe[] => [
  ...ELEMENTS.map((icon) =>
    symbol(iconKey(icon), ICON, (g) => {
      drawIcon(g, icon);
    }),
  ),
  ...BUILD_TABS.map((tab) =>
    symbol(tabKey(tab), TAB_ICON, (g) => {
      (drawnStyle()?.paintTabIcon ?? drawTabIcon)(g, tab);
    }),
  ),
];

const symbol = (key: string, frame: Frame, paint: Paint): MovingRecipe => ({
  key,
  frame,
  scale: ICON_SHARPNESS,
  movements: () => loop(paint, 1),
});

function lodgePaint(type: UnitType, look: Look): Paint {
  return (g, time) => {
    if (type === 'stormcaller') drawStormLodge(g, time);
    else if (!isSpecial(type)) drawLevelLodge(g, type, look, time);
  };
}

/** Starts to draw how a lodge looks at this level, if that hasn't happened yet. */
export function prepareLodge(scene: Scene, type: UnitType, level: number): void {
  const sheet = sheetOf(lodgePicture(type, lookOf(level)));
  bakeLater(scene, sheet);
  addLoop(scene, sheet.key, sheet.count);
}

/** Lodges without levels always look the same. */
function lodgePicture(type: UnitType, look: Look): LodgePicture {
  return type === 'stormcaller' || isSpecial(type) ? type : `${type}-${look}`;
}

/** The picture of a lodge at this level, or of a lower level while this one is still being drawn. */
export function lodgeLook(type: UnitType, level: number): LandPicture {
  let look = lookOf(level);
  while (look > 1 && !isBaked(sheetOf(lodgePicture(type, look)).key)) look = lookOf(look - 1);
  return lodgePicture(type, look);
}

function shownSize(picture: LandPicture): number {
  if (picture === 'castle0' || picture === 'castle1') return SIZES.castle;
  return ELEMENTS.some((element) => element === picture) ? SIZES.site : SIZES.lodge;
}

/** Positioned by the middle of its doorstep. Multiply its scale to change its size. */
export function addLandArt(scene: Scene, picture: LandPicture): GameObjects.Sprite {
  prepare(scene, picture);
  const { key, frame, count, size } = sheetOf(picture);
  const { width, height, x, y } = frame;
  const sprite = scene.add
    .sprite(0, 0, key, frameKey(LOOP, 0))
    .setOrigin(x / width, y / height)
    .setScale(size * shownSize(picture));
  // Not all fires flicker together.
  return sprite.play({ key, startFrame: Math.floor(Math.random() * count) });
}

/** About 28 game pixels tall at scale 1. */
export function addIcon(scene: Scene, icon: ElementType): GameObjects.Image {
  return scene.add.image(0, 0, iconKey(icon), frameKey(LOOP, 0)).setScale(1 / ICON_SHARPNESS);
}

/** The symbol of a tab in the building menu, about 52 game pixels tall at scale 1. */
export function addTabIcon(scene: Scene, tab: BuildTab): GameObjects.Image {
  return scene.add.image(0, 0, tabKey(tab), frameKey(LOOP, 0)).setScale(1 / ICON_SHARPNESS);
}

/** Changes which element a symbol from `addIcon` shows. */
export function setIcon(image: GameObjects.Image, icon: ElementType): void {
  image.setTexture(iconKey(icon), frameKey(LOOP, 0));
}

function frameOf(picture: LandPicture): Frame {
  if (picture === 'castle0' || picture === 'castle1') return CASTLE;
  const lodge = LODGES.get(picture);
  if (lodge !== undefined) return lodge;
  return ELEMENTS.some((element) => element === picture) ? SITE : PLOT;
}
