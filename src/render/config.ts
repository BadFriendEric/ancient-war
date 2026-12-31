import { AUTO, Scale, type Types } from 'phaser';
import type { MatchScene } from './MatchScene';
import { PreloadScene } from './PreloadScene';

/** Size of the game world in game pixels. Phaser scales it to fit the screen. */
export const GAME_WIDTH = 1280;
export const GAME_HEIGHT = 720;

export function createGameConfig(parent: string, match: MatchScene): Types.Core.GameConfig {
  return {
    type: AUTO,
    backgroundColor: '#1d212b',
    scale: {
      parent,
      mode: Scale.FIT,
      autoCenter: Scale.CENTER_BOTH,
      width: GAME_WIDTH,
      height: GAME_HEIGHT,
    },
    scene: [PreloadScene, match],
  };
}
