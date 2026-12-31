import { Game } from 'phaser';
import { createGameConfig } from './render/config';
import { MatchScene } from './render/MatchScene';

const match = new MatchScene();

// A separate file, so that ordinary players never download it.
if (import.meta.env.DEV || new URLSearchParams(location.search).has('dev')) {
  const { addTestingMode } = await import('./dev/testingMode');
  await addTestingMode(match);
}

new Game(createGameConfig('game', match));
