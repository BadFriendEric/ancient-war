import { type GameObjects, Math as PhaserMath, type Scene, TintModes } from 'phaser';
import {
  type Ability,
  type ChampionLevels,
  type CombatantType,
  combatStats,
  type DeepReadonly,
  LANE_LENGTH,
  type PlayerId,
  type PlayerView,
  type Rules,
  UNIT_TYPES,
} from '../sim';
import { ABILITY_INFO } from './abilityInfo';
import { BattleEffects, type Spot } from './effects/BattleEffects';
import { type Point, ROAD_WIDTH, roadPosition, roadSection, toLane } from './map';
import { depth, formation, type Stack, stackUnits } from './stacks';
import { COLORS, outlinedTextStyle, PLAYER_COLORS } from './style';
import { addUnitArt, IDLE_SECONDS, showMovement, UNIT_SCALE, walkLength } from './unitArt';
import { type Motion, movementOf, recordMotion } from './unitMotion';

const COMBATANTS: readonly CombatantType[] = [...UNIT_TYPES, 'champion'];
/** Distance between the rows of a group, and between the units in a row, in pixels. */
const ROW_SPACING = 36;
const SPACING = 26;
const ROW = toLane(ROW_SPACING);
/** From the middle of the road down to the feet of a unit walking there, in pixels. */
const FEET = 14;
/** Labels, from the middle of the road: above your units, above a champion, and below everyone. */
const ABOVE = -94;
const ABOVE_CHAMPION = -116;
const BELOW = 62;
/** The name of an ability. Lower for the enemy, because both can use one at the same time. */
const NAME = 96;
/** Up to this many units are easy to count without a number. */
const EASY_TO_COUNT = 6;
const FLASH_MS = 900;
/** Half the width and height of the ring at a unit's feet. */
const RING = { width: 24, height: 9 };
/** The champion and the armored unit need a wider ring. */
const WIDE = 1.5;
const SPIKES = 9;

/** Where the road meets each castle. */
const GATES = [gate(0), gate(1)] as const;

const NO_LEVELS: ChampionLevels = { fighter: 0, commander: 0 };

type Units = PlayerView['own']['units'];
type MovingUnit = Pick<Units[number], 'id' | 'type' | 'progress'>;
type Levels = Readonly<ChampionLevels> | null;

interface HealthBar {
  back: GameObjects.Rectangle;
  fill: GameObjects.Rectangle;
}

interface Side {
  player: PlayerId;
  /** Reused every frame, by unit type. */
  pictures: Record<CombatantType, GameObjects.Image[]>;
  counts: GameObjects.Text[];
  frontHealth: HealthBar;
  championHealth: HealthBar;
  championLevels: GameObjects.Text;
  /** Where the champion was last seen, as progress from its own castle. */
  championProgress: number;
  /** Shows an ability being used: the area it reaches, and its name. */
  flash: GameObjects.Graphics;
  flashName: GameObjects.Text;
  lastUses: Map<Ability, number>;
  /** What each unit did on the last two ticks, for smooth movement. */
  motions: Map<number, Motion>;
  /** Where the feet of each unit were drawn in the last frame, for the effects. */
  spots: Map<number, Spot>;
}

/** Draws the battle on the road. A unit's distance from its castle is all that matters. */
export class RoadView {
  readonly #scene: Scene;
  readonly #ground: GameObjects.Graphics;
  readonly #sides: readonly [Side, Side];
  readonly effects: BattleEffects;
  #rules!: DeepReadonly<Rules>;

  constructor(scene: Scene) {
    this.#scene = scene;
    // Below the castles, which stand on the ends of the road.
    this.#ground = scene.add.graphics({ lineJoin: 'round' }).setDepth(-0.5);
    this.#sides = [this.#createSide(0), this.#createSide(1)];
    this.effects = new BattleEffects(scene);
  }

