import { type GameObjects, Input, type Scene } from 'phaser';
import {
  buildingStats,
  type BuildingType,
  combatStats,
  DEFAULT_RULES,
  type PlayerView,
  type UnitType,
} from '../sim';
import { formatSeconds } from './format';
import { CASTLES, PLACE_AREA, type PlaceId, placePosition, PLACES, PLOTS } from './map';
import {
  drawCastle,
  drawEmptyPlot,
  drawFarm,
  drawHut,
  drawMine,
  drawShrine,
  drawWorkers,
} from './scenery';
import { COLORS, outlinedTextStyle, PLAYER_COLORS } from './style';
import { addFavorIcon, addUnitShape } from './unitShapes';

const ROOFS = { units: 0x3a6ea8, champion: 0xa37a22 };
const BAR_WIDTH = 72;

interface PlotView {
  /** What is drawn now. `undefined` before the first update. */
  shown: BuildingType | null | undefined;
  art: GameObjects.Graphics;
  emblem: GameObjects.Shape | null;
  plus: GameObjects.Text;
  bar: GameObjects.Rectangle;
  progress: GameObjects.Rectangle;
}

interface WorkplaceView {
  shown: number;
  art: GameObjects.Graphics;
  count: GameObjects.Text;
}

/** Your castle and buildings, and the enemy's castle. Tapping a place selects it. */
export class LandView {
  readonly #scene: Scene;
  readonly #castles: { fill: GameObjects.Rectangle; health: GameObjects.Text }[];
  readonly #selection: GameObjects.Rectangle;
  readonly #plots: PlotView[];
  readonly #workplaces: Record<'farm' | 'mine', WorkplaceView>;
  readonly #champion: { levels: GameObjects.Text; status: GameObjects.Text };

  constructor(scene: Scene, select: (id: PlaceId) => void) {
    this.#scene = scene;
    this.#selection = scene.add
      .rectangle(0, 0, PLACE_AREA.width, PLACE_AREA.height, 0xffffff, 0.2)
      .setRounded(12)
      .setStrokeStyle(3, COLORS.highlight);

    this.#castles = CASTLES.map(({ x, y }, player) => {
      const color = PLAYER_COLORS[player] ?? COLORS.neutral;
      drawCastle(scene.add.graphics(), { x, y }, color);
      scene.add.rectangle(x, y + 64, 104, 16, COLORS.shade);
      return {
        fill: scene.add.rectangle(x - 50, y + 64, 100, 12, color).setOrigin(0, 0.5),
        health: scene.add.text(x, y + 88, '', outlinedTextStyle(24)).setOrigin(0.5),
      };
    });

    const { champion, farm, mine } = PLACES;
    drawHut(scene.add.graphics(), champion, ROOFS.champion);
    addUnitShape(scene, 'champion', PLAYER_COLORS[0])
      .setPosition(champion.x, champion.y + 10)
      .setScale(0.75);
    const label = (x: number, y: number, color?: string) =>
      scene.add.text(x, y, '', outlinedTextStyle(24, color)).setOrigin(0.5);
    this.#champion = {
      levels: label(champion.x, champion.y - 68, COLORS.highlightText),
      status: label(champion.x, champion.y + 54),
    };

    const createWorkplace = ({ x, y }: { x: number; y: number }): WorkplaceView => ({
      shown: -1,
      art: scene.add.graphics(),
      count: label(x, y + 64),
    });
    this.#workplaces = { farm: createWorkplace(farm), mine: createWorkplace(mine) };

    this.#plots = PLOTS.map(({ x, y }) => ({
      shown: undefined,
      art: scene.add.graphics(),
      emblem: null,
      plus: scene.add.text(x, y + 13, '+', outlinedTextStyle(40)).setOrigin(0.5),
      bar: scene.add.rectangle(x, y + 44, BAR_WIDTH + 4, 12, COLORS.shade),
      progress: scene.add
        .rectangle(x - BAR_WIDTH / 2, y + 44, BAR_WIDTH, 8, COLORS.highlight)
        .setOrigin(0, 0.5),
    }));

    const places: PlaceId[] = ['champion', 'farm', 'mine', ...PLOTS.keys()];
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

  update({ clock, own, enemy }: PlayerView, selected: PlaceId | null): void {
    [own, enemy].forEach(({ baseHealth }, player) => {
      this.#castles[player]?.fill.setScale(baseHealth / DEFAULT_RULES.baseHealth, 1);
      this.#castles[player]?.health.setText(String(baseHealth));
    });

    this.#selection.setVisible(selected !== null);
    if (selected !== null) {
      const { x, y } = placePosition(selected);
      this.#selection.setPosition(x, y);
    }

    this.#updateWorkplace('farm', own.harvesters.food);
    this.#updateWorkplace('mine', own.harvesters.iron);
    this.#plots.forEach((plot, slot) => {
      this.#updatePlot(plot, slot, own.buildings[slot] ?? null);
    });
    this.#updateChampion(own, clock);
  }

  #updateChampion(own: PlayerView['own'], clock: number): void {
    const { levels, ticksUntilReturn } = own.champion;
    const { levels: levelText, status } = this.#champion;
    levelText.setText(`F${levels.fighter} C${levels.commander}`);
    if (ticksUntilReturn === null) {
      const health = own.units.find(({ type }) => type === 'champion')?.health ?? 0;
      const { health: full } = combatStats('champion', levels, DEFAULT_RULES);
      status.setText(`${health}/${full}`);
    } else {
      const first = clock <= DEFAULT_RULES.champion.returnTicks;
      status.setText(`${first ? 'In' : 'Back in'} ${formatSeconds(ticksUntilReturn)}`);
    }
  }

  #updateWorkplace(id: 'farm' | 'mine', workers: number): void {
    const view = this.#workplaces[id];
    if (view.shown === workers) return;
    view.shown = workers;
    view.count.setText(String(workers));
    view.art.clear();
    (id === 'farm' ? drawFarm : drawMine)(view.art, PLACES[id]);
    drawWorkers(view.art, PLACES[id], workers, PLAYER_COLORS[0]);
  }

  #updatePlot(
    plot: PlotView,
    slot: number,
    building: PlayerView['own']['buildings'][number],
  ): void {
    const type = building?.type ?? null;
    if (plot.shown !== type) this.#redrawPlot(plot, slot, type);
    if (building === null) return;
    const { interval } = buildingStats(building.type, DEFAULT_RULES);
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
      drawEmptyPlot(plot.art, position);
    } else if (type === 'shrine') {
      drawShrine(plot.art, position);
      plot.emblem = addFavorIcon(this.#scene, 28).setPosition(position.x, position.y - 28);
    } else {
      drawHut(plot.art, position, ROOFS.units);
      plot.emblem = this.#unitEmblem(type).setPosition(position.x, position.y + 11);
    }
    // New objects are drawn on top, so move this one down to the building it belongs to.
    if (plot.emblem !== null) this.#scene.children.moveAbove(plot.emblem, plot.art);
  }

  #unitEmblem(type: UnitType): GameObjects.Shape {
    return addUnitShape(this.#scene, type, PLAYER_COLORS[0]).setScale(0.9);
  }
}
