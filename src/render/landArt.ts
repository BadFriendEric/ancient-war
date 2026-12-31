import type { GameObjects, Scene } from 'phaser';
import { ELEMENTS, type ElementType, UNIT_TYPES, type UnitType } from '../sim';
import { bake, type Frame, frameKey } from './bake';
import {
  drawChampionLodge,
  drawEmptyPlot,
  drawLodge,
  drawStronghold,
  LOOP_SECONDS,
} from './drawings/buildings';
import { drawStormLodge } from './drawings/evolving';
import { drawIcon } from './drawings/icons';
import { drawSite } from './drawings/sites';

export type LandPicture =
  UnitType | ElementType | 'championLodge' | 'castle0' | 'castle1' | 'emptyPlot';

const LOOP = 'loop';
const LOOP_FRAMES = 16;
const landKey = (picture: LandPicture) => `land-${picture}`;
const iconKey = (icon: ElementType) => `icon-${icon}`;

const PLOT: Frame = { width: 160, height: 136, x: 74, y: 118 };
const SITE: Frame = { width: 136, height: 122, x: 66, y: 100 };
const CASTLE: Frame = { width: 190, height: 162, x: 95, y: 142 };
export const CASTLE_SCALE = 0.4;
const ICON: Frame = { width: 72, height: 72, x: 36, y: 36 };
/** Texture pixels per game pixel, so that they stay sharp on large screens. */
const ICON_SHARPNESS = 2;

/** Draws buildings, gathering sites and icons once. They stay for the whole session. */
export function createLandArt(scene: Scene): void {
  const moving = (
    picture: LandPicture,
    frame: Frame,
    scale: number,
    paint: (g: CanvasRenderingContext2D, time: number) => void,
    count = LOOP_FRAMES,
  ) => {
    const key = landKey(picture);
    bake(scene, key, frame, scale, [
      {
        name: LOOP,
        count,
        paint: (g, phase) => {
          paint(g, phase * LOOP_SECONDS);
        },
      },
    ]);
    scene.anims.create({
      key,
      frames: Array.from({ length: count }, (_, i) => ({ key, frame: frameKey(LOOP, i) })),
      duration: LOOP_SECONDS * 1000,
      repeat: -1,
    });
  };

  for (const type of UNIT_TYPES) {
    moving(type, PLOT, 0.35, (g, time) => {
      if (type === 'stormcaller') drawStormLodge(g, time);
      else drawLodge(g, type, time);
    });
  }
  moving('championLodge', PLOT, 0.33, drawChampionLodge);
  moving('emptyPlot', PLOT, 0.35, drawEmptyPlot, 1);
  for (const player of [0, 1] as const) {
    moving(`castle${player}`, CASTLE, CASTLE_SCALE, (g, time) => {
      drawStronghold(g, player, time);
    });
  }
  for (const element of ELEMENTS) {
    moving(element, SITE, 0.52, (g, time) => {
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

function frameOf(picture: LandPicture): Frame {
  if (picture === 'castle0' || picture === 'castle1') return CASTLE;
  return ELEMENTS.some((element) => element === picture) ? SITE : PLOT;
}

function startFrame(picture: LandPicture): number {
  return picture === 'emptyPlot' ? 0 : Math.floor(Math.random() * LOOP_FRAMES);
}
