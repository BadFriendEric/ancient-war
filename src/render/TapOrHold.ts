import { type GameObjects, Input, type Scene } from 'phaser';

/** Long enough that nobody holds by mistake. */
const HOLD_MS = 350;

/** Tells a tap from holding something. A tap only counts when you let go. */
export class TapOrHold {
  readonly #scene: Scene;
  readonly #onTap: (index: number) => void;
  readonly #onHold: (index: number) => void;
  #down: { index: number; pointer: number; at: number; held: boolean } | null = null;

  constructor(scene: Scene, onTap: (index: number) => void, onHold: (index: number) => void) {
    this.#scene = scene;
    this.#onTap = onTap;
    this.#onHold = onHold;
    const end = ({ id }: Input.Pointer) => {
      if (this.#down?.pointer === id) this.#down = null;
    };
    scene.input.on(Input.Events.POINTER_UP, end);
    scene.input.on(Input.Events.POINTER_UP_OUTSIDE, end);
  }

  /** `object` must be interactive. */
  watch(object: GameObjects.GameObject, index: number): void {
    object.on(Input.Events.GAMEOBJECT_POINTER_DOWN, ({ id }: Input.Pointer) => {
      this.#down ??= { index, pointer: id, at: this.#scene.time.now, held: false };
    });
    object.on(Input.Events.GAMEOBJECT_POINTER_UP, ({ id }: Input.Pointer) => {
      const down = this.#down;
      if (down?.pointer !== id) return;
      this.#down = null;
      if (down.index === index && !down.held) this.#onTap(index);
    });
    object.on(Input.Events.GAMEOBJECT_POINTER_OUT, ({ id }: Input.Pointer) => {
      // Not when it left another one just before.
      if (this.#down?.pointer === id && this.#down.index === index) this.#down = null;
    });
  }

  /** Call every frame. Returns what is being held now. */
  update(): number | null {
    const down = this.#down;
    if (down === null) return null;
    if (!down.held && this.#scene.time.now - down.at >= HOLD_MS) {
      down.held = true;
      this.#onHold(down.index);
    }
    return down.held ? down.index : null;
  }

  /** Forgets what is held, such as when it disappears. */
  cancel(): void {
    this.#down = null;
  }
}
