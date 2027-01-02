import type { GameObjects, Scene } from 'phaser';
import { EFFECTS, SHARPNESS } from './effectArt';

/** One moving picture. Sizes are game pixels, times are milliseconds, speeds are per second. */
export interface Piece {
  picture: string;
  x: number;
  y: number;
  life: number;
  /** Waits this long before it appears. */
  delay?: number;
  vx?: number;
  vy?: number;
  gravity?: number;
  /** Scale at the start and the end of its life. */
  from: number;
  to: number;
  /** Height compared with width, for rings that lie on the ground. */
  flat?: number;
  /** Grows from the ground, stays, and sinks back, instead of changing size evenly. */
  sprouts?: boolean;
  alpha?: number;
  /** The share of its life after which it starts to fade. */
  fadesAfter?: number;
  angle?: number;
  /** Degrees per second. */
  spin?: number;
  /** Turns to where it is going. With `flip`, for pictures that would be upside down on their way to the left. */
  aims?: boolean;
  /** Plays `picture`0 up to this many pictures over its life. */
  frames?: number;
  /** How often it plays them. Once if left out. */
  repeats?: number;
  /** On the ground, below the units. */
  ground?: boolean;
  /** Mirrored, for the player who faces left. */
  flip?: boolean;
  /** Part of a rare, big moment, so it appears even when the budget is spent. */
  vital?: boolean;
  onEnd?: () => void;
}

interface Live extends Piece {
  image: GameObjects.Image;
  age: number;
}

const DEGREES = 180 / Math.PI;

/** Moves and reuses the pictures of all effects. It never shows more than its budget. */
export class Pieces {
  readonly #scene: Scene;
  readonly #air: GameObjects.Layer;
  readonly #ground: GameObjects.Layer;
  readonly #free: { air: GameObjects.Image[]; ground: GameObjects.Image[] } = {
    air: [],
    ground: [],
  };
  #live: Live[] = [];
  budget = 0;

  constructor(scene: Scene, depths: { ground: number; air: number }) {
    this.#scene = scene;
    this.#ground = scene.add.layer().setDepth(depths.ground);
    this.#air = scene.add.layer().setDepth(depths.air);
  }

  get count(): number {
    return this.#live.length;
  }

  add(piece: Piece): void {
    if (this.#live.length >= this.budget && piece.vital !== true) {
      // What it would have started still has to happen.
      piece.onEnd?.();
      return;
    }
    const layer = piece.ground === true ? 'ground' : 'air';
    let image = this.#free[layer].pop();
    if (image === undefined) {
      image = this.#scene.make.image({ key: EFFECTS }, false);
      (layer === 'ground' ? this.#ground : this.#air).add(image);
    }
    const live = { ...piece, image, age: -(piece.delay ?? 0) };
    image
      .setFrame(frameOf(live, 0))
      .setFlipX(piece.flip === true)
      .setVisible(false);
    this.#live.push(live);
    show(live);
  }

  update(elapsed: number): void {
    const ended: Live[] = [];
    this.#live = this.#live.filter((piece) => {
      piece.age += elapsed;
      if (piece.age < piece.life) {
        show(piece);
        return true;
      }
      ended.push(piece);
      return false;
    });
    for (const { image, ground } of ended) {
      image.setVisible(false);
      this.#free[ground === true ? 'ground' : 'air'].push(image);
    }
    for (const { onEnd } of ended) onEnd?.();
  }
}

function frameOf({ picture, frames, repeats = 1 }: Piece, share: number): string {
  if (frames === undefined) return picture;
  return `${picture}${Math.min(frames * repeats - 1, Math.floor(share * frames * repeats)) % frames}`;
}

function show(piece: Live): void {
  const { image, age, life } = piece;
  if (age < 0) return;
  const { x, y, vx = 0, vy = 0, gravity = 0, from, to, flat = 1, alpha = 1 } = piece;
  const { fadesAfter = 0.6, angle = 0, spin = 0 } = piece;
  const [share, seconds] = [age / life, age / 1000];
  let width = from + (to - from) * (1 - (1 - share) * (1 - share));
  let height = width * flat;
  if (piece.sprouts === true) {
    width = to;
    height = to * Math.min(1, share * 7, (1 - share) * 4);
  }
  const heading = Math.atan2(vy + gravity * seconds, vx) * DEGREES;
  image
    .setVisible(true)
    .setPosition(x + vx * seconds, y + vy * seconds + (gravity * seconds * seconds) / 2)
    .setScale(width / SHARPNESS, height / SHARPNESS)
    .setAngle(
      piece.aims === true ? heading + (piece.flip === true ? 180 : 0) : angle + spin * seconds,
    )
    .setAlpha(share < fadesAfter ? alpha : (alpha * (1 - share)) / (1 - fadesAfter));
  if (piece.frames !== undefined) image.setFrame(frameOf(piece, share));
}
