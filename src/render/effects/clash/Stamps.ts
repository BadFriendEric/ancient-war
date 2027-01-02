import type { GameObjects, Scene } from 'phaser';
import { clamp, type Point } from '../../drawings/draw';
import { EFFECTS, SHARPNESS } from '../effectArt';
import { colorOf } from './Brush';
import { lightPlace, LIGHTS } from './clashArt';

/** Small pictures that are put somewhere else every frame, without remembering anything. */
export class Stamps {
  readonly container: GameObjects.Container;
  readonly #scene: Scene;
  readonly #images: GameObjects.Image[] = [];
  #used = 0;

  constructor(scene: Scene) {
    this.#scene = scene;
    this.container = scene.make.container({}, false);
  }

  clear(): void {
    for (const image of this.#images) image.setVisible(false);
    this.#used = 0;
  }

  /** Soft light. */
  glow(x: number, y: number, rx: number, ry: number, color: string, alpha: number): void {
    if (alpha <= 0) return;
    this.#next(LIGHTS, 'glow')
      .setPosition(x, y)
      .setScale(rx / 64, ry / 64)
      .setRotation(0)
      .setFlipX(false)
      .setTint(colorOf(color))
      .setAlpha(clamp(alpha));
  }

  /** One of the lights of the clash, with its 0,0 at this place. White ones need a colour. */
  light(
    name: string,
    x: number,
    y: number,
    [sx, sy]: Point,
    turn: number,
    alpha: number,
    color: string | null = null,
  ): void {
    const place = lightPlace(name);
    if (alpha <= 0 || place === null) return;
    const image = this.#next(LIGHTS, name)
      .setOrigin(place.x, place.y)
      .setPosition(x, y)
      .setScale(sx / place.scale, sy / place.scale)
      .setRotation(turn)
      .setFlipX(false)
      .setAlpha(clamp(alpha));
    if (color === null) image.clearTint();
    else image.setTint(colorOf(color));
  }

  /** One of the pieces that all effects are made of. */
  piece(
    name: string,
    x: number,
    y: number,
    scale: number,
    turn: number,
    alpha: number,
    flip = false,
  ): void {
    if (alpha <= 0 || scale <= 0) return;
    this.#next(EFFECTS, name)
      .setPosition(x, y)
      .setScale(scale / SHARPNESS)
      .setRotation(turn)
      .setFlipX(flip)
      .clearTint()
      .setAlpha(clamp(alpha));
  }

  #next(key: string, frame: string): GameObjects.Image {
    let image = this.#images[this.#used];
    if (image === undefined) {
      image = this.#scene.make.image({ key, frame }, false);
      this.#images.push(image);
      this.container.add(image);
    }
    this.#used += 1;
    return image.setTexture(key, frame).setVisible(true).setOrigin(0.5);
  }
}
