import type { GameObjects, Scene } from 'phaser';
import { type CombatantType, type PlayerId, UNIT_TYPES, type UnitType } from '../sim';

export const UNIT_NAMES: Record<UnitType, string> = {
  melee: 'Melee',
  ranged: 'Ranged',
  armored: 'Armored',
  antiArmor: 'Anti-armor',
};

const TEAMS = ['blue', 'red'] as const;
/** SVGs become fixed-size textures, so load them larger than they are drawn. */
const TEXTURE_SCALE = 2;
/** Where the feet are in the picture. Matches FRAME in art/build.mjs. */
const FEET = 126 / 132;

const textureKey = (type: CombatantType, player: PlayerId) => `${type}-${TEAMS[player]}`;

/** Queues every unit picture. Call from a scene's `preload`. */
export function loadUnitArt(scene: Scene): void {
  for (const type of [...UNIT_TYPES, 'champion'] as const) {
    for (const player of [0, 1] as const) {
      const key = textureKey(type, player);
      const url = new URL(`./assets/units/${key}.svg`, import.meta.url).href;
      scene.load.svg(key, url, { scale: TEXTURE_SCALE });
    }
  }
}

/**
 * Positioned by its feet. At scale 1 an ordinary unit is about 70 game pixels tall. The outlines
 * differ by type, and the crests and emblems by player, so neither relies on colour.
 */
export function addUnitArt(
  scene: Scene,
  type: CombatantType,
  player: PlayerId,
  scale: number,
): GameObjects.Image {
  return scene.add
    .image(0, 0, textureKey(type, player))
    .setOrigin(0.5, FEET)
    .setScale(scale / TEXTURE_SCALE)
    .setFlipX(player === 1);
}
