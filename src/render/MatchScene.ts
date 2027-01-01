import { type GameObjects, Input, Scene } from 'phaser';
import { createOpponent, type Opponent, type Preferences } from '../ai/opponents';
import {
  canApply,
  type BudId,
  BUDS,
  type Command,
  DEFAULT_RULES,
  type DeepReadonly,
  fortifierOf,
  hasBud,
  hutReach,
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
import { lastBlowAt } from './effects/castleHarm';
import { Castles } from './effects/Castles';
import { FlashLimiter } from './effects/FlashLimiter';
import { LandView } from './LandView';
import { tappedGatherer, tapsHelper } from './gathererTaps';
import { gathererInfo } from './gathererInfo';
import { InfoCorner } from './InfoCorner';
import { isSite, type PlaceId, type Point } from './map';
import type { Selection } from './placeOptions';
import { ChapterNews } from './ChapterNews';
import { Countdown } from './Countdown';
import { powerCorner } from './powerInfo';
import { PowerRow } from './PowerRow';
import { PayoffView } from './PayoffView';
import { BudChoice } from './BudChoice';
import { BUD_NAMES, budLines, plantable } from './budInfo';
import { BudView } from './BudView';
import { GreatBudView } from './GreatBudView';
import { BuildMenu } from './BuildMenu';
import { HutView, type Preview } from './HutView';
import { PauseButton } from './PauseButton';
import { PlacePopup } from './PlacePopup';
import { ReadyMarks } from './ReadyMarks';
import { MendView } from './MendView';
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
/** The same for skipping how a castle falls. */
const SKIP_DELAY_MS = 300;
/** How much closer the picture comes when a castle falls. */
const CLOSER = 0.4;
/** Time in each frame for drawing what is needed soon, during a match and before it. */
const BAKING_MS = 4;
const INTRO_BAKING_MS = 30;

/** One match against the scripted opponent. You are player 0, on the left. */
export class MatchScene extends Scene {
  /** What the next match starts with. Like the next three, it only changes in testing mode. */
  startRules: DeepReadonly<Rules> = DEFAULT_RULES;
  speed = 1;
  paused = false;
  damageNumbers = true;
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
  /** Real milliseconds since a castle fell, until the result appears. */
  private lastBlow: number | null = null;
  /** Unlike `paused`, this covers the match, so that no tap reaches it. */
  private pausedByPlayer = false;

  private land!: LandView;
  private castles!: Castles;
  private road!: RoadView;
  private huts!: HutView;
  private ready!: ReadyMarks;
  private moments!: PayoffView;
  private buds!: BudView;
  private greatBuds!: GreatBudView;
  private budChoice!: BudChoice;
  private menu!: BuildMenu;
  private popup!: PlacePopup;
  private corner!: InfoCorner;
  private status!: StatusBar;
  private powers!: PowerRow;
  private rising!: RisingText;
  private mends!: MendView;
  private placer!: SpotPlacer;
  private cinematic!: AscensionCinematic;
  private choice!: AscensionChoice;
  private selected!: Selection;
  private lastTap!: Point | null;
  /** Those who were selected once because they wait to be sent. After that, you tap them. */
  private introduced!: Set<number>;
  private counting = false;
  private countdown!: Countdown;
  private news!: ChapterNews;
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
    this.lastBlow = null;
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
    this.castles = new Castles(this, this.land.castles, this.road.effects.parts);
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
    this.mends = new MendView(this, this.rising);
    this.ready = new ReadyMarks(this);
    this.moments = new PayoffView(this, flashes);
    this.buds = new BudView(this, this.rising);
    this.greatBuds = new GreatBudView(this, this.rising);
    this.budChoice = new BudChoice(
      this,
      (at) => this.land.tappedBud(at),
      (bud) => {
        if (this.selected?.kind !== 'seed') return;
        this.send({ type: 'plant', gatherer: this.selected.id, bud });
        this.selected = null;
      },
      () => {
        if (this.selected?.kind === 'seed') {
          this.selected = { kind: 'gatherer', id: this.selected.id };
        }
      },
    );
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
    this.news = new ChapterNews(this);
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
    const last = this.showLastBlow(delta, view);
    // Only the picture stands still for a moment. The match goes on.
    if (this.moments.isFrozen(delta) && view.choice === null && view.result === null) return;

    if (this.phase !== 'playing' || view.choice !== null) this.selected = null;
    else this.selectNewcomer(view);
    const { rules, alpha } = this.runner;
    const offered = this.offeredBuds(view, rules);
    const stopped = view.result !== null || this.paused;
    const elapsed = paused ? 0 : delta * this.speed * last.speed;
    const between = stopped ? 1 : alpha;
    this.road.effects.numbers.visible = this.damageNumbers;
    const units = this.road.draw(view, rules, between, elapsed);
    if (this.road.effects.takeHuge()) this.moments.stop();
    const place = this.selected?.kind === 'place' ? this.selected.place : null;
    const gatherer =
      this.selected?.kind === 'gatherer' || this.selected?.kind === 'seed'
        ? this.selected.id
        : null;
    this.land.update(view, rules, place, gatherer, offered, elapsed, between);
    this.castles.update(view, rules, elapsed, last.fallen);
    this.budChoice.update(offered, view.own);
    const plot = typeof place === 'number' && this.isBuilding(place, view) ? place : null;
    this.menu.update(plot, view, rules);
    this.huts.update(view, rules, this.preview(place, view, rules), elapsed);
    this.ready.update(view, rules);
    this.mends.update(this.road.spots, elapsed);
    this.moments.update(rules, elapsed);
    this.buds.update(view, rules, this.road.spots, this.land.standing, elapsed);
    this.greatBuds.update(view, this.road.spots, elapsed);
    this.popup.update(view, rules, this.selected, units);
    const chosen = view.own.gatherers.find(({ id }) => id === gatherer);
    const index = this.selected?.kind === 'power' ? this.selected.index : null;
    const power = index === null ? undefined : view.own.champion.powers[index];
    this.corner.update(
      offered.length > 0
        ? {
            choices: offered.map((id) => ({
              element: BUDS[id].element,
              name: BUD_NAMES[id],
              lines: budLines(id, rules),
            })),
          }
        : chosen
          ? gathererInfo(chosen, view, rules)
          : power
            ? powerCorner(power, view.own, rules)
            : null,
    );
    this.powers.update(view, rules, this.phase === 'playing', index, elapsed);
    this.rising.update(elapsed);
    this.placer.update(view, rules, this.phase === 'playing' && offered.length === 0);
    this.status.update(view, rules);
    this.cinematic.update(cinematicMoment(view, rules, alpha, isCalm()));
    this.choice.update(view, rules, alpha);
    this.countdown.update(view);
    this.news.update(view, rules, this.selected === null && view.result === null);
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
    this.mends.recordTick(this.view(), this.runner.rules);
    this.huts.recordTick(this.view(), this.runner.rules);
    this.powers.recordTick(this.view(), this.runner.rules);
    this.moments.recordTick(this.view(), this.runner.rules);
    this.buds.recordTick(this.view(), this.runner.rules);
    this.greatBuds.recordTick(this.view(), this.runner.rules);
    this.askOpponent();
  };

  /** The buds you choose between. Without any, a choice that was open closes. */
  private offeredBuds(view: PlayerView, rules: DeepReadonly<Rules>): readonly BudId[] {
    const { selected } = this;
    if (selected?.kind !== 'seed') return [];
    const gatherer = view.own.gatherers.find(({ id }) => id === selected.id);
    const buds = gatherer && plantable(gatherer, view, rules);
    if (buds?.includes('stormcaller')) {
      // A storm seed leaves nothing to choose.
      this.send({ type: 'plant', gatherer: selected.id, bud: 'stormcaller' });
      this.selected = null;
      return [];
    }
    if (buds) return buds.filter((id) => id !== 'stormcaller');
    this.selected = { kind: 'gatherer', id: selected.id };
    return [];
  }

  /** Whether you are choosing what to build on a plot: an empty one, or to replace what is there. */
  private isBuilding(plot: number, { own }: PlayerView): boolean {
    const isSwapping = this.selected?.kind === 'place' && this.selected.menu === 'swap';
    return isSwapping || (own.buildings[plot] ?? null) === null;
  }

  /** What the selected plot reaches: its hut, or what the open tab of the menu offers. */
  private preview(
    place: PlaceId | null,
    view: PlayerView,
    rules: DeepReadonly<Rules>,
  ): Preview | null {
    if (typeof place !== 'number') return null;
    const building = view.own.buildings[place] ?? null;
    const longArms = hasBud(view.own, 'longArms');
    if (building === null || this.isBuilding(place, view))
      return this.menu.preview(place, longArms, rules);
    if (isLodge(building)) return null;
    const { kind, element, neighbours } = rules.huts[building.type];
    const reach = hutReach(building.type, longArms, rules);
    if (kind === 'village' && neighbours !== true) return null;
    return { slot: place, kind, reach: reach ?? 0, element };
  }

  private createOpponent(): Opponent {
    // The seed decides which playstyle it follows.
    return createOpponent('adapter', this.seed, this.preferences);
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
    const fruit = this.land.tappedFruit(at);
    if (fruit !== null) {
      const command = this.greatBuds.tapFruit(fruit, this.view(), this.runner.rules);
      if (command !== null) this.send(command);
      return;
    }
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
    if (selected?.kind === 'gatherer' && place === 'tree') {
      const view = this.view();
      const gatherer = view.own.gatherers.find(({ id }) => id === selected.id);
      const { rules } = this.runner;
      if (gatherer && plantable(gatherer, view, rules) !== null) {
        this.selected = { kind: 'seed', id: selected.id };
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
    // While you choose an infusion or what replaces it, tapping the building goes one step back.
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
      'After 100 seconds of work, a seed floats above them. Tap them, then the tree, to plant it.',
      'Each seed opens a bud, which makes your whole village stronger in its own way.',
      '',
      'Units march and fight by themselves. Watch what the enemy sends, and counter it:',
      'Water beats Fire. Fire beats Air. Air beats Earth. Earth beats Water.',
      'A second element makes a lodge stronger, and gives its units a gift.',
      '',
      'Three times, the battle stops for an Ascension: after 20 seconds, 3 minutes and 6 minutes.',
      'Your champion arrives, then grows, and you choose one of three powers each time.',
      'Two of them belong to the element that your gatherers have brought in most.',
      'After the second one, you can build more kinds of lodges and buildings.',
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

  /** The match is over. If a castle fell, you see that before the result. */
  private finish(result: NonNullable<PlayerView['result']>): void {
    this.phase = 'over';
    if (result.reason !== 'base') {
      this.showResult(result);
      return;
    }
    this.lastBlow = 0;
    // A tap that was meant for the match must not skip it.
    this.time.delayedCall(SKIP_DELAY_MS, () => {
      this.input.once(Input.Events.POINTER_DOWN, () => {
        if (this.lastBlow !== null) this.lastBlow = Infinity;
      });
    });
  }

  /** Comes closer to the castle that falls, and back again. Then the result appears. */
  private showLastBlow(delta: number, { result }: PlayerView): { speed: number; fallen: number } {
    if (this.lastBlow === null) return { speed: 1, fallen: result?.reason === 'base' ? 1 : 0 };
    this.lastBlow += delta;
    const last = lastBlowAt(this.lastBlow, isCalm());
    const { main: camera } = this.cameras;
    const { width, height } = this.scale.gameSize;
    const at = this.castles.ruins;
    // If both fall, they are too far apart for that.
    const zoom = at === null ? 1 : 1 + CLOSER * last.close;
    const within = (value: number, size: number) =>
      Math.min(size - size / zoom / 2, Math.max(size / zoom / 2, value));
    camera.setZoom(zoom);
    camera.centerOn(within(at?.x ?? width / 2, width), within(at?.y ?? height / 2, height));
    if (last.isOver && result !== null) {
      this.lastBlow = null;
      this.showResult(result);
    }
    return last;
  }

  private showResult({ winner, reason }: NonNullable<PlayerView['result']>): void {
    const title = winner === null ? 'Draw' : winner === YOU ? 'You win' : 'You lose';
    const detail =
      reason === 'base'
        ? winner === YOU
          ? 'You destroyed the enemy castle.'
          : winner === null
            ? 'Both castles fell at the same moment.'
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
