import { Input, Scene } from 'phaser';
import { createGentleOpponent } from '../ai/gentle';
import { createOpponent, type Opponent, type Preferences } from '../ai/opponents';
import {
  canApply,
  canDance,
  type Command,
  DEFAULT_RULES,
  type DeepReadonly,
  fortifierOf,
  hasBud,
  hutReach,
  isLodge,
  type PlayerView,
  type Rules,
  seedOf,
  SimRunner,
  takesDancers,
  viewFor,
  waiting,
} from '../sim';
import { AscensionChoice } from './AscensionChoice';
import { cinematicMoment, isAscensionNear } from './ascensionTiming';
import { AscensionCinematic } from './effects/AscensionCinematic';
import { isCalm } from './effects/calm';
import { lastBlowAt } from './effects/castleHarm';
import { Castles } from './effects/Castles';
import { prepareClash } from './effects/clash/clashArt';
import { FlashLimiter } from './effects/FlashLimiter';
import { fightInfo } from './fightInfo';
import { FightPointer } from './FightPointer';
import { HintView } from './hints/HintView';
import { FormMenu } from './FormMenu';
import { firstPart } from './formPlan';
import { LandView } from './LandView';
import { tappedGatherer, tapsHelper, tapsOffering } from './gathererTaps';
import { gathererInfo } from './gathererInfo';
import { InfoCorner } from './InfoCorner';
import { isSite, type PlaceId, type Point } from './map';
import type { Selection } from './placeOptions';
import { ChapterNews } from './ChapterNews';
import { CircleView } from './CircleView';
import { Countdown } from './Countdown';
import { type Call, DancerCall } from './DancerCall';
import { powerCorner } from './powerInfo';
import { PowerRow } from './PowerRow';
import { PayoffView } from './PayoffView';
import { offering } from './offering';
import { plantable } from './budInfo';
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
import { bakeWaiting } from './sheets';
import { TreeMenu } from './TreeMenu';
import { plantings } from './treeMenuPlan';
import { StatusBar } from './StatusBar';
import { changeSettings } from './settings';
import { MatchSounds, NOT_POSSIBLE } from './sound/MatchSounds';
import { addResult } from './start/result';
import type { StartChoice } from './start/StartScene';
import { addTerrain } from './Terrain';
import { prepareUnitArt } from './unitArt';

