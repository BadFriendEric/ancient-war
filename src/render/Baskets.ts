import type { GameObjects, Scene } from 'phaser';
import { type DeepReadonly, ELEMENTS, type PlayerView, type Rules } from '../sim';
import { isCalm } from './effects/calm';
import { type FileSheet, standOnFeet } from './fileArt';
import { BASKETS, GUEST } from './gathererTaps';
import { CLOAK_SECONDS, DOOR, sheetOf } from './GathererView';
import { offering } from './offering';
import { addGroundLight } from './groundLight';
import { bake, isWhole } from './sheets';
import { COLORS, outlinedTextStyle } from './style';
import { villageSheet } from './villageSheet';

const DEPTH = 0.0076;
const IDLE_SECONDS = 2;
/** A basket jumps a little when it is full. */
const HOP = { seconds: 0.45, height: 7 };
/** How long the next gatherer walks from the tree to the baskets, and how long they wave once. */
const COMES_MS = 800;
const WAVE_SECONDS = 1.4;
/** The sign above their head. The same as on an empty plot: there is room for something new. */
const SIGN = { up: 78, radius: 17, depth: 0.011 };

interface Basket {
  sheet: FileSheet;
  image: GameObjects.Image;
  /** When it was filled, in milliseconds. Null while it isn't full. */
  since: number | null;
}

/**
 * One basket for each element. Together they are the offering for the next gatherer, who comes and
 * waves beside them as soon as it is enough, and leaves again if you spend it.
 */
export class Baskets {
  readonly #scene: Scene;
  readonly #baskets: readonly Basket[];
  readonly #glow: GameObjects.Ellipse | GameObjects.Image;
  readonly #guest: GameObjects.Image;
  readonly #ground: GameObjects.Ellipse | GameObjects.Image;
  readonly #sign: GameObjects.Container;
  /** How far the next gatherer has come, from 0 at the tree to 1 beside the baskets. */
  #come = 0;
  /** How many live here. Whoever was called is at work at once, so nobody walks back. */
  #village = 0;

  constructor(scene: Scene) {
    this.#scene = scene;
    const { x, y, apart } = BASKETS;
    const middle = x + apart * 1.5;
    this.#glow = addGroundLight(scene, middle, y - 18, apart * 4 + 26, 74).setDepth(DEPTH - 0.0001);
    this.#baskets = ELEMENTS.map((element, i) => {
      const sheet = villageSheet(`${element}-basket`);
      const { key, frame, size, pictureOf } = sheet;
      bake(scene, sheet);
      const image = scene.add.image(x + i * apart, y, key, pictureOf('idle', 0));
      standOnFeet(image.setScale(size).setDepth(DEPTH), frame);
      return { sheet, image, since: null };
    });
    this.#ground = addGroundLight(scene, GUEST.x, GUEST.y, 64, 26).setDepth(
      GUEST.y / 100_000 - 0.000_002,
    );
    const { key, frame, size } = sheetOf('fire');
    this.#guest = scene.add.image(DOOR.x, DOOR.y, key).setScale(size);
    standOnFeet(this.#guest, frame);
    const plate = scene.add
      .circle(0, 0, SIGN.radius, COLORS.ready)
      .setStrokeStyle(3, COLORS.highlight);
    const plus = scene.add.text(0, -1, '+', outlinedTextStyle(30)).setOrigin(0.5);
    this.#sign = scene.add
      .container(GUEST.x, GUEST.y - SIGN.up, [plate, plus])
      .setDepth(SIGN.depth);
  }

  update(view: PlayerView, rules: DeepReadonly<Rules>): void {
    const state = offering(view, rules);
    const full = state?.full === true;
    const { now } = this.#scene.time;
    const calm = isCalm();
    const phase = calm ? 0 : (now / 1000 / IDLE_SECONDS) % 1;
    const { length } = view.own.gatherers;
    if (length !== this.#village) this.#come = 0;
    this.#village = length;
    this.#glow.setVisible(full).setAlpha(calm ? 0.45 : 0.4 + 0.2 * Math.sin(now / 260));
    this.#showGuest(full, now, calm);
    this.#baskets.forEach((basket, i) => {
      const { image, sheet } = basket;
      const share = state?.baskets[i]?.share ?? null;
      // Until all pictures are there, it would say that you have nothing.
      image.setVisible(share !== null && isWhole(sheet.key));
      if (share === null) return;
      if (share < 1) {
        basket.since = null;
        image.setFrame(sheet.pictureOf('idle', share), false, false).setY(BASKETS.y);
        return;
      }
      basket.since ??= now;
      const hop = calm ? 1 : Math.min(1, (now - basket.since) / 1000 / HOP.seconds);
      image
        .setFrame(sheet.pictureOf('full', phase), false, false)
        .setY(BASKETS.y - Math.sin(hop * Math.PI) * HOP.height);
    });
  }

  /** Comes, waves and leaves. In the calm version, they are just there and wave slowly. */
  #showGuest(full: boolean, now: number, calm: boolean): void {
    const step = calm ? 1 : this.#scene.game.loop.delta / COMES_MS;
    this.#come = Math.min(1, Math.max(0, this.#come + (full ? step : -step)));
    const come = this.#come;
    const isHere = full && come === 1;
    this.#guest.setVisible(come > 0);
    this.#sign.setVisible(isHere);
    this.#ground.setVisible(isHere);
    if (come === 0) return;
    // In every colour, because they could still go anywhere.
    const cloak = Math.floor(now / 1000 / CLOAK_SECONDS) % ELEMENTS.length;
    const { key, frame, stride, pictureOf } = sheetOf(ELEMENTS[cloak] ?? 'fire');
    const walked = Math.hypot(GUEST.x - DOOR.x, GUEST.y - DOOR.y) * (full ? come : 1 - come);
    const waves = (now / 1000 / (WAVE_SECONDS * (calm ? 2 : 1))) % 1;
    const at = {
      x: DOOR.x + (GUEST.x - DOOR.x) * come,
      y: DOOR.y + (GUEST.y - DOOR.y) * come,
    };
    const bounce = isHere && !calm ? Math.abs(Math.sin(waves * Math.PI * 2)) * 5 : 0;
    this.#guest
      .setTexture(key, isHere ? pictureOf('wave', waves) : pictureOf('walk', (walked / stride) % 1))
      .setPosition(at.x, at.y - bounce)
      .setFlipX(!full)
      .setDepth(at.y / 100_000);
    standOnFeet(this.#guest, frame);
    const beat = calm ? 0.5 : 0.5 + 0.5 * Math.sin(now / 260);
    this.#ground.setAlpha(0.35 + 0.4 * beat);
    this.#sign.setY(GUEST.y - SIGN.up - beat * 5);
  }
}
