import type { GameObjects, Scene } from 'phaser';
import type { PlayerId } from '../sim';
import { addPiece, type Piece, piecesIn } from './bake';
import type { Point } from './map';
import { bake } from './sheets';

const KEY = 'side-light';
/** Brighter than the colours of the players, because light on sand loses most of its colour. */
const COLORS = ['47, 143, 240', '208, 28, 44'] as const;
const REACH = 64;
/** On the ground around the feet, and fainter behind the body. In the size of the picture. */
const GROUND = { wide: 1.05, flat: 0.42, alpha: 0.6, depth: 0.0004 };
const BEHIND = { wide: 0.95, high: 1.1, up: 40, alpha: 0.2, depth: 0.00045 };
/** A group you look at shines more. */
const BRIGHT = { wide: 1.2, behind: 0.5 };

const pieceOf = (player: PlayerId): Piece => ({
  name: `light${player}`,
  extent: { left: REACH, up: REACH, right: REACH, down: REACH },
  scale: 1,
  paint: (g) => {
    const light = g.createRadialGradient(0, 0, 4, 0, 0, REACH);
    light.addColorStop(0, `rgba(${COLORS[player]}, 1)`);
    light.addColorStop(0.55, `rgba(${COLORS[player]}, 0.8)`);
    light.addColorStop(1, `rgba(${COLORS[player]}, 0)`);
    g.fillStyle = light;
    g.fillRect(-REACH, -REACH, 2 * REACH, 2 * REACH);
  },
});
const PIECES = [pieceOf(0), pieceOf(1)] as const;

export const sideLightSheet = piecesIn(KEY, PIECES);

/**
 * Lights the ground under every unit in the colour of its side: blue for you, red for the enemy.
 * Every frame, call `begin`, `show` for each unit, and then `end`.
 */
export class SideLight {
  readonly #scene: Scene;
  /** Two for each unit, reused for anyone of the same player. */
  readonly #images: [GameObjects.Image[], GameObjects.Image[]] = [[], []];
  #used: [number, number] = [0, 0];

  constructor(scene: Scene) {
    this.#scene = scene;
    bake(scene, sideLightSheet);
  }

  begin(): void {
    this.#used = [0, 0];
  }

  /** `at` are the feet on the ground, and `high` is how far above it someone flies. */
  show(
    player: PlayerId,
    at: Point,
    high: number,
    size: number,
    alpha: number,
    bright: number,
  ): void {
    const wide = size * (1 + (BRIGHT.wide - 1) * bright);
    this.#next(player)
      .setPosition(at.x, at.y)
      .setScale(wide * GROUND.wide, wide * GROUND.wide * GROUND.flat)
      .setAlpha(GROUND.alpha * alpha)
      .setDepth(GROUND.depth);
    this.#next(player)
      .setPosition(at.x, at.y - high - BEHIND.up * size)
      .setScale(size * BEHIND.wide, size * BEHIND.high)
      .setAlpha((BEHIND.alpha + (BRIGHT.behind - BEHIND.alpha) * bright) * alpha)
      .setDepth(BEHIND.depth);
  }

  end(): void {
    this.#images.forEach((images, player) => {
      for (const image of images.slice(this.#used[player])) image.setVisible(false);
    });
  }

  #next(player: PlayerId): GameObjects.Image {
    const images = this.#images[player];
    const image = (images[this.#used[player]] ??= this.#scene.add.existing(
      addPiece(this.#scene, KEY, PIECES[player]),
    ));
    this.#used[player] += 1;
    return image.setVisible(true);
  }
}
