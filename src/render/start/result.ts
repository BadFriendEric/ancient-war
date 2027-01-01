import type { Scene } from 'phaser';
import type { MatchResult } from '../../sim';
import { COLORS, textStyle } from '../style';
import { Button } from './button';

const YOU = 0;
/** Stops a tap meant for the match from choosing something here. */
const DELAY_MS = 700;
const CARD = { x: 640, y: 360, width: 860, height: 340 };

/** Says how the match ended, and offers what you can do next. */
export function addResult(
  scene: Scene,
  result: MatchResult,
  onAgain: () => void,
  onStart: () => void,
): void {
  const { x, y, width, height } = CARD;
  const { title, detail } = resultWords(result);
  const openAt = scene.time.now + DELAY_MS;
  const button = (side: -1 | 1, text: string, main: boolean, onTap: () => void) => {
    const place = { x: x + side * 200, y: y + 92, width: 380, height: 100 };
    return new Button(scene, place, () => {
      if (scene.time.now >= openAt) onTap();
    }).show({ text, size: main ? 36 : 30, kind: main ? 'main' : 'plain' }).container;
  };
  const color = result.winner === YOU ? COLORS.highlightText : '#e8e3d8';
  scene.add
    .container(0, 0, [
      // No tap reaches the match behind it.
      scene.add.rectangle(x, y, 1280, 720, COLORS.shade, 0.6).setInteractive(),
      scene.add.rectangle(x, y, width, height, COLORS.shade, 0.96).setRounded(28),
      scene.add.text(x, y - 100, title, textStyle(76, color)).setOrigin(0.5),
      scene.add.text(x, y - 24, detail, textStyle(28)).setOrigin(0.5),
      button(-1, 'Play again', true, onAgain),
      button(1, 'Back to start', false, onStart),
    ])
    .setDepth(2);
}

function resultWords({ winner, reason }: MatchResult): { title: string; detail: string } {
  const title = winner === null ? 'Draw' : winner === YOU ? 'You win' : 'You lose';
  if (reason === 'base') {
    const detail =
      winner === null
        ? 'Both castles fell at the same moment.'
        : winner === YOU
          ? 'You destroyed the enemy castle.'
          : 'Your castle was destroyed.';
    return { title, detail };
  }
  const whose = winner === YOU ? 'your' : 'the enemy';
  const detail =
    winner === null
      ? 'Time ran out with both castles equally healthy.'
      : `Time ran out, and ${whose} castle was healthier.`;
  return { title, detail };
}
