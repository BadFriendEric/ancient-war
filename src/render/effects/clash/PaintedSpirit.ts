import type { GameObjects, Scene } from 'phaser';
import type { PlayerId } from '../../../sim';
import { clamp } from '../../drawings/draw';
import { angleOf, type Pose } from './champion';
import { addPart } from './clashArt';
import type { Cape, Spirit } from './ClashChampion';
import { capeLine } from './FlatSpirit';

/** Tongues of fire around the back of the head: direction, length, and how far from the middle they begin. */
const TONGUES = [
  ...Array.from({ length: 9 }, (_, i) => ({
    turn: 2.02 + i * 0.31,
    long: 1.32,
    wide: 1.3,
    out: 20,
  })),
  ...Array.from({ length: 8 }, (_, i) => ({ turn: 2.2 + i * 0.3, long: 0.92, wide: 1.1, out: 14 })),
];
const BREATHS = [
  { turn: -0.62, long: 0.44 },
  { turn: 0.12, long: 0.5 },
  { turn: -0.24, long: 0.62 },
];
const EYE = { x: 23, y: -38 };

interface Moving {
  image: GameObjects.Image;
  /** The scale that shows the picture in the units of the head. */
  size: number;
}

/** The fire and the eyes of a champion in pictures, which only turn, grow and fade. */
export class PaintedSpirit implements Spirit {
  readonly behind: GameObjects.Container;
  readonly breath: GameObjects.Container;
  readonly eyes: GameObjects.Container;
  readonly #crown: Moving;
  readonly #tongues: readonly Moving[];
  readonly #breaths: readonly Moving[];
  readonly #trail: Moving;
  readonly #eye: Moving;

  constructor(scene: Scene, player: PlayerId) {
    const part = (name: string): Moving => {
      const image = addPart(scene, player, name);
      return { image, size: image.scaleX };
    };
    const group = (list: readonly Moving[]) =>
      scene.make.container({}, false).add(list.map(({ image }) => image));
    this.#crown = part('crown');
    this.#crown.image.setPosition(4, -58);
    this.#tongues = TONGUES.map((_, i) => part(`tongue${i % 2}`));
    this.#breaths = BREATHS.map((_, i) => part(`tongue${i % 2}`));
    this.#trail = part('tongue1');
    this.#eye = part('eye');
    this.#eye.image.setPosition(EYE.x, EYE.y);
    this.behind = group([this.#crown, ...this.#tongues]);
    this.breath = group(this.#breaths);
    this.eyes = group([this.#trail, this.#eye]);
  }

  update({ power, roar, flare, lid }: Pose, time: number, wind: number): void {
    const grown = (0.45 + 0.55 * power) * (1 + Math.sin(time * 5) * 0.012);
    this.#crown.image
      .setScale(this.#crown.size * grown)
      .setRotation(Math.sin(time * 2.3) * 0.02)
      .setAlpha(power * (0.86 + 0.14 * Math.sin(time * 11)));

    this.#tongues.forEach(({ image, size }, i) => {
      const { turn, long, wide, out } = TONGUES[i] ?? { turn: 0, long: 0, wide: 0, out: 0 };
      const flicker = 1 + 0.15 * Math.sin(time * (7 + (i % 3)) + i * 2.1);
      // Wind pulls all of them back.
      const a = turn + Math.sin(time * 5 + i * 1.7) * 0.09 + (3.3 - turn) * clamp(wind * 0.35);
      const far = size * long * flicker * power * (1 + wind * 0.3);
      image
        .setPosition(-6 + Math.cos(a) * out, -34 + Math.sin(a) * out)
        .setRotation(a)
        // They all bend upwards.
        .setScale(far, size * wide * (turn > 3.9 ? -1 : 1) * (0.5 + 0.5 * power))
        .setAlpha(clamp(power * 1.5));
    });

    const strength = clamp((roar - 0.12) / 0.5);
    this.#breaths.forEach(({ image, size }, i) => {
      const { turn, long } = BREATHS[i] ?? { turn: 0, long: 0 };
      const flicker = 1 + 0.16 * Math.sin(time * (10 + i) + i * 2);
      image
        .setPosition(8, -8 + roar * 7)
        .setRotation(turn + roar * 0.3)
        .setScale(size * long * roar * 1.25 * flicker, -size * long * (0.5 + roar))
        .setAlpha(strength);
    });

    const shine = 0.3 + flare * 0.7;
    this.#eye.image
      .setScale(this.#eye.size * (0.84 + shine * 0.22), this.#eye.size * (0.7 + shine * 0.34) * lid)
      .setAlpha(clamp(lid * 2));
    const streams = clamp((shine - 0.4) * 1.6) * Math.max(0.35, power) * lid;
    this.#trail.image
      .setPosition(EYE.x - 5, EYE.y - 4)
      .setRotation(-2.72 + Math.sin(time * 9) * 0.05)
      .setScale(
        this.#trail.size * 0.62 * streams * (1 + Math.sin(time * 13) * 0.08),
        this.#trail.size * 0.34,
      )
      .setAlpha(clamp(streams * 2));
  }
}

const LEAVES = 3;
/** Each strip is made of leaves that lie over each other, so that it bends without showing where. */
export class PaintedCape implements Cape {
  readonly object: GameObjects.Container;
  /** For each strip, the lowest leaf first. */
  readonly #leaves: readonly (readonly Moving[])[];

  constructor(scene: Scene, player: PlayerId) {
    this.#leaves = [0, 1, 2, 3].map((i) =>
      Array.from({ length: LEAVES }, () => {
        const image = addPart(scene, player, `cape${i}`);
        return { image, size: image.scaleX };
      }),
    );
    this.object = scene.make
      .container({}, false)
      .add(this.#leaves.flatMap((strip) => strip.map(({ image }) => image)));
  }

  update(time: number, wind: number): void {
    this.#leaves.forEach((strip, i) => {
      const line = capeLine(i, time, wind);
      strip.forEach(({ image, size }, n) => {
        const k = LEAVES - 1 - n;
        const [from, to] = [line[k], line[k + 1]];
        if (from === undefined || to === undefined) return;
        const long = Math.hypot(to[0] - from[0], to[1] - from[1]);
        image
          .setPosition(...from)
          .setRotation(angleOf(from, to))
          // Long enough to cover the beginning of the next one.
          .setScale((size * long * (k === LEAVES - 1 ? 1 : 1.4)) / 90, size * (1.06 - k * 0.08));
      });
    });
  }
}
