import { Input, type Scene } from 'phaser';
import type { PlayerId } from '../sim';
import { type FightGroup, groupOf, pointedAt } from './fightGroups';
import type { Point } from './map';

/** Long enough that a tap shows nothing. */
const HOLD_MS = 350;
/** The mouse must rest this long on the fight, so that crossing it shows nothing. */
const REST_MS = 140;
/** A group stays chosen this long after the mouse has left it. */
const LINGER_MS = 220;
/** A finger that moved further than this before it held still wants something else, in pixels. */
const STEADY = 24;

/**
 * Finds out which group of the fight someone wants to know more about: the mouse rests on it, or a
 * finger holds it. Nobody ever needs that to follow the fight.
 */
export class FightPointer {
  readonly #scene: Scene;
  #touch: { pointer: number; at: Point; since: number } | null = null;
  #who: { player: PlayerId; id: number } | null = null;
  #rested = 0;
  #gone = 0;

  constructor(scene: Scene) {
    this.#scene = scene;
    const { input } = scene;
    input.on(Input.Events.POINTER_DOWN, (pointer: Input.Pointer) => {
      if (!pointer.wasTouch) return;
      const at = { x: pointer.worldX, y: pointer.worldY };
      this.#touch ??= { pointer: pointer.id, at, since: scene.time.now };
    });
    input.on(Input.Events.POINTER_MOVE, ({ id, worldX: x, worldY: y }: Input.Pointer) => {
      const touch = this.#touch;
      if (touch?.pointer !== id) return;
      const isHolding = scene.time.now - touch.since >= HOLD_MS;
      const moved = Math.hypot(x - touch.at.x, y - touch.at.y);
      // Once it holds, it can slide from one group to another.
      if (isHolding) touch.at = { x, y };
      else if (moved > STEADY) this.#touch = null;
    });
    const end = ({ id }: Input.Pointer) => {
      if (this.#touch?.pointer === id) this.#touch = null;
    };
    input.on(Input.Events.POINTER_UP, end);
    input.on(Input.Events.POINTER_UP_OUTSIDE, end);
  }

  /** Call every frame. `isFree` is false while the road is needed for something else. */
  update(groups: readonly FightGroup[], isFree: boolean, delta: number): FightGroup | null {
    const at = isFree ? this.#at() : null;
    const found = at === null ? null : pointedAt(groups, at, this.#who);
    if (!isFree) this.#who = null;
    else if (found !== null) {
      this.#gone = 0;
      this.#rested += delta;
      if (this.#touch !== null || this.#who !== null || this.#rested >= REST_MS) this.#who = found;
    } else {
      this.#rested = 0;
      this.#gone += delta;
      if (this.#gone > LINGER_MS) this.#who = null;
    }
    return groupOf(groups, this.#who);
  }

  /** Where someone asks for more, or null. */
  #at(): Point | null {
    const touch = this.#touch;
    if (touch !== null) return this.#scene.time.now - touch.since >= HOLD_MS ? touch.at : null;
    const pointer = this.#scene.input.activePointer;
    if (pointer.wasTouch || !this.#scene.input.isOver) return null;
    return { x: pointer.worldX, y: pointer.worldY };
  }
}
