import type { GameObjects, Scene } from 'phaser';
import { type DeepReadonly, ELEMENTS, type PlayerView, type Rules } from '../sim';
import { bake } from './bake';
import { isCalm } from './effects/calm';
import { type FileSheet, standOnFeet } from './fileArt';
import { sheetOf } from './GathererView';
import { type Point, TREE } from './map';
import { offering } from './offering';
import { COLORS } from './style';
import { villageSheet } from './villageSheet';

/** In front of the Spirit Tree, from the left. */
const FIRST: Point = { x: TREE.x - 54, y: 711 };
const APART = 36;
/** Who comes if you call them, in front of its jaws. */
const DOOR: Point = { x: TREE.x, y: TREE.y + 40 };
const DEPTH = 0.0076;
const IDLE_SECONDS = 2;
/** A basket jumps a little when it is full. */
const HOP = { seconds: 0.45, height: 7 };

interface Basket {
  sheet: FileSheet;
  image: GameObjects.Image;
  /** When it was filled, in milliseconds. Null while it isn't full. */
  since: number | null;
}

/** One basket for each element. Together they are the offering for the next gatherer. */
export class Baskets {
  readonly #scene: Scene;
  readonly #baskets: readonly Basket[];
  readonly #glow: GameObjects.Ellipse;
  readonly #guest: GameObjects.Image;

  constructor(scene: Scene) {
    this.#scene = scene;
    this.#glow = scene.add
      .ellipse(FIRST.x + APART * 1.5, FIRST.y - 18, APART * 4 + 26, 74, COLORS.highlight)
      .setDepth(DEPTH - 0.0001);
    this.#baskets = ELEMENTS.map((element, i) => {
      const sheet = villageSheet(`${element}-basket`);
      const { key, frame, scale, size, movements, pictureOf } = sheet;
      // All at once: until then, they would say that you have nothing.
      if (!scene.textures.exists(key)) bake(scene, key, frame, scale, movements());
      const image = scene.add.image(FIRST.x + i * APART, FIRST.y, key, pictureOf('idle', 0));
      standOnFeet(image.setScale(size).setDepth(DEPTH), frame);
      return { sheet, image, since: null };
    });
    const { key, frame, size } = sheetOf('fire');
    this.#guest = scene.add.image(DOOR.x, DOOR.y, key).setScale(size).setDepth(0.0064);
    standOnFeet(this.#guest, frame);
  }

  update(view: PlayerView, rules: DeepReadonly<Rules>): void {
    const state = offering(view, rules);
    const full = state?.full === true;
    const { now } = this.#scene.time;
    const calm = isCalm();
    const phase = calm ? 0 : (now / 1000 / IDLE_SECONDS) % 1;
    this.#glow.setVisible(full).setAlpha(calm ? 0.45 : 0.4 + 0.2 * Math.sin(now / 260));
    this.#guest.setVisible(full);
    if (full) {
      const { key, frame, pictureOf } = sheetOf('fire');
      this.#guest.setTexture(key, pictureOf('idle', phase));
      standOnFeet(this.#guest, frame);
    }
    this.#baskets.forEach((basket, i) => {
      const { image, sheet } = basket;
      const share = state?.baskets[i]?.share ?? null;
      image.setVisible(share !== null);
      if (share === null) return;
      if (share < 1) {
        basket.since = null;
        image.setFrame(sheet.pictureOf('idle', share), false, false).setY(FIRST.y);
        return;
      }
      basket.since ??= now;
      const hop = calm ? 1 : Math.min(1, (now - basket.since) / 1000 / HOP.seconds);
      image
        .setFrame(sheet.pictureOf('full', phase), false, false)
        .setY(FIRST.y - Math.sin(hop * Math.PI) * HOP.height);
    });
  }
}
