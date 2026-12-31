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
import { PALETTES } from './drawings/drawFigure';
import { colorOf } from './effects/clash/Brush';
import { formatClock, formatSeconds } from './format';
import { ORDER_BUTTONS } from './map';
import { POWER_NAMES } from './powerInfo';
import { COLORS, outlinedTextStyle } from './style';

/** A button for each Command you have, and the time until the next Ascension. */
export class OrderPanel {
  readonly #buttons: Button[];
  readonly #next: GameObjects.Text;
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
  }

  update(view: PlayerView, rules: DeepReadonly<Rules>, playing: boolean): void {
    this.#view = view;
    const { placing, orders } = view.own;
    const next = rules.ascensions.times.find((time) => time > view.clock);
    this.#next.setText(
      next === undefined ? '' : `Next Ascension in ${formatClock(next - view.clock)}`,
    );
    this.#buttons.forEach((button, index) => {
      const order = orders[index];
      button.setVisible(order !== undefined);
      if (order === undefined) return;
      const { element, ticksUntilReady } = order;
      const border = colorOf(PALETTES[element].glow[1]);
      const name = POWER_NAMES[ORDERS[element]].replace(' ', '\n');
      if (placing?.element === element) {
        button.update(`${name}\n${placing.spotsLeft} left`, true, COLORS.placing, border);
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
      button.update(`${name}\n${status}`, usable, usable ? COLORS.ready : COLORS.button, border);
    });
  }
}

/** Shown when a Command is ready but would do nothing. */
function whyNot(element: ElementType): string {
  return isHealing(element) ? 'No units' : 'No enemy';
}
