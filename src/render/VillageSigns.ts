import type { GameObjects, Scene } from 'phaser';
import { type PlayerView, waiting } from '../sim';
import { type Point, TREE } from './map';
import { addGroundLight } from './groundLight';
import { COLORS, outlinedTextStyle } from './style';

/** From the foot of the Spirit Tree to the sign beside its face. */
const SIGN: Point = { x: 52, y: -42 };

/**
 * Shows at the Spirit Tree that gatherers wait to be sent, and how many. A stand-in until the tree
 * has its own art for this.
 */
export class VillageSigns {
  readonly #scene: Scene;
  readonly #plate: GameObjects.Arc;
  readonly #text: GameObjects.Text;
  /** Below the feet of those who wait. */
  readonly #glows: (GameObjects.Ellipse | GameObjects.Image)[] = [];

  constructor(scene: Scene) {
    this.#scene = scene;
    const x = TREE.x + SIGN.x;
    const y = TREE.y + SIGN.y;
    this.#plate = scene.add.circle(x, y, 17, COLORS.shade).setDepth(0.011);
    this.#text = scene.add.text(x, y, '', outlinedTextStyle(26)).setOrigin(0.5).setDepth(0.011);
  }

  /** `feet` finds where a gatherer stands now. */
  update(view: PlayerView, feet: (id: number) => Point | undefined): void {
    const idle = waiting(view.own.gatherers);
    const pulse = 0.5 + 0.5 * Math.sin(this.#scene.time.now / 260);
    this.#plate
      .setVisible(idle.length > 0)
      .setFillStyle(COLORS.ready)
      .setStrokeStyle(3, COLORS.highlight);
    this.#text.setText(idle.length > 0 ? String(idle.length) : '');

    idle.forEach(({ id }, i) => {
      const glow = (this.#glows[i] ??= addGroundLight(this.#scene, 0, 0, 64, 26));
      const at = feet(id);
      glow.setVisible(at !== undefined).setAlpha(0.35 + 0.4 * pulse);
      if (at) glow.setPosition(at.x, at.y).setDepth(at.y / 100_000 - 0.000_002);
    });
    for (const glow of this.#glows.slice(idle.length)) glow.setVisible(false);
  }
}
