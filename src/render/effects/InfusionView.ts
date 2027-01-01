import type { GameObjects, Scene } from 'phaser';
import {
  type DeepReadonly,
  type ElementType,
  LANE_LENGTH,
  type PlayerId,
  type PlayerView,
  type Rules,
} from '../../sim';
import { type Point, roadPosition } from '../map';
import { COLORS } from '../style';
import { isCalm } from './calm';
import { GiftPictures } from './giftArt';
import {
  type InfusionMemory,
  type InfusionMoment,
  infusionMoments,
  rememberInfusions,
} from './infusionMoments';

/** Above the units, like everything else that huts do. */
const DEPTH = 0.251;
const MS = { gust: 750, blow: 650, heal: 800, rain: 900 };
/** From the middle of the road: where the streaks of a gust run, and how late each of them starts. */
const STREAKS = [
  [-46, 0],
  [10, 0.06],
  [-18, 0.14],
  [34, 0.1],
  [-34, 0.22],
  [24, 0.26],
  [-4, 0.3],
] as const;
/** How long a streak is, compared with the whole stretch of road. */
const STREAK = 0.42;
const POINTS = 9;
/** Up from the road, so that it blows around everyone and not below them. */
const WIND_UP = 30;
const HEAL = { color: 0x9dffb0, rain: 0x4fc8ff, up: 74 };

interface Show {
  moment: InfusionMoment;
  age: number;
}

/** A building with a second element, and where its foot is. */
export interface Infused {
  foot: Point;
  player: PlayerId;
  element: ElementType;
  size: number;
}
/** From the foot of a building to its totem. */
const TOTEM = { x: 50, y: 4, size: 0.92 };

/** Shows at a glance which buildings are infused, and what that does to their strikes. */
export class InfusionView {
  readonly #graphics: GameObjects.Graphics;
  readonly #totems: GiftPictures;
  #memory: InfusionMemory | null = null;
  #shows: Show[] = [];
  #time = 0;

  constructor(scene: Scene) {
    this.#graphics = scene.add.graphics({ lineJoin: 'round' }).setDepth(DEPTH);
    this.#totems = new GiftPictures(scene);
  }

  /** Call after every tick. */
  recordTick(view: PlayerView, rules: DeepReadonly<Rules>): void {
    const memory = this.#memory;
    this.#memory = rememberInfusions(view);
    if (memory === null) return;
    const moments = infusionMoments(memory, view, rules);
    this.#shows.push(...moments.map((moment) => ({ moment, age: 0 })));
  }

  /** `elapsed` is play time since the last frame, in milliseconds. */
  update(infused: readonly Infused[], depth: number, elapsed: number): void {
    this.#time += (elapsed / 1_000) * (isCalm() ? 0.35 : 1);
    this.#totems.begin();
    infused.forEach(({ foot, player, element, size }, i) => {
      const side = player === 0 ? 1 : -1;
      const at = { x: foot.x + side * TOTEM.x * size, y: foot.y + TOTEM.y * size };
      const wide = TOTEM.size * size;
      this.#totems
        .add(`totem-${element}`, at, depth, { wide, turn: this.#time + i * 0.3 })
        .setFlipX(player === 1);
    });
    this.#totems.end();

    const g = this.#graphics.clear();
    this.#shows = this.#shows.filter((show) => (show.age += elapsed) < MS[show.moment.kind]);
    for (const { moment, age } of this.#shows) {
      const t = age / MS[moment.kind];
      if (moment.kind === 'gust') drawGust(g, moment, t);
      else if (moment.kind === 'blow') drawWave(g, moment, t);
      else drawHealing(g, moment, t);
    }
  }
}

/** White streaks that race along the road, and take the enemy with them. */
function drawGust(
  g: GameObjects.Graphics,
  { player, at, reach }: Extract<InfusionMoment, { kind: 'gust' }>,
  t: number,
): void {
  const calm = isCalm();
  for (const [across, late] of calm ? STREAKS.slice(0, 3) : STREAKS) {
    const way = Math.min(1, Math.max(0, (t - late) / (1 - 0.3)));
    if (way <= 0 || way >= 1) continue;
    const head = -1 + (2 + 2 * STREAK) * (1 - (1 - way) ** 2);
    const points = Array.from({ length: POINTS }, (_, i) => {
      const share = head - (2 * STREAK * i) / (POINTS - 1);
      const along = at + reach * Math.max(-1, Math.min(1, share));
      const swing = Math.sin(share * 5 + across) * 9;
      const { x, y } = roadPosition(player, clampLane(along), across + swing);
      return { x, y: y - WIND_UP };
    });
    const alpha = Math.sin(way * Math.PI) * (calm ? 0.45 : 0.95);
    for (const [width, color] of [
      [13, 0x4f9fa6],
      [8, 0xf2fffc],
    ] as const) {
      points.slice(1).forEach((to, i) => {
        const from = points[i] ?? to;
        // Thin at the end of its tail.
        g.lineStyle(width * (1 - i / POINTS), color, alpha);
        g.lineBetween(from.x, from.y, to.x, to.y);
      });
    }
  }
}

/** A second ring behind that of the blow itself, in the colour of the other element. */
function drawWave(
  g: GameObjects.Graphics,
  { player, at, element }: Extract<InfusionMoment, { kind: 'blow' }>,
  t: number,
): void {
  const { x, y } = roadPosition(player, at);
  const wide = 330 * Math.sqrt(t);
  g.lineStyle(20 * (1 - t) + 3, COLORS[element], 1 - t).strokeEllipse(x, y + 10, wide, wide * 0.42);
}

/** A cross that rises from whoever was healed. Rain also leaves a ring at their feet. */
function drawHealing(
  g: GameObjects.Graphics,
  { kind, player, at }: Extract<InfusionMoment, { kind: 'heal' | 'rain' }>,
  t: number,
): void {
  const { x, y } = roadPosition(player, at);
  if (kind === 'rain') {
    g.lineStyle(6 * (1 - t) + 1, HEAL.rain, 1 - t);
    g.strokeEllipse(x, y + 14, 30 + 50 * t, 12 + 20 * t);
  }
  const up = y - 20 - (HEAL.up - 20) * t;
  const size = kind === 'rain' ? 1.3 : 1;
  g.fillStyle(HEAL.color, 1 - t * t);
  g.fillRect(x - 10 * size, up - 3 * size, 20 * size, 6 * size);
  g.fillRect(x - 3 * size, up - 10 * size, 6 * size, 20 * size);
}

const clampLane = (at: number): number => Math.max(0, Math.min(LANE_LENGTH, at));