  /** Call after every simulation tick. */
  recordTick(view: PlayerView, rules: DeepReadonly<Rules>): void {
    this.effects.recordTick(view, rules);
    for (const [side, { units }] of this.#withUnits(view)) {
      side.motions = new Map(
        units.map((unit) => [unit.id, recordMotion(unit, side.motions.get(unit.id))]),
      );
    }
  }

  /**
   * Call every frame. `alpha` is how far time is between the last tick and the next, and
   * `elapsed` the milliseconds of play since the last frame. Returns where the units are on screen.
   */
  draw(view: PlayerView, rules: DeepReadonly<Rules>, alpha: number, elapsed: number): Point[] {
    this.#rules = rules;
    this.effects.play([this.#sides[0].spots, this.#sides[1].spots], GATES, rules, elapsed);
    this.#ground.clear();
    return this.#withUnits(view).flatMap(([side, { units }]) => {
      const moving = units.map(({ id, type, progress }) => {
        const { previous, current } = side.motions.get(id) ?? {
          previous: progress,
          current: progress,
        };
        return { id, type, progress: previous + (current - previous) * alpha };
      });
      const stacks = stackUnits(moving, ROW);
      const isOwn = side.player === 0;
      const levels = isOwn ? view.own.champion.levels : view.enemy.championLevels;

      const front = Math.max(0, ...moving.map(({ progress }) => progress));
      if (front > 0) this.#paintRoad(side.player, 0, front, PLAYER_COLORS[side.player], 0.22);
      this.#drawStacks(side, stacks, alpha);
      this.#drawFrontHealth(side, units, stacks, levels);
      this.#drawChampion(side, units, stacks, levels);
      this.#flashNewUses(side, isOwn ? view.own.champion.abilities : view.enemy.abilities);
      return stacks.map(({ progress }) => roadPosition(side.player, progress));
    });
  }

  #withUnits({ own, enemy }: PlayerView) {
    return [
      [this.#sides[0], own],
      [this.#sides[1], enemy],
    ] as const;
  }

  #createSide(player: PlayerId): Side {
    const scene = this.#scene;
    const createHealth = (width: number): HealthBar => ({
      back: scene.add.rectangle(0, 0, width + 4, 12, COLORS.shade).setDepth(0.2),
      fill: scene.add
        .rectangle(0, 0, width, 8, PLAYER_COLORS[player])
        .setOrigin(0, 0.5)
        .setDepth(0.2),
    });
    const label = (size: number, color?: string) =>
      scene.add.text(0, 0, '', outlinedTextStyle(size, color)).setOrigin(0.5).setDepth(0.2);
    return {
      player,
      pictures: { melee: [], ranged: [], armored: [], antiArmor: [], champion: [] },
      counts: [],
      frontHealth: createHealth(36),
      championHealth: createHealth(60),
      championLevels: label(24, COLORS.highlightText),
      championProgress: 0,
      flash: scene.add.graphics({ lineJoin: 'round' }).setAlpha(0).setDepth(0.00008),
      flashName: label(32).setAlpha(0).setDepth(0.4),
      lastUses: new Map(),
      motions: new Map(),
      spots: new Map(),
    };
  }

  /** Colours part of the road, between two distances from a player's castle. */
  #paintRoad(player: PlayerId, from: number, to: number, color: number, alpha: number): void {
    strokeLine(this.#ground, roadSection(player, from, to), ROAD_WIDTH, color, alpha);
  }

