import type { GameObjects, Scene } from 'phaser';
import { type DeepReadonly, ELEMENTS, type PlayerView, type Rules } from '../sim';
import { isCalm } from './effects/calm';
import { type FileSheet, fileSheet, standOnFeet } from './fileArt';
import { bake } from './bake';
import { sheetOf } from './GathererView';
import { addIcon } from './landArt';
import { PLACES, type Point } from './map';
import { offering } from './offering';
import { COLORS } from './style';

/** In front of the great lodge, from the left. */
const FIRST: Point = { x: PLACES.lodge.x - 54, y: 711 };
const APART = 36;
const SIZE = { top: 35, bottom: 27, height: 45 };
const ROOM = 5;
const WOVEN = { dark: 0x4a2f1c, light: 0x9a6a3c, inside: 0x1d1512 };
/** Who comes if you call them, in the door of the great lodge. */
const DOOR: Point = { x: PLACES.lodge.x, y: PLACES.lodge.y + 42 };
const DEPTH = 0.0076;
const IDLE_SECONDS = 2;

/** One basket for each element. Together they are the offering for the next gatherer. A stand-in. */
export class Baskets {
  readonly #scene: Scene;
  readonly #lines: GameObjects.Graphics;
  readonly #icons: GameObjects.Image[];
  /** From an art set, which then replaces the drawing. */
  readonly #pictures: ({ sheet: FileSheet; image: GameObjects.Image } | null)[];
  readonly #glow: GameObjects.Ellipse;
  readonly #guest: GameObjects.Image;
  #shown = '';

  constructor(scene: Scene) {
    this.#scene = scene;
    this.#glow = scene.add
      .ellipse(FIRST.x + APART * 1.5, FIRST.y - 18, APART * 4 + 26, 74, COLORS.highlight)
      .setDepth(DEPTH - 0.0001);
    this.#lines = scene.add.graphics({ lineJoin: 'round' }).setDepth(DEPTH);
    this.#icons = ELEMENTS.map((element, i) => {
      const icon = addIcon(scene, element).setPosition(FIRST.x + i * APART, FIRST.y - 21);
      return icon.setScale(icon.scale * 0.72).setDepth(DEPTH + 0.0001);
    });
    this.#pictures = ELEMENTS.map((element, i) => {
      const sheet = fileSheet([`${element}-basket`]);
      if (sheet === null) return null;
      if (!scene.textures.exists(sheet.key)) {
        bake(scene, sheet.key, sheet.frame, sheet.scale, sheet.movements());
      }
      const image = scene.add.image(FIRST.x + i * APART, FIRST.y, sheet.key).setDepth(DEPTH);
      standOnFeet(image.setScale(sheet.size), sheet.frame);
      return { sheet, image };
    });
    const { key, frame, size } = sheetOf('fire');
    this.#guest = scene.add.image(DOOR.x, DOOR.y, key).setScale(size).setDepth(0.0064);
    standOnFeet(this.#guest, frame);
  }

  update(view: PlayerView, rules: DeepReadonly<Rules>): void {
    const state = offering(view, rules);
    const full = state?.full === true;
    const { now } = this.#scene.time;
    this.#lines.setVisible(state !== null);
    this.#icons.forEach((icon, i) => {
      icon.setVisible(state !== null && this.#pictures[i] === null);
      this.#pictures[i]?.image.setVisible(state !== null);
    });
    this.#glow.setVisible(full).setAlpha(isCalm() ? 0.45 : 0.4 + 0.2 * Math.sin(now / 260));
    this.#guest.setVisible(full);
    if (full) {
      const { key, frame, pictureOf } = sheetOf('fire');
      const phase = isCalm() ? 0 : (now / 1000 / IDLE_SECONDS) % 1;
      this.#guest.setTexture(key, pictureOf('idle', phase));
      standOnFeet(this.#guest, frame);
    }
    if (state === null) return;
    const levels = state.baskets.map(({ share }) => Math.floor(share * (SIZE.height - ROOM)));
    const shown = `${levels.join(' ')} ${full}`;
    if (shown === this.#shown) return;
    this.#shown = shown;
    this.#lines.clear();
    state.baskets.forEach(({ element, share }, i) => {
      const picture = this.#pictures[i] ?? null;
      if (picture !== null) {
        const { image, sheet } = picture;
        image.setFrame(sheet.pictureOf('idle', share), false, false);
        return;
      }
      this.#icons[i]?.setAlpha(share === 1 ? 1 : 0.75);
      this.#draw({ x: FIRST.x + i * APART, y: FIRST.y }, levels[i] ?? 0, COLORS[element], share);
    });
  }

  #draw({ x, y }: Point, level: number, color: number, share: number): void {
    const g = this.#lines;
    /** Half as wide as the basket is at this height above the ground. */
    const half = (up: number) =>
      (SIZE.bottom + ((SIZE.top - SIZE.bottom) * up) / SIZE.height) / 2 - 1;
    const fill = (from: number, to: number, paint: number) => {
      g.fillStyle(paint)
        .beginPath()
        .moveTo(x - half(from), y - from)
        .lineTo(x - half(to), y - to)
        .lineTo(x + half(to), y - to)
        .lineTo(x + half(from), y - from)
        .closePath()
        .fillPath();
    };
    g.fillStyle(COLORS.shade, 0.35).fillEllipse(x, y, SIZE.top + 4, 9);
    fill(0, SIZE.height, WOVEN.inside);
    if (level > 0) fill(2, 2 + level, color);
    const rim = share === 1 ? COLORS.highlight : WOVEN.light;
    g.lineStyle(4, WOVEN.dark)
      .lineBetween(x - half(0), y, x - half(SIZE.height), y - SIZE.height)
      .lineBetween(x + half(0), y, x + half(SIZE.height), y - SIZE.height)
      .lineBetween(x - half(0), y, x + half(0), y);
    g.lineStyle(4, rim).lineBetween(
      x - half(SIZE.height) - 2,
      y - SIZE.height,
      x + half(SIZE.height) + 2,
      y - SIZE.height,
    );
  }
}
