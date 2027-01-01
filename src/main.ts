import { Game } from 'phaser';
import { createGameConfig } from './render/config';
import { FINE } from './render/drawings/fine/set';
import { useDrawnStyle } from './render/fileArt';
import { MatchScene } from './render/MatchScene';

const match = new MatchScene();
// Beast Cloaks 2. Testing mode can choose another style before the game starts.
useDrawnStyle(FINE);

// A separate file, so that ordinary players never download it.
if (import.meta.env.DEV || new URLSearchParams(location.search).has('dev')) {
  const { addTestingMode } = await import('./dev/testingMode');
  await addTestingMode(match);
}

new Game(createGameConfig('game', match));