  #drawStacks(side: Side, stacks: readonly Stack<MovingUnit>[], alpha: number): void {
    const { player, pictures } = side;
    const used: Record<CombatantType, number> = {
      melee: 0,
      ranged: 0,
      armored: 0,
      antiArmor: 0,
      champion: 0,
    };
    let numbers = 0;
    side.spots.clear();
    for (const stack of stacks) {
      const { type, count, progress, units } = stack;
      const drawn: Point[] = [];
      for (const [i, { back, across }] of formation(count).entries()) {
        const picture = (pictures[type][used[type]] ??= addUnitArt(
          this.#scene,
          type,
          player,
          UNIT_SCALE,
        ));
        used[type] += 1;
        // The front of the picture, not its middle, is where the unit really is.
        const middle = progress - (back + depth({ type, count: 1 }) / 2) * ROW;
        const { x, y } = roadPosition(player, middle, across * SPACING);
        // Whoever stands lower on the screen is closer, so they are drawn in front.
        const unit = units[i];
        const reaction = unit && this.effects.reaction(player, unit.id);
        drawn.push({ x, y: y + FEET });
        picture
          .setPosition(x + (reaction?.x ?? 0), y + FEET + (reaction?.y ?? 0))
          .setDepth(y / 10_000)
          .setTintMode(reaction?.white === true ? TintModes.FILL : TintModes.MULTIPLY)
          .setVisible(true);
        this.#animate(picture, side, unit, alpha);
        this.#drawRing(player, { x, y: y + FEET }, type);
      }
      units.forEach(({ id }, i) => {
        const spot = drawn[i % drawn.length];
        if (spot !== undefined) side.spots.set(id, { ...spot, shown: i < drawn.length });
      });
      if (count <= EASY_TO_COUNT) continue;
      const number = (side.counts[numbers] ??= this.#scene.add
        .text(0, 0, '', outlinedTextStyle(24))
        .setOrigin(0.5)
        .setDepth(0.2));
      numbers += 1;
      const centre = progress - (depth(stack) * ROW) / 2;
      const { x, y } = roadPosition(player, centre);
      // Above the road for you and below it for the enemy, so that they never overlap.
      number
        .setPosition(x, y + (player === 0 ? ABOVE : BELOW + 18))
        .setText(String(count))
        .setVisible(true);
    }
    for (const type of COMBATANTS) {
      for (const picture of pictures[type].slice(used[type])) picture.setVisible(false);
    }
    for (const number of side.counts.slice(numbers)) number.setVisible(false);
  }

  #animate(
    picture: GameObjects.Image,
    side: Side,
    unit: MovingUnit | undefined,
    alpha: number,
  ): void {
    if (unit === undefined) return;
    const { id, type } = unit;
    const motion = side.motions.get(id);
    const stride = toLane(walkLength(type, UNIT_SCALE));
    const movement = motion && movementOf(motion, alpha, stride);
    // Neighbours breathe at different moments.
    const breath = (this.#scene.time.now / 1000 / IDLE_SECONDS + id * 0.37) % 1;
    showMovement(picture, movement?.action ?? 'idle', movement?.phase ?? breath);
  }

  /** Shows whose unit it is, by shape as well as colour: smooth for you, jagged for the enemy. */
  #drawRing(player: PlayerId, { x, y }: Point, type: CombatantType): void {
    const wide = type === 'champion' || type === 'armored' ? WIDE : 1;
    const [width, height] = [RING.width * wide, RING.height * wide];
    const ground = this.#ground.fillStyle(COLORS.shade, 0.35).lineStyle(3, PLAYER_COLORS[player]);
    if (player === 0) {
      ground.fillEllipse(x, y, width * 2, height * 2).strokeEllipse(x, y, width * 2, height * 2);
      return;
    }
    const points = Array.from({ length: SPIKES * 2 }, (_, i) => {
      const angle = (i * Math.PI) / SPIKES;
      const size = i % 2 === 0 ? 1.25 : 0.85;
      return new PhaserMath.Vector2(
        x + Math.cos(angle) * width * size,
        y + Math.sin(angle) * height * size,
      );
    });
    ground.fillPoints(points, true).strokePoints(points, true, true);
  }

  /** Everyone attacks the unit in front, so it is the one whose health matters. */
  #drawFrontHealth(side: Side, units: Units, stacks: readonly Stack[], levels: Levels): void {
    const front = units.reduce<Units[number] | undefined>(
      (best, unit) => (best === undefined || unit.progress > best.progress ? unit : best),
      undefined,
    );
    // The champion has its own bar.
    const shown = front?.type === 'champion' ? undefined : front;
    const progress = (stacks[0]?.progress ?? 0) - ROW / 2;
    this.#drawHealth(side.frontHealth, shown, roadPosition(side.player, progress), BELOW, levels);
  }

  #drawChampion(side: Side, units: Units, stacks: readonly Stack[], levels: Levels): void {
    const champion = units.find((unit) => unit.type === 'champion');
    const stack = stacks.find(({ type }) => type === 'champion');
    const progress = Math.max(0, (stack?.progress ?? 0) - ROW);
    const position = roadPosition(side.player, progress);
    this.#drawHealth(side.championHealth, champion, position, ABOVE_CHAMPION, levels);
    if (champion !== undefined) side.championProgress = progress;

    const { fighter, commander } = levels ?? NO_LEVELS;
    side.championLevels
      .setVisible(champion !== undefined && fighter + commander > 0)
      .setPosition(position.x, position.y + ABOVE_CHAMPION - 20)
      .setText(`F${fighter} C${commander}`);
    if (champion === undefined || commander === 0) return;
    const { from, to } = reach(progress, this.#rules.champion.commanderRange);
    this.#paintRoad(side.player, from, to, COLORS.highlight, 0.18);
  }

  #drawHealth(
    { back, fill }: HealthBar,
    unit: Units[number] | undefined,
    { x, y }: Point,
    offset: number,
    levels: Levels,
  ): void {
    back.setVisible(unit !== undefined).setPosition(x, y + offset);
    fill.setVisible(unit !== undefined).setPosition(x - fill.width / 2, y + offset);
    if (unit === undefined) return;
    const { health } = combatStats(unit.type, levels ?? NO_LEVELS, this.#rules);
    // Hidden upgrades can give units more health than anyone may know.
    fill.setScale(Math.min(1, unit.health / health), 1);
  }

  #flashNewUses(side: Side, abilities: PlayerView['enemy']['abilities']): void {
    for (const { type, lastUsed } of abilities) {
      if (lastUsed === null || side.lastUses.get(type) === lastUsed) continue;
      side.lastUses.set(type, lastUsed);
      // It only affects your resources, which already show the change.
      if (type === 'warChest') continue;

      const { flash, flashName, player, championProgress } = side;
      const { name, color } = ABILITY_INFO[type];
      const { from, to } = reach(championProgress, this.#rules.abilities.range);
      flash.clear().setAlpha(0.55);
      strokeLine(flash, roadSection(player, from, to), ROAD_WIDTH, color);
      const { x, y } = roadPosition(player, championProgress);
      flashName
        .setText(name)
        .setPosition(Math.min(1170, Math.max(110, x)), y + (player === 0 ? NAME : NAME + 34))
        .setAlpha(1);
      this.#scene.tweens.killTweensOf([flash, flashName]);
      this.#scene.tweens.add({ targets: [flash, flashName], alpha: 0, duration: FLASH_MS });
    }
  }
}

function gate(player: PlayerId): Point {
  const { x, y } = roadPosition(player, 0);
  return { x, y: y + FEET };
}

/** The part of the lane within this distance. */
function reach(progress: number, distance: number): { from: number; to: number } {
  return {
    from: Math.max(0, progress - distance),
    to: Math.min(LANE_LENGTH, progress + distance),
  };
}

/** Draws a line through points. */
function strokeLine(
  g: GameObjects.Graphics,
  points: readonly Point[],
  width: number,
  color: number,
  alpha = 1,
): void {
  g.lineStyle(width, color, alpha).beginPath();
  points.forEach(({ x, y }, i) => (i === 0 ? g.moveTo(x, y) : g.lineTo(x, y)));
  g.strokePath();
}
