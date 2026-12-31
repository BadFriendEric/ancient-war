import { type GameObjects, Input, Scene } from 'phaser';
import { CHAMPION_PLANS, createOpponent, type Opponent } from '../ai/opponents';
import {
  type Command,
  DEFAULT_RULES,
  type PlayerView,
  type Resource,
  SimRunner,
  TICK_RATE,
  viewFor,
} from '../sim';
import { AbilityChoice } from './AbilityChoice';
import { AbilityPanel } from './AbilityPanel';
import { BasePanel } from './BasePanel';
import { ChampionPanel } from './ChampionPanel';
import { formatClock, RESOURCE_NAMES, RESOURCES } from './format';
import { LaneView } from './LaneView';
import { COLORS, PLAYER_COLORS, textStyle } from './style';

const YOU = 0;
const OPPONENT = 1;
/** Stops a tap meant for a button from skipping the result. */
const RESULT_DELAY_MS = 1000;

interface HealthBar {
  bar: GameObjects.Rectangle;
  text: GameObjects.Text;
}

/** One match against the scripted opponent. You are player 0, on the left. */
export class MatchScene extends Scene {
  private runner!: SimRunner;
  private opponent!: Opponent;
  private phase!: 'ready' | 'playing' | 'over';
  private skipIntro = false;

  private lane!: LaneView;
  private base!: BasePanel;
  private champion!: ChampionPanel;
  private abilities!: AbilityPanel;
  private choice!: AbilityChoice;
  private resources!: Record<Resource, GameObjects.Text>;
  private clock!: GameObjects.Text;
  private health!: readonly [HealthBar, HealthBar];

  constructor() {
    super('Match');
  }

  init(data: { skipIntro?: boolean }): void {
    // Only picks which match to play. The match itself uses the simulation's seeded RNG.
    const seed = Math.floor(Math.random() * 0x1_0000_0000);
    const plans = CHAMPION_PLANS.filter((plan) => plan !== 'none');
    const championPlan = plans[seed % plans.length];
    this.runner = new SimRunner(seed);
    this.opponent = createOpponent('adapter', seed, DEFAULT_RULES, {
      champion: championPlan,
    });
    this.phase = 'ready';
    this.skipIntro = data.skipIntro ?? false;
  }

  create(): void {
    this.health = [
      this.createHealthBar(30, 330, 0, 'Your base'),
      this.createHealthBar(1250, 220, 1, 'Enemy base'),
    ];
    this.resources = {
      food: this.add.text(420, 24, '', textStyle(32)),
      iron: this.add.text(630, 24, '', textStyle(32)),
    };
    this.clock = this.add.text(900, 50, '', textStyle(44)).setOrigin(0.5);
    this.lane = new LaneView(this);
    const send = (command: Command) => {
      this.send(command);
    };
    this.base = new BasePanel(this, send);
    this.champion = new ChampionPanel(this, send);
    this.abilities = new AbilityPanel(this, send);
    this.choice = new AbilityChoice(this, send);

    if (this.skipIntro) this.start();
    else this.showIntro();
  }

  override update(_time: number, delta: number): void {
    if (this.phase === 'playing') {
      this.runner.advance(delta, () => {
        this.lane.recordTick(this.view());
        this.askOpponent();
      });
    }
    const view = this.view();
    if (view.result !== null && this.phase === 'playing') this.finish(view.result);

    this.lane.draw(view, view.result === null ? this.runner.alpha : 1);
    this.base.update(view, this.phase === 'playing');
    this.champion.update(view, this.phase === 'playing');
    this.abilities.update(view, this.phase === 'playing');
    this.choice.update(view);
    this.drawStatus(view);
  }

  private view(): PlayerView {
    return viewFor(this.runner.state, YOU);
  }

  private send(command: Command): void {
    if (this.phase === 'playing') this.runner.send(YOU, command);
  }

  private askOpponent(): void {
    const command = this.opponent(viewFor(this.runner.state, OPPONENT));
    if (command !== null) this.runner.send(OPPONENT, command);
  }

  private start(): void {
    this.phase = 'playing';
    this.askOpponent();
  }

  private createHealthBar(x: number, width: number, player: 0 | 1, name: string): HealthBar {
    const inner = player === 0 ? x + width : x - width;
    this.add.text(x, 16, name, textStyle()).setOrigin(player, 0);
    this.add.rectangle(x, 70, width, 24, COLORS.track).setOrigin(player, 0.5);
    return {
      bar: this.add.rectangle(x, 70, width, 24, PLAYER_COLORS[player]).setOrigin(player, 0.5),
      text: this.add.text(inner, 16, '', textStyle()).setOrigin(1 - player, 0),
    };
  }

  private drawStatus({ clock, own, enemy }: PlayerView): void {
    for (const [player, { baseHealth }] of [own, enemy].entries()) {
      this.health[player]?.bar.setScale(baseHealth / DEFAULT_RULES.baseHealth, 1);
      this.health[player]?.text.setText(String(baseHealth));
    }
    const perSecond = TICK_RATE / DEFAULT_RULES.harvestInterval;
    for (const resource of RESOURCES) {
      this.resources[resource].setText(
        `${RESOURCE_NAMES[resource]} ${own.resources[resource]}\n+${own.harvesters[resource] * perSecond}/s`,
      );
    }
    this.clock.setText(formatClock(DEFAULT_RULES.matchTicks - clock));
  }

  private showIntro(): void {
    const card = this.createCard('Ancient War', [
      'Destroy the enemy base, or have the healthier base when time runs out.',
      '',
      'Harvesters bring in Food and Iron. Buildings send out units on their own.',
      'Units march and fight by themselves. Watch what the enemy sends, and counter it:',
      '',
      'Ranged beats melee. Melee beats anti-armor.',
      'Anti-armor beats armored. Armored beats ranged.',
      '',
      'Your champion joins after 20 seconds. Upgrade it to fight harder, or to lead your army.',
      'The battle stops twice to let you choose an ability: after 20 seconds and 2 minutes.',
      '',
      'Tap to start',
    ]);
    this.input.once(Input.Events.POINTER_DOWN, () => {
      card.destroy();
      this.start();
    });
  }

  private finish({ winner, reason }: NonNullable<PlayerView['result']>): void {
    this.phase = 'over';
    const title = winner === null ? 'Draw' : winner === YOU ? 'You win' : 'You lose';
    const detail =
      reason === 'base'
        ? winner === YOU
          ? 'You destroyed the enemy base.'
          : 'Your base was destroyed.'
        : winner === null
          ? 'Time ran out with both bases equally healthy.'
          : `Time ran out, and ${winner === YOU ? 'your' : 'the enemy'} base was healthier.`;
    this.createCard(title, [detail, '', 'Tap to play again']);
    this.time.delayedCall(RESULT_DELAY_MS, () => {
      this.input.once(Input.Events.POINTER_DOWN, () => {
        this.scene.restart({ skipIntro: true });
      });
    });
  }

  private createCard(title: string, lines: string[]): GameObjects.Container {
    const height = 165 + lines.length * 29;
    const top = 370 - height / 2;
    return this.add
      .container(0, 0, [
        this.add.rectangle(640, 360, 1280, 720, COLORS.shade, 0.6),
        this.add.rectangle(640, 370, 1060, height, COLORS.shade, 0.96),
        this.add.text(640, top + 65, title, textStyle(60)).setOrigin(0.5),
        this.add
          .text(640, top + 120, lines.join('\n'), { ...textStyle(26), align: 'center' })
          .setOrigin(0.5, 0),
      ])
      .setDepth(1);
  }
}
