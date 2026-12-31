import type { GameObjects, Scene } from 'phaser';
import { type DeepReadonly, ELEMENTS, type ElementType, type Gatherer, UPGRADES } from '../sim';
import { bake, type Frame, frameKey, type Movement } from './bake';
import { drawGreatLodge } from './drawings/evolving';
import { isCalm } from './effects/calm';
import { Pieces } from './effects/Pieces';
import { PLACES } from './map';

const KEY = 'great-lodge';
const FRAME: Frame = { width: 144, height: 124, x: 72, y: 118 };
const SCALE = 0.32;
/** The same time as in the drawing, so that it repeats without a jump. */
const LOOP = { count: 12, seconds: 2 };
/** How awake the beast is while someone evolves inside. The last one trembles. */
const STAGES = [0.15, 0.6, 1] as const;
const TREMBLES_FROM = 0.85;
const ROAR = { count: 12, ms: 900 };
/** From the point of the lodge down to its doorstep. */
const DOORSTEP = 28;

const sleeping = 'sleeping';
const brewing = (element: ElementType, stage: number) => `${element}${stage}-`;
const roaring = (element: ElementType) => `${element}-roar`;

export function createGreatLodgeArt(scene: Scene): void {
  const movements: Movement[] = [
    {
      name: sleeping,
      count: LOOP.count,
      paint: (g, phase) => {
        drawGreatLodge(g, null, phase * LOOP.seconds);
      },
    },
  ];
  for (const element of ELEMENTS) {
    STAGES.forEach((power, stage) => {
      movements.push({
        name: brewing(element, stage),
        count: LOOP.count,
        paint: (g, phase) => {
          drawGreatLodge(g, { learned: [element], power }, phase * LOOP.seconds);
        },
      });
    });
    movements.push({
      name: roaring(element),
      count: ROAR.count,
      paint: (g, phase) => {
        // Opens at once, and closes slowly.
        const open = Math.min(1, phase * 6, (1 - phase) * 2);
        drawGreatLodge(g, { learned: [element], power: open }, phase, open);
      },
    });
  }
  bake(scene, KEY, FRAME, SCALE, movements);
}

/** The great lodge: a beast that sleeps, wakes up when someone evolves inside, and roars them out. */
export class GreatLodge {
  readonly #scene: Scene;
  readonly #picture: GameObjects.Image;
  readonly #pieces: Pieces;
  /** Who was inside in the last frame, and the element of their upgrade. */
  #inside: { id: number; element: ElementType } | null = null;
  #roar: { element: ElementType; at: number } | null = null;

  constructor(scene: Scene) {
    this.#scene = scene;
    const { x, y } = PLACES.lodge;
    this.#picture = scene.add
      .image(x, y + DOORSTEP, KEY, frameKey(sleeping, 0))
      .setOrigin(FRAME.x / FRAME.width, FRAME.y / FRAME.height);
    // In front of the lodge, but behind the gatherer who comes out.
    this.#pieces = new Pieces(scene, { ground: 0.0001, air: 0.0002 });
    this.#pieces.budget = 60;
  }

  /** `guest` is whoever evolves or is on the way here, and `share` how much of that is done. */
  update(guest: DeepReadonly<Gatherer> | undefined, share: number): void {
    const { now } = this.#scene.time;
    this.#pieces.update(this.#scene.game.loop.delta);

    const evolving = guest?.evolving ?? null;
    const inside =
      guest === undefined || evolving === null || evolving.walkTicksLeft > 0
        ? null
        : { id: guest.id, element: UPGRADES[evolving.upgrade].element };
    if (this.#inside !== null && this.#inside.id !== inside?.id) {
      this.#roar = { element: this.#inside.element, at: now };
      this.#burst(this.#inside.element);
    }
    this.#inside = inside;

    const phase = (now / 1000 / LOOP.seconds) % 1;
    const roared = this.#roar === null ? 1 : (now - this.#roar.at) / ROAR.ms;
    if (this.#roar !== null && roared < 1) {
      this.#show(roaring(this.#roar.element), roared * ROAR.count);
    } else if (inside === null) {
      this.#show(sleeping, phase * LOOP.count);
    } else {
      const stage = share >= TREMBLES_FROM ? 2 : share >= TREMBLES_FROM / 2 ? 1 : 0;
      this.#show(brewing(inside.element, stage), phase * LOOP.count);
    }
  }

  #show(movement: string, frame: number): void {
    this.#picture.setFrame(frameKey(movement, Math.floor(frame)), false, false);
  }

  /** The element rushes out of its mouth. */
  #burst(element: ElementType): void {
    const { x, y } = PLACES.lodge;
    const mouth = { x, y: y + 8 };
    for (const [i, size] of [1.5, 1.1].entries()) {
      this.#pieces.add({
        picture: `${element}-ring`,
        x,
        y: y + DOORSTEP,
        life: 700,
        delay: i * 140,
        from: 0.2,
        to: size,
        flat: 0.36,
        alpha: 0.85,
        fadesAfter: 0.35,
        ground: true,
      });
    }
    const count = isCalm() ? 6 : 26;
    for (let i = 0; i < count; i++) {
      const angle = -Math.PI * (0.1 + 0.8 * Math.random());
      const speed = 90 + Math.random() * 170;
      this.#pieces.add({
        picture: `${element}-${i % 3 === 0 ? 'streak' : 'shard'}`,
        ...mouth,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        gravity: 260,
        life: 500 + Math.random() * 500,
        delay: Math.random() * 160,
        from: 1.5,
        to: 0.5,
        aims: true,
      });
    }
  }
}
