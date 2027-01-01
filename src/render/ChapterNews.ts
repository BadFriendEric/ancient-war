import type { GameObjects, Scene } from 'phaser';
import type { DeepReadonly, PlayerView, Rules } from '../sim';
import { chapterNews } from './chapters';
import { COLORS, textStyle } from './style';

/** Below the road, in the middle. */
const AT = { x: 640, y: 420 };
const PADDING = { x: 24, y: 16 };

/** Says for a few seconds after an Ascension what you can build from now on. */
export class ChapterNews {
  readonly #back: GameObjects.Rectangle;
  readonly #text: GameObjects.Text;
  #shown = '';

  constructor(scene: Scene) {
    // Taps go through to the land.
    this.#back = scene.add
      .rectangle(AT.x, AT.y, 10, 10, COLORS.shade, 0.92)
      .setRounded(12)
      .setStrokeStyle(3, COLORS.highlight)
      .setDepth(0.7);
    this.#text = scene.add
      .text(AT.x, AT.y, '', { ...textStyle(28, COLORS.highlightText), align: 'center' })
      .setOrigin(0.5)
      .setLineSpacing(6)
      .setDepth(0.7);
  }

  update(view: PlayerView, rules: DeepReadonly<Rules>, isFree: boolean): void {
    const lines = isFree ? chapterNews(view, rules).join('\n') : '';
    if (lines !== this.#shown) {
      this.#shown = lines;
      this.#text.setText(lines);
      const { width, height } = this.#text;
      this.#back.setSize(width + 2 * PADDING.x, height + 2 * PADDING.y);
    }
    this.#back.setVisible(lines !== '');
    this.#text.setVisible(lines !== '');
  }
}
