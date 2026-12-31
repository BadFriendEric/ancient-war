import type { Scene } from 'phaser';
import { canApply, type Command, DEFAULT_RULES, type PlayerView } from '../sim';
import { ABILITY_INFO } from './abilityInfo';
import { Button } from './Button';
import { formatSeconds } from './format';
import { ABILITY_BUTTONS } from './map';
import { COLORS } from './style';

/** One button for each ability your champion has or will get. */
export class AbilityPanel {
  readonly #buttons: { milestone: number; button: Button }[];
  #view: PlayerView | null = null;

  constructor(scene: Scene, send: (command: Command) => void) {
    this.#buttons = ABILITY_BUTTONS.map((bounds, index) => ({
      milestone: DEFAULT_RULES.abilities.milestones[index] ?? 0,
      button: new Button(scene, bounds, () => {
        const ability = this.#view?.own.champion.abilities[index]?.type;
        if (ability !== undefined) send({ type: 'useAbility', ability });
      }),
    }));
  }

  update(view: PlayerView, playing: boolean): void {
    this.#view = view;
    this.#buttons.forEach(({ milestone, button }, index) => {
      const ability = view.own.champion.abilities[index];
      if (ability === undefined) {
        button.update(`Ability\nin ${formatSeconds(milestone - view.clock)}`, false);
        return;
      }
      const { type, ticksUntilReady } = ability;
      const { name, unusable } = ABILITY_INFO[type];
      const usable =
        playing && canApply(view, { type: 'useAbility', ability: type }, DEFAULT_RULES);
      const waiting = ticksUntilReady > 0 ? formatSeconds(ticksUntilReady) : unusable;
      button.update(
        `${name}\n${usable ? 'Tap to use' : waiting}`,
        usable,
        usable ? COLORS.ready : COLORS.button,
      );
    });
  }
}
