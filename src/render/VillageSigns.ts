import type { GameObjects, Scene } from 'phaser';
import { canApply, type DeepReadonly, type PlayerView, type Rules, waiting } from '../sim';
import { PLACES, type Point } from './map';
import { COLORS, outlinedTextStyle } from './style';

/** From the middle of the great lodge to the sign on it. */
const SIGN: Point = { x: 44, y: -50 };

/**
 * Shows at the great lodge that gatherers wait to be sent, and how many, or that you can call a new
 * one. A stand-in until the lodge has its own art for this.
 */
export class VillageSigns {
  readonly #scene: Scene;
  readonly #plate: GameObjects.Arc;
  readonly #text: GameObjects.Text;
  /** Below the feet of those who wait. */
  readonly #glows: GameObjects.Ellipse[] = [];

  constructor(scene: Scene) {
    this.#scene = scene;
    const x = PLACES.lodge.x + SIGN.x;
    const y = PLACES.lodge.y + SIGN.y;
    this.#plate = scene.add.circle(x, y, 17, COLORS.shade).setDepth(0.011);
    this.#text = scene.add.text(x, y, '', outlinedTextStyle(26)).setOrigin(0.5).setDepth(0.011);
  }

  /** `feet` finds where a gatherer stands now. */
  update(
    view: PlayerView,
    rules: DeepReadonly<Rules>,
    feet: (id: number) => Point | undefined,
  ): void {
    const idle = waiting(view.own.gatherers);
    const canCall = canApply(view, { type: 'buyGatherer' }, rules);
    const pulse = 0.5 + 0.5 * Math.sin(this.#scene.time.now / 260);
    this.#plate
      .setVisible(idle.length > 0 || canCall)
      .setFillStyle(idle.length > 0 ? COLORS.ready : COLORS.shade)
      .setStrokeStyle(3, COLORS.highlight);
    this.#text.setText(idle.length > 0 ? String(idle.length) : canCall ? '+' : '');

    idle.forEach(({ id }, i) => {
      const glow = (this.#glows[i] ??= this.#scene.add.ellipse(0, 0, 64, 26, COLORS.highlight));
      const at = feet(id);
      glow.setVisible(at !== undefined).setAlpha(0.35 + 0.4 * pulse);
      if (at) glow.setPosition(at.x, at.y).setDepth(at.y / 100_000 - 0.000_002);
    });
    for (const glow of this.#glows.slice(idle.length)) glow.setVisible(false);
  }
}
