import { type GameObjects, Input, type Scene } from 'phaser';
import {
  buildingStats,
  combatStats,
  type DeepReadonly,
  ELEMENTS,
  type ElementType,
  learningShare,
  lodgeGuest,
  type PlayerView,
  type Rules,
  type UnitType,
  walkersTo,
  workersAt,
} from '../sim';
import { formatSeconds } from './format';
import { SiteBar } from './gathererMarks';
import type { Standing } from './gathererTaps';
import { GathererView } from './GathererView';
import { GreatLodge } from './greatLodge';
import { addIcon, addLandArt } from './landArt';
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

/** From the middle of a place down to the doorstep of its building. */
const DOORSTEP = 30;
const BAR_WIDTH = 64;

interface PlotView {
  /** What is drawn now. `undefined` before the first update. */
  shown: UnitType | null | undefined;
  art: GameObjects.Sprite | null;
  plus: GameObjects.Text;
  bar: GameObjects.Rectangle;
  progress: GameObjects.Rectangle;
}

/** Your castle and buildings, and the enemy's castle. Tapping a place selects it. */
export class LandView {
  readonly #scene: Scene;
  readonly #castles: { fill: GameObjects.Rectangle; health: GameObjects.Text }[];
  readonly #selection: GameObjects.Rectangle;
  /** Around the sites to which a selected gatherer can go. */
  readonly #destinations: Record<ElementType, GameObjects.Rectangle>;
  readonly #plots: PlotView[];
  readonly #sites: Record<ElementType, GameObjects.Text>;
  readonly #lodge: GreatLodge;
  readonly #lodgeBar: { back: GameObjects.Rectangle; fill: GameObjects.Rectangle };
  readonly #siteBars: Record<ElementType, SiteBar>;
  readonly #gatherers: GathererView;
  readonly #championStatus: GameObjects.Text;

  constructor(scene: Scene, onTap: (id: PlaceId, at: Point) => void) {
    this.#scene = scene;
    this.#selection = scene.add
      .rectangle(0, 0, PLACE_AREA.width, PLACE_AREA.height, 0xffffff, 0.2)
      .setRounded(12)
      .setStrokeStyle(3, COLORS.highlight);

    this.#castles = CASTLES.map(({ x, y }, player) => {
      const color = PLAYER_COLORS[player] ?? COLORS.neutral;
      addLandArt(scene, player === 0 ? 'castle0' : 'castle1').setPosition(x, y + 50);
      scene.add.rectangle(x, y + 64, 104, 16, COLORS.shade);
      return {
        fill: scene.add.rectangle(x - 50, y + 64, 100, 12, color).setOrigin(0, 0.5),
        health: scene.add.text(x, y + 88, '', outlinedTextStyle(24)).setOrigin(0.5),
      };
    });

    const { champion } = PLACES;
    addLandArt(scene, 'championLodge').setPosition(champion.x, champion.y + DOORSTEP);
    const label = (x: number, y: number) =>
      scene.add.text(x, y, '', outlinedTextStyle(24)).setOrigin(0.5);
    this.#championStatus = label(champion.x, champion.y + 48);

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
    const createDestination = (element: ElementType) =>
      scene.add
        .rectangle(SITES[element].x, SITES[element].y, SITE_AREA.width - 8, SITE_AREA.height)
        .setRounded(12)
        .setStrokeStyle(4, COLORS.highlight)
        .setFillStyle(COLORS.highlight, 0.12);
    this.#destinations = {
      fire: createDestination('fire'),
      water: createDestination('water'),
      earth: createDestination('earth'),
      air: createDestination('air'),
    };
    this.#gatherers = new GathererView(scene);

    this.#plots = PLOTS.map(({ x, y }) => ({
      shown: undefined,
      art: null,
      plus: scene.add.text(x, y + 11, '+', outlinedTextStyle(40)).setOrigin(0.5),
      bar: scene.add.rectangle(x, y + 40, BAR_WIDTH + 4, 12, COLORS.shade),
      progress: scene.add
        .rectangle(x - BAR_WIDTH / 2, y + 40, BAR_WIDTH, 8, COLORS.highlight)
        .setOrigin(0, 0.5),
    }));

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
    { clock, own, enemy }: PlayerView,
    rules: DeepReadonly<Rules>,
    selected: PlaceId | null,
    /** The ID of the selected gatherer. */
    gatherer: number | null,
  ): void {
    [own, enemy].forEach(({ baseHealth }, player) => {
      this.#castles[player]?.fill.setScale(baseHealth / rules.baseHealth, 1);
      this.#castles[player]?.health.setText(String(baseHealth));
    });

    this.#selection.setVisible(selected !== null);
    if (selected !== null) {
      const { x, y } = placePosition(selected);
      this.#selection.setPosition(x, y);
    }

    for (const element of ELEMENTS) this.#updateSite(element, own, rules);
    this.#gatherers.update(own, rules, gatherer);
    const chosen = own.gatherers.find(({ id }) => id === gatherer);
    for (const element of ELEMENTS) {
      this.#destinations[element].setVisible(chosen !== undefined && chosen.at !== element);
    }
    this.#plots.forEach((plot, slot) => {
      this.#updatePlot(plot, slot, own, rules);
    });
    this.#updateChampion(own, clock, rules);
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
      const { health: full } = combatStats('champion', own.champion, rules);
      status.setText(`${health}/${full}`);
    } else {
      const first = clock <= (rules.ascensions.times[0] ?? 0);
      status.setText(`${first ? 'In' : 'Back in'} ${formatSeconds(ticksUntilReturn)}`);
    }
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
    const type = building?.type ?? null;
    if (plot.shown !== type) this.#redrawPlot(plot, slot, type);
    if (building === null) return;
    const { interval } = buildingStats(building.type, own, rules);
    plot.progress.setScale(1 - building.ticksUntilDone / interval, 1);
  }

  #redrawPlot(plot: PlotView, slot: number, type: UnitType | null): void {
    const position = placePosition(slot);
    plot.shown = type;
    plot.art?.destroy();
    plot.plus.setVisible(type === null);
    plot.bar.setVisible(type !== null);
    plot.progress.setVisible(type !== null);
    plot.art = addLandArt(this.#scene, type ?? 'emptyPlot').setPosition(
      position.x,
      position.y + DOORSTEP,
    );
    // New objects are drawn on top, so move this one down to the labels of its plot.
    this.#scene.children.moveBelow(plot.art, plot.plus);
  }
}
