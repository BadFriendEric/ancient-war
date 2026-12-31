import type { GameObjects, Scene } from 'phaser';
import { ELEMENTS, type ElementType } from '../sim';
import { COLORS } from './style';

const GLOW_SECONDS = 2.4;
/** Over all gatherers, whose depth is their y / 100,000. */
const STAR_DEPTH = 0.01;

/** Stand-in pictures that show who needs you. One set for each gatherer on screen. */
export class GathererMark {
  readonly #glow: GameObjects.Ellipse;
  readonly #ring: GameObjects.Ellipse;
  /** Above everyone's heads, because a crowd hides the glow. */
  readonly #star: GameObjects.Star;
  /** One for each element, for those who have evolved. */
  readonly #beads: GameObjects.Arc[];

  constructor(scene: Scene) {
    this.#glow = scene.add.ellipse(0, 0, 54, 60, COLORS.highlight);
    this.#ring = scene.add.ellipse(0, 0, 46, 16).setStrokeStyle(3, COLORS.highlight);
    this.#star = scene.add
      .star(0, 0, 4, 5, 13, COLORS.highlight)
      .setStrokeStyle(3, COLORS.shade)
      .setDepth(STAR_DEPTH);
    this.#beads = ELEMENTS.map((element) =>
      scene.add
        .circle(0, 0, 6, COLORS[element])
        .setStrokeStyle(3, COLORS.shade)
        .setDepth(STAR_DEPTH),
    );
  }

  /** At the feet of a gatherer. The glow swells slowly, because it can wait. */
  update(
    x: number,
    y: number,
    ready: boolean,
    marks: readonly ElementType[],
    seconds: number,
  ): void {
    const swell = 0.5 - 0.5 * Math.cos((seconds / GLOW_SECONDS) * 2 * Math.PI);
    const depth = y / 100_000 - 0.000_001;
    this.#glow
      .setPosition(x, y - 20)
      .setDepth(depth)
      .setAlpha(0.22 + 0.25 * swell)
      .setVisible(ready);
    this.#ring.setPosition(x, y).setDepth(depth).setVisible(ready);
    this.#star.setPosition(x, y - 58 - 5 * swell).setVisible(ready);
    this.#beads.forEach((bead, i) => {
      const place = marks.indexOf(ELEMENTS[i] ?? 'fire');
      bead.setPosition(x + (place - (marks.length - 1) / 2) * 13, y - 58).setVisible(place >= 0);
    });
  }

  hide(): void {
    this.#glow.setVisible(false);
    this.#ring.setVisible(false);
    this.#star.setVisible(false);
    for (const bead of this.#beads) bead.setVisible(false);
  }
}

/** Shows which gatherer is selected. */
export class SelectionMark {
  readonly #ring: GameObjects.Ellipse;
  readonly #arrow: GameObjects.Triangle;

  constructor(scene: Scene) {
    this.#ring = scene.add.ellipse(0, 0, 54, 20).setStrokeStyle(4, 0xffffff);
    this.#arrow = scene.add
      .triangle(0, 0, 0, 0, 26, 0, 13, 17, 0xffffff)
      .setStrokeStyle(4, COLORS.shade)
      .setDepth(STAR_DEPTH);
  }

  /** At the feet of a gatherer, or `null` to hide it. */
  update(feet: { x: number; y: number } | null): void {
    this.#ring.setVisible(feet !== null);
    this.#arrow.setVisible(feet !== null);
    if (feet === null) return;
    this.#ring.setPosition(feet.x, feet.y).setDepth(feet.y / 100_000 - 0.000_001);
    // Above the star of someone who is ready.
    this.#arrow.setPosition(feet.x, feet.y - 88);
  }
}

/** Shows how close the best gatherer of a site is to being ready. */
export class SiteBar {
  static readonly #WIDTH = 64;
  readonly #back: GameObjects.Rectangle;
  readonly #fill: GameObjects.Rectangle;

  constructor(scene: Scene, x: number, y: number, element: ElementType) {
    const width = SiteBar.#WIDTH;
    this.#back = scene.add.rectangle(x, y, width + 4, 11, COLORS.shade);
    this.#fill = scene.add.rectangle(x - width / 2, y, width, 7, COLORS[element]).setOrigin(0, 0.5);
  }

  /** `null` if nobody here is learning. */
  update(share: number | null): void {
    this.#back.setVisible(share !== null);
    this.#fill.setVisible(share !== null).setScale(share ?? 0, 1);
  }
}
