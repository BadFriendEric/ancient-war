import { type GameObjects, Input, type Scene } from 'phaser';
import {
  buildingStats,
  type BuildingType,
  combatStats,
  type DeepReadonly,
  ELEMENTS,
  type ElementType,
  type PlayerView,
  type Rules,
} from '../sim';
import { addCurrencyIcon, addFavorIcon } from './currencyIcons';
import { formatSeconds } from './format';
import {
  BUILDING_SCALE,
  CASTLES,
  PLACE_AREA,
  type PlaceId,
  type Point,
  placePosition,
  PLACES,
  PLOTS,
  SITES,
} from './map';
import { drawCastle, drawEmptyPlot, drawHut, drawShrine, drawWorkers } from './scenery';
import { DRAW_SITE } from './sites';
import { COLORS, outlinedTextStyle, PLAYER_COLORS } from './style';
import { addUnitArt } from './unitArt';

const ROOFS = { units: 0x3a6ea8, champion: 0xa37a22 };
const BAR_WIDTH = 64;
const ORIGIN = { x: 0, y: 0 };

interface PlotView {
  /** What is drawn now. `undefined` before the first update. */
  shown: BuildingType | null | undefined;
  art: GameObjects.Graphics;
  emblem: GameObjects.Shape | GameObjects.Image | null;
  plus: GameObjects.Text;
  bar: GameObjects.Rectangle;
  progress: GameObjects.Rectangle;
}

interface SiteView {
  shown: number;
  gatherers: GameObjects.Graphics;
  count: GameObjects.Text;
}

/** Your castle and buildings, and the enemy's castle. Tapping a place selects it. */
export class LandView {
  readonly #scene: Scene;
  readonly #castles: { fill: GameObjects.Rectangle; health: GameObjects.Text }[];
  readonly #selection: GameObjects.Rectangle;
  readonly #plots: PlotView[];
  readonly #sites: Record<ElementType, SiteView>;
  readonly #champion: { levels: GameObjects.Text; status: GameObjects.Text };

  constructor(scene: Scene, select: (id: PlaceId) => void) {
    this.#scene = scene;
    this.#selection = scene.add
      .rectangle(0, 0, PLACE_AREA.width, PLACE_AREA.height, 0xffffff, 0.2)
      .setRounded(12)
      .setStrokeStyle(3, COLORS.highlight);

    this.#castles = CASTLES.map(({ x, y }, player) => {
      const color = PLAYER_COLORS[player] ?? COLORS.neutral;
      drawCastle(this.#artAt({ x, y }), ORIGIN, color);
      scene.add.rectangle(x, y + 64, 104, 16, COLORS.shade);
      return {
        fill: scene.add.rectangle(x - 50, y + 64, 100, 12, color).setOrigin(0, 0.5),
        health: scene.add.text(x, y + 88, '', outlinedTextStyle(24)).setOrigin(0.5),
      };
    });

    const { champion } = PLACES;
    drawHut(this.#artAt(champion), ORIGIN, ROOFS.champion);
    addUnitArt(scene, 'champion', 0, 0.35).setPosition(champion.x, champion.y + 28);
    const label = (x: number, y: number, color?: string) =>
      scene.add.text(x, y, '', outlinedTextStyle(24, color)).setOrigin(0.5);
    this.#champion = {
      levels: label(champion.x, champion.y - 58, COLORS.highlightText),
      status: label(champion.x, champion.y + 48),
    };

