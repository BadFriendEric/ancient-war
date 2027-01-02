import type { GameObjects, Scene } from 'phaser';
import { frameAround, frameKey, type Piece, piecesIn } from '../bake';
import { GIFT_EFFECTS } from '../drawings/fine/giftEffects';
import type { Point } from '../map';
import { bake } from '../sheets';

const TEXTURE = 'gift-effects';
/** Texture pixels per game pixel. */
const SHARPNESS = 1.4;

const PIECES: Piece[] = GIFT_EFFECTS.flatMap(
  ({ name, count, reach: [left, up, right, down], paint }) =>
    Array.from({ length: count }, (_, i) => ({
      name: frameKey(name, i),
      extent: { left, up, right, down },
      scale: SHARPNESS,
      paint: (g: CanvasRenderingContext2D) => {
        paint(g, i / count);
      },
    })),
);
export const giftEffectSheet = piecesIn(TEXTURE, PIECES);
/** How many pictures each effect has, and where its feet are in them. */
const PLACES = new Map(
  GIFT_EFFECTS.map(({ name, count, reach: [left, up, right, down] }) => {
    const { x, y, width, height } = frameAround({ left, up, right, down }, SHARPNESS);
    return [name, { count, origin: { x: x / width, y: y / height } }];
  }),
);

/** The pictures of everything around those with gifts, which are small enough to keep all of them. */
export class GiftPictures {
  readonly #scene: Scene;
  readonly #pictures: GameObjects.Image[] = [];
  #used = 0;

  constructor(scene: Scene) {
    // Only once for the whole session.
    bake(scene, giftEffectSheet);
    this.#scene = scene;
  }

  /** Every frame, call this first, then `add` for everything there is, and then `end`. */
  begin(): void {
    this.#used = 0;
  }

  end(): void {
    for (const picture of this.#pictures.slice(this.#used)) picture.setVisible(false);
  }

  /** `turn` goes up by 1 with each round of its movement. */
  add(
    name: string,
    { x, y }: Point,
    depth: number,
    { wide = 1, tall = wide, turn = 0 }: { wide?: number; tall?: number; turn?: number } = {},
  ): GameObjects.Image {
    const { count = 1, origin = { x: 0.5, y: 1 } } = PLACES.get(name) ?? {};
    const picture = (this.#pictures[this.#used] ??= this.#scene.add.image(0, 0, TEXTURE));
    this.#used += 1;
    return picture
      .setFrame(frameKey(name, Math.floor((turn % 1) * count)))
      .setOrigin(origin.x, origin.y)
      .setPosition(x, y)
      .setScale(wide / SHARPNESS, tall / SHARPNESS)
      .setDepth(depth)
      .setAlpha(1)
      .setVisible(true);
  }
}
