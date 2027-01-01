import type { GameObjects, Scene } from 'phaser';
import { type Frame, frameKey, type Movement } from './bake';
import { bake } from './sheets';
import { ELEMENTS, type Seed, STORM_ELEMENTS } from '../sim';
import { drawSeed } from './drawings/evolving';
import { isCalm } from './effects/calm';
import type { Point } from './map';
import { COLORS } from './style';

/** Over all gatherers, whose depth is their y / 100,000. */
const ABOVE_ALL = 0.01;
const SEED = 'gatherer-seed';
const SEED_FRAME: Frame = { width: 48, height: 68, x: 24, y: 172 };
/** Texture pixels per game pixel, so that something this small stays sharp. */
const SEED_SHARPNESS = 2;
const SEED_SECONDS = 2;
/** From the feet up to the middle of the seed, and how wide it shines once the tree can take it. */
const SEED_UP = 66;
const SHINE = 26;

/** Of the light around a storm seed, which has two elements. */
const STORM = 0xd9c4ff;

/** `scale` is the size of a gatherer. */
export function createMarkArt(scene: Scene, scale: number): void {
  const movements = (): Movement[] =>
    [...ELEMENTS, 'storm' as const].map((seed) => ({
      name: seed,
      count: 1,
      paint: (g) => {
        drawSeed(g, seed === 'storm' ? [...STORM_ELEMENTS] : [seed], 0);
      },
    }));
  bake(scene, { key: SEED, frame: SEED_FRAME, scale: scale * SEED_SHARPNESS, movements });
}

interface Look {
  feet: Point;
  /** How high it leaps now. */
  up: number;
  /** What it carries. */
  seed: Seed | null;
  /** Whether the tree can take that seed now. */
  ready: boolean;
  seconds: number;
}

/** The seed above the head of a gatherer. One for each gatherer on screen. */
export class GathererMark {
  /** Floats above everyone's heads, so that no crowd hides it. */
  readonly #seed: GameObjects.Image;
  readonly #shine: GameObjects.Graphics;

  constructor(scene: Scene) {
    this.#shine = scene.add.graphics().setDepth(ABOVE_ALL);
    this.#seed = scene.add
      .image(0, 0, SEED)
      .setOrigin(0.5, SEED_FRAME.y / SEED_FRAME.height)
      .setScale(1 / SEED_SHARPNESS)
      .setDepth(ABOVE_ALL);
  }

  update({ feet: { x, y }, up, seed, ready, seconds }: Look): void {
    this.#seed.setVisible(seed !== null);
    this.#shine.setVisible(seed !== null && ready).clear();
    if (seed === null) return;
    const wave = isCalm() ? 0 : Math.sin((seconds / SEED_SECONDS) * 2 * Math.PI);
    const top = y - up + wave * 3;
    this.#seed.setFrame(frameKey(seed, 0), false, false).setPosition(x, top);
    if (!ready) return;
    // Rays that turn, so that it can't be missed beside the quiet seeds that have to wait.
    const middle = top - SEED_UP;
    this.#shine
      .fillStyle(seed === 'storm' ? STORM : COLORS[seed], 0.3)
      .fillCircle(x, middle, SHINE + wave * 3);
    for (let i = 0; i < 8; i++) {
      const angle = (i / 8) * 2 * Math.PI + (isCalm() ? 0 : seconds * 0.5);
      const far = SHINE + (i % 2 === 0 ? 14 : 7) + wave * 4;
      this.#shine.lineStyle(4, COLORS.highlight, 0.85);
      this.#shine.lineBetween(
        x + Math.cos(angle) * (SHINE - 2),
        middle + Math.sin(angle) * (SHINE - 2),
        x + Math.cos(angle) * far,
        middle + Math.sin(angle) * far,
      );
    }
  }

  hide(): void {
    this.#seed.setVisible(false);
    this.#shine.setVisible(false);
  }
}

/** Shows which gatherer is selected. */
export class SelectionMark {
  readonly #ring: GameObjects.Ellipse;
  readonly #arrow: GameObjects.Triangle;

  constructor(scene: Scene) {
    this.#ring = scene.add.ellipse(0, 0, 72, 34).setStrokeStyle(4, 0xffffff);
    this.#arrow = scene.add
      .triangle(0, 0, 0, 0, 26, 0, 13, 17, 0xffffff)
      .setStrokeStyle(4, COLORS.shade)
      .setDepth(ABOVE_ALL);
  }

  /** At the feet of a gatherer, or `null` to hide it. */
  update(feet: { x: number; y: number } | null): void {
    this.#ring.setVisible(feet !== null);
    this.#arrow.setVisible(feet !== null);
    if (feet === null) return;
    this.#ring.setPosition(feet.x, feet.y).setDepth(feet.y / 100_000 - 0.000_001);
    // Above the seed of someone who is ready.
    this.#arrow.setPosition(feet.x, feet.y - 100);
  }
}
