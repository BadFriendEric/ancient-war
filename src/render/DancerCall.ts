import type { GameObjects, Scene } from 'phaser';
import type { SummonType } from '../sim';
import { callArrow, callSpark, CIRCLE } from './circlePlan';
import { isCalm } from './effects/calm';
import { PLATEAU, type Point } from './map';
import { COLORS } from './style';
import { summonElements } from './summonInfo';

/** The land turns dark above everything on it, and whoever can dance stands in the light above that. */
const DEPTH = { shade: 0.00785, light: 0.0094, arrows: 0.0112 };
const SHADE = 0.58;
/** How long it takes to turn dark, and how long the first wave of light runs, in seconds. */
const FADE = 0.18;
const BURST = 0.55;
const WHITE = 0xffffff;
const SPARKS = 11;
/** Of the light from above: how wide it is at the top and at the feet, and how high it reaches. */
const BEAM = { top: 26, feet: 92, up: 190 };

/** What you are choosing dancers for. */
export interface Call {
  /** The creature for which nobody dances yet. `null` if more may join a dance that goes on. */
  summon: SummonType | null;
  /** Everyone who could go. */
  free: readonly (Point & { hasSeed: boolean })[];
}

/**
 * "Tap one of us!" Without a first dancer nothing happens, so that call is as loud as it gets: the
 * land turns dark, light falls on everyone who could dance, and sparks fly from them to the circle.
 * More dancers are only an offer, so for them there are just rings and arrows.
 */
export class DancerCall {
  readonly #scene: Scene;
  readonly #shade: GameObjects.Graphics;
  readonly #light: GameObjects.Graphics;
  readonly #arrows: GameObjects.Graphics;
  /** In seconds, or `null` while nobody has to be chosen. */
  #since: number | null = null;

  constructor(scene: Scene) {
    this.#scene = scene;
    this.#shade = scene.add.graphics().setDepth(DEPTH.shade).setVisible(false);
    const { edge, foot } = PLATEAU;
    this.#shade
      .fillGradientStyle(COLORS.shade, COLORS.shade, COLORS.shade, COLORS.shade, 0, 0, 1, 1)
      .fillRect(0, edge, 1280, foot - edge)
      .fillStyle(COLORS.shade)
      .fillRect(0, foot, 1280, 720 - foot);
    this.#light = scene.add.graphics().setDepth(DEPTH.light);
    this.#arrows = scene.add.graphics().setDepth(DEPTH.arrows);
  }

  /** Call every frame. */
  update(call: Call | null): void {
    this.#light.clear();
    this.#arrows.clear();
    const now = this.#scene.time.now / 1000;
    const summon = call?.summon ?? null;
    this.#since = summon === null ? null : (this.#since ?? now);
    this.#shade.setVisible(summon !== null);
    if (call === null) return;
    const seconds = isCalm() ? 0 : now;
    if (summon !== null && this.#since !== null) {
      const age = isCalm() ? BURST : now - this.#since;
      this.#shade.setAlpha(SHADE * Math.min(1, age / FADE));
      const [one, other] = summonElements(summon).map((element) => COLORS[element]);
      const colors = [one ?? WHITE, other ?? WHITE] as const;
      this.#showGoal(colors, seconds);
      call.free.forEach((feet, i) => {
        this.#showLight(feet, colors[1], seconds + i * 0.3, age);
        this.#showWay(feet, colors, seconds + i * 0.17);
      });
    }
    call.free.forEach((feet, i) => {
      this.#showArrow(feet, feet.hasSeed, summon !== null, seconds + i * 0.12);
    });
  }

  /** Light from above, a bright ring that beats, and at first a wave that runs outwards. */
  #showLight({ x, y }: Point, color: number, seconds: number, age: number) {
    const g = this.#light;
    const beat = 0.5 + 0.5 * Math.sin(seconds * 6);
    const beam = (wide: number, color: number, alpha: number) => {
      const [top, feet, high] = [(BEAM.top * wide) / 2, (BEAM.feet * wide) / 2, y - BEAM.up];
      g.fillGradientStyle(color, color, color, color, 0, 0, alpha, alpha)
        .fillTriangle(x - top, high, x + top, high, x - feet, y)
        .fillGradientStyle(color, color, color, color, 0, alpha, alpha, alpha)
        .fillTriangle(x + top, high, x - feet, y, x + feet, y);
    };
    beam(1, COLORS.highlight, 0.5 + 0.2 * beat);
    beam(0.6, WHITE, 0.45);
    g.fillStyle(color, 0.55).fillEllipse(x, y, 92, 42);
    g.fillStyle(WHITE, 0.35 + 0.2 * beat).fillEllipse(x, y, 62, 27);
    const wide = 88 + 14 * beat;
    g.lineStyle(9, COLORS.highlight, 0.35).strokeEllipse(x, y, wide + 8, (wide + 8) * 0.46);
    g.lineStyle(5, COLORS.highlight).strokeEllipse(x, y, wide, wide * 0.46);
    if (age >= BURST) return;
    const far = age / BURST;
    g.lineStyle(10 * (1 - far) + 1, WHITE, 1 - far).strokeEllipse(
      x,
      y,
      60 + 190 * far,
      (60 + 190 * far) * 0.46,
    );
  }

  /** Sparks that leap to the circle, to show where whoever you tap will go. */
  #showWay(feet: Point, colors: readonly [number, number], seconds: number): void {
    for (let i = 0; i < SPARKS; i++) {
      const share = (i / SPARKS + seconds * 0.45) % 1;
      const { x, y } = callSpark(feet, share);
      const alpha = Math.min(1, share * 6, (1 - share) * 6);
      this.#light.fillStyle(colors[i % 2] ?? WHITE, 0.6 * alpha).fillCircle(x, y, 11);
      this.#light.fillStyle(WHITE, 0.95 * alpha).fillCircle(x, y, 4.5);
    }
  }

  /** The circle stays bright too, because the sparks fly there. */
  #showGoal([one, other]: readonly [number, number], seconds: number): void {
    const beat = 0.5 + 0.5 * Math.sin(seconds * 6);
    const { x, y } = CIRCLE;
    this.#light
      .fillStyle(one, 0.2 + 0.1 * beat)
      .fillEllipse(x, y, 210, 96)
      .fillStyle(other, 0.25 + 0.1 * beat)
      .fillEllipse(x, y, 130, 58)
      .lineStyle(4, other, 0.8)
      .strokeEllipse(x, y, 206 + 8 * beat, 94 + 4 * beat);
  }

  #showArrow(feet: Point, hasSeed: boolean, isLoud: boolean, seconds: number): void {
    const g = this.#arrows;
    const size = isLoud ? 1 : 0.62;
    const { x, y } = callArrow(feet, hasSeed, isCalm() ? null : seconds);
    const shape = (more: number) => {
      const [half, stem] = [(23 + more) * size, (9 + more) * size];
      const [top, middle] = [y - (46 + more) * size, y - (24 + more) * size];
      g.fillTriangle(x - half, middle, x + half, middle, x, y + more * 1.3 * size);
      g.fillRect(x - stem, top, 2 * stem, middle - top + 1);
    };
    g.fillStyle(COLORS.shade);
    shape(5);
    g.fillStyle(isLoud ? COLORS.highlight : WHITE);
    shape(0);
    if (isLoud) return;
    this.#light.lineStyle(4, WHITE).strokeEllipse(feet.x, feet.y, 72, 34);
  }
}
