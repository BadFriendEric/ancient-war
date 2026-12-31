import type { GameObjects, Scene } from 'phaser';
import {
  closestFirst,
  combatStats,
  type DeepReadonly,
  hasTrick,
  LANE_LENGTH,
  type PlayerId,
  type PlayerView,
  type Rules,
  targetsOf,
} from '../sim';
import { isCalm } from './effects/calm';
import { type Point, ROAD_LENGTH, ROAD_WIDTH, roadSection } from './map';
import { COLORS } from './style';

type Unit = PlayerView['own']['units'][number];
type Spots = readonly [ReadonlyMap<number, Point>, ReadonlyMap<number, Point>];

/** Something short that happened on the last ticks. Units are named by their id. */
type Event =
  | { kind: 'blaze'; player: PlayerId; id: number }
  | { kind: 'whirl'; player: PlayerId; id: number }
  | { kind: 'ripple'; player: PlayerId; id: number }
  | { kind: 'streak'; player: PlayerId; id: number; from: number; color: number };

interface Mark {
  kind: Event['kind'];
  at: Point;
  from: Point | null;
  color: number;
  age: number;
}

const DURATION: Record<Event['kind'], number> = {
  blaze: 450,
  whirl: 350,
  ripple: 400,
  streak: 180,
};
/** From the feet to the middle of a unit. */
const CHEST = 34;
/** How much wider than high circles on the ground look. */
const FLAT = 0.4;

/**
 * Simple signs for the tricks of units, so that each can be told apart. Stand-ins, until every
 * trick has its own effect.
 */
export class TrickMarks {
  readonly #ground: GameObjects.Graphics;
  readonly #front: GameObjects.Graphics;
  #before: readonly [Unit[], Unit[]] | null = null;
  #waiting: Event[] = [];
  #marks: Mark[] = [];
  #now = 0;

  constructor(scene: Scene) {
    this.#ground = scene.add.graphics().setDepth(-0.4);
    this.#front = scene.add.graphics().setDepth(0.15);
  }

  /** Call after every simulation tick. */
  recordTick({ own, enemy }: PlayerView, rules: DeepReadonly<Rules>): void {
    const after = [own.units, enemy.units].map((units) => units.map((unit) => ({ ...unit })));
    const [a = [], b = []] = after;
    const before = this.#before;
    this.#before = [a, b];
    if (before === null) return;
    for (const player of [0, 1] as const) {
      const other = player === 0 ? 1 : 0;
      const now = new Map((player === 0 ? a : b).map((unit) => [unit.id, unit]));
      const strength = (player === 0 ? own : enemy).champion;
      const enemies = closestFirst(before[other]);
      for (const old of before[player]) {
        const { id, attacks } = old;
        const unit = now.get(id);
        if (unit === undefined) {
          if (hasTrick(old, 'lastBlaze', rules)) this.#waiting.push({ kind: 'blaze', player, id });
          continue;
        }
        if (unit.level === 1 || unit.attacks === attacks) continue;
        const targets = targetsOf(old, combatStats(old, strength, rules), enemies);
        const color = unit.type === 'antiArmor' ? COLORS.water : COLORS.air;
        const whirls =
          hasTrick(unit, 'whirlwind', rules) && unit.attacks % rules.tricks.whirlwindEvery === 0;
        for (const target of targets) {
          const struck = { player: other, id: target.id } as const;
          if (targets.length > 1) {
            this.#waiting.push({ kind: 'streak', ...struck, from: id, color });
          }
          if (whirls && target.type !== 'champion')
            this.#waiting.push({ kind: 'whirl', ...struck });
          if (hasTrick(unit, 'undertow', rules)) this.#waiting.push({ kind: 'ripple', ...struck });
        }
      }
    }
  }

