import type { GameObjects, Scene, Textures } from 'phaser';
import { type CombatantType, type PlayerId, UNIT_TYPES } from '../sim';
import { drawFigure, strideOf } from './figures/drawFigure';
import { type Action, poseOf } from './figures/poses';

/** Makes an ordinary unit about 70 game pixels tall at scale 1. */
const FIGURE_SCALE = 0.35;
/** Texture pixels per game pixel at scale 1. As sharp as the largest units on the road. */
const SHARPNESS = 1.3;
/** One picture in a sheet, in texture pixels, and where the feet are in it. */
const FRAME = { width: 282, height: 224, x: 115, y: 198 };
const FRAMES: Record<Action, { count: number; seconds: number }> = {
  idle: { count: 12, seconds: 2 },
  walk: { count: 12, seconds: 1 },
  // Any more would make the sheet wider than the 4096 pixels that every phone supports.
  attack: { count: 14, seconds: 1 },
};
const ACTIONS = ['idle', 'walk', 'attack'] as const;

const textureKey = (type: CombatantType) => `unit-${type}`;
const frameKey = (action: Action, i: number) => `${action}${i}`;

/** Draws every movement of every unit into one sheet each. They stay for the whole session. */
export function createUnitArt(scene: Scene): void {
  for (const type of [...UNIT_TYPES, 'champion'] as const) {
    const columns = Math.max(...ACTIONS.map((action) => FRAMES[action].count));
    const texture = scene.textures.createCanvas(
      textureKey(type),
      columns * FRAME.width,
      ACTIONS.length * FRAME.height,
    );
    if (texture === null) continue;
    ACTIONS.forEach((action, row) => {
      for (let i = 0; i < FRAMES[action].count; i++) drawFrame(texture, type, action, row, i);
    });
    texture.refresh();
  }
}

function drawFrame(
  texture: Textures.CanvasTexture,
  type: CombatantType,
  action: Action,
  row: number,
  i: number,
): void {
  const { count, seconds } = FRAMES[action];
  const { width, height } = FRAME;
  const [left, top] = [i * width, row * height];
  const g = texture.getContext();
  g.save();
  // Nothing may spill into the next picture.
  g.beginPath();
  g.rect(left + 1, top + 1, width - 2, height - 2);
  g.clip();
  g.translate(left + FRAME.x, top + FRAME.y);
  g.scale(FIGURE_SCALE * SHARPNESS, FIGURE_SCALE * SHARPNESS);
  drawFigure(g, type, poseOf(type, action, i / count, (i / count) * seconds));
  g.restore();
  texture.add(frameKey(action, i), 0, left, top, width, height);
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
  return strideOf(type) * FIGURE_SCALE * scale;
}

/** Seconds that the idle movement takes. */
export const IDLE_SECONDS = FRAMES.idle.seconds;
