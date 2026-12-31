import type { GameObjects, Scene } from 'phaser';
import { boltPoints } from '../drawings/evolving';
import type { Point } from '../map';

const LIFE_MS = 230;
/** Outside first: its width, and its colour. */
const LAYERS = [
  [8, 0xff5410],
  [5, 0xffb02c],
  [2, 0xfffbea],
] as const;

interface Bolt {
  points: readonly (readonly [number, number])[];
  /** Below 0 until it starts. */
  age: number;
  calm: boolean;
}

/** Lightning. Every bolt has its own length and shape, so unlike other effects it has no picture. */
export class Bolts {
  readonly #lines: GameObjects.Graphics;
  #live: Bolt[] = [];
  #seed = 0;

  constructor(scene: Scene, depth: number) {
    this.#lines = scene.add.graphics({ lineJoin: 'round' }).setDepth(depth);
  }

  add(from: Point, to: Point, delay: number, calm: boolean): void {
    this.#seed = (this.#seed + 1) % 1000;
    const points = boltPoints([from.x, from.y], [to.x, to.y], this.#seed);
    this.#live.push({ points, age: -delay, calm });
  }

  update(elapsed: number): void {
    if (this.#live.length === 0) return;
    this.#lines.clear();
    for (const bolt of this.#live) bolt.age += elapsed;
    this.#live = this.#live.filter(({ age }) => age < LIFE_MS);
    for (const { points, age, calm } of this.#live) {
      if (age < 0) continue;
      const alpha = Math.min(1, (1 - age / LIFE_MS) * 2) * (calm ? 0.5 : 1);
      // The calm version leaves out the white core.
      for (const [width, color] of calm ? LAYERS.slice(0, 2) : LAYERS) {
        this.#lines.lineStyle(width, color, alpha).beginPath();
        points.forEach(([x, y], i) =>
          i === 0 ? this.#lines.moveTo(x, y) : this.#lines.lineTo(x, y),
        );
        this.#lines.strokePath();
      }
    }
  }
}
