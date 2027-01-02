import { type GameObjects, Input, type Scene } from 'phaser';
import {
  buildingStats,
  canApply,
  championStats,
  type Command,
  type DeepReadonly,
  ELEMENTS,
  type ElementType,
  FRUIT_IDS,
  type FruitId,
  fruitTicks,
  isFortified,
  isLodge,
  isSpecial,
  leadingElements,
  type PlayerView,
  type Rules,
  TICK_RATE,
  BUDS,
  walkersTo,
  workersAt,
} from '../sim';
import { Altar } from './altar';
import { Baskets } from './Baskets';
import { ChampionLodge } from './ChampionLodge';
import type { FlashLimiter } from './effects/FlashLimiter';
import { UpgradeShows } from './effects/UpgradeShows';
import { ElementMark } from './ElementMark';
import { formatSeconds } from './format';
import type { Standing } from './gathererTaps';
import { GathererView } from './GathererView';
import { addIcon, addLandArt, type LandPicture, lodgeLook, prepareLodge } from './landArt';
import { budOnTree, plantable } from './budInfo';
import { followHealth, type HealthTrail, startTrail } from './healthTrail';
import { type Built, hasLevelledUp } from './lodgeChanges';
import {
  areaOf,
  CASTLES,
  PLACE_AREA,
  type PlaceId,
  placePosition,
  PLACES,
  PLOTS,
  type Point,
  SITE_AREA,
  SITES,
  TREE,
} from './map';
import { COLORS, outlinedTextStyle, PLAYER_COLORS } from './style';
import { SpiritTree } from './spiritTree';
import { plantings } from './treeMenuPlan';
import { TreeBuds } from './treeBuds';
import { VillageLife } from './VillageLife';
import { VillageSigns } from './VillageSigns';
import { prepareUnitArt } from './unitArt';

/** From the middle of a place down to the doorstep of its building. */
const DOORSTEP = 30;
const BAR_WIDTH = 64;
/**
 * From the middle of a plot to the symbol of its building. Above the head of the beast, and left of
 * whoever helps.
 */
const MARK: Point = { x: -8, y: -54 };
/** Huts differ more in height, so theirs is beside them. */
const HUT_MARK: Point = { x: -46, y: -34 };
/** Above the picture of a hut, which covers the edge of its plot. */
const BAR_DEPTH = 0.0005;
/** In front of the tree and the sites, and behind whoever stands before them. */
const TREE_DEPTH = TREE.y / 100_000 + 0.000_05;
/** In front of everyone on the land and the baskets, because numbers have to be read. */
const TEXT_DEPTH = 0.0078;
/** Away from whoever stands beside the baskets. */
const COUNT_ASIDE: Record<ElementType, number> = { earth: 0, water: -10, fire: 8, air: 0 };
/** Like everyone who stands on the land, so that gatherers can walk past behind a site. */
const siteDepth = (element: ElementType): number => (SITES[element].y + 2) / 100_000;

/** From the middle of the place of your champion to the altar beside its house. */
const ALTAR = 48;

interface PlotView {
  /** What stood here in the last frame. `undefined` before the first update. */
  built: Built | null | undefined;
  /** What is drawn now. */
  shown: LandPicture | null;
  art: GameObjects.Sprite | null;
  plus: GameObjects.Text;
  bar: GameObjects.Rectangle;
  progress: GameObjects.Rectangle;
  /** The elements of the building. */
  mark: ElementMark;
  /** Shown while a selected gatherer can go and help here. */
  destination: GameObjects.Rectangle;
}

