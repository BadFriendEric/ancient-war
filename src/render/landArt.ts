import type { GameObjects, Scene } from 'phaser';
import { ELEMENTS, type ElementType, UNIT_TYPES, type UnitType } from '../sim';
import {
  bake,
  bakeLater,
  type Extent,
  type Frame,
  frameAround,
  frameKey,
  type Movement,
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
import type { LevelledUnit } from './drawings/levelUnits';
import { drawSite } from './drawings/sites';

type LodgePicture = `${LevelledUnit}-${Look}` | 'stormcaller';
export type LandPicture =
  LodgePicture | ElementType | 'championLodge' | 'castle0' | 'castle1' | 'emptyPlot';

const LOOP = 'loop';
const LOOP_FRAMES = 16;
const landKey = (picture: LandPicture) => `land-${picture}`;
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

/** Draws buildings, gathering sites and icons once. They stay for the whole session. */
export function createLandArt(scene: Scene): void {
  const moving = (picture: LandPicture, scale: number, paint: Paint, count = LOOP_FRAMES) => {
    const key = landKey(picture);
    bake(scene, key, frameOf(picture), scale, loop(paint, count));
    addLoop(scene, key, count);
  };

  for (const type of UNIT_TYPES) {
    moving(lodgePicture(type, 1), LODGE_SCALE, lodgePaint(type, 1));
  }
  moving('championLodge', 0.33, drawChampionLodge);
  moving('emptyPlot', LODGE_SCALE, drawEmptyPlot, 1);
  for (const player of [0, 1] as const) {
    moving(`castle${player}`, CASTLE_SCALE, (g, time) => {
      drawStronghold(g, player, time);
    });
  }
  for (const element of ELEMENTS) {
    moving(element, 0.52, (g, time) => {
      drawSite(g, element, time);
    });
  }
  for (const icon of ELEMENTS) {
    bake(scene, iconKey(icon), ICON, ICON_SHARPNESS, [
      {
        name: LOOP,
        count: 1,
        paint: (g) => {
          drawIcon(g, icon);
        },
      },
    ]);
  }
}

function lodgePaint(type: UnitType, look: Look): Paint {
  return (g, time) => {
    if (type === 'stormcaller') drawStormLodge(g, time);
    else drawLevelLodge(g, type, look, time);
  };
}

/** Starts to draw how a lodge looks at this level, if that hasn't happened yet. */
export function prepareLodge(scene: Scene, type: UnitType, level: number): void {
  const look = lookOf(level);
  const picture = lodgePicture(type, look);
  const key = landKey(picture);
  bakeLater(
    scene,
    key,
    frameOf(picture),
    LODGE_SCALE,
    () => loop(lodgePaint(type, look)),
    () => {
      addLoop(scene, key);
    },
  );
}

/** A Stormcaller's lodge looks the same at every level. */
function lodgePicture(type: UnitType, look: Look): LodgePicture {
  return type === 'stormcaller' ? type : `${type}-${look}`;
}

/** The picture of a lodge at this level, or of a lower level while this one is still being drawn. */
export function lodgeLook(scene: Scene, type: UnitType, level: number): LandPicture {
  let look = lookOf(level);
  while (look > 1 && !scene.anims.exists(landKey(lodgePicture(type, look))))
    look = lookOf(look - 1);
  return lodgePicture(type, look);
}

/** Positioned by the middle of its doorstep. */
export function addLandArt(scene: Scene, picture: LandPicture): GameObjects.Sprite {
  const { width, height, x, y } = frameOf(picture);
  const sprite = scene.add
    .sprite(0, 0, landKey(picture), frameKey(LOOP, 0))
    .setOrigin(x / width, y / height);
  // Not all fires flicker together.
  return sprite.play({ key: landKey(picture), startFrame: startFrame(picture) });
}

/** About 28 game pixels tall at scale 1. */
export function addIcon(scene: Scene, icon: ElementType): GameObjects.Image {
  return scene.add.image(0, 0, iconKey(icon), frameKey(LOOP, 0)).setScale(1 / ICON_SHARPNESS);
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

function startFrame(picture: LandPicture): number {
  return picture === 'emptyPlot' ? 0 : Math.floor(Math.random() * LOOP_FRAMES);
}
