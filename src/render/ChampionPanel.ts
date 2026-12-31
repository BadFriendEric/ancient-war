import type { GameObjects, Scene } from 'phaser';
import {
  canApply,
  CHAMPION_PATHS,
  type ChampionPath,
  combatStats,
  type Command,
  DEFAULT_RULES,
  type PlayerView,
} from '../sim';
import { Button } from './Button';
import { formatResources, formatSeconds } from './format';
import { textStyle } from './style';

const X = 790;
const TOP = 310;
const BUTTON = { width: 225, height: 190, gap: 10 };

const PATH_NAMES: Record<ChampionPath, string> = { fighter: 'Fighter', commander: 'Commander' };

/** What one more level gives. */
const EFFECTS: Record<ChampionPath, string> = (() => {
  const { stats, ...champion } = DEFAULT_RULES.champion;
  return {
    fighter: [
      'Your champion:',
      `+${(stats.health * champion.fighterHealthPercent) / 100} health`,
      `+${(stats.attack * champion.fighterAttackPercent) / 100} attack`,
    ].join('\n'),
    commander: [
      'Units near it:',
      `+${champion.commanderDamagePercent}% attack`,
      `+${champion.commanderToughnessPercent}% toughness`,
    ].join('\n'),
  };
})();

/** Your champion's health, and its two upgrade paths. */
export class ChampionPanel {
  readonly #status: GameObjects.Text;
  readonly #buttons: { path: ChampionPath; button: Button }[];

  constructor(scene: Scene, send: (command: Command) => void) {
    this.#status = scene.add.text(X, TOP - 40, '', textStyle());
    this.#buttons = CHAMPION_PATHS.map((path, index) => {
      const x = X + index * (BUTTON.width + BUTTON.gap);
      const button = new Button(scene, { ...BUTTON, x, y: TOP }, () => {
        send({ type: 'upgradeChampion', path });
      });
      return { path, button };
    });
  }

  update(view: PlayerView, playing: boolean): void {
    const { own } = view;
    const { levels, ticksUntilReturn } = own.champion;
    if (ticksUntilReturn === null) {
      const health = own.units.find((unit) => unit.type === 'champion')?.health ?? 0;
      const { health: maximum } = combatStats('champion', levels, DEFAULT_RULES);
      this.#status.setText(`Champion: health ${health} of ${maximum}`);
    } else {
      this.#status.setText(`Champion: arrives in ${formatSeconds(ticksUntilReturn)}`);
    }

    const { upgradeCosts } = DEFAULT_RULES.champion;
    for (const { path, button } of this.#buttons) {
      const cost = upgradeCosts[levels[path]];
      const price = cost ? formatResources(cost) : 'Fully upgraded';
      button.update(
        `${PATH_NAMES[path]} ${levels[path]}/${upgradeCosts.length}\n${EFFECTS[path]}\n${price}`,
        playing && canApply(view, { type: 'upgradeChampion', path }, DEFAULT_RULES),
      );
    }
  }
}
