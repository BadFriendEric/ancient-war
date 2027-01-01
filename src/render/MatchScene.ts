import { type GameObjects, Input, Scene } from 'phaser';
import {
  createOpponent,
  type EvolvingPlan,
  type Opponent,
  type Preferences,
} from '../ai/opponents';
import {
  canApply,
  type Command,
  DEFAULT_RULES,
  type DeepReadonly,
  fortifierOf,
  isLodge,
  type PlayerView,
  type Rules,
  SimRunner,
  viewFor,
  waiting,
} from '../sim';
import { AscensionChoice } from './AscensionChoice';
import { cinematicMoment } from './ascensionTiming';
import { bakeWaiting } from './bake';
import { AscensionCinematic } from './effects/AscensionCinematic';
import { isCalm } from './effects/calm';
import { addCalmSwitch } from './effects/CalmSwitch';
import { FlashLimiter } from './effects/FlashLimiter';
import { LandView } from './LandView';
import { tappedGatherer, tapsHelper } from './gathererTaps';
import { gathererInfo } from './gathererInfo';
import { InfoCorner } from './InfoCorner';
import { isSite, type PlaceId, type Point } from './map';
import type { Selection } from './placeOptions';
import { Countdown } from './Countdown';
import { powerCorner } from './powerInfo';
import { PowerRow } from './PowerRow';
import { PayoffView } from './PayoffView';
import { BuildMenu } from './BuildMenu';
import { HutView, type Preview } from './HutView';
import { PauseButton } from './PauseButton';
import { PlacePopup } from './PlacePopup';
import { ReadyMarks } from './ReadyMarks';
import { RisingText } from './RisingText';
import { RoadView } from './RoadView';
import { SpotPlacer } from './SpotPlacer';
import { StatusBar } from './StatusBar';
import { COLORS, textStyle } from './style';
import { addTerrain } from './Terrain';
import { prepareUnitArt } from './unitArt';

const YOU = 0;
const OPPONENT = 1;
/** Stops a tap meant for a button from skipping the result. */
const RESULT_DELAY_MS = 1000;
/** Time in each frame for drawing what is needed soon, during a match and before it. */
const BAKING_MS = 4;
const INTRO_BAKING_MS = 30;
/** The seed decides which one the opponent follows. */
const OPPONENT_PLANS: readonly EvolvingPlan[] = ['army', 'economy', 'storm'];

/** One match against the scripted opponent. You are player 0, on the left. */
export class MatchScene extends Scene {
  /** What the next match starts with. This, `speed` and `paused` only change in testing mode. */
  startRules: DeepReadonly<Rules> = DEFAULT_RULES;
  speed = 1;
  paused = false;
  /**
   * Whether the player may pause. Turn it off for matches between people: the button disappears,
   * its keys do nothing, and a match that is paused goes on.
   */
  pauseAllowed = true;
  private preferences: Preferences = {};

  private seed = 0;
  private runner = new SimRunner(0);
  private opponent!: Opponent;
  private phase: 'ready' | 'playing' | 'over' = 'ready';
  private skipIntro = false;
  /** Unlike `paused`, this covers the match, so that no tap reaches it. */
  private pausedByPlayer = false;

  private land!: LandView;
  private road!: RoadView;
  private huts!: HutView;
  private ready!: ReadyMarks;
  private moments!: PayoffView;
  private menu!: BuildMenu;
  private popup!: PlacePopup;
  private corner!: InfoCorner;
  private status!: StatusBar;
  private powers!: PowerRow;
  private rising!: RisingText;
  private placer!: SpotPlacer;
  private cinematic!: AscensionCinematic;
  private choice!: AscensionChoice;
  private selected!: Selection;
  private lastTap!: Point | null;
  /** Those who were selected once because they wait to be sent. After that, you tap them. */
  private introduced!: Set<number>;
  private counting = false;
  private countdown!: Countdown;
  private pauseButton!: PauseButton;

  constructor() {
    super('Match');
  }

  init(data: { skipIntro?: boolean; seed?: number | undefined }): void {
    // Only picks which match to play. The match itself uses the simulation's seeded RNG.
    const seed = data.seed ?? Math.floor(Math.random() * 0x1_0000_0000);
    this.seed = seed;
    this.runner = new SimRunner(seed, this.startRules);
    this.opponent = this.createOpponent();
    this.phase = 'ready';
    this.pausedByPlayer = false;
    this.selected = null;
    this.lastTap = null;
    this.introduced = new Set();
    this.counting = false;
    this.skipIntro = data.skipIntro ?? false;
  }

