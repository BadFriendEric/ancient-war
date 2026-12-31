import { type GameObjects, Input, type Scene } from 'phaser';
import {
  buildingStats,
  canApply,
  championStats,
  type Command,
  type DeepReadonly,
  ELEMENTS,
  type ElementType,
  fortifierOf,
  isFortified,
  leadingElements,
  learningShare,
  lodgeGuest,
  type PlayerView,
  type Rules,
  UPGRADES,
  walkersTo,
  workersAt,
} from '../sim';
import { CastlePennants } from './CastlePennants';
import type { FlashLimiter } from './effects/FlashLimiter';
import { UpgradeShows } from './effects/UpgradeShows';
import { ElementMark } from './ElementMark';
import { formatSeconds } from './format';
import { SiteBar } from './gathererMarks';
import type { Standing } from './gathererTaps';
import { GathererView } from './GathererView';
import { GreatLodge } from './greatLodge';
import {
  addIcon,
  addLandArt,
  CASTLE_SCALE,
  type LandPicture,
  lodgeLook,
  prepareLodge,
  setIcon,
} from './landArt';
import { type Built, hasLevelledUp } from './lodgeChanges';
import {
  CASTLES,
  isSite,
  PLACE_AREA,
  type PlaceId,
  placePosition,
  PLACES,
  PLOTS,
  type Point,
  SITE_AREA,
  SITES,
} from './map';
import { COLORS, outlinedTextStyle, PLAYER_COLORS } from './style';
import { VillageSigns } from './VillageSigns';
import { Totem } from './totems';
import { prepareUnitArt } from './unitArt';

/** From the middle of a place down to the doorstep of its building. */
const DOORSTEP = 30;
const BAR_WIDTH = 64;
/** From the middle of a plot to the symbol of its building. */
const MARK: Point = { x: -44, y: -34 };

/** Your element, from the middle of the place of your champion. */
const SYMBOL = { x: 40, y: -40, scale: 1.4 };