const YOU = 0;
const OPPONENT = 1;
/** How long a dance may need to begin after the first dancer was chosen, in ticks. */
const DANCE_BEGINS = 10;
/** Stops a tap meant for the match from skipping how a castle falls. */
const SKIP_DELAY_MS = 300;
/** How much closer the picture comes when a castle falls. */
const CLOSER = 0.4;
/** Time in each frame for drawing what is needed soon. */
const BAKING_MS = 4;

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
  /** What was chosen on the start screen. Testing mode skips it, and plays the usual opponent. */
  private manner: StartChoice = { gentle: false, hints: false };
  /** Real milliseconds since a castle fell, until the result appears. */
  private lastBlow: number | null = null;
  /** Unlike `paused`, this covers the match, so that no tap reaches it. */
  private pausedByPlayer = false;

  private land!: LandView;
  private castles!: Castles;
  private road!: RoadView;
  private pointer!: FightPointer;
  private huts!: HutView;
  private ready!: ReadyMarks;
  private moments!: PayoffView;
  private buds!: BudView;
  private greatBuds!: GreatBudView;
  private tree!: TreeMenu;
  private forms!: FormMenu;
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
  private circle!: CircleView;
  private dancers!: DancerCall;
  private countdown!: Countdown;
  private news!: ChapterNews;
  private hints!: HintView;
  private sounds!: MatchSounds;
  private pauseButton!: PauseButton;

  constructor() {
    super('Match');
  }

  init(data: Partial<StartChoice> & { seed?: number | undefined }): void {
    // Only picks which match to play. The match itself uses the simulation's seeded RNG.
    const seed = data.seed ?? Math.floor(Math.random() * 0x1_0000_0000);
    this.seed = seed;
    this.runner = new SimRunner(seed, this.startRules);
    this.manner = { gentle: data.gentle ?? false, hints: data.hints ?? false };
    this.opponent = this.createOpponent();
    this.phase = 'ready';
    this.pausedByPlayer = false;
    this.lastBlow = null;
    this.selected = null;
    this.lastTap = null;
    this.introduced = new Set();
    this.counting = false;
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
    this.pointer = new FightPointer(this);
    this.circle = new CircleView(this);
    this.dancers = new DancerCall(this);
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
    this.tree = new TreeMenu(
      this,
      (bud) => {
        if (this.selected?.kind === 'tree') this.selected = { ...this.selected, bud };
      },
      (command) => {
        this.send(command);
        // Now you can watch it grow.
        this.selected = null;
      },
    );
    this.forms = new FormMenu(
      this,
      (read) => {
        if (this.selected?.kind === 'place') this.selected = { ...this.selected, read };
      },
      (command) => {
        this.send(command);
        // Now you can watch it happen.
        this.selected = null;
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
    this.hints = new HintView(this, this.manner.hints);
    this.sounds = new MatchSounds(this);
    const togglePause = () => {
      this.pausedByPlayer = this.canPause && !this.pausedByPlayer;
    };
    this.pauseButton = new PauseButton(this, togglePause, () => {
      this.toStart();
    });
    for (const key of ['P', 'ESC']) {
      this.input.keyboard?.on(`keydown-${key}`, ({ repeat }: KeyboardEvent) => {
        if (!repeat) togglePause();
      });
    }

    this.start();
  }

  override update(_time: number, delta: number): void {
    bakeWaiting(this, BAKING_MS);
    if (!this.canPause) this.pausedByPlayer = false;
    const paused = this.paused || this.pausedByPlayer;
    if (this.phase === 'playing' && !paused) {
      this.runner.advance(delta, this.afterTick, this.speed);
    }
    const view = this.view();
    if (view.result !== null && this.phase === 'playing') this.finish(view.result);
    const last = this.showLastBlow(delta, view);
    this.sounds.update(this.selected, paused);
    // Only the picture stands still for a moment. The match goes on.
    if (this.moments.isFrozen(delta) && view.choice === null && view.result === null) return;

    if (this.phase !== 'playing' || view.choice !== null) this.selected = null;
    else {
      this.endOffering(view);
      this.endDance(view);
      this.selectNewcomer(view);
    }
    const { rules, alpha } = this.runner;
    const stopped = view.result !== null || this.paused;
    const elapsed = paused ? 0 : delta * this.speed * last.speed;
    const between = stopped ? 1 : alpha;
    this.road.effects.numbers.visible = this.damageNumbers;
    // Placing a Command needs the road for itself.
    const looks = !paused && view.choice === null && view.own.placing === null;
    const group = this.pointer.update(this.road.groups, looks, delta);
    this.road.choose(group, delta);
    const units = this.road.draw(view, rules, between, elapsed);
    if (this.road.effects.takeHuge()) this.moments.stop();
    const place = this.selected?.kind === 'place' ? this.selected.place : null;
    const gatherer = this.selected?.kind === 'gatherer' ? this.selected.id : null;
    const calls = this.selected?.kind === 'guest';
    const aimed = this.selected?.kind === 'summon' ? this.selected.summon : null;
    const sent = calls ? 'guest' : gatherer;
    this.land.update(view, rules, place, sent, elapsed, between, aimed !== null);
    this.dancers.update(this.dancerCall(view, rules));
    const join = { type: 'dance', gatherer: gatherer ?? -1 } as const;
    const canJoin = gatherer !== null && canApply(view, join, rules);
    this.circle.update(view, rules, aimed, canJoin);
    this.castles.update(view, rules, elapsed, last.fallen);
    this.tree.update(view, rules, this.selected?.kind === 'tree' ? this.selected : null);
    const plot = typeof place === 'number' && this.isBuilding(place, view) ? place : null;
    this.menu.update(plot, view, rules);
    this.huts.update(view, rules, this.preview(place, view, rules), elapsed);
    this.ready.update(view, rules);
    this.mends.update(this.road.spots, elapsed);
    this.moments.update(view, rules, this.road.spots, elapsed);
    this.buds.update(view, rules, this.road.spots, this.land.standing, elapsed);
    this.greatBuds.update(view, this.road.spots, elapsed);
    const atLodge = place === 'champion' && this.selected?.kind === 'place' ? this.selected : null;
    this.forms.update(view, rules, atLodge && { read: atLodge.read ?? null });
    this.popup.update(view, rules, atLodge === null ? this.selected : null, units);
    const chosen = view.own.gatherers.find(({ id }) => id === gatherer);
    const index = this.selected?.kind === 'power' ? this.selected.index : null;
    const power = index === null ? undefined : view.own.champion.powers[index];
    const fight =
      group &&
      fightInfo(
        group.player,
        group.figures.map(({ id }) => id),
        view,
        rules,
      );
    this.corner.update(
      fight ??
        // It would cover the circle, which has to be visible for dancers and whoever can join them.
        (chosen && !canJoin && chosen.dancing === null
          ? gathererInfo(chosen, view, rules)
          : power
            ? powerCorner(power, view.own, rules)
            : null),
    );
    this.powers.update(view, rules, this.phase === 'playing', index, elapsed);
    this.rising.update(elapsed);
    this.placer.update(view, rules, this.phase === 'playing');
    this.status.update(view, rules, this.selected?.kind === 'tree');
    if (isAscensionNear(view, rules)) {
      prepareClash(this);
      for (const player of [YOU, OPPONENT] as const)
        for (const shape of ['champion', 'awakened'] as const)
          prepareUnitArt(this, shape, 1, { player });
    }
    this.cinematic.update(cinematicMoment(view, rules, alpha, isCalm()));
    this.choice.update(view, rules, alpha);
    this.countdown.update(view);
    this.news.update(view, rules, this.selected === null && view.result === null);
    this.hints.update(
      view,
      rules,
      elapsed,
      {
        gatherer: (id) => this.land.standing.find((one) => one.id === id),
        enemy: (id) => this.road.spots[1].get(id),
      },
      this.selected?.kind !== 'place' && this.selected?.kind !== 'tree' && view.choice === null,
    );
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
    // Hints are only for one match.
    if (this.scene.isActive()) this.scene.restart({ gentle: this.manner.gentle, seed });
  }

  /** Leaves the match for the start screen. */
  toStart(): void {
    if (this.scene.isActive()) this.scene.start('Start');
  }

  private readonly afterTick = (): void => {
    this.road.recordTick(this.view(), this.runner.rules);
    this.mends.recordTick(this.view(), this.runner.rules);
    this.huts.recordTick(this.view(), this.runner.rules, this.road.spots);
    this.powers.recordTick(this.view(), this.runner.rules);
    this.moments.recordTick(this.view(), this.runner.rules);
    this.buds.recordTick(this.view(), this.runner.rules);
    this.greatBuds.recordTick(this.view(), this.runner.rules);
    this.sounds.recordTick(this.view(), this.runner.rules);
    this.askOpponent();
  };

  /**
   * Whoever waves beside the baskets leaves if you spend the offering, and nothing stays selected.
   * They also have to be tapped once they come, so that no tap calls them by accident.
   */
  private endOffering(view: PlayerView): void {
    const kind = this.selected?.kind;
    if (kind !== 'guest' && kind !== 'baskets') return;
    const state = offering(view, this.runner.rules);
    if (state === null || state.full !== (kind === 'guest')) this.selected = null;
  }

  /** Once nobody else can join, there is nothing left to choose. */
  private endDance({ own, clock }: PlayerView): void {
    if (this.selected?.kind !== 'dance') return;
    // Your command needs a moment to arrive.
    const isNew = clock - this.selected.since < DANCE_BEGINS;
    if (!takesDancers(own) && (own.ritual.rite !== null || !isNew)) this.selected = null;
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
    if (this.manner.gentle) return createGentleOpponent(this.seed, this.preferences);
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
   * Selects whoever waits at the start, so that the next tap can send them. Only once, because you
   * may want to do something else first. During the countdown, there is nothing else to do.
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
      if (selected?.kind === 'guest') this.selected = null;
      const command = this.greatBuds.tapFruit(fruit, this.view(), this.runner.rules);
      if (command !== null) this.send(command);
      else this.events.emit(NOT_POSSIBLE);
      return;
    }
    const site = place !== null && isSite(place) ? place : null;
    if (selected?.kind === 'summon' || selected?.kind === 'dance') {
      this.tapDancer(selected, place, at);
      return;
    }
    // During the countdown, nobody can be called yet.
    const view = this.view();
    const state = view.countdown > 0 ? null : offering(view, this.runner.rules);
    const offer = state && tapsOffering(at, state.full, this.land.standing);
    if (offer !== null) {
      this.selected = selected?.kind === offer ? null : { kind: offer };
      return;
    }
    if (selected?.kind === 'guest' && site !== null) {
      // Choosing where they start is what pays for them.
      this.send({ type: 'buyGatherer', to: site });
      this.selected = null;
      return;
    }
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
      const gatherer = view.own.gatherers.find(({ id }) => id === selected.id);
      const { rules } = this.runner;
      if (gatherer && plantable(gatherer, view, rules) !== null) {
        this.openTree(selected.id);
        return;
      }
    }
    if (place === 'tree') {
      this.openTree(null);
      return;
    }
    if (place === 'circle') {
      const { clock, own } = view;
      if (selected?.kind === 'gatherer') {
        const join: Command = { type: 'dance', gatherer: selected.id };
        if (canApply(view, join, this.runner.rules)) {
          this.send(join);
          this.selected = null;
          return;
        }
      }
      if (takesDancers(own)) {
        this.selected = { kind: 'dance', since: clock };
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
    const read = place === 'champion' ? { read: firstPart(view, this.runner.rules) } : {};
    this.selected = place === null || again ? null : { kind: 'place', place, ...read };
  }

  /** Whom you can tap while you choose who dances. */
  private dancerCall({ own }: PlayerView, rules: DeepReadonly<Rules>): Call | null {
    const { selected } = this;
    if (selected?.kind !== 'summon' && selected?.kind !== 'dance') return null;
    const free = this.land.standing.flatMap(({ id, x, y }) => {
      const gatherer = own.gatherers.find((one) => one.id === id);
      if (gatherer === undefined || !canDance(gatherer)) return [];
      return [{ x, y, hasSeed: seedOf(gatherer, own, rules) !== null }];
    });
    return { summon: selected.kind === 'summon' ? selected.summon : null, free };
  }

  /** Sends whoever was tapped to the circle. A tap on anything else ends the choice, and costs nothing. */
  private tapDancer(
    selected: Extract<Selection, { kind: 'summon' | 'dance' }>,
    place: PlaceId | null,
    at: Point,
  ): void {
    const view = this.view();
    const { rules } = this.runner;
    const free = new Set(view.own.gatherers.filter(canDance).map(({ id }) => id));
    const standing = this.land.standing.filter(({ id }) => free.has(id));
    const site = place !== null && isSite(place) ? place : null;
    const helper = typeof place === 'number' ? fortifierOf(view.own, place)?.id : undefined;
    const gatherer = helper ?? tappedGatherer(at, site, standing, null, null);
    if (gatherer === null) {
      this.selected = null;
      return;
    }
    const command: Command =
      selected.kind === 'summon'
        ? { type: 'summon', summon: selected.summon, gatherer }
        : { type: 'dance', gatherer };
    if (!canApply(view, command, rules)) {
      this.events.emit(NOT_POSSIBLE);
      return;
    }
    this.send(command);
    // Others may join right away.
    this.selected = { kind: 'dance', since: view.clock };
  }

  /** With a gatherer, only what its seed can open glows. */
  private openTree(gatherer: number | null): void {
    const open = [...plantings(this.view(), this.runner.rules, gatherer).keys()];
    // With a single thing to plant, you can read about it at once.
    const bud = gatherer !== null && open.length === 1 ? (open[0] ?? null) : null;
    this.selected = { kind: 'tree', bud, gatherer };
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

  /** The match is over. If a castle fell, you see that before the result. */
  private finish(result: NonNullable<PlayerView['result']>): void {
    this.phase = 'over';
    // They are only for one match. The start screen can turn them on again.
    if (this.manner.hints) changeSettings({ hints: false });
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

  private showResult(result: NonNullable<PlayerView['result']>): void {
    this.sounds.result(result.winner === null ? null : result.winner === YOU);
    addResult(
      this,
      result,
      () => {
        this.restart();
      },
      () => {
        this.toStart();
      },
    );
  }
}
