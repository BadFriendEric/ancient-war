import type { Scene } from 'phaser';
import { canApply, type Command, DEFAULT_RULES, type PlayerView } from '../sim';
import { Button } from './Button';
import { ABILITY_INFO, abilityEffect } from './abilityInfo';
import { formatSeconds } from './format';
import { COLORS } from './style';

const BUTTON = { x: 840, y: 540, width: 200, height: 165, gap: 10 };

/** One button for each ability your champion has or will get. */
export class AbilityPanel {
  readonly #buttons: { milestone: number; button: Button }[];
  #view: PlayerView | null = null;

  constructor(scene: Scene, send: (command: Command) => void) {
    this.#buttons = DEFAULT_RULES.abilities.milestones.map((milestone, index) => {
      const x = BUTTON.x + index * (BUTTON.width + BUTTON.gap);
      const button = new Button(scene, { ...BUTTON, x }, () => {
        const ability = this.#view?.own.champion.abilities[index]?.type;
        if (ability !== undefined) send({ type: 'useAbility', ability });
      });
      return { milestone, button };
    });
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
      const usable =
        playing && canApply(view, { type: 'useAbility', ability: type }, DEFAULT_RULES);
      const status =
        ticksUntilReady > 0
          ? `Ready in ${formatSeconds(ticksUntilReady)}`
          : usable
            ? 'Tap to use'
            : ABILITY_INFO[type].unusable;
      button.update(
        `${ABILITY_INFO[type].name}\n${abilityEffect(type, view.own)}\n${status}`,
        usable,
        usable ? COLORS.ready : COLORS.button,
      );
    });
  }
}
