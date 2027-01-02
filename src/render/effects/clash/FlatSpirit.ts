import type { Scene } from 'phaser';
import type { PlayerId } from '../../../sim';
import { mix, type Point } from '../../drawings/draw';
import { FUR } from '../../drawings/clash';
import { FOUR, PALETTES } from '../../drawings/drawFigure';
import { Brush } from './Brush';
import type { Pose } from './champion';
import type { Cape, Spirit } from './ClashChampion';
import { drawBlaze, drawBreath, drawCrown, drawEye } from './spirit';

const TORSO = 78;
const hex = (color: readonly number[]) =>
  `#${color.map((part) => Math.round(part).toString(16).padStart(2, '0')).join('')}`;
/** One long strip of the cape for each element. */
const CAPE = FOUR.map((name) => {
  const color = mix(PALETTES[name].glow[2], FUR.deep, 0.25);
  return { color: hex(color), dark: hex(mix(color, '#241a4e', 0.52)) };
});

/** The fire and the eyes of a champion in flat shapes, drawn anew for every frame. */
export class FlatSpirit implements Spirit {
  readonly #player: PlayerId;
  readonly #behind: Brush;
  readonly #breath: Brush;
  readonly #eyes: Brush;

  constructor(scene: Scene, player: PlayerId) {
    this.#player = player;
    const brush = () => new Brush(scene.make.graphics({}, false));
    [this.#behind, this.#breath, this.#eyes] = [brush(), brush(), brush()];
  }

  get behind() {
    return this.#behind.graphics;
  }
  get breath() {
    return this.#breath.graphics;
  }
  get eyes() {
    return this.#eyes.graphics;
  }

  update(pose: Pose, time: number, wind: number): void {
    for (const brush of [this.#behind, this.#breath, this.#eyes]) brush.clear();
    drawCrown(this.#behind, this.#player, pose.power, time);
    drawBlaze(this.#behind, this.#player, pose.power, time, wind);
    drawBreath(this.#breath, this.#player, pose.roar, time);
    drawEye(this.#eyes, this.#player, pose, time);
  }
}

export class FlatCape implements Cape {
  readonly #brush: Brush;

  constructor(scene: Scene) {
    this.#brush = new Brush(scene.make.graphics({}, false));
  }

  get object() {
    return this.#brush.graphics;
  }

  update(time: number, wind: number): void {
    this.#brush.clear();
    CAPE.forEach(({ color, dark }, i) => {
      const path = capeLine(i, time, wind);
      this.#brush.ribbon(path, [22, 28, 28, 2], dark);
      // The lit part leaves a dark edge on the left.
      this.#brush.ribbon(
        path.map(([x, y]): Point => [x + 2.4, y - 1.5]),
        [17, 22, 22, 1],
        color,
      );
    });
  }
}

/** Where one strip of the cape hangs, from the shoulder to its end. */
export function capeLine(i: number, time: number, wind: number): Point[] {
  const s = (k: number) => Math.sin(time * 3 + i + k) * 5;
  const x = -34 + i * 15;
  return [
    [x, -TORSO + 4],
    [x - 26 - wind * 26 + s(0), -34 - wind * 14],
    [x - 36 - wind * 70 + s(1), 24 - wind * 34],
    [x - 48 - wind * 112 + s(2) * 2, 78 - wind * 56 + (i % 2) * 12],
  ];
}
