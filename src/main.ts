import { Game } from 'phaser';
import { createGameConfig } from './render/config';
import { FINE } from './render/drawings/fine/set';
import { useDrawnStyle } from './render/fileArt';
import { MatchScene } from './render/MatchScene';

const match = new MatchScene();
// Beast Cloaks 2. Testing mode can choose another style before the game starts.
useDrawnStyle(FINE);

const address = new URLSearchParams(location.search);
const isTesting = import.meta.env.DEV || address.has('dev');
// A separate file, so that ordinary players never download it.
if (isTesting) {
  const { addTestingMode } = await import('./dev/testingMode');
  await addTestingMode(match);
}

// Testing mode skips the start screen, unless the address asks for it with `?start`.
new Game(createGameConfig('game', match, isTesting && !address.has('start') ? 'Match' : 'Start'));