interface PlotView {
  /** What stood here in the last frame. `undefined` before the first update. */
  built: Built | null | undefined;
  /** What is drawn now. */
  shown: LandPicture | null;
  art: GameObjects.Sprite | null;
  plus: GameObjects.Text;
  bar: GameObjects.Rectangle;
  progress: GameObjects.Rectangle;
  totem: Totem;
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
    health: GameObjects.Text;
    pennants: CastlePennants;
  }[];
  readonly #selection: GameObjects.Rectangle;
  /** Around the sites to which a selected gatherer can go. */
  readonly #destinations: Record<ElementType, GameObjects.Rectangle>;
  readonly #plots: PlotView[];
  readonly #upgrades: UpgradeShows;
  readonly #sites: Record<ElementType, GameObjects.Text>;
  readonly #lodge: GreatLodge;
  readonly #lodgeBar: { back: GameObjects.Rectangle; fill: GameObjects.Rectangle };
  readonly #siteBars: Record<ElementType, SiteBar>;
  readonly #gatherers: GathererView;
  readonly #signs: VillageSigns;
  readonly #championStatus: GameObjects.Text;
  /** Your element, and what it was in the last frame. */
  readonly #symbol: { plate: GameObjects.Arc; icon: GameObjects.Image };
  #element: ElementType | null = null;

  constructor(scene: Scene, flashes: FlashLimiter, onTap: (id: PlaceId, at: Point) => void) {
    this.#scene = scene;
    this.#selection = scene.add
      .rectangle(0, 0, PLACE_AREA.width, PLACE_AREA.height, 0xffffff, 0.2)
      .setRounded(12)
      .setStrokeStyle(3, COLORS.highlight);

    this.#castles = CASTLES.map(({ x, y }, player) => {
      const color = PLAYER_COLORS[player] ?? COLORS.neutral;
      const doorstep = { x, y: y + 50 };
      addLandArt(scene, player === 0 ? 'castle0' : 'castle1').setPosition(x, doorstep.y);
      scene.add.rectangle(x, y + 64, 104, 16, COLORS.shade);
      return {
        fill: scene.add.rectangle(x - 50, y + 64, 100, 12, color).setOrigin(0, 0.5),
        health: scene.add.text(x, y + 88, '', outlinedTextStyle(24)).setOrigin(0.5),
        pennants: new CastlePennants(scene, player, doorstep, CASTLE_SCALE),
      };
    });

    const { champion } = PLACES;
    addLandArt(scene, 'championLodge').setPosition(champion.x, champion.y + DOORSTEP);
    const label = (x: number, y: number) =>
      scene.add.text(x, y, '', outlinedTextStyle(24)).setOrigin(0.5);
    this.#championStatus = label(champion.x, champion.y + 48);

    const at = { x: champion.x + SYMBOL.x, y: champion.y + SYMBOL.y };
    const plate = scene.add.circle(at.x, at.y, 24, COLORS.shade);
    const icon = addIcon(scene, 'fire');
    this.#symbol = {
      plate,
      icon: icon.setPosition(at.x, at.y).setScale(icon.scale * SYMBOL.scale),
    };

    const { lodge } = PLACES;
    this.#lodge = new GreatLodge(scene);
    this.#lodgeBar = {
      back: scene.add.rectangle(lodge.x, lodge.y + 44, BAR_WIDTH + 4, 12, COLORS.shade),
      fill: scene.add
        .rectangle(lodge.x - BAR_WIDTH / 2, lodge.y + 44, BAR_WIDTH, 8, COLORS.highlight)
        .setOrigin(0, 0.5),
    };

    const createSite = (element: ElementType): GameObjects.Text => {
      const { x, y } = SITES[element];
      addLandArt(scene, element).setPosition(x, y + 4);
      addIcon(scene, element).setPosition(x - 16, y + 50);
      return label(x + 2, y + 50).setOrigin(0, 0.5);
    };
    this.#sites = {
      fire: createSite('fire'),
      water: createSite('water'),
      earth: createSite('earth'),
      air: createSite('air'),
    };
    const createBar = (element: ElementType) =>
      new SiteBar(scene, SITES[element].x, SITES[element].y + 70, element);
    this.#siteBars = {
      fire: createBar('fire'),
      water: createBar('water'),
      earth: createBar('earth'),
      air: createBar('air'),
    };
    const createHighlight = ({ x, y }: Point, width: number, height: number) =>
      scene.add
        .rectangle(x, y, width, height)
        .setRounded(12)
        .setStrokeStyle(4, COLORS.highlight)
        .setFillStyle(COLORS.highlight, 0.12);
    const createDestination = (element: ElementType) =>
      createHighlight(SITES[element], SITE_AREA.width - 8, SITE_AREA.height);
    this.#destinations = {
      fire: createDestination('fire'),
      water: createDestination('water'),
      earth: createDestination('earth'),
      air: createDestination('air'),
    };
    this.#gatherers = new GathererView(scene);
    this.#signs = new VillageSigns(scene);

    this.#plots = PLOTS.map(({ x, y }) => ({
      built: undefined,
      shown: null,
      art: null,
      plus: scene.add.text(x, y + 11, '+', outlinedTextStyle(40)).setOrigin(0.5),
      bar: scene.add.rectangle(x, y + 40, BAR_WIDTH + 4, 12, COLORS.shade),
      progress: scene.add
        .rectangle(x - BAR_WIDTH / 2, y + 40, BAR_WIDTH, 8, COLORS.highlight)
        .setOrigin(0, 0.5),
      totem: new Totem(scene, { x, y }),
      mark: new ElementMark(scene, 0.0006),
      destination: createHighlight({ x, y }, PLACE_AREA.width, PLACE_AREA.height),
    }));

    this.#upgrades = new UpgradeShows(scene, flashes);

    const places: PlaceId[] = ['champion', 'lodge', ...ELEMENTS, ...PLOTS.keys()];
    for (const id of places) {
      const { x, y } = placePosition(id);
      const { width, height } = isSite(id) ? SITE_AREA : PLACE_AREA;
      scene.add
        .zone(x, y, width, height)
        .setInteractive({ useHandCursor: true })
        .on(Input.Events.GAMEOBJECT_POINTER_DOWN, ({ worldX, worldY }: Input.Pointer) => {
          onTap(id, { x: worldX, y: worldY });
        });
    }
  }

  update(
    view: PlayerView,
    rules: DeepReadonly<Rules>,
    selected: PlaceId | null,
    /** The ID of the selected gatherer. */
    gatherer: number | null,
    /** Play time since the last frame, in milliseconds. */
    elapsed: number,
  ): void {
    const { clock, own, enemy } = view;
    [own, enemy].forEach(({ baseHealth, evolutions }, player) => {
      this.#castles[player]?.fill.setScale(baseHealth / rules.baseHealth, 1);
      this.#castles[player]?.health.setText(String(baseHealth));
      this.#castles[player]?.pennants.update(evolutions);
    });

    this.#selection.setVisible(selected !== null);
    if (selected !== null) {
      const { x, y } = placePosition(selected);
      this.#selection.setPosition(x, y);
    }

    for (const element of ELEMENTS) this.#updateSite(element, own, rules);
    this.#gatherers.update(own, rules, gatherer);
    this.#signs.update(view, rules, (id) => this.standing.find((one) => one.id === id));
    const canGo = (command: Command) => gatherer !== null && canApply(view, command, rules);
    for (const to of ELEMENTS) {
      const command = { type: 'moveGatherer', gatherer: gatherer ?? -1, to } as const;
      this.#destinations[to].setVisible(canGo(command));
    }
    this.#upgrades.update(elapsed);
    this.#plots.forEach((plot, slot) => {
      this.#updatePlot(plot, slot, own, rules);
      const command = { type: 'fortify', gatherer: gatherer ?? -1, slot } as const;
      plot.destination.setVisible(canGo(command));
    });
    this.#updateChampion(own, clock, rules);
    this.#updateElement(own);
    this.#updateLodge(own, rules);
  }

  /** Everyone on screen now, to find out who was tapped. */
  get standing(): readonly Standing[] {
    return this.#gatherers.standing;
  }

  #updateLodge(own: PlayerView['own'], rules: DeepReadonly<Rules>): void {
    const guest = lodgeGuest(own);
    const evolving = guest?.evolving ?? null;
    const { lodgeTicks } = rules.evolving;
    const share =
      evolving === null ? 0 : 1 - Math.min(1, evolving.ticksLeft / Math.max(1, lodgeTicks));
    this.#lodge.update(guest, share);
    const { back, fill } = this.#lodgeBar;
    back.setVisible(evolving !== null);
    fill.setVisible(evolving !== null);
    fill.setScale(share, 1);
  }

  #updateChampion(own: PlayerView['own'], clock: number, rules: DeepReadonly<Rules>): void {
    const { ticksUntilReturn } = own.champion;
    const status = this.#championStatus;
    if (ticksUntilReturn === null) {
      const health = own.units.find(({ type }) => type === 'champion')?.health ?? 0;
      const { health: full } = championStats(own.champion, rules);
      status.setText(`${health}/${full}`);
    } else {
      const first = clock <= (rules.ascensions.times[0] ?? 0);
      status.setText(`${first ? 'In' : 'Back in'} ${formatSeconds(ticksUntilReturn)}`);
    }
  }

  /** Shows which element your cards will have, and draws attention when that changes. */
  #updateElement({ gathered }: PlayerView['own']): void {
    const leaders = leadingElements(gathered);
    const { plate, icon } = this.#symbol;
    // Nobody has gathered anything yet.
    const known = gathered[leaders[0] ?? 'fire'] > 0;
    plate.setVisible(known);
    icon.setVisible(known);
    const [leader] = leaders;
    if (!known || leader === undefined) return;
    // As long as two are equal, the one from before stays.
    if (this.#element !== null && leaders.includes(this.#element)) return;
    const isChange = this.#element !== null;
    this.#element = leader;
    setIcon(icon, leader);
    plate.setStrokeStyle(3, COLORS[leader]);
    if (!isChange) return;
    this.#scene.tweens.killTweensOf(plate);
    plate.setScale(1);
    this.#scene.tweens.add({ targets: plate, scale: 1.45, duration: 260, yoyo: true, repeat: 2 });
  }

  #updateSite(
    element: ElementType,
    { gatherers }: PlayerView['own'],
    rules: DeepReadonly<Rules>,
  ): void {
    const workers = workersAt(gatherers, element);
    const working = workers.length;
    const learning = workers
      .filter(({ evolved }) => evolved === null)
      .map((gatherer) => learningShare(gatherer, element, rules))
      .filter((share) => share < 1);
    this.#siteBars[element].update(learning.length === 0 ? null : Math.max(...learning));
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
    this.#showBuilding(plot, slot, building);
    const fortified = isFortified(own, slot);
    const upgrade = fortified ? fortifierOf(own, slot)?.evolved : null;
    plot.totem.update(upgrade ? UPGRADES[upgrade].elements : null);
    if (building === null) {
      plot.mark.hide();
      return;
    }
    const { x, y } = placePosition(slot);
    const { element } = rules.units[building.type];
    plot.mark.show({ x: x + MARK.x, y: y + MARK.y }, element, building.infusion);
    const { interval } = buildingStats(building.type, own, rules, fortified);
    plot.progress.setScale(1 - building.ticksUntilDone / interval, 1);
  }

  /** Draws the building again when its type or level changed, and celebrates a new level. */
  #showBuilding(plot: PlotView, slot: number, building: DeepReadonly<Built> | null): void {
    const scene = this.#scene;
    const before = plot.built;
    if (building !== null) {
      const { type, level } = building;
      prepareUnitArt(scene, type, level);
      prepareLodge(scene, type, level);
      // Small, so it can be ready before anyone pays for it.
      prepareLodge(scene, type, level + 1);
      if (before && hasLevelledUp(before, building) && type !== 'stormcaller') {
        const { x, y } = placePosition(slot);
        const upgrade = { type, from: before.level, to: level };
        this.#upgrades.start(slot, { x, y: y + DOORSTEP }, upgrade);
      } else if (before?.type !== type) this.#upgrades.stop(slot);
    } else this.#upgrades.stop(slot);
    plot.built = building && { type: building.type, level: building.level };

    const picture = building ? lodgeLook(scene, building.type, building.level) : 'emptyPlot';
    if (plot.shown !== picture) this.#redrawPlot(plot, slot, picture);
    plot.art?.setVisible(!this.#upgrades.isShowing(slot));
  }

  #redrawPlot(plot: PlotView, slot: number, picture: LandPicture): void {
    const position = placePosition(slot);
    const isEmpty = picture === 'emptyPlot';
    plot.shown = picture;
    plot.art?.destroy();
    plot.plus.setVisible(isEmpty);
    plot.bar.setVisible(!isEmpty);
    plot.progress.setVisible(!isEmpty);
    plot.art = addLandArt(this.#scene, picture).setPosition(position.x, position.y + DOORSTEP);
    // New objects are drawn on top, so move this one down to the labels of its plot.
    this.#scene.children.moveBelow(plot.art, plot.plus);
  }
}
