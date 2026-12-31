import type { GameObjects, Scene } from 'phaser';
import {
  type Ability,
  type ChampionLevels,
  type CombatantType,
  combatStats,
  DEFAULT_RULES,
  LANE_LENGTH,
  type PlayerId,
  type PlayerView,
  UNIT_TYPES,
} from '../sim';
import { ABILITY_INFO } from './abilityInfo';
import { formatSeconds } from './format';
import { type Stack, stackUnits } from './stacks';
import { COLORS, PLAYER_COLORS, textStyle } from './style';
import { addUnitArt } from './unitArt';

const LEFT = 130;
const RIGHT = 1150;
const Y = 195;
const HEIGHT = 110;
const FEET_Y = Y + 34;
const UNIT_SCALE = 0.8;
const COMBATANTS: readonly CombatantType[] = [...UNIT_TYPES, 'champion'];
/** Room for the widest ordinary unit, in lane units. */
const SPACING = (44 / (RIGHT - LEFT)) * LANE_LENGTH;

const FLASH_MS = 900;

const NO_LEVELS: ChampionLevels = { fighter: 0, commander: 0 };

type Units = PlayerView['own']['units'];
type Levels = Readonly<ChampionLevels> | null;

interface StackView {
  picture: GameObjects.Image;
  count: GameObjects.Text;
}

interface Side {
  player: PlayerId;
  territory: GameObjects.Rectangle;
  frontHealth: GameObjects.Rectangle;
  championHealth: GameObjects.Rectangle;
  championLevels: GameObjects.Text;
  /** Shows how far a commander's bonus reaches. */
  reach: GameObjects.Rectangle;
  /** Where the champion was last seen on screen. */
  championX: number;
  /** Shows an ability being used: the area it reaches, and its name. */
  flash: GameObjects.Rectangle;
  flashName: GameObjects.Text;
  lastUses: Map<Ability, number>;
  /** Reused every frame, by unit type. */
  stacks: Record<CombatantType, StackView[]>;
  /** Each unit's position on the last two ticks, for smooth movement. */
  positions: Map<number, { previous: number; current: number }>;
}

/** Draws the battle on one line. A unit's distance from its base is all that matters. */
export class LaneView {
  readonly #scene: Scene;
  readonly #sides: readonly [Side, Side];
  readonly #countdown: GameObjects.Text;

