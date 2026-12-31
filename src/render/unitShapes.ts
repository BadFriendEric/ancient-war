import type { GameObjects, Scene } from 'phaser';
import type { CombatantType, PlayerId, UnitType } from '../sim';

export const UNIT_NAMES: Record<UnitType, string> = {
  melee: 'Melee',
  ranged: 'Ranged',
  armored: 'Armored',
  antiArmor: 'Anti-armor',
};

/** Each unit type has its own outline, so colour is only needed to tell the players apart. */
export function addUnitShape(
  scene: Scene,
  type: CombatantType,
  color: number,
  facing: PlayerId = 0,
): GameObjects.Shape {
  const shape = createShape(scene, type, color, facing);
  return type === 'champion'
    ? shape.setStrokeStyle(4, 0xf0c04a)
    : shape.setStrokeStyle(3, 0x14161c);
}

function createShape(
  scene: Scene,
  type: CombatantType,
  color: number,
  facing: PlayerId,
): GameObjects.Shape {
  switch (type) {
    case 'melee':
      return scene.add.circle(0, 0, 14, color);
    case 'ranged':
      return facing === 0
        ? scene.add.triangle(0, 0, 0, 0, 30, 15, 0, 30, color)
        : scene.add.triangle(0, 0, 30, 0, 0, 15, 30, 30, color);
    case 'armored':
      return scene.add.rectangle(0, 0, 34, 34, color);
    case 'antiArmor':
      return scene.add.star(0, 0, 4, 8, 20, color);
    case 'champion':
      return scene.add.star(0, 0, 6, 18, 28, color);
  }
}
