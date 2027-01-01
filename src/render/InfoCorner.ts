import type { GameObjects, Scene } from 'phaser';
import type { ElementType } from '../sim';
import { addIcon } from './landArt';
import { INFO_CORNER } from './map';
import type { RingPart } from './ringParts';
import { COLORS, textStyle } from './style';

/** What the corner says about a gatherer or a power. */
export interface Info {
  title: string;
  /** At the top right, such as what someone brings in. */
  gains: { element: ElementType; text: string }[];
  /** Right of the last of them. */
  note: string;
  /** What a gatherer has learned: the parts of its ring, and all of it. */
  ring: { parts: readonly RingPart[]; text: string } | null;
  /** At most about 28 letters each. Three of them below a ring, and five without. */
  lines: string[];
}

/** One or two things to choose between, with two lines of at most 24 letters each. */
export interface Choices {
  choices: { element: ElementType; name: string; lines: readonly string[] }[];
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

  update(info: Info | Choices | null): void {
    const shown = JSON.stringify(info);
    if (shown === this.#shown) return;
    this.#shown = shown;
    this.#container?.destroy();
    this.#container = info === null ? null : this.#create(info);
  }

  #create(info: Info | Choices): GameObjects.Container {
    const { x, y, width, height } = INFO_CORNER;
    // Interactive, so that taps on it don't reach the land.
    const back = this.#scene.add
      .rectangle(0, 0, width, height, COLORS.shade, 0.94)
      .setOrigin(0)
      .setRounded(12)
      .setStrokeStyle(3, COLORS.highlight)
      .setInteractive();
    const parts = 'choices' in info ? this.#choices(info) : this.#info(info);
    return this.#scene.add.container(x, y, [back, ...parts]).setDepth(0.8);
  }

  #text(left: number, top: number, content: string, color?: string, size = 24) {
    return this.#scene.add.text(left, top, content, textStyle(size, color)).setOrigin(0, 0.5);
  }

  #choices({ choices }: Choices): GameObjects.GameObject[] {
    const first = choices.length === 1 ? 52 : 24;
    return choices.flatMap(({ element, name, lines }, i) => {
      const top = first + i * 86;
      return [
        addIcon(this.#scene, element).setPosition(PADDING + 14, top),
        this.#text(PADDING + 38, top, name, COLORS.highlightText, 26),
        ...lines.map((line, row) => this.#text(PADDING + 38, top + 28 + row * 26, line)),
      ];
    });
  }

  #info({ title, gains, note, ring, lines }: Info): GameObjects.GameObject[] {
    const scene = this.#scene;
    const { width } = INFO_CORNER;
    const text = (left: number, top: number, content: string, color?: string, size = 24) =>
      this.#text(left, top, content, color, size);
    const parts: GameObjects.GameObject[] = [text(PADDING, 26, title, COLORS.highlightText, 28)];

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

    if (ring !== null) {
      const amount = text(0, 70, ring.text);
      amount.setX(width - PADDING - amount.width);
      const length = width - 2 * PADDING - amount.width - 12;
      parts.push(
        amount,
        scene.add.rectangle(PADDING, 70, length, 20, COLORS.button).setOrigin(0, 0.5),
      );
      // The same parts in the same order as the ring at their feet.
      let left = PADDING;
      for (const { element, share } of ring.parts) {
        const part = length * share;
        const color = element === null ? COLORS.grey : COLORS[element];
        parts.push(scene.add.rectangle(left, 70, part, 20, color).setOrigin(0, 0.5));
        left += part;
      }
    }
    const first = ring === null ? 64 : 108;
    lines.forEach((line, i) => parts.push(text(PADDING, first + i * 29, line, MUTED)));
    return parts;
  }
}
