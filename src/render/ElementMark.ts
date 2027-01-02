import type { GameObjects, Scene } from 'phaser';
import type { ElementType } from '../sim';
import { addIcon, setIcon } from './landArt';
import type { Point } from './map';
import { COLORS, outlinedTextStyle } from './style';

const MAIN = { size: 14, scale: 0.85 };
const SECOND = { size: 9, scale: 0.55 };
/** From the middle of the main symbol. */
const SECOND_AT: Point = { x: 14, y: 9 };
const NUMBER_AT = 36;

/**
 * The type of a unit or lodge: the symbol of its element, with a smaller one for its infusion.
 * Units that wear the gift of their infusion don't need that one.
 */
export class ElementMark {
  readonly #main: Badge;
  readonly #second: Badge;
  readonly #number: GameObjects.Text;

  constructor(scene: Scene, depth: number) {
    this.#main = new Badge(scene, MAIN, depth);
    this.#second = new Badge(scene, SECOND, depth);
    this.#number = scene.add.text(0, 0, '', outlinedTextStyle(24)).setOrigin(0.5).setDepth(depth);
  }

  /** `owner` is the colour of whose it is, if that matters. */
  show(
    { x, y }: Point,
    element: ElementType,
    infusion: ElementType | null,
    number = '',
    owner: number | null = null,
  ): void {
    const left = number === '' ? x : x - NUMBER_AT / 2;
    this.#main.show({ x: left, y }, element, owner);
    if (infusion === null) this.#second.hide();
    else this.#second.show({ x: left + SECOND_AT.x, y: y + SECOND_AT.y }, infusion);
    this.#number
      .setPosition(left + NUMBER_AT, y)
      .setText(number)
      .setVisible(true);
  }

  hide(): void {
    this.#main.hide();
    this.#second.hide();
    this.#number.setVisible(false);
  }
}

/** On a dark plate, so that it can be read on any ground. */
class Badge {
  readonly #plate: GameObjects.Arc;
  readonly #icon: GameObjects.Image;

  constructor(scene: Scene, { size, scale }: typeof MAIN, depth: number) {
    this.#plate = scene.add
      .circle(0, 0, size, COLORS.shade)
      .setStrokeStyle(2, COLORS.neutral)
      .setDepth(depth);
    const icon = addIcon(scene, 'fire');
    this.#icon = icon.setScale(icon.scale * scale).setDepth(depth);
  }

  show({ x, y }: Point, element: ElementType, owner: number | null = null): void {
    this.#plate.setStrokeStyle(owner === null ? 2 : 4, owner ?? COLORS.neutral);
    setIcon(this.#icon, element);
    this.#icon.setPosition(x, y).setVisible(true);
    this.#plate.setPosition(x, y).setVisible(true);
  }

  hide(): void {
    this.#icon.setVisible(false);
    this.#plate.setVisible(false);
  }
}
