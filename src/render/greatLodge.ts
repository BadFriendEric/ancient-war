import type { GameObjects, Scene } from 'phaser';
import { type DeepReadonly, type Gatherer, UPGRADES } from '../sim';
import { bake, type Frame, frameKey, type Movement } from './bake';
import { drawGreatLodge } from './drawings/evolving';
import { Pieces } from './effects/Pieces';
import { rush } from './effects/rush';
import { type FileSheet, fileSheet } from './fileArt';
import { COMBINATIONS, type Learned, learnedKey } from './evolutions';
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
const brewing = (learned: Learned, stage: number) => `${learnedKey(learned)}${stage}-`;
const roaring = (learned: Learned) => `${learnedKey(learned)}-roar`;

/** From an art set, or null if it has to be drawn. */
const filed = (): FileSheet | null => fileSheet(['great-lodge']);

export function createGreatLodgeArt(scene: Scene): void {
  const files = filed();
  if (files !== null) {
    bake(scene, files.key, files.frame, files.scale, files.movements());
    return;
  }
  const movements: Movement[] = [
    {
      name: sleeping,
      count: LOOP.count,
      paint: (g, phase) => {
        drawGreatLodge(g, null, phase * LOOP.seconds);
      },
    },
  ];
  for (const learned of COMBINATIONS) {
    STAGES.forEach((power, stage) => {
      movements.push({
        name: brewing(learned, stage),
        count: LOOP.count,
        paint: (g, phase) => {
          drawGreatLodge(g, { learned, power }, phase * LOOP.seconds);
        },
      });
    });
    movements.push({
      name: roaring(learned),
      count: ROAR.count,
      paint: (g, phase) => {
        // Opens at once, and closes slowly.
        const open = Math.min(1, phase * 6, (1 - phase) * 2);
        drawGreatLodge(g, { learned, power: open }, phase, open);
      },
    });
  }
  bake(scene, KEY, FRAME, SCALE, movements);
}

/** The great lodge: a beast that sleeps, wakes up when someone evolves inside, and roars them out. */
export class GreatLodge {
  readonly #scene: Scene;
  readonly #picture: GameObjects.Image;
  readonly #files = filed();
  readonly #pieces: Pieces;
  /** Who was inside in the last frame, and the elements of their upgrade. */
  #inside: { id: number; elements: Learned } | null = null;
  #roar: { elements: Learned; at: number } | null = null;

  constructor(scene: Scene) {
    this.#scene = scene;
    const { x, y } = PLACES.lodge;
    const { key, frame, size } = this.#files ?? { key: KEY, frame: FRAME, size: 1 };
    this.#picture = scene.add
      .image(x, y + DOORSTEP, key)
      .setOrigin(frame.x / frame.width, frame.y / frame.height)
      .setScale(size);
    this.#show('idle', sleeping, 0, LOOP.count);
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
        : { id: guest.id, elements: UPGRADES[evolving.upgrade].elements };
    if (this.#inside !== null && this.#inside.id !== inside?.id) {
      this.#roar = { elements: this.#inside.elements, at: now };
      this.#burst(this.#inside.elements);
    }
    this.#inside = inside;

    const phase = (now / 1000 / LOOP.seconds) % 1;
    const roared = this.#roar === null ? 1 : (now - this.#roar.at) / ROAR.ms;
    if (this.#roar !== null && roared < 1) {
      this.#show('roar', roaring(this.#roar.elements), roared, ROAR.count);
    } else if (inside === null) {
      this.#show('idle', sleeping, phase, LOOP.count);
    } else {
      const stage = share >= TREMBLES_FROM ? 2 : share >= TREMBLES_FROM / 2 ? 1 : 0;
      this.#show('awake', brewing(inside.elements, stage), phase, LOOP.count);
    }
  }

  /** `file` is the movement in an art set, and `drawn` the one for these elements. */
  #show(file: string, drawn: string, phase: number, count: number): void {
    const name = this.#files?.pictureOf(file, phase) ?? frameKey(drawn, Math.floor(phase * count));
    this.#picture.setFrame(name, false, false);
  }

  /** The elements rush out of its mouth. */
  #burst(elements: Learned): void {
    const { x, y } = PLACES.lodge;
    rush(this.#pieces, elements, { x, y: y + 8 }, { x, y: y + DOORSTEP });
  }
}
