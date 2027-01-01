import type { GameObjects, Scene } from 'phaser';
import type { ElementType } from '../sim';
import { addIcon } from './landArt';
import { INFO_CORNER } from './map';
import { COLORS, textStyle } from './style';

/** What the corner says about a gatherer or a power. */
export interface Info {
  title: string;
  /** At the top right, such as what someone brings in. */
  gains: { element: ElementType; text: string }[];
  /** Right of the last of them. */
  note: string;
  bars: { element: ElementType; text: string; share: number }[];
  /** At most about 28 letters each. Two of them below bars, and five without. */
  lines: string[];
}

const PADDING = 16;
const MUTED = '#b8bfcc';

/** Explains what is selected, in the empty corner at the lower right, where it hides nothing. */
export class InfoCorner {
  readonly #scene: Scene;
  #container: GameObjects.Container | null = null;
  #shown = '';

  constructor(scene: Scene) {
    this.#scene = scene;
  }

  update(info: Info | null): void {
    const shown = JSON.stringify(info);
    if (shown === this.#shown) return;
    this.#shown = shown;
    this.#container?.destroy();
    this.#container = info === null ? null : this.#create(info);
  }

  #create({ title, gains, note, bars, lines }: Info): GameObjects.Container {
    const scene = this.#scene;
    const { x, y, width, height } = INFO_CORNER;
    const text = (left: number, top: number, content: string, color?: string, size = 24) =>
      scene.add.text(left, top, content, textStyle(size, color)).setOrigin(0, 0.5);
    const parts: GameObjects.GameObject[] = [
      // Interactive, so that taps on it don't reach the land.
      scene.add
        .rectangle(0, 0, width, height, COLORS.shade, 0.94)
        .setOrigin(0)
        .setRounded(12)
        .setStrokeStyle(3, COLORS.highlight)
        .setInteractive(),
      text(PADDING, 26, title, COLORS.highlightText, 28),
    ];

    // From the right, because names are of any length.
    let right = width - PADDING;
    const last = text(0, 26, note, MUTED);
    right -= last.width;
    parts.push(last.setX(right));
    for (const { element, text: gain } of [...gains].reverse()) {
      const label = text(0, 26, gain);
      right -= label.width + 6;
      parts.push(label.setX(right), addIcon(scene, element).setPosition(right - 16, 26));
      right -= 36;
    }

    const column = (width - 2 * PADDING) / 2;
    bars.forEach(({ element, text: amount, share }, i) => {
      const left = PADDING + (i % 2) * column;
      const top = 68 + Math.floor(i / 2) * 36;
      const length = column - 90;
      parts.push(
        addIcon(scene, element).setPosition(left + 13, top),
        scene.add.rectangle(left + 34, top, length, 14, COLORS.button).setOrigin(0, 0.5),
        scene.add.rectangle(left + 34, top, length * share, 14, COLORS[element]).setOrigin(0, 0.5),
        text(left + length + 42, top, amount),
      );
    });
    const first = bars.length === 0 ? 64 : 144;
    lines.forEach((line, i) => parts.push(text(PADDING, first + i * 28, line, MUTED)));
    return scene.add.container(x, y, parts).setDepth(0.8);
  }
}
