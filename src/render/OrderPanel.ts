import type { GameObjects, Scene } from 'phaser';
import {
  canApply,
  type Command,
  type DeepReadonly,
  type ElementType,
  isHealing,
  ORDERS,
  type PlayerView,
  type Rules,
} from '../sim';
import { Button } from './Button';
import { formatClock, formatSeconds } from './format';
import { ORDER_BUTTONS } from './map';
import { POWER_NAMES } from './powerInfo';
import { COLORS, outlinedTextStyle } from './style';

const BAR_HEIGHT = 10;

/** A button for each Command you have, and the time until the next Ascension. */
export class OrderPanel {
  readonly #buttons: Button[];
  readonly #next: GameObjects.Text;
  /** The time left to place spots, above the button of that Command. */
  readonly #time: GameObjects.Rectangle;
  #view: PlayerView | null = null;

  constructor(scene: Scene, give: (command: Command) => void) {
    this.#next = scene.add
      .text(1270, ORDER_BUTTONS[0].y - 26, '', outlinedTextStyle(24))
      .setOrigin(1, 0.5);
    this.#buttons = ORDER_BUTTONS.map(
      (bounds, index) =>
        new Button(scene, bounds, () => {
          const element = this.#view?.own.orders[index]?.element;
          if (element !== undefined) give({ type: 'giveOrder', element });
        }),
    );
    this.#time = scene.add
      .rectangle(0, 0, ORDER_BUTTONS[0].width, BAR_HEIGHT, COLORS.highlight)
      .setOrigin(0, 1)
      .setVisible(false);
  }

  update(view: PlayerView, rules: DeepReadonly<Rules>, playing: boolean): void {
    this.#view = view;
    const { placing, orders } = view.own;
    const next = rules.ascensions.times.find((time) => time > view.clock);
    this.#next.setText(
      placing !== null
        ? `Tap the road: ${placing.spotsLeft} left`
        : next === undefined
          ? ''
          : `Next Ascension in ${formatClock(next - view.clock)}`,
    );
    this.#time.setVisible(placing !== null);
    this.#buttons.forEach((button, index) => {
      const order = orders[index];
      button.setVisible(order !== undefined);
      if (order === undefined) return;
      const { element, ticksUntilReady } = order;
      const name = POWER_NAMES[ORDERS[element]].replace(' ', '\n');
      if (placing?.element === element) {
        const { x, y } = ORDER_BUTTONS[index] ?? ORDER_BUTTONS[0];
        this.#time
          .setPosition(x, y)
          .setScale(placing.ticksLeft / Math.max(1, rules.orders.placeTicks), 1);
        button.update(`${name}\n${placing.spotsLeft} left`, true, COLORS.selected);
        return;
      }
      const usable = playing && canApply(view, { type: 'giveOrder', element }, rules);
      const status = usable
        ? 'Tap to use'
        : ticksUntilReady > 0
          ? formatSeconds(ticksUntilReady)
          : placing !== null
            ? 'Wait'
            : whyNot(element);
      button.update(`${name}\n${status}`, usable, usable ? COLORS.ready : COLORS.button);
    });
  }
}

/** Shown when a Command is ready but would do nothing. */
function whyNot(element: ElementType): string {
  return isHealing(element) ? 'No units' : 'No enemy';
}
