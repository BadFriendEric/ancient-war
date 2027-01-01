import type { GameObjects, Scene } from 'phaser';
import type { ChampionStrength, DeepReadonly, ElementType } from '../sim';
import { frameAround, frameKey, type Recipe } from './bake';
import { drawSacredGround } from './drawings/sacred';
import { isCalm } from './effects/calm';
import type { Point } from './map';
import { bakeLater, isBaked } from './sheets';

/** The size of units on the road, and texture pixels per game pixel. */
const SIZE = 0.455;
const SHARPNESS = 1.3;
const SCALE = SIZE * SHARPNESS;
const FRAME = frameAround({ left: 122, up: 104, right: 122, down: 62 }, SCALE);
const LOOP = { count: 8, seconds: 1.4 };
/** More Devotions than Ascensions are not possible. */
const MOST = 3;
/** Above the road, below the rings that show whose unit it is. */
const DEPTH = 0.0002;
/** Heavy units need more room. */
const WIDE = 1.25;

const keyOf = (element: ElementType) => `sacred-${element}`;

/** How many Devotions a champion has chosen for an element. */
export function devotionsTo(
  element: ElementType,
  { powers }: DeepReadonly<ChampionStrength>,
): number {
  return powers.filter((power) => power.kind === 'devotion' && power.element === element).length;
}

export const sacredSheet = (element: ElementType): Recipe => ({
  key: keyOf(element),
  frame: FRAME,
  scale: SCALE,
  movements: () =>
    Array.from({ length: MOST }, (_, i) => ({
      name: `rings${i + 1}-`,
      count: LOOP.count,
      paint: (g, phase) => {
        drawSacredGround(g, element, i + 1, phase);
      },
    })),
});

/** The ground wakes up under the feet of units whose element has a Devotion. */
export class SacredGround {
  readonly #scene: Scene;
  readonly #pictures: GameObjects.Image[] = [];
  #used = 0;

  constructor(scene: Scene) {
    this.#scene = scene;
  }

  /** Call every frame before the first unit. */
  start(): void {
    this.#used = 0;
  }

  /** `unit` makes sure that neighbours are not alike. */
  show({ x, y }: Point, element: ElementType, devotions: number, unit: number, wide: boolean) {
    if (devotions <= 0) return;
    const key = keyOf(element);
    const scene = this.#scene;
    // Nobody pays for the pictures before someone chooses a Devotion.
    bakeLater(scene, sacredSheet(element));
    if (!isBaked(key)) return;
    const phase = isCalm() ? 0.45 : (scene.time.now / 1000 / LOOP.seconds + unit * 0.37) % 1;
    const frame = frameKey(`rings${Math.min(MOST, devotions)}-`, Math.floor(phase * LOOP.count));
    const picture = (this.#pictures[this.#used] ??= scene.add
      .image(0, 0, key, frame)
      .setDepth(DEPTH));
    this.#used += 1;
    picture
      .setTexture(key, frame)
      .setOrigin(FRAME.x / FRAME.width, FRAME.y / FRAME.height)
      .setPosition(x, y)
      .setScale((wide ? WIDE : 1) / SHARPNESS)
      .setVisible(true);
  }

  /** Call after the last unit. */
  finish(): void {
    for (const picture of this.#pictures.slice(this.#used)) picture.setVisible(false);
  }
}