  create(): void {
    const send = (command: Command) => {
      this.send(command);
    };
    addTerrain(this)
      .setDepth(-1)
      .setInteractive()
      .on(Input.Events.GAMEOBJECT_POINTER_DOWN, ({ worldX, worldY }: Input.Pointer) => {
        this.tapLand(null, { x: worldX, y: worldY });
      });
    // One for everything on screen.
    const flashes = new FlashLimiter();
    this.land = new LandView(this, flashes, (place, at) => {
      this.tapLand(place, at);
    });
    this.road = new RoadView(this, flashes);
    this.rising = new RisingText(this);
    this.powers = new PowerRow(
      this,
      this.rising,
      (command) => {
        this.send(command);
        // Nothing may hide the road now.
        this.selected = null;
      },
      (index) => {
        const again = this.selected?.kind === 'power' && this.selected.index === index;
        this.selected = again ? null : { kind: 'power', index };
      },
    );
    this.placer = new SpotPlacer(this, (at) => {
      this.send({ type: 'placeSpot', at });
    });
    this.huts = new HutView(this, this.rising);
    this.ready = new ReadyMarks(this);
    this.moments = new PayoffView(this, flashes);
    this.menu = new BuildMenu(this, (command) => {
      this.send(command);
      this.selected = null;
    });
    this.popup = new PlacePopup(this, send, (selection) => {
      this.selected = selection;
    });
    this.corner = new InfoCorner(this);
    this.status = new StatusBar(this);
    this.cinematic = new AscensionCinematic(this, flashes);
    this.choice = new AscensionChoice(this, send);
    this.countdown = new Countdown(this);
    addCalmSwitch(this);
    const togglePause = () => {
      this.pausedByPlayer = this.canPause && !this.pausedByPlayer;
    };
    this.pauseButton = new PauseButton(this, togglePause);
    for (const key of ['P', 'ESC']) {
      this.input.keyboard?.on(`keydown-${key}`, ({ repeat }: KeyboardEvent) => {
        if (!repeat) togglePause();
      });
    }

    if (this.skipIntro) this.start();
    else this.showIntro();
  }

  override update(_time: number, delta: number): void {
    // Nothing moves behind the intro, so there is time for more.
    bakeWaiting(this.phase === 'playing' ? BAKING_MS : INTRO_BAKING_MS);
    if (!this.canPause) this.pausedByPlayer = false;
    const paused = this.paused || this.pausedByPlayer;
    if (this.phase === 'playing' && !paused) {
      this.runner.advance(delta, this.afterTick, this.speed);
    }
    const view = this.view();
    if (view.result !== null && this.phase === 'playing') this.finish(view.result);
    // Only the picture stands still for a moment. The match goes on.
    if (this.moments.isFrozen(delta) && view.choice === null && view.result === null) return;

    if (this.phase !== 'playing' || view.choice !== null) this.selected = null;
    else this.selectNewcomer(view);
    const { rules, alpha } = this.runner;
    const stopped = view.result !== null || this.paused;
    const elapsed = paused ? 0 : delta * this.speed;
    const between = stopped ? 1 : alpha;
    const units = this.road.draw(view, rules, between, elapsed);
    const place = this.selected?.kind === 'place' ? this.selected.place : null;
    const gatherer = this.selected?.kind === 'gatherer' ? this.selected.id : null;
    this.land.update(view, rules, place, gatherer, elapsed, between);
    const empty = typeof place === 'number' && view.own.buildings[place] === null ? place : null;
    this.menu.update(empty, view, rules);
    this.huts.update(view, rules, this.preview(place, view, rules), elapsed);
    this.ready.update(view, rules);
    this.moments.update(rules, elapsed);
    this.popup.update(view, rules, this.selected, units);
    const chosen = view.own.gatherers.find(({ id }) => id === gatherer);
    const index = this.selected?.kind === 'power' ? this.selected.index : null;
    const power = index === null ? undefined : view.own.champion.powers[index];
    this.corner.update(
      chosen
        ? gathererInfo(chosen, view, rules)
        : power
          ? powerCorner(power, view.own, rules)
          : null,
    );
    this.powers.update(view, rules, this.phase === 'playing', index, elapsed);
    this.rising.update(elapsed);
    this.placer.update(view, rules, this.phase === 'playing');
    this.status.update(view, rules);
    this.cinematic.update(cinematicMoment(view, rules, alpha, isCalm()));
    this.choice.update(view, rules, alpha);
    this.countdown.update(view);
    this.pauseButton.update(this.canPause, this.pausedByPlayer);
  }

  private get canPause(): boolean {
    return this.pauseAllowed && this.phase === 'playing';
  }

  /** What testing mode shows about this match. */
  get info(): { seed: number; clock: number; playing: boolean } {
    return { seed: this.seed, clock: this.runner.state.clock, playing: this.phase === 'playing' };
  }

  /** Changes a rule of the running match, from its next tick. For testing mode. */
  tune(stat: string, value: number): void {
    if (this.phase !== 'over') this.runner.tune(stat, value);
  }

  /** Changes how the opponent plays, now and in later matches. For testing mode. */
  setOpponent(preferences: Preferences): void {
    this.preferences = preferences;
    this.opponent = this.createOpponent();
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
    this.huts.recordTick(this.view(), this.runner.rules);
    this.powers.recordTick(this.view(), this.runner.rules);
    this.moments.recordTick(this.view(), this.runner.rules);
    this.askOpponent();
  };