  /**
   * Call every frame, before the units are drawn, with where they stood in the last frame, so that
   * the dead are still there. `elapsed` is play time in milliseconds.
   */
  play(spots: Spots, elapsed: number): void {
    this.#now += elapsed;
    for (const mark of this.#marks) mark.age += elapsed;
    this.#marks = this.#marks.filter(({ kind, age }) => age < DURATION[kind]);
    for (const event of this.#waiting) {
      const at = spots[event.player].get(event.id);
      if (at === undefined) continue;
      const streak = event.kind === 'streak' ? event : null;
      const from = streak && (spots[event.player === 0 ? 1 : 0].get(streak.from) ?? null);
      this.#marks.push({ kind: event.kind, at, from, color: streak?.color ?? 0, age: 0 });
    }
    this.#waiting = [];
  }

  /** Call every frame after the units are drawn, with where they stand now. */
  draw({ own, enemy }: PlayerView, rules: DeepReadonly<Rules>, spots: Spots): void {
    this.#ground.clear();
    this.#front.clear();
    [own.units, enemy.units].forEach((units, player) => {
      const side = player === 0 ? 0 : 1;
      this.#drawWalls(side, units, rules);
      for (const unit of units) {
        const spot = spots[side].get(unit.id);
        if (spot === undefined) continue;
        if (hasTrick(unit, 'stoneSkin', rules)) this.#drawStone(spot);
        if (unit.burning !== null) this.#drawFlames(spot, unit.id);
      }
    });
    for (const mark of this.#marks) this.#drawMark(mark, rules.tricks.nearby);
  }

  /** Colours the road wherever a Living Wall protects others. */
  #drawWalls(player: PlayerId, units: readonly DeepReadonly<Unit>[], rules: DeepReadonly<Rules>) {
    const { nearby } = rules.tricks;
    const walls = units
      .filter((unit) => hasTrick(unit, 'livingWall', rules))
      .map(({ progress }) => progress)
      .sort((a, b) => a - b);
    // Neighbours share one area, or their colours would add up.
    const areas: { from: number; to: number }[] = [];
    for (const progress of walls) {
      const from = Math.max(0, progress - nearby);
      const to = Math.min(LANE_LENGTH, progress + nearby);
      const last = areas.at(-1);
      if (last !== undefined && from <= last.to) last.to = to;
      else areas.push({ from, to });
    }
    for (const { from, to } of areas) {
      const [first, ...rest] = roadSection(player, from, to);
      if (first === undefined) continue;
      this.#ground.lineStyle(ROAD_WIDTH, COLORS.earth, 0.8).beginPath().moveTo(first.x, first.y);
      for (const { x, y } of rest) this.#ground.lineTo(x, y);
      this.#ground.strokePath();
    }
  }

  #drawStone({ x, y }: Point): void {
    this.#ground.lineStyle(5, COLORS.neutral, 0.9).strokeEllipse(x, y, 86, 34);
  }

  #drawFlames({ x, y }: Point, id: number): void {
    const time = isCalm() ? 0 : this.#now / 130;
    for (const [i, across] of [-13, 0, 13].entries()) {
      const height = 20 + 7 * Math.sin(time + id + i * 2);
      const foot = y - 14 - (i % 2) * 8;
      for (const [color, size] of [
        [COLORS.fire, 1],
        [COLORS.highlight, 0.55],
      ] as const) {
        this.#front
          .fillStyle(color, 0.9)
          .fillTriangle(
            x + across - 8 * size,
            foot,
            x + across + 8 * size,
            foot,
            x + across,
            foot - height * size,
          );
      }
    }
  }

  #drawMark({ kind, at: { x, y }, from, color, age }: Mark, nearby: number): void {
    const share = age / DURATION[kind];
    const left = 1 - share;
    const g = this.#front;
    if (kind === 'blaze') {
      const width = ((2 * nearby) / LANE_LENGTH) * ROAD_LENGTH * (1 - left * left);
      g.fillStyle(COLORS.fire, 0.5 * left).fillEllipse(x, y, width, width * FLAT);
      g.lineStyle(6, COLORS.highlight, left).strokeEllipse(x, y, width, width * FLAT);
      g.fillStyle(COLORS.highlight, 0.7 * left).fillCircle(x, y - CHEST, 12 + 26 * share);
    } else if (kind === 'whirl') {
      g.lineStyle(4, COLORS.air, left);
      for (const i of [0, 1, 2]) {
        const width = 34 + i * 14;
        const turn = isCalm() ? 0 : Math.sin(share * 12 + i * 2) * 7;
        g.strokeEllipse(x + turn, y - 6 - i * 20, width, width * 0.35);
      }
    } else if (kind === 'ripple') {
      for (const delay of [0, 0.3]) {
        const width = 100 * Math.max(0, share - delay);
        g.lineStyle(4, COLORS.water, left).strokeEllipse(x, y, width, width * FLAT);
      }
    } else if (from !== null) {
      g.lineStyle(5, color, 0.8 * left).lineBetween(from.x, from.y - CHEST, x, y - CHEST);
    }
  }
}
