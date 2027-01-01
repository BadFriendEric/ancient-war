import type { GameObjects, Scene } from 'phaser';
import type { DeepReadonly, PlayerView, Rules } from '../sim';
import { isCalm } from './effects/calm';
import type { Point } from './map';
import { type Mend, mendsIn, type Patients, patientsIn } from './mends';
import type { RisingText } from './RisingText';

/** How long the water flies, and how long it then plays around the friend. */
const MS = { flies: 420, all: 1_150 };
/** From their feet to the drop on the healer's crook, and to the chest of a friend. */
const CROOK = { x: 65, y: 77 };
const CHEST = 46;
const DROPS = 12;
/** The stream from its rim to its core. */
const STREAM = [
  [1, 0x1f7ff0, 0.95],
  [0.62, 0x62d4ff, 1],
  [0.24, 0xffffff, 1],
] as const;
const RISING = 7;
const LEAF = 0xb5e268;
const WORDS = '#8fd8ff';

type Spots = readonly [ReadonlyMap<number, Point>, ReadonlyMap<number, Point>];

/**
 * Shows whom a healer helps: its water jumps over in an arc, a spring opens below the friend, and
 * drops, leaves and a number rise there.
 */
export class MendView {
  readonly #graphics: GameObjects.Graphics;
  /** Below everyone's feet. */
  readonly #ground: GameObjects.Graphics;
  readonly #rising: RisingText;
  #before: Patients | null = null;
  #waiting: Mend[] = [];
  #streams: { from: Point; to: Point; age: number }[] = [];

  constructor(scene: Scene, rising: RisingText) {
    this.#graphics = scene.add.graphics().setDepth(0.21);
    this.#ground = scene.add.graphics().setDepth(0.00035);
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
        from: { x: from.x + forward * CROOK.x, y: from.y - CROOK.y },
        to: { x: to.x, y: to.y - CHEST },
        age: 0,
      });
      this.#rising.show(`+${amount}`, { x: to.x, y: to.y - 84 }, WORDS, 'number');
    }
    this.#waiting = [];
    this.#graphics.clear();
    this.#ground.clear();
    for (const stream of this.#streams) {
      stream.age += elapsed;
      this.#draw(stream);
    }
    this.#streams = this.#streams.filter(({ age }) => age < MS.all);
  }

  #draw({ from, to, age }: { from: Point; to: Point; age: number }): void {
    const g = this.#graphics;
    const on = (t: number) => ({
      x: from.x + (to.x - from.x) * t,
      y: from.y + (to.y - from.y) * t - Math.sin(t * Math.PI) * 44,
    });
    // The whole stream is as long as the way, so that both ends show at once for a moment.
    const head = Math.min(1, age / (MS.flies * 0.55));
    const tail = Math.min(1, Math.max(0, age / MS.flies - 0.55) / 0.45);
    for (const [size, color, alpha] of tail < 1 ? STREAM : []) {
      g.fillStyle(color, alpha);
      for (let i = 0; i <= DROPS * 2; i++) {
        const share = i / (DROPS * 2);
        const { x, y } = on(tail + (head - tail) * share);
        g.fillCircle(x, y, (2 + 6 * Math.sin((share * 0.8 + 0.15) * Math.PI)) * size);
      }
    }
    const t = (age - MS.flies * 0.5) / (MS.all - MS.flies * 0.5);
    if (t <= 0 || t >= 1) return;
    const seen = Math.min(1, t * 6, (1 - t) * 3);
    const ground = to.y + CHEST;
    const wide = 34 + 26 * Math.sqrt(t);
    this.#ground
      .fillStyle(0x62d4ff, 0.6 * seen)
      .fillEllipse(to.x, ground, wide * 2, wide * 0.72)
      .lineStyle(4, 0xd8f7ff, seen)
      .strokeEllipse(to.x, ground, wide * 2, wide * 0.72);
    if (isCalm()) return;
    for (let i = 0; i < RISING; i++) {
      const up = (t * 1.2 + i / RISING) % 1;
      const x = to.x + Math.sin(i * 2.4 + up * 4) * 26;
      const y = ground - up * 78;
      const size = (1 - up * 0.5) * seen;
      if (i % 2 === 0) g.fillStyle(0x8be6ff, seen).fillCircle(x, y, 4.5 * size);
      else g.fillStyle(LEAF, seen).fillEllipse(x, y, 13 * size, 6 * size);
    }
  }
}
