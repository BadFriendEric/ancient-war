import type { GameObjects, Scene } from 'phaser';
import { canApply, type DeepReadonly, isLodge, type PlayerView, type Rules } from '../sim';
import { isCalm } from './effects/calm';
import { READY_WORDS } from './hutInfo';
import { placePosition } from './map';
import { COLORS, outlinedTextStyle } from './style';

/** Above the road and the units, so that nobody walks over it. */
const DEPTH = 0.22;
/** Below its building, where nothing else is written. */
const LABEL_DOWN = 56;
const PULSE_MS = 1_200;

/** Marks each of your buildings that would act now if you tap it. */
export class ReadyMarks {
  readonly #scene: Scene;
  readonly #glow: GameObjects.Graphics;
  readonly #labels: GameObjects.Text[] = [];

  constructor(scene: Scene) {
    this.#scene = scene;
    // Below the buildings.
    this.#glow = scene.add.graphics().setDepth(0.0002);
  }

  update(view: PlayerView, rules: DeepReadonly<Rules>): void {
    this.#glow.clear();
    const beat = isCalm()
      ? 0.5
      : 0.5 + 0.5 * Math.sin((this.#scene.time.now / PULSE_MS) * 2 * Math.PI);
    view.own.buildings.forEach((building, slot) => {
      const word = building && !isLodge(building) ? READY_WORDS[building.type] : undefined;
      const ready = word !== undefined && canApply(view, { type: 'unleash', slot }, rules);
      const { x, y } = placePosition(slot);
      const label = (this.#labels[slot] ??= this.#scene.add
        .text(x, y + LABEL_DOWN, '', outlinedTextStyle(28, COLORS.highlightText))
        .setOrigin(0.5)
        .setDepth(DEPTH));
      label.setVisible(ready);
      if (!ready) return;
      label.setText(word).setScale(1 + beat * 0.12);
      for (const [size, alpha] of [
        [1, 0.16],
        [0.75, 0.2],
        [0.5, 0.26],
      ] as const) {
        const wide = (150 + beat * 26) * size;
        this.#glow
          .fillStyle(COLORS.highlight, alpha + beat * 0.12)
          .fillEllipse(x, y + 12, wide, wide * 0.8);
      }
      this.#glow.lineStyle(4, COLORS.highlight, 0.6 + beat * 0.4).strokeEllipse(x, y + 30, 124, 56);
    });
  }
}
