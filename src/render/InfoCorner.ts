import type { GameObjects, Scene } from 'phaser';
import type { ElementType } from '../sim';
import { addIcon } from './landArt';
import { INFO_CORNER } from './map';
import type { RingPart } from './ringParts';
import { COLORS, textStyle } from './style';

/** What the corner says about a gatherer, a power or a group in the fight. */
export interface Info {
  title: string;
  /** At the top right, such as what someone brings in. */
  gains: { element: ElementType; text: string }[];
  /** Right of the last of them. */
  note: string;
  /** What a gatherer has learned: the parts of its ring, and all of it. For a group, its health. */
  ring: { parts: readonly RingPart[]; text: string } | null;
  /** At most three, of about 46 letters each. */
  lines: string[];
}

/** Above the menus: whoever looks at the fight wants to read this. */
const DEPTH = 0.86;
const PADDING = 16;
/** The middle of the title and of the ring, and how far lines are apart. */
const ROWS = { title: 24, ring: 58, lines: 27 };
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

  #create(info: Info): GameObjects.Container {
    const { x, y, width, height } = INFO_CORNER;
    // Interactive, so that taps on it don't reach the land.
    const back = this.#scene.add
      .rectangle(0, 0, width, height, COLORS.shade, 0.94)
      .setOrigin(0)
      .setRounded(12)
      .setStrokeStyle(3, COLORS.highlight)
      .setInteractive();
    const parts = this.#info(info);
    return this.#scene.add.container(x, y, [back, ...parts]).setDepth(DEPTH);
  }

  #text(left: number, top: number, content: string, color?: string, size = 24) {
    return this.#scene.add.text(left, top, content, textStyle(size, color)).setOrigin(0, 0.5);
  }

  #info({ title, gains, note, ring, lines }: Info): GameObjects.GameObject[] {
    const scene = this.#scene;
    const { width } = INFO_CORNER;
    const text = (left: number, top: number, content: string, color?: string, size = 24) =>
      this.#text(left, top, content, color, size);
    const parts: GameObjects.GameObject[] = [
      text(PADDING, ROWS.title, title, COLORS.highlightText, 28),
    ];

    // From the right, because names are of any length.
    let right = width - PADDING;
    const last = text(0, ROWS.title, note, MUTED);
    right -= last.width;
    parts.push(last.setX(right));
    for (const { element, text: gain } of [...gains].reverse()) {
      const label = text(0, ROWS.title, gain);
      right -= label.width + 6;
      parts.push(label.setX(right), addIcon(scene, element).setPosition(right - 16, ROWS.title));
      right -= 36;
    }

    if (ring !== null) {
      const amount = text(0, ROWS.ring, ring.text);
      amount.setX(width - PADDING - amount.width);
      const length = width - 2 * PADDING - amount.width - 12;
      parts.push(
        amount,
        scene.add.rectangle(PADDING, ROWS.ring, length, 20, COLORS.button).setOrigin(0, 0.5),
      );
      // The same parts in the same order as the ring at their feet.
      let left = PADDING;
      for (const { element, share } of ring.parts) {
        const part = length * share;
        const color = element === null ? COLORS.grey : COLORS[element];
        parts.push(scene.add.rectangle(left, ROWS.ring, part, 20, color).setOrigin(0, 0.5));
        left += part;
      }
    }
    const first = ring === null ? 62 : 86;
    lines.forEach((line, i) => parts.push(text(PADDING, first + i * ROWS.lines, line, MUTED)));
    return parts;
  }
}
