import { type GameObjects, Input, Scene } from 'phaser';
import { CHAMPION_PLANS, createOpponent, type Opponent } from '../ai/opponents';
import { type Command, DEFAULT_RULES, type PlayerView, SimRunner, viewFor } from '../sim';
import { AbilityChoice } from './AbilityChoice';
import { AbilityPanel } from './AbilityPanel';
import { LandView } from './LandView';
import type { PlaceId } from './map';
import { PlacePopup } from './PlacePopup';
import { RoadView } from './RoadView';
import { StatusBar } from './StatusBar';
import { COLORS, textStyle } from './style';
import { addTerrain } from './Terrain';

const YOU = 0;
const OPPONENT = 1;
/** Stops a tap meant for a button from skipping the result. */
const RESULT_DELAY_MS = 1000;

/** One match against the scripted opponent. You are player 0, on the left. */
export class MatchScene extends Scene {
  private runner!: SimRunner;
  private opponent!: Opponent;
  private phase!: 'ready' | 'playing' | 'over';
  private skipIntro = false;

  private land!: LandView;
  private road!: RoadView;
  private popup!: PlacePopup;
  private status!: StatusBar;
  private abilities!: AbilityPanel;
  private choice!: AbilityChoice;
  /** The place whose options are open. */
  private selected!: PlaceId | null;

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
    this.selected = null;
    this.skipIntro = data.skipIntro ?? false;
  }

  create(): void {
    const send = (command: Command) => {
      this.send(command);
    };
    const select = (id: PlaceId | null) => {
      this.selected = id === this.selected ? null : id;
    };
    addTerrain(this)
      .setDepth(-1)
      .setInteractive()
      .on(Input.Events.GAMEOBJECT_POINTER_DOWN, () => {
        select(null);
      });
    this.land = new LandView(this, select);
    this.road = new RoadView(this);
    this.abilities = new AbilityPanel(this, send);
    this.popup = new PlacePopup(this, send, () => {
      select(null);
    });
    this.status = new StatusBar(this);
    this.choice = new AbilityChoice(this, send);

    if (this.skipIntro) this.start();
    else this.showIntro();
  }

  override update(_time: number, delta: number): void {
    if (this.phase === 'playing') {
      this.runner.advance(delta, () => {
        this.road.recordTick(this.view());
        this.askOpponent();
      });
    }
    const view = this.view();
    if (view.result !== null && this.phase === 'playing') this.finish(view.result);

    if (this.phase !== 'playing' || view.choice !== null) this.selected = null;
    const units = this.road.draw(view, view.result === null ? this.runner.alpha : 1);
    this.land.update(view, this.selected);
    this.popup.update(view, this.selected, units);
    this.abilities.update(view, this.phase === 'playing');
    this.status.update(view);
    this.choice.update(view);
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

  private showIntro(): void {
    const card = this.createCard('Ancient War', [
      'Destroy the enemy castle, or have the healthier one when time runs out.',
      '',
      'Gatherers bring in Fire, Water, Earth and Air. Combine them to build beside the road.',
      'Tap a gathering site to add or move gatherers. Moving one takes 5 seconds.',
      '',
      'Units march and fight by themselves. Watch what the enemy sends, and counter it:',
      'Ranged beats melee. Melee beats anti-armor.',
      'Anti-armor beats armored. Armored beats ranged.',
      '',
      'Your champion joins after 20 seconds. Upgrades cost Favor, and Shrines bring more of it.',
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
          ? 'You destroyed the enemy castle.'
          : 'Your castle was destroyed.'
        : winner === null
          ? 'Time ran out with both castles equally healthy.'
          : `Time ran out, and ${winner === YOU ? 'your' : 'the enemy'} castle was healthier.`;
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
      .setDepth(2);
  }
}