    const createSite = (element: ElementType): SiteView => {
      const { x, y } = SITES[element];
      DRAW_SITE[element](scene.add.graphics().setPosition(x, y));
      addCurrencyIcon(scene, element).setPosition(x - 16, y + 48);
      return {
        shown: -1,
        gatherers: scene.add.graphics(),
        count: label(x + 2, y + 48).setOrigin(0, 0.5),
      };
    };
    this.#sites = {
      fire: createSite('fire'),
      water: createSite('water'),
      earth: createSite('earth'),
      air: createSite('air'),
    };

    this.#plots = PLOTS.map(({ x, y }) => ({
      shown: undefined,
      art: this.#artAt({ x, y }),
      emblem: null,
      plus: scene.add.text(x, y + 11, '+', outlinedTextStyle(40)).setOrigin(0.5),
      bar: scene.add.rectangle(x, y + 40, BAR_WIDTH + 4, 12, COLORS.shade),
      progress: scene.add
        .rectangle(x - BAR_WIDTH / 2, y + 40, BAR_WIDTH, 8, COLORS.highlight)
        .setOrigin(0, 0.5),
    }));

    const places: PlaceId[] = ['champion', ...ELEMENTS, ...PLOTS.keys()];
    for (const id of places) {
      const { x, y } = placePosition(id);
      scene.add
        .zone(x, y, PLACE_AREA.width, PLACE_AREA.height)
        .setInteractive({ useHandCursor: true })
        .on(Input.Events.GAMEOBJECT_POINTER_DOWN, () => {
          select(id);
        });
    }
  }

  update(
    { clock, own, enemy }: PlayerView,
    rules: DeepReadonly<Rules>,
    selected: PlaceId | null,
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

    for (const element of ELEMENTS) this.#updateSite(element, own);
    this.#plots.forEach((plot, slot) => {
      this.#updatePlot(plot, slot, own.buildings[slot] ?? null, rules);
    });
    this.#updateChampion(own, clock, rules);
  }

  #updateChampion(own: PlayerView['own'], clock: number, rules: DeepReadonly<Rules>): void {
    const { levels, ticksUntilReturn } = own.champion;
    const { levels: levelText, status } = this.#champion;
    levelText.setText(`F${levels.fighter} C${levels.commander}`);
    if (ticksUntilReturn === null) {
      const health = own.units.find(({ type }) => type === 'champion')?.health ?? 0;
      const { health: full } = combatStats('champion', levels, rules);
      status.setText(`${health}/${full}`);
    } else {
      const first = clock <= rules.champion.returnTicks;
      status.setText(`${first ? 'In' : 'Back in'} ${formatSeconds(ticksUntilReturn)}`);
    }
  }

  #updateSite(element: ElementType, { gatherers, walking }: PlayerView['own']): void {
    const view = this.#sites[element];
    const working = gatherers[element];
    const onTheWay = walking.filter(({ to }) => to === element).length;
    view.count.setText(onTheWay > 0 ? `${working} +${onTheWay}` : String(working));
    if (view.shown === working) return;
    view.shown = working;
    view.gatherers.clear();
    const { x, y } = SITES[element];
    drawWorkers(view.gatherers, { x, y: y - 14 }, working, PLAYER_COLORS[0]);
  }

  /** Graphics to draw a building in, around 0,0. */
  #artAt({ x, y }: Point): GameObjects.Graphics {
    return this.#scene.add.graphics().setPosition(x, y).setScale(BUILDING_SCALE);
  }

  #updatePlot(
    plot: PlotView,
    slot: number,
    building: PlayerView['own']['buildings'][number],
    rules: DeepReadonly<Rules>,
  ): void {
    const type = building?.type ?? null;
    if (plot.shown !== type) this.#redrawPlot(plot, slot, type);
    if (building === null) return;
    const { interval } = buildingStats(building.type, rules);
    plot.progress.setScale(1 - building.ticksUntilDone / interval, 1);
  }

  #redrawPlot(plot: PlotView, slot: number, type: BuildingType | null): void {
    const position = placePosition(slot);
    plot.shown = type;
    plot.art.clear();
    plot.emblem?.destroy();
    plot.emblem = null;
    plot.plus.setVisible(type === null);
    plot.bar.setVisible(type !== null);
    plot.progress.setVisible(type !== null);
    if (type === null) {
      drawEmptyPlot(plot.art, ORIGIN);
    } else if (type === 'shrine') {
      drawShrine(plot.art, ORIGIN);
      plot.emblem = addFavorIcon(this.#scene, 24).setPosition(position.x, position.y - 24);
    } else {
      drawHut(plot.art, ORIGIN, ROOFS.units);
      plot.emblem = addUnitArt(this.#scene, type, 0, 0.55).setPosition(position.x, position.y + 28);
    }
    // New objects are drawn on top, so move this one down to the building it belongs to.
    if (plot.emblem !== null) this.#scene.children.moveAbove(plot.emblem, plot.art);
  }
}
