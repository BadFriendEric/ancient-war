import type { GameObjects, Scene } from 'phaser';
import {
  DEFAULT_RULES,
  LANE_LENGTH,
  type PlayerId,
  type PlayerView,
  UNIT_TYPES,
  type UnitType,
} from '../sim';
import { stackUnits } from './stacks';
import { COLORS, PLAYER_COLORS, textStyle } from './style';
import { addUnitShape } from './unitShapes';

const LEFT = 130;
const RIGHT = 1150;
const Y = 195;
const HEIGHT = 110;
/** Width of the widest unit shape, in lane units. */
const SPACING = (40 / (RIGHT - LEFT)) * LANE_LENGTH;

interface StackView {
  shape: GameObjects.Shape;
  count: GameObjects.Text;
}

interface Side {
  player: PlayerId;
  territory: GameObjects.Rectangle;
  frontHealth: GameObjects.Rectangle;
  /** Reused every frame, by unit type. */
  stacks: Record<UnitType, StackView[]>;
  /** Each unit's position on the last two ticks, for smooth movement. */
  positions: Map<number, { previous: number; current: number }>;
}

/** Draws the battle on one line. A unit's distance from its base is all that matters. */
export class LaneView {
  readonly #scene: Scene;
  readonly #sides: readonly [Side, Side];

  constructor(scene: Scene) {
    this.#scene = scene;
    scene.add.rectangle((LEFT + RIGHT) / 2, Y, RIGHT - LEFT, HEIGHT, COLORS.panel);
    this.#sides = [this.#createSide(0), this.#createSide(1)];
  }

  /** Call after every simulation tick. */
  recordTick(view: PlayerView): void {
    for (const [side, { units }] of this.#withUnits(view)) {
      const positions = new Map<number, { previous: number; current: number }>();
      for (const { id, progress } of units) {
        const previous = side.positions.get(id)?.current ?? progress;
        positions.set(id, { previous, current: progress });
      }
      side.positions = positions;
    }
  }

  /** Call every frame. `alpha` is how far time is between the last tick and the next. */
  draw(view: PlayerView, alpha: number): void {
    for (const [side, { units }] of this.#withUnits(view)) {
      const moving = units.map(({ id, type, progress }) => {
        const { previous, current } = side.positions.get(id) ?? {
          previous: progress,
          current: progress,
        };
        return { type, progress: previous + (current - previous) * alpha };
      });
      this.#drawStacks(side, stackUnits(moving, SPACING));

      const front = Math.max(0, ...moving.map(({ progress }) => progress));
      side.territory.setScale(front / LANE_LENGTH, 1);
      this.#drawFrontHealth(side, units);
    }
  }

  #withUnits({ own, enemy }: PlayerView) {
    return [
      [this.#sides[0], own],
      [this.#sides[1], enemy],
    ] as const;
  }

  #createSide(player: PlayerId): Side {
    const color = PLAYER_COLORS[player];
    const edge = player === 0 ? LEFT : RIGHT;
    const territory = this.#scene.add
      .rectangle(edge, Y, RIGHT - LEFT, HEIGHT, color, 0.22)
      .setOrigin(player, 0.5);
    this.#scene.add.rectangle(edge, Y, 100, HEIGHT + 20, color).setOrigin(1 - player, 0.5);
    return {
      player,
      territory,
      frontHealth: this.#scene.add.rectangle(0, Y + 38, 40, 8, color).setOrigin(0, 0.5),
      stacks: { melee: [], ranged: [], armored: [], antiArmor: [] },
      positions: new Map(),
    };
  }

  /** Units are drawn just behind their real position, so that enemies in contact don't overlap. */
  #x(player: PlayerId, progress: number): number {
    const along = ((progress - SPACING / 2) / LANE_LENGTH) * (RIGHT - LEFT);
    return player === 0 ? LEFT + along : RIGHT - along;
  }

  #drawStacks(side: Side, stacks: ReturnType<typeof stackUnits>): void {
    const used: Record<UnitType, number> = { melee: 0, ranged: 0, armored: 0, antiArmor: 0 };
    for (const { type, count, progress } of stacks) {
      const view = (side.stacks[type][used[type]] ??= this.#createStack(side.player, type));
      used[type] += 1;
      const x = this.#x(side.player, progress);
      view.shape.setPosition(x, Y).setVisible(true);
      view.count
        .setPosition(x, Y - 36)
        .setText(`x${count}`)
        .setVisible(count > 1);
    }
    for (const type of UNIT_TYPES) {
      for (const view of side.stacks[type].slice(used[type])) {
        view.shape.setVisible(false);
        view.count.setVisible(false);
      }
    }
  }

  #createStack(player: PlayerId, type: UnitType): StackView {
    return {
      shape: addUnitShape(this.#scene, type, PLAYER_COLORS[player], player),
      count: this.#scene.add.text(0, 0, '', textStyle(24)).setOrigin(0.5),
    };
  }

  /** Everyone attacks the unit in front, so it is the one whose health matters. */
  #drawFrontHealth(side: Side, units: PlayerView['own']['units']): void {
    const front = units.reduce<(typeof units)[number] | undefined>(
      (best, unit) => (best === undefined || unit.progress > best.progress ? unit : best),
      undefined,
    );
    side.frontHealth.setVisible(front !== undefined);
    if (front === undefined) return;
    const share = front.health / DEFAULT_RULES.units[front.type].health;
    side.frontHealth.setX(this.#x(side.player, front.progress) - 20).setScale(share, 1);
  }
}
