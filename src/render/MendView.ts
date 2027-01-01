import type { GameObjects, Scene } from 'phaser';
import type { DeepReadonly, PlayerView, Rules } from '../sim';
import type { Point } from './map';
import { type Mend, mendsIn, type Patients, patientsIn } from './mends';
import type { RisingText } from './RisingText';

const MS = 620;
/** From their feet to the drop in the healer's hands, and to the chest of a friend. */
const HAND = { x: 22, y: 84 };
const CHEST = 46;
const DROPS = 7;
const WATER = 0x62d4ff;
const WORDS = '#8fd8ff';

type Spots = readonly [ReadonlyMap<number, Point>, ReadonlyMap<number, Point>];

/** Shows whom a healer helps: a stream of drops flies over, and a number rises. */
export class MendView {
  readonly #graphics: GameObjects.Graphics;
  readonly #rising: RisingText;
  #before: Patients | null = null;
  #waiting: Mend[] = [];
  #streams: { from: Point; to: Point; age: number }[] = [];

  constructor(scene: Scene, rising: RisingText) {
    this.#graphics = scene.add.graphics().setDepth(0.21);
    this.#rising = rising;
  }

  /** Call after every simulation tick. */
  recordTick(view: PlayerView, rules: DeepReadonly<Rules>): void {
    if (this.#before !== null) this.#waiting.push(...mendsIn(this.#before, view, rules));
    this.#before = patientsIn(view);
  }

  /** `elapsed` is play time since the last frame, in milliseconds. */
  update(spots: Spots, elapsed: number): void {
    for (const { player, healer, friend, amount } of this.#waiting) {
      const [from, to] = [spots[player].get(healer), spots[player].get(friend)];
      if (from === undefined || to === undefined) continue;
      const forward = player === 0 ? 1 : -1;
      this.#streams.push({
        from: { x: from.x + forward * HAND.x, y: from.y - HAND.y },
        to: { x: to.x, y: to.y - CHEST },
        age: 0,
      });
      this.#rising.show(`+${amount}`, { x: to.x, y: to.y - 84 }, WORDS, 'number');
    }
    this.#waiting = [];
    this.#graphics.clear();
    for (const stream of this.#streams) {
      stream.age += elapsed;
      this.#draw(stream);
    }
    this.#streams = this.#streams.filter(({ age }) => age < MS);
  }

  #draw({ from, to, age }: { from: Point; to: Point; age: number }): void {
    for (let i = 0; i < DROPS; i++) {
      // One after the other, in a low arc.
      const t = (age / MS) * 1.5 - i * 0.07;
      if (t <= 0 || t >= 1) continue;
      const x = from.x + (to.x - from.x) * t;
      const y = from.y + (to.y - from.y) * t - Math.sin(t * Math.PI) * 36;
      const size = 8 - i * 0.8;
      this.#graphics.fillStyle(WATER, 0.9).fillCircle(x, y, size);
      this.#graphics.fillStyle(0xffffff, 0.8).fillCircle(x - size / 4, y - size / 4, size / 3);
    }
  }
}