/** Your castle and buildings, and the enemy's castle. Tapping a place selects it. */
export class LandView {
  readonly #scene: Scene;
  readonly #castles: {
    fill: GameObjects.Rectangle;
    /** What was just lost, behind the fill. */
    pale: GameObjects.Rectangle;
    trail: HealthTrail | null;
    health: GameObjects.Text;
  }[];
  /** The pictures of both castles, yours first. */
  readonly castles: readonly GameObjects.Sprite[];
  readonly #selection: GameObjects.Rectangle;
  /** Around the sites to which a selected gatherer can go. */
  readonly #destinations: Record<ElementType, GameObjects.Rectangle>;
  readonly #plots: PlotView[];
  readonly #upgrades: UpgradeShows;
  readonly #sites: Record<ElementType, GameObjects.Text>;
  readonly #life: VillageLife;
  readonly #tree: SpiritTree;
  readonly #buds: TreeBuds;
  /** Around the tree, while a selected gatherer can plant a seed there. */
  readonly #planting: GameObjects.Rectangle;
  readonly #gatherers: GathererView;
  readonly #signs: VillageSigns;
  readonly #baskets: Baskets;
  readonly #championStatus: GameObjects.Text;
  readonly #championLodge: ChampionLodge;
  /** Where your element burns. */
  readonly #altar: Altar;

  constructor(scene: Scene, flashes: FlashLimiter, onTap: (id: PlaceId, at: Point) => void) {
    this.#scene = scene;
    this.#selection = scene.add
      .rectangle(0, 0, PLACE_AREA.width, PLACE_AREA.height, 0xffffff, 0.2)
      .setRounded(12)
      .setStrokeStyle(3, COLORS.highlight);

    this.castles = CASTLES.map(({ x, y }, player) =>
      addLandArt(scene, player === 0 ? 'castle0' : 'castle1').setPosition(x, y + 50),
    );
    this.#castles = CASTLES.map(({ x, y }, player) => {
      const color = PLAYER_COLORS[player] ?? COLORS.neutral;
      scene.add.rectangle(x, y + 64, 104, 16, COLORS.shade);
      return {
        pale: scene.add.rectangle(x - 50, y + 64, 100, 12, COLORS.lost).setOrigin(0, 0.5),
        trail: null,
        fill: scene.add.rectangle(x - 50, y + 64, 100, 12, color).setOrigin(0, 0.5),
        // In front of the horns of the champion's lodge.
        health: scene.add
          .text(x, y + 88, '', outlinedTextStyle(24))
          .setOrigin(0.5)
          .setDepth(BAR_DEPTH),
      };
    });

    const { champion } = PLACES;
    const lodge = { x: champion.x, y: champion.y + DOORSTEP };
    this.#championLodge = new ChampionLodge(scene, lodge);
    const label = (x: number, y: number) =>
      scene.add.text(x, y, '', outlinedTextStyle(24)).setOrigin(0.5);
    this.#championStatus = label(champion.x, champion.y + 48).setDepth(TEXT_DEPTH);

    this.#altar = new Altar(scene, { x: champion.x + ALTAR, y: champion.y + DOORSTEP });

    this.#life = new VillageLife(scene);
    this.#tree = new SpiritTree(scene);
    this.#buds = new TreeBuds(scene);

    const createSite = (element: ElementType): GameObjects.Text => {
      const { x, y } = SITES[element];
      const depth = siteDepth(element);
      const aside = COUNT_ASIDE[element];
      addLandArt(scene, element)
        .setPosition(x, y + 4)
        .setDepth(depth);
      addIcon(scene, element)
        .setPosition(x - 16 + aside, y + 50)
        .setDepth(TEXT_DEPTH);
      return label(x + 2 + aside, y + 50)
        .setOrigin(0, 0.5)
        .setDepth(TEXT_DEPTH);
    };
    this.#sites = {
      fire: createSite('fire'),
      water: createSite('water'),
      earth: createSite('earth'),
      air: createSite('air'),
    };
    const createHighlight = ({ x, y }: Point, width: number, height: number) =>
      scene.add
        .rectangle(x, y, width, height)
        .setRounded(12)
        .setStrokeStyle(4, COLORS.highlight)
        .setFillStyle(COLORS.highlight, 0.12);
    const createDestination = (element: ElementType) =>
      createHighlight(SITES[element], SITE_AREA.width - 8, SITE_AREA.height).setDepth(
        siteDepth(element),
      );
    const { width, height } = areaOf('tree');
    this.#planting = createHighlight(PLACES.tree, width, height).setDepth(TREE_DEPTH);
    this.#destinations = {
      fire: createDestination('fire'),
      water: createDestination('water'),
      earth: createDestination('earth'),
      air: createDestination('air'),
    };
    this.#gatherers = new GathererView(scene);
    this.#signs = new VillageSigns(scene);
    this.#baskets = new Baskets(scene);

    this.#plots = PLOTS.map(({ x, y }) => ({
      built: undefined,
      shown: null,
      art: null,
      plus: scene.add.text(x, y + 11, '+', outlinedTextStyle(40)).setOrigin(0.5),
      bar: scene.add.rectangle(x, y + 40, BAR_WIDTH + 4, 12, COLORS.shade).setDepth(BAR_DEPTH),
      progress: scene.add
        .rectangle(x - BAR_WIDTH / 2, y + 40, BAR_WIDTH, 8, COLORS.highlight)
        .setOrigin(0, 0.5)
        .setDepth(BAR_DEPTH),
      mark: new ElementMark(scene, 0.0006),
      destination: createHighlight({ x, y }, PLACE_AREA.width, PLACE_AREA.height),
    }));

    this.#upgrades = new UpgradeShows(scene, flashes);

    const places: PlaceId[] = ['champion', 'tree', 'circle', ...ELEMENTS, ...PLOTS.keys()];
    const react = (id: PlaceId, x: number, y: number, width: number, height: number) =>
      scene.add
        .zone(x, y, width, height)
        .setInteractive({ useHandCursor: true })
        .on(Input.Events.GAMEOBJECT_POINTER_DOWN, ({ worldX, worldY }: Input.Pointer) => {
          onTap(id, { x: worldX, y: worldY });
        });
    for (const id of places) {
      const { x, y } = placePosition(id);
      const { width, height } = areaOf(id);
      react(id, x, y, width, height);
    }
    const { banners } = ChampionLodge;
    react('champion', lodge.x + banners.x, lodge.y + banners.y, banners.width, banners.height);
  }

  update(
    view: PlayerView,
    rules: DeepReadonly<Rules>,
    selected: PlaceId | null,
    /** Who is selected and can be sent somewhere: a gatherer by its ID, or whoever you could call. */
    sent: number | 'guest' | null,
    /** Play time since the last frame, in milliseconds. */
    elapsed: number,
    /** How far time is between the last tick and the next. */
    alpha: number,
    /** Whether everyone who could dance waves at you, because you have to choose one of them. */
    callsDancers = false,
  ): void {
    const { clock, own, enemy } = view;
    [own, enemy].forEach(({ baseHealth }, player) => {
      const castle = this.#castles[player];
      if (castle === undefined) return;
      const share = baseHealth / rules.baseHealth;
      castle.trail = castle.trail ? followHealth(castle.trail, share, elapsed) : startTrail(share);
      castle.fill.setScale(castle.trail.shown, 1);
      castle.pale.setScale(castle.trail.pale, 1);
      castle.health.setText(String(baseHealth));
    });

    this.#selection.setVisible(selected !== null);
    if (selected !== null) {
      const { x, y } = placePosition(selected);
      const { width, height } = areaOf(selected);
      this.#selection.setPosition(x, y).setSize(width, height).setRounded(12);
    }

    const gatherer = sent === 'guest' ? null : sent;
    for (const element of ELEMENTS) this.#updateSite(element, own);
    this.#gatherers.update(own, rules, gatherer, alpha, callsDancers);
    this.#baskets.update(view, rules);
    this.#signs.update(view, (id) => this.standing.find((one) => one.id === id));
    const canGo = (command: Command) => gatherer !== null && canApply(view, command, rules);
    for (const to of ELEMENTS) {
      const go = canGo({ type: 'moveGatherer', gatherer: gatherer ?? -1, to });
      const comes = sent === 'guest' && canApply(view, { type: 'buyGatherer', to }, rules);
      this.#destinations[to].setVisible(go || comes);
    }
    this.#upgrades.update(elapsed);
    this.#plots.forEach((plot, slot) => {
      this.#updatePlot(plot, slot, own, rules);
      const command = { type: 'fortify', gatherer: gatherer ?? -1, slot } as const;
      plot.destination.setVisible(canGo(command));
    });
    this.#updateChampion(own, clock, rules);
    this.#championLodge.update(view, rules);
    const leaders = leadingElements(own.gathered);
    this.#altar.update(leaders.filter((element) => own.gathered[element] > 0));
    this.#updateTree(view, rules, elapsed);
    const planter = own.gatherers.find(({ id }) => id === gatherer);
    this.#planting.setVisible(planter !== undefined && plantable(planter, view, rules) !== null);
    this.#life.update();
  }

  /** Everyone on screen now, to find out who was tapped. */
  get standing(): readonly Standing[] {
    return this.#gatherers.standing;
  }

  /** The ripe fruit that a tap is meant for. */
  tappedFruit(tap: Point): FruitId | null {
    const element = this.#buds.tappedFruit(tap);
    return FRUIT_IDS.find((id) => BUDS[id].element === element) ?? null;
  }

  #updateTree(view: PlayerView, rules: DeepReadonly<Rules>, elapsed: number): void {
    const { own, enemy } = view;
    const { grown, ticksUntilReady, fruit } = own.tree;
    const share = 1 - ticksUntilReady / Math.max(1, rules.tree.growTicks);
    this.#buds.update(
      {
        open: grown.flatMap((id) => (id === 'stormcaller' ? [] : [budOnTree(id)])),
        storm: grown.includes('stormcaller'),
        soon: [...plantings(view, rules).keys()].flatMap((id) =>
          id === 'stormcaller' ? [] : [BUDS[id].element],
        ),
        growing: ticksUntilReady === 0 ? null : share,
        fruit: fruit.flatMap(({ bud, ripensIn, waitsFor }) => {
          const { element } = BUDS[bud];
          // It only hangs there once the light of its seed has arrived.
          if (element === 'air' || this.#buds.waking?.element === element) return [];
          const ripe = 1 - ripensIn / Math.max(1, fruitTicks(rules));
          return [{ element, ripe, left: waitsFor / Math.max(1, rules.tree.fruitWaitTicks) }];
        }),
      },
      elapsed,
    );
    const growing = ticksUntilReady === 0 ? null : { share, seconds: ticksUntilReady / TICK_RATE };
    this.#tree.update([this.#buds.grown, enemy.boughs], this.#buds.waking, growing);
  }

  #updateChampion(own: PlayerView['own'], clock: number, rules: DeepReadonly<Rules>): void {
    const { ticksUntilReturn } = own.champion;
    const status = this.#championStatus;
    const golems = own.units.filter(({ type }) => type === 'smallGolem').length;
    if (ticksUntilReturn === null && golems > 0) {
      status.setText(golems === 1 ? '1 golem' : `${golems} golems`);
    } else if (ticksUntilReturn === null) {
      const health = own.units.find(({ type }) => type === 'champion')?.health ?? 0;
      const { health: full } = championStats(own.champion, rules);
      status.setText(`${health}/${full}`);
    } else {
      const first = clock <= (rules.ascensions.times[0] ?? 0);
      status.setText(`${first ? 'In' : 'Back in'} ${formatSeconds(ticksUntilReturn)}`);
    }
  }

  #updateSite(element: ElementType, { gatherers }: PlayerView['own']): void {
    const working = workersAt(gatherers, element).length;
    const onTheWay = walkersTo(gatherers, element).length;
    this.#sites[element].setText(onTheWay > 0 ? `${working} +${onTheWay}` : String(working));
  }

  #updatePlot(
    plot: PlotView,
    slot: number,
    own: PlayerView['own'],
    rules: DeepReadonly<Rules>,
  ): void {
    const building = own.buildings[slot] ?? null;
    this.#showBuilding(plot, slot, building !== null && isLodge(building) ? building : null);
    const fortified = isFortified(own, slot);
    if (building !== null) {
      // `HutView` draws huts on top of the empty plot.
      const isTimed = isLodge(building) || rules.huts[building.type].interval !== null;
      plot.plus.setVisible(false);
      plot.bar.setVisible(isTimed);
      plot.progress.setVisible(isTimed);
    } else {
      plot.plus.setVisible(true);
      plot.bar.setVisible(false);
      plot.progress.setVisible(false);
      plot.mark.hide();
      return;
    }
    const { x, y } = placePosition(slot);
    const { element } = isLodge(building) ? rules.units[building.type] : rules.huts[building.type];
    const beside = isLodge(building) ? MARK : HUT_MARK;
    plot.mark.show({ x: x + beside.x, y: y + beside.y }, element, building.infusion);
    const { interval } = buildingStats(building.type, rules, fortified);
    plot.progress.setScale(1 - building.ticksUntilDone / Math.max(1, interval), 1);
  }

  /** Draws the building again when its type or level changed, and celebrates a new level. */
  #showBuilding(plot: PlotView, slot: number, building: DeepReadonly<Built> | null): void {
    const scene = this.#scene;
    const before = plot.built;
    if (building !== null) {
      const { type, level, infusion = null } = building;
      prepareUnitArt(scene, type, level, { infusion });
      prepareLodge(scene, type, level);
      // Small, so it can be ready before anyone pays for it.
      prepareLodge(scene, type, level + 1);
      const hasLevels = type !== 'stormcaller' && !isSpecial(type);
      if (before && hasLevelledUp(before, building) && hasLevels) {
        const { x, y } = placePosition(slot);
        const upgrade = { type, from: before.level, to: level };
        this.#upgrades.start(slot, { x, y: y + DOORSTEP }, upgrade);
      } else if (before?.type !== type) this.#upgrades.stop(slot);
    } else this.#upgrades.stop(slot);
    plot.built = building && { type: building.type, level: building.level };

    const picture = building ? lodgeLook(building.type, building.level) : 'emptyPlot';
    if (plot.shown !== picture) this.#redrawPlot(plot, slot, picture);
    plot.art?.setVisible(!this.#upgrades.isShowing(slot));
  }

  #redrawPlot(plot: PlotView, slot: number, picture: LandPicture): void {
    const position = placePosition(slot);
    plot.shown = picture;
    plot.art?.destroy();
    plot.art = addLandArt(this.#scene, picture).setPosition(position.x, position.y + DOORSTEP);
    // New objects are drawn on top, so move this one down to the labels of its plot.
    this.#scene.children.moveBelow(plot.art, plot.plus);
  }
}