  /** What the selected plot reaches: its hut, or what the open tab of the menu offers. */
  private preview(
    place: PlaceId | null,
    { own }: PlayerView,
    rules: DeepReadonly<Rules>,
  ): Preview | null {
    if (typeof place !== 'number') return null;
    const building = own.buildings[place] ?? null;
    if (building === null) return this.menu.preview(place, rules);
    if (isLodge(building)) return null;
    const { kind, reach, element, neighbours } = rules.huts[building.type];
    if (kind === 'village' && neighbours !== true) return null;
    return { slot: place, kind, reach: reach ?? 0, element };
  }

  private createOpponent(): Opponent {
    const evolving = OPPONENT_PLANS[this.seed % OPPONENT_PLANS.length];
    return createOpponent('adapter', this.seed, { evolving, ...this.preferences });
  }

  private view(): PlayerView {
    return viewFor(this.runner.state, YOU);
  }

  private send(command: Command): void {
    if (this.phase === 'playing') this.runner.send(YOU, command);
  }

  /**
   * Selects whoever was just called, so that the next tap can send them. Only once, because you may
   * want to do something else first. During the countdown, there is nothing else to do.
   */
  private selectNewcomer({ own, countdown }: PlayerView): void {
    const { selected } = this;
    if (this.counting && countdown === 0 && selected?.kind === 'gatherer') {
      const sent = own.gatherers.some(({ id, at }) => id === selected.id && at !== null);
      if (sent) this.selected = null;
    }
    this.counting = countdown > 0;
    if (this.selected !== null) return;
    const idle = waiting(own.gatherers);
    const newcomer =
      idle.find(({ id }) => !this.introduced.has(id)) ??
      (countdown > 0 ? (idle[0] ?? own.gatherers[0]) : undefined);
    if (newcomer === undefined) return;
    this.introduced.add(newcomer.id);
    this.selected = { kind: 'gatherer', id: newcomer.id };
  }

  /** Selects a gatherer or a place, or sends the selected gatherer to the tapped site or building. */
  private tapLand(place: PlaceId | null, at: Point): void {
    const { selected, lastTap } = this;
    this.lastTap = at;
    const site = place !== null && isSite(place) ? place : null;
    if (selected?.kind === 'gatherer' && (site !== null || typeof place === 'number')) {
      const gatherer = selected.id;
      const command: Command =
        site !== null
          ? { type: 'moveGatherer', gatherer, to: site }
          : { type: 'fortify', gatherer, slot: Number(place) };
      if (canApply(this.view(), command, this.runner.rules)) {
        this.send(command);
        // Until the match begins, you can still change your mind.
        const { countdown, own } = this.view();
        if (countdown === 0 || own.gatherers.length > 1) this.selected = null;
        return;
      }
    }
    // Buildings are never covered by those who walk past.
    if (place === null || site !== null) {
      const current = selected?.kind === 'gatherer' ? selected.id : null;
      const id = tappedGatherer(at, site, this.land.standing, current, lastTap);
      if (id !== null) {
        this.selected = { kind: 'gatherer', id };
        return;
      }
    } else if (typeof place === 'number') {
      const helper = fortifierOf(this.view().own, place);
      const standing = this.land.standing.find(({ id }) => id === helper?.id);
      if (helper?.fortifying?.arrived && standing && tapsHelper(at, standing)) {
        this.selected = { kind: 'gatherer', id: helper.id };
        return;
      }
    }
    // While you choose an infusion or another type, tapping the lodge goes one step back.
    const again =
      selected?.kind === 'place' && selected.place === place && selected.menu === undefined;
    this.selected = place === null || again ? null : { kind: 'place', place };
  }

  private askOpponent(): void {
    const view = viewFor(this.runner.state, OPPONENT);
    // Only gets their pictures ready. You still don't learn what the enemy has built.
    for (const building of view.own.buildings) {
      if (building === null || !isLodge(building)) continue;
      const { type, level, infusion } = building;
      prepareUnitArt(this, type, level, { infusion });
    }
    const command = this.opponent(view, this.runner.rules);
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
      'Fire, Water, Earth and Air come in slowly by themselves, and faster with gatherers.',
      'Choose where your gatherer starts. Call more at the Spirit Tree, with some of each.',
      'After 100 seconds with one element, a seed floats above them. Tap them to evolve.',
      'Then they can also help in a building, which makes it faster.',
      '',
      'Units march and fight by themselves. Watch what the enemy sends, and counter it:',
      'Water beats Fire. Fire beats Air. Air beats Earth. Earth beats Water.',
      'A second element makes a lodge stronger, and gives its units a gift.',
      '',
      'Three times, the battle stops for an Ascension: after 20 seconds, 3 minutes and 6 minutes.',
      'Your champion arrives, then grows, and you choose one of three powers each time.',
      'Two of them belong to the element that your gatherers have brought in most.',
      '',
      'Tap to start',
    ]);
    this.input.once(Input.Events.POINTER_DOWN, () => {
      card.destroy();
      // This tap also reached the land behind the card.
      this.selected = null;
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