  constructor(scene: Scene) {
    this.#scene = scene;
    scene.add.rectangle((LEFT + RIGHT) / 2, Y, RIGHT - LEFT, HEIGHT, COLORS.road);
    this.#sides = [this.#createSide(0), this.#createSide(1)];
    this.#countdown = scene.add.text(0, 0, '', {
      ...textStyle(28),
      align: 'center',
    });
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
      const stacks = stackUnits(moving, SPACING);
      this.#drawStacks(side, stacks);

      const front = Math.max(0, ...moving.map(({ progress }) => progress));
      side.territory.setScale(front / LANE_LENGTH, 1);
      const levels = side.player === 0 ? view.own.champion.levels : view.enemy.championLevels;
      this.#drawFrontHealth(side, units, levels);
      this.#drawChampion(side, units, stacks, levels);
      this.#flashNewUses(
        side,
        side.player === 0 ? view.own.champion.abilities : view.enemy.abilities,
      );
    }
    this.#drawCountdown(view);
  }

  /** Both champions arrive together at the start. Later, you only know when yours returns. */
  #drawCountdown({ clock, own }: PlayerView): void {
    const { ticksUntilReturn } = own.champion;
    this.#countdown.setVisible(ticksUntilReturn !== null);
    if (ticksUntilReturn === null) return;
    const time = formatSeconds(ticksUntilReturn);
    if (clock <= DEFAULT_RULES.champion.returnTicks) {
      this.#countdown
        .setText(ticksUntilReturn > 0 ? `Champions arrive in ${time}` : 'Champions are arriving')
        .setOrigin(0.5)
        .setPosition((LEFT + RIGHT) / 2, Y - 74);
    } else {
      this.#countdown
        .setText(`Back in ${time}`)
        .setOrigin(0.5)
        .setPosition(LEFT - 50, Y - 84);
    }
  }

  #flashNewUses(side: Side, abilities: PlayerView['enemy']['abilities']): void {
    for (const { type, lastUsed } of abilities) {
      if (lastUsed === null || side.lastUses.get(type) === lastUsed) continue;
      side.lastUses.set(type, lastUsed);
      // It only affects your resources, which already show the change.
      if (type === 'warChest') continue;

      const { from, to } = this.#reach(side.championX, DEFAULT_RULES.abilities.range);
      const { name, color } = ABILITY_INFO[type];
      const { flash, flashName } = side;
      flash
        .setFillStyle(color)
        .setX((from + to) / 2)
        .setScale((to - from) / 100, 1)
        .setAlpha(0.75);
      const nameX = Math.min(RIGHT - 90, Math.max(LEFT + 90, side.championX));
      flashName
        .setText(name)
        .setPosition(nameX, side.player === 0 ? Y - 28 : Y + 28)
        .setAlpha(1);
      this.#scene.tweens.killTweensOf([flash, flashName]);
      this.#scene.tweens.add({ targets: [flash, flashName], alpha: 0, duration: FLASH_MS });
    }
  }

  /** The part of the lane within this distance of a point, on screen. */
  #reach(x: number, distance: number): { from: number; to: number } {
    const width = (distance / LANE_LENGTH) * (RIGHT - LEFT);
    return { from: Math.max(LEFT, x - width), to: Math.min(RIGHT, x + width) };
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
    const reach = this.#scene.add.rectangle(0, Y, 100, HEIGHT, 0xf0c04a, 0.12);
    const createHealth = () => this.#scene.add.rectangle(0, Y + 42, 40, 8, color).setOrigin(0, 0.5);
    const territory = this.#scene.add
      .rectangle(edge, Y, RIGHT - LEFT, HEIGHT, color, 0.22)
      .setOrigin(player, 0.5);
    this.#scene.add.rectangle(edge, Y, 100, HEIGHT + 20, color).setOrigin(1 - player, 0.5);
    return {
      player,
      territory,
      frontHealth: createHealth(),
      championHealth: createHealth(),
      championLevels: this.#scene.add.text(0, 0, '', textStyle(24, '#f0c04a')).setOrigin(0.5),
      reach,
      championX: edge,
      flash: this.#scene.add.rectangle(0, Y, 100, HEIGHT).setAlpha(0).setDepth(0.5),
      flashName: this.#scene.add
        .text(0, 0, '', { ...textStyle(32), stroke: '#14161c', strokeThickness: 6 })
        .setOrigin(0.5)
        .setAlpha(0)
        .setDepth(0.6),
      lastUses: new Map(),
      stacks: { melee: [], ranged: [], armored: [], antiArmor: [], champion: [] },
      positions: new Map(),
    };
  }

  /** Units are drawn just behind their real position, so that enemies in contact don't overlap. */
  #x(player: PlayerId, progress: number): number {
    const along = ((progress - SPACING / 2) / LANE_LENGTH) * (RIGHT - LEFT);
    return player === 0 ? LEFT + along : RIGHT - along;
  }

  #drawStacks(side: Side, stacks: readonly Stack[]): void {
    const used: Record<CombatantType, number> = {
      melee: 0,
      ranged: 0,
      armored: 0,
      antiArmor: 0,
      champion: 0,
    };
    for (const { type, count, progress } of stacks) {
      const view = (side.stacks[type][used[type]] ??= this.#createStack(side.player, type));
      used[type] += 1;
      const x = this.#x(side.player, progress);
      view.picture.setPosition(x, FEET_Y).setVisible(true);
      view.count
        .setPosition(x, Y - 36)
        .setText(`x${count}`)
        .setVisible(count > 1);
    }
    for (const type of COMBATANTS) {
      for (const view of side.stacks[type].slice(used[type])) {
        view.picture.setVisible(false);
        view.count.setVisible(false);
      }
    }
  }

  #createStack(player: PlayerId, type: CombatantType): StackView {
    return {
      picture: addUnitArt(this.#scene, type, player, UNIT_SCALE),
      count: this.#scene.add
        .text(0, 0, '', { ...textStyle(24), stroke: '#14161c', strokeThickness: 5 })
        .setOrigin(0.5),
    };
  }

  /** Everyone attacks the unit in front, so it is the one whose health matters. */
  #drawFrontHealth(side: Side, units: Units, levels: Levels): void {
    const front = units.reduce<Units[number] | undefined>(
      (best, unit) => (best === undefined || unit.progress > best.progress ? unit : best),
      undefined,
    );
    // The champion has its own bar.
    const shown = front?.type === 'champion' ? undefined : front;
    this.#drawHealth(side.frontHealth, shown, this.#x(side.player, shown?.progress ?? 0), levels);
  }

  #drawChampion(side: Side, units: Units, stacks: readonly Stack[], levels: Levels): void {
    const champion = units.find((unit) => unit.type === 'champion');
    const stack = stacks.find(({ type }) => type === 'champion');
    const x = this.#x(side.player, stack?.progress ?? 0);
    this.#drawHealth(side.championHealth, champion, x, levels);
    if (champion !== undefined) side.championX = x;

    const { fighter, commander } = levels ?? NO_LEVELS;
    side.championLevels
      .setVisible(champion !== undefined && fighter + commander > 0)
      .setPosition(x, Y - 70)
      .setText(`F${fighter} C${commander}`);

    side.reach.setVisible(champion !== undefined && commander > 0);
    const { from, to } = this.#reach(x, DEFAULT_RULES.champion.commanderRange);
    side.reach.setX((from + to) / 2).setScale((to - from) / 100, 1);
  }

  #drawHealth(
    bar: GameObjects.Rectangle,
    unit: Units[number] | undefined,
    x: number,
    levels: Levels,
  ): void {
    bar.setVisible(unit !== undefined);
    if (unit === undefined) return;
    const { health } = combatStats(unit.type, levels ?? NO_LEVELS, DEFAULT_RULES);
    bar.setX(x - 20).setScale(unit.health / health, 1);
  }
}
