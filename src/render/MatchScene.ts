import { type GameObjects, Input, Scene } from 'phaser';
import { CHAMPION_PLANS, createOpponent, type Opponent } from '../ai/opponents';
import {
  type Command,
  DEFAULT_RULES,
  type DeepReadonly,
  type PlayerView,
  type Rules,
  SimRunner,
  viewFor,
} from '../sim';
import { AbilityChoice } from './AbilityChoice';
import { AbilityPanel } from './AbilityPanel';
import { addCalmSwitch } from './effects/CalmSwitch';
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
  /** What the next match starts with. This, `speed` and `paused` only change in testing mode. */
  startRules: DeepReadonly<Rules> = DEFAULT_RULES;
  speed = 1;
  paused = false;

  private seed = 0;
  private runner = new SimRunner(0);
  private opponent!: Opponent;
  private phase: 'ready' | 'playing' | 'over' = 'ready';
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

  init(data: { skipIntro?: boolean; seed?: number | undefined }): void {
    // Only picks which match to play. The match itself uses the simulation's seeded RNG.
    const seed = data.seed ?? Math.floor(Math.random() * 0x1_0000_0000);
    const plans = CHAMPION_PLANS.filter((plan) => plan !== 'none');
    const championPlan = plans[seed % plans.length];
    this.seed = seed;
    this.runner = new SimRunner(seed, this.startRules);
    this.opponent = createOpponent('adapter', seed, { champion: championPlan });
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
    addCalmSwitch(this);

    if (this.skipIntro) this.start();
    else this.showIntro();
  }

  override update(_time: number, delta: number): void {
    if (this.phase === 'playing' && !this.paused) {
      this.runner.advance(delta, this.afterTick, this.speed);
    }
    const view = this.view();
    if (view.result !== null && this.phase === 'playing') this.finish(view.result);

    if (this.phase !== 'playing' || view.choice !== null) this.selected = null;
    const { rules, alpha } = this.runner;
    const stopped = view.result !== null || this.paused;
    const elapsed = this.paused ? 0 : delta * this.speed;
    const units = this.road.draw(view, rules, stopped ? 1 : alpha, elapsed);
    this.land.update(view, rules, this.selected);
    this.popup.update(view, rules, this.selected, units);
    this.abilities.update(view, rules, this.phase === 'playing');
    this.status.update(view, rules);
    this.choice.update(view, rules);
  }

  /** What testing mode shows about this match. */
  get info(): { seed: number; clock: number; playing: boolean } {
    return { seed: this.seed, clock: this.runner.state.clock, playing: this.phase === 'playing' };
  }

  /** Changes a rule of the running match, from its next tick. For testing mode. */
  tune(stat: string, value: number): void {
    if (this.phase !== 'over') this.runner.tune(stat, value);
  }

  /** Runs a single tick, for testing mode while paused. */
  stepOnce(): void {
    if (this.phase === 'playing') this.runner.stepOnce(this.afterTick);
  }

  /** Starts a new match, with a random seed if none is given. */
  restart(seed?: number): void {
    if (this.scene.isActive()) this.scene.restart({ skipIntro: true, seed });
  }

  private readonly afterTick = (): void => {
    this.road.recordTick(this.view(), this.runner.rules);
    this.askOpponent();
  };

  private view(): PlayerView {
    return viewFor(this.runner.state, YOU);
  }

  private send(command: Command): void {
    if (this.phase === 'playing') this.runner.send(YOU, command);
  }

  private askOpponent(): void {
    const command = this.opponent(viewFor(this.runner.state, OPPONENT), this.runner.rules);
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
      'Tap a gathering site to see who works there, or to add someone. Tap one to move them.',
      'After 100 seconds with one element they glow. Tap them to choose an upgrade.',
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
        this.restart();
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
