import type { Scene } from 'phaser';
import type { ElementType, PlayerId } from '../../sim';
import type { Point } from '../map';
import { isCalm } from './calm';
import { GiftPictures } from './giftArt';

/** A building with a second element, and where its foot is. */
export interface Infused {
  foot: Point;
  player: PlayerId;
  element: ElementType;
  size: number;
}
/** From the foot of a building to its pole. */
const AWAY = { x: 50, y: 4, size: 0.92 };

/** A pole with a flag beside every infused building, yours and the enemy's. */
export class Totems {
  readonly #pictures: GiftPictures;
  #time = 0;

  constructor(scene: Scene) {
    this.#pictures = new GiftPictures(scene);
  }

  /** Call on every frame. `elapsed` is play time since the last one, in milliseconds. */
  update(infused: readonly Infused[], depth: number, elapsed: number): void {
    this.#time += (elapsed / 1_000) * (isCalm() ? 0.35 : 1);
    this.#pictures.begin();
    infused.forEach(({ foot, player, element, size }, i) => {
      const side = player === 0 ? 1 : -1;
      const at = { x: foot.x + side * AWAY.x * size, y: foot.y + AWAY.y * size };
      const wide = AWAY.size * size;
      this.#pictures
        .add(`totem-${element}`, at, depth, { wide, turn: this.#time + i * 0.3 })
        .setFlipX(player === 1);
    });
    this.#pictures.end();
  }
}
