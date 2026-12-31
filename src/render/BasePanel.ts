import type { GameObjects, Scene } from 'phaser';
import {
  canApply,
  type Command,
  DEFAULT_RULES,
  harvesterPrice,
  type PlayerView,
  refund,
  type Resource,
  type Resources,
  UNIT_TYPES,
  type UnitType,
} from '../sim';
import { Button } from './Button';
import { COLORS, PLAYER_COLORS, textStyle } from './style';
import { addUnitShape, UNIT_NAMES } from './unitShapes';

const RESOURCES: readonly Resource[] = ['food', 'iron'];
export const RESOURCE_NAMES: Record<Resource, string> = { food: 'Food', iron: 'Iron' };

const TOP = 310;
const SLOT = { x: 440, width: 125, height: 190, gap: 12 };
const BUILD = { x: 30, y: 545, width: 290, height: 150, gap: 20 };

interface SlotView {
  button: Button;
  shapes: Record<UnitType, GameObjects.Shape>;
  progress: GameObjects.Rectangle;
}

/** Your own land: harvesters, buildings and everything you can buy. */
export class BasePanel {
  readonly #harvesterRows: Record<Resource, { move: Button; buy: Button; count: GameObjects.Text }>;
  readonly #slots: SlotView[];
  readonly #buildButtons: { unit: UnitType; button: Button; shape: GameObjects.Shape }[];
  /** The slot waiting for a second tap to confirm its sale. */
  #selling: number | null = null;

  constructor(scene: Scene, send: (command: Command) => void) {
    scene.add.text(30, TOP - 40, 'Harvesters', textStyle());
    scene.add.text(SLOT.x, TOP - 40, 'Buildings', textStyle());

    const createRow = (resource: Resource, y: number) => ({
      count: scene.add.text(30, y + 45, '', textStyle()).setOrigin(0, 0.5),
      move: new Button(scene, { x: 140, y, width: 125, height: 90 }, () => {
        send({ type: 'moveHarvester', to: resource });
      }),
      buy: new Button(scene, { x: 275, y, width: 125, height: 90 }, () => {
        send({ type: 'buyHarvester', resource });
      }),
    });
    this.#harvesterRows = { food: createRow('food', TOP), iron: createRow('iron', TOP + 100) };

    this.#slots = Array.from({ length: DEFAULT_RULES.buildingSlots }, (_, slot) =>
      this.#createSlot(scene, slot, send),
    );

    this.#buildButtons = UNIT_TYPES.map((unit, index) => {
      const x = BUILD.x + index * (BUILD.width + BUILD.gap);
      const button = new Button(scene, { ...BUILD, x }, () => {
        this.#selling = null;
        send({ type: 'build', unit });
      });
      const shape = addUnitShape(scene, unit, PLAYER_COLORS[0]).setPosition(x + 36, BUILD.y + 34);
      return { unit, button, shape };
    });
  }

  update({ own }: PlayerView, playing: boolean): void {
    const can = (command: Command) => playing && canApply(own, command, DEFAULT_RULES);
    const price = harvesterPrice(own.harvestersBought, DEFAULT_RULES);

    for (const resource of RESOURCES) {
      const { count, move, buy } = this.#harvesterRows[resource];
      count.setText(`${RESOURCE_NAMES[resource]}\nx${own.harvesters[resource]}`);
      move.update('Move 1\nhere', can({ type: 'moveHarvester', to: resource }));
      buy.update(`Buy 1\n${price} Food`, can({ type: 'buyHarvester', resource }));
    }

    this.#slots.forEach((view, slot) => {
      const building = own.buildings[slot] ?? null;
      if (building === null && this.#selling === slot) this.#selling = null;
      this.#updateSlot(view, building, this.#selling === slot, playing);
    });

    for (const { unit, button, shape } of this.#buildButtons) {
      const { buildingCost, strongAgainst } = DEFAULT_RULES.units[unit];
      const enabled = can({ type: 'build', unit });
      button.update(
        `${UNIT_NAMES[unit]}\n${describe(buildingCost)}\nBeats ${UNIT_NAMES[strongAgainst].toLowerCase()}`,
        enabled,
      );
      shape.setAlpha(enabled ? 1 : 0.5);
    }
  }

  #createSlot(scene: Scene, slot: number, send: (command: Command) => void): SlotView {
    const x = SLOT.x + slot * (SLOT.width + SLOT.gap);
    const button = new Button(
      scene,
      { x, y: TOP, width: SLOT.width, height: SLOT.height, labelY: 120 },
      () => {
        if (this.#selling === slot) {
          send({ type: 'sell', slot });
          this.#selling = null;
        } else {
          this.#selling = slot;
        }
      },
    );
    const createShape = (unit: UnitType) =>
      addUnitShape(scene, unit, PLAYER_COLORS[0]).setPosition(x + SLOT.width / 2, TOP + 45);
    return {
      button,
      shapes: {
        melee: createShape('melee'),
        ranged: createShape('ranged'),
        armored: createShape('armored'),
        antiArmor: createShape('antiArmor'),
      },
      progress: scene.add
        .rectangle(x + 10, TOP + SLOT.height - 14, SLOT.width - 20, 8, PLAYER_COLORS[0])
        .setOrigin(0, 0.5),
    };
  }

  #updateSlot(
    { button, shapes, progress }: SlotView,
    building: PlayerView['own']['buildings'][number],
    selling: boolean,
    playing: boolean,
  ): void {
    for (const unit of UNIT_TYPES) shapes[unit].setVisible(building?.unit === unit);
    progress.setVisible(building !== null);
    if (building === null) {
      button.update('Empty', false);
      return;
    }
    const { spawnInterval } = DEFAULT_RULES.units[building.unit];
    progress.setScale(1 - building.ticksUntilSpawn / spawnInterval, 1);
    if (selling) {
      const returned = describe(refund(building.unit, DEFAULT_RULES)).replace(', ', '\n');
      button.update(`Sell for\n${returned}`, playing, COLORS.selected);
    } else {
      button.update(UNIT_NAMES[building.unit], playing);
    }
  }
}

function describe(cost: Readonly<Resources>): string {
  return RESOURCES.filter((resource) => cost[resource] > 0)
    .map((resource) => `${cost[resource]} ${RESOURCE_NAMES[resource]}`)
    .join(', ');
}
