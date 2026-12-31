import type { GameObjects, Scene } from 'phaser';
import {
  type Ability,
  canApply,
  type Command,
  type DeepReadonly,
  type PlayerView,
  type Rules,
} from '../sim';
import { Button } from './Button';
import { formatClock, formatSeconds } from './format';
import { ABILITY_BUTTONS } from './map';
import { POWER_INFO } from './powerInfo';
import { COLORS, outlinedTextStyle } from './style';

/** Shown when an ability is ready but would do nothing. */
const UNUSABLE: Record<Ability, string> = {
  heavyStrike: 'No enemy',
  rally: 'No wounded',
  stampede: 'No enemy',
};

/** One button for each ability your champion has, and the time until the next Ascension. */
export class AbilityPanel {
  readonly #buttons: Button[];
  readonly #next: GameObjects.Text;
  #view: PlayerView | null = null;

  constructor(scene: Scene, send: (command: Command) => void) {
    this.#next = scene.add
      .text(1270, ABILITY_BUTTONS[0].y - 22, '', outlinedTextStyle(24))
      .setOrigin(1, 0.5);
    this.#buttons = ABILITY_BUTTONS.map(
      (bounds, index) =>
        new Button(scene, bounds, () => {
          const ability = this.#view?.own.champion.abilities[index]?.type;
          if (ability !== undefined) send({ type: 'useAbility', ability });
        }),
    );
  }

  update(view: PlayerView, rules: DeepReadonly<Rules>, playing: boolean): void {
    this.#view = view;
    const next = rules.ascensions.times.find((time) => time > view.clock);
    this.#next.setText(
      next === undefined ? '' : `Next Ascension in ${formatClock(next - view.clock)}`,
    );
    this.#buttons.forEach((button, index) => {
      const ability = view.own.champion.abilities[index];
      button.setVisible(ability !== undefined);
      if (ability === undefined) return;
      const { type, ticksUntilReady } = ability;
      const usable = playing && canApply(view, { type: 'useAbility', ability: type }, rules);
      const waiting = ticksUntilReady > 0 ? formatSeconds(ticksUntilReady) : UNUSABLE[type];
      button.update(
        `${POWER_INFO[type].name}\n${usable ? 'Tap to use' : waiting}`,
        usable,
        usable ? COLORS.ready : COLORS.button,
      );
    });
  }
}
