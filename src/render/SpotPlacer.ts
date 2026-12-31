import { type GameObjects, Input, type Scene } from 'phaser';
import { type DeepReadonly, LANE_LENGTH, type PlayerView, type Rules } from '../sim';
import { paintRoad } from './LandedSpots';
import { type Point, roadPosition, roadSection } from './map';
import { aimAt, aimLabel, KEEP_REACH } from './spotAim';
import { COLORS, outlinedTextStyle } from './style';

/** Above the land, and below pop-ups and the choices. */
const ZONE_DEPTH = 0.5;
/** Above the finger. */
const LABEL_ABOVE = 118;

/**
 * Lets you place the spots of a Command: hold a finger near the road to see what a spot would
 * reach, slide to change that, and let go to place it. Sliding away from the road cancels it. With a
 * mouse, you see the reach before you press.
 */
export class SpotPlacer {
  readonly #road: GameObjects.Graphics;
  readonly #zone: GameObjects.Zone;
  readonly #label: GameObjects.Text;
  readonly #scene: Scene;
  /** The pointer that is held down, and where it aims. */
  #held: { id: number; at: number | null } | null = null;
  /** Where the mouse points, without being pressed. */
  #hover: number | null = null;
  #active = false;

  constructor(scene: Scene, place: (at: number) => void) {
    this.#scene = scene;
    // Below the units, above the road.
    this.#road = scene.add.graphics({ lineJoin: 'round' }).setDepth(-0.4);
    this.#label = scene.add
      .text(0, 0, '', outlinedTextStyle(28, COLORS.highlightText))
      .setOrigin(0.5)
      .setDepth(0.6)
      .setVisible(false);
    // The size of the screen, but it only reacts near the road.
    this.#zone = scene.add.zone(640, 360, 1280, 720).setDepth(ZONE_DEPTH);
    this.#zone.setInteractive({
      hitArea: {},
      hitAreaCallback: (_area: unknown, x: number, y: number) =>
        this.#active && aimAt({ x, y }) !== null,
      useHandCursor: true,
    });
    const point = ({ worldX, worldY }: Input.Pointer): Point => ({ x: worldX, y: worldY });
    this.#zone.on(Input.Events.GAMEOBJECT_POINTER_DOWN, (pointer: Input.Pointer) => {
      this.#held ??= { id: pointer.id, at: aimAt(point(pointer)) };
    });
    scene.input.on(Input.Events.POINTER_MOVE, (pointer: Input.Pointer) => {
      if (this.#held?.id === pointer.id) this.#held.at = aimAt(point(pointer), KEEP_REACH);
      else if (!pointer.wasTouch && !pointer.isDown) this.#hover = aimAt(point(pointer));
    });
    scene.input.on(Input.Events.POINTER_UP, (pointer: Input.Pointer) => {
      if (this.#held?.id !== pointer.id) return;
      const at = aimAt(point(pointer), KEEP_REACH);
      this.#held = null;
      if (this.#active && at !== null) place(at);
    });
    scene.input.on(Input.Events.POINTER_UP_OUTSIDE, (pointer: Input.Pointer) => {
      if (this.#held?.id === pointer.id) this.#held = null;
    });
  }

  update(view: PlayerView, rules: DeepReadonly<Rules>, playing: boolean): void {
    const { placing } = view.own;
    this.#active = playing && placing !== null && view.choice === null;
    this.#road.clear();
    if (!this.#active || placing === null) {
      this.#held = null;
      this.#hover = null;
      this.#label.setVisible(false);
      return;
    }
    const color = COLORS[placing.element];
    const pulse = 0.5 + 0.5 * Math.sin(this.#scene.time.now / 220);
    paintRoad(this.#road, roadSection(0, 0, LANE_LENGTH), color, 0.3 + 0.25 * pulse, 20);

    const at = this.#held === null ? this.#hover : this.#held.at;
    this.#label.setVisible(at !== null);
    if (at === null) return;
    const { reach } = rules.orders;
    const section = roadSection(0, Math.max(0, at - reach), Math.min(LANE_LENGTH, at + reach));
    paintRoad(this.#road, section, COLORS.shade, 0.5, 22);
    paintRoad(this.#road, section, color, 0.85, 10);
    const { x, y } = roadPosition(0, at);
    this.#label
      .setText(aimLabel(view, at, rules))
      .setPosition(Math.min(1200, Math.max(80, x)), y - LABEL_ABOVE);
  }
}
