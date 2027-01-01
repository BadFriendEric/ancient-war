import { AUTO, Scale, type Types } from 'phaser';
import type { MatchScene } from './MatchScene';
import { PreloadScene } from './PreloadScene';
import { StartScene } from './start/StartScene';

/** Size of the game world in game pixels. Phaser scales it to fit the screen. */
export const GAME_WIDTH = 1280;
export const GAME_HEIGHT = 720;

/** `first` is what you see first. Testing mode begins with a match. */
export function createGameConfig(
  parent: string,
  match: MatchScene,
  first: 'Start' | 'Match',
): Types.Core.GameConfig {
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
    // The game makes its own sounds, in `sound/SoundEngine.ts`.
    audio: { noAudio: true },
    scene: [new PreloadScene(first), new StartScene(), match],
  };
}
