import type { GameObjects, Scene } from 'phaser';
import {
  canApply,
  type Command,
  DEFAULT_RULES,
  harvesterPrice,
  type PlayerView,
  refund,
  type Resource,
  UNIT_TYPES,
  type UnitType,
} from '../sim';
import { Button } from './Button';
import { formatResources, RESOURCE_NAMES, RESOURCES } from './format';
import { COLORS, PLAYER_COLORS, textStyle } from './style';
import { addUnitArt, UNIT_NAMES } from './unitArt';

const TOP = 310;
const SLOT = { x: 440, width: 104, height: 90, gap: 10, columns: 3 };
const BUILD = { x: 30, y: 540, width: 190, height: 165, gap: 10, labelY: 98 };

interface SlotView {
  button: Button;
  pictures: Record<UnitType, GameObjects.Image>;
  progress: GameObjects.Rectangle;
}

/** Your own land: harvesters, buildings and everything you can buy. */
export class BasePanel {
  readonly #harvesterRows: Record<Resource, { move: Button; buy: Button; count: GameObjects.Text }>;
  readonly #slots: SlotView[];
  readonly #buildButtons: { unit: UnitType; button: Button; picture: GameObjects.Image }[];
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
      const picture = addUnitArt(scene, unit, 0, 0.8).setPosition(
        x + BUILD.width / 2,
        BUILD.y + 40,
      );
      return { unit, button, picture };
    });
  }

  update(view: PlayerView, playing: boolean): void {
    const { own } = view;
    const can = (command: Command) => playing && canApply(view, command, DEFAULT_RULES);
    const price = harvesterPrice(own.harvestersBought, DEFAULT_RULES);

    for (const resource of RESOURCES) {
      const { count, move, buy } = this.#harvesterRows[resource];
      count.setText(`${RESOURCE_NAMES[resource]}\nx${own.harvesters[resource]}`);
      move.update('Move 1\nhere', can({ type: 'moveHarvester', to: resource }));
      buy.update(`Buy 1\n${price} Food`, can({ type: 'buyHarvester', resource }));
    }

    this.#slots.forEach((slotView, slot) => {
      const building = own.buildings[slot] ?? null;
      if (building === null && this.#selling === slot) this.#selling = null;
      this.#updateSlot(slotView, building, this.#selling === slot, playing);
    });

    for (const { unit, button, picture } of this.#buildButtons) {
      const { buildingCost, strongAgainst } = DEFAULT_RULES.units[unit];
      const enabled = can({ type: 'build', unit });
      button.update(
        `${UNIT_NAMES[unit]}\n${formatResources(buildingCost, '\n')}\nBeats ${UNIT_NAMES[strongAgainst].toLowerCase()}`,
        enabled,
      );
      picture.setAlpha(enabled ? 1 : 0.5);
    }
  }

  #createSlot(scene: Scene, slot: number, send: (command: Command) => void): SlotView {
    const x = SLOT.x + (slot % SLOT.columns) * (SLOT.width + SLOT.gap);
    const y = TOP + Math.floor(slot / SLOT.columns) * (SLOT.height + SLOT.gap);
    const button = new Button(scene, { x, y, width: SLOT.width, height: SLOT.height }, () => {
      if (this.#selling === slot) {
        send({ type: 'sell', slot });
        this.#selling = null;
      } else {
        this.#selling = slot;
      }
    });
    const createPicture = (unit: UnitType) =>
      addUnitArt(scene, unit, 0, 0.8).setPosition(x + SLOT.width / 2, y + 70);
    return {
      button,
      pictures: {
        melee: createPicture('melee'),
        ranged: createPicture('ranged'),
        armored: createPicture('armored'),
        antiArmor: createPicture('antiArmor'),
      },
      progress: scene.add
        .rectangle(x + 10, y + SLOT.height - 12, SLOT.width - 20, 8, PLAYER_COLORS[0])
        .setOrigin(0, 0.5),
    };
  }

  #updateSlot(
    { button, pictures, progress }: SlotView,
    building: PlayerView['own']['buildings'][number],
    selling: boolean,
    playing: boolean,
  ): void {
    for (const unit of UNIT_TYPES) pictures[unit].setVisible(!selling && building?.unit === unit);
    progress.setVisible(!selling && building !== null);
    if (building === null) {
      button.update('Empty', false);
      return;
    }
    const { spawnInterval } = DEFAULT_RULES.units[building.unit];
    progress.setScale(1 - building.ticksUntilSpawn / spawnInterval, 1);
    if (selling) {
      const returned = formatResources(refund(building.unit, DEFAULT_RULES), '\n');
      button.update(`Sell for\n${returned}`, playing, COLORS.selected);
    } else {
      button.update('', playing);
    }
  }
}
