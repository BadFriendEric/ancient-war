import type { GameObjects, Scene } from 'phaser';
import { type CombatantType, type PlayerId, UNIT_TYPES } from '../sim';
import { bake, frameKey } from './bake';
import { drawFigure, strideOf } from './drawings/drawFigure';
import { drawStormcaller } from './drawings/evolving';
import { type Action, poseOf } from './drawings/poses';

/** How large units are on the road. */
export const UNIT_SCALE = 1.3;
/** Makes an ordinary unit about 70 game pixels tall at scale 1. */
const FIGURE_SCALE = 0.35;
/** Texture pixels per game pixel at scale 1. As sharp as the largest units on the road. */
const SHARPNESS = 1.3;
const FRAME = { width: 282, height: 224, x: 115, y: 198 };
const FRAMES: Record<Action, { count: number; seconds: number }> = {
  idle: { count: 12, seconds: 2 },
  walk: { count: 12, seconds: 1 },
  // Any more would make the sheet wider than the 4096 pixels that every phone supports.
  attack: { count: 14, seconds: 1 },
};
/** The cloud of a Stormcaller always takes this long to float up and down. */
const CLOUD_SECONDS = 2;
const ACTIONS = ['idle', 'walk', 'attack'] as const;

const textureKey = (type: CombatantType) => `unit-${type}`;

/** Draws every movement of every unit into one sheet each. They stay for the whole session. */
export function createUnitArt(scene: Scene): void {
  for (const type of [...UNIT_TYPES, 'champion'] as const) {
    const movements = ACTIONS.map((action) => ({
      name: action,
      count: FRAMES[action].count,
      paint: (g: CanvasRenderingContext2D, phase: number) => {
        if (type === 'stormcaller') {
          drawStormcaller(g, action === 'attack' ? phase : null, phase * CLOUD_SECONDS);
          return;
        }
        drawFigure(g, type, poseOf(type, action, phase, phase * FRAMES[action].seconds));
      },
    }));
    bake(scene, textureKey(type), FRAME, FIGURE_SCALE * SHARPNESS, movements);
  }
}

/**
 * Positioned by its feet. At scale 1 an ordinary unit is about 70 game pixels tall. The headwear
 * differs by type. Both players' units look the same, so the road marks whose they are.
 */
export function addUnitArt(
  scene: Scene,
  type: CombatantType,
  player: PlayerId,
  scale: number,
): GameObjects.Image {
  const facingLeft = player === 1;
  return (
    scene.add
      .image(0, 0, textureKey(type), frameKey('idle', 0))
      // Flipping turns the picture around its middle, so the feet move to the other side.
      .setOrigin(
        (facingLeft ? FRAME.width - FRAME.x : FRAME.x) / FRAME.width,
        FRAME.y / FRAME.height,
      )
      .setScale(scale / SHARPNESS)
      .setFlipX(facingLeft)
  );
}

/** `phase` is from 0 up to 1. */
export function showMovement(picture: GameObjects.Image, action: Action, phase: number): void {
  picture.setFrame(frameKey(action, Math.floor(phase * FRAMES[action].count)), false, false);
}

/** How many game pixels one repeat of the walk covers. */
export function walkLength(type: CombatantType, scale: number): number {
  // It floats, so any length would do.
  return strideOf(type === 'stormcaller' ? 'ranged' : type) * FIGURE_SCALE * scale;
}

/** Seconds that the idle movement takes. */
export const IDLE_SECONDS = FRAMES.idle.seconds;
