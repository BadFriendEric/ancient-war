import type { Scene } from 'phaser';
import { canApply, type Command, type DeepReadonly, type PlayerView, type Rules } from '../sim';
import { ABILITY_INFO } from './abilityInfo';
import { Button } from './Button';
import { formatSeconds } from './format';
import { ABILITY_BUTTONS } from './map';
import { COLORS } from './style';

/** One button for each ability your champion has or will get. */
export class AbilityPanel {
  readonly #buttons: Button[];
  #view: PlayerView | null = null;

  constructor(scene: Scene, send: (command: Command) => void) {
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
    this.#buttons.forEach((button, index) => {
      const ability = view.own.champion.abilities[index];
      if (ability === undefined) {
        const milestone = rules.abilities.milestones[index] ?? 0;
        button.update(`Ability\nin ${formatSeconds(milestone - view.clock)}`, false);
        return;
      }
      const { type, ticksUntilReady } = ability;
      const { name, unusable } = ABILITY_INFO[type];
      const usable = playing && canApply(view, { type: 'useAbility', ability: type }, rules);
      const waiting = ticksUntilReady > 0 ? formatSeconds(ticksUntilReady) : unusable;
      button.update(
        `${name}\n${usable ? 'Tap to use' : waiting}`,
        usable,
        usable ? COLORS.ready : COLORS.button,
      );
    });
  }
}
