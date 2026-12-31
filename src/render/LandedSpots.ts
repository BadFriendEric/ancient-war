import type { GameObjects, Scene } from 'phaser';
import {
  type DeepReadonly,
  isFlowing,
  isHealing,
  LANE_LENGTH,
  ORDERS,
  type PlayerId,
  type PlayerView,
  type Rules,
  spotTargets,
} from '../sim';
import { type Point, ROAD_WIDTH, roadPosition, roadSection } from './map';
import { POWER_NAMES } from './powerInfo';
import { COLORS, outlinedTextStyle, PLAYER_COLORS } from './style';

const FADE_MS = 1100;
/** Below the road. Lower for the enemy, because both can land in the same place. */
const NAME = 96;
/** How high above the road lightning starts. */
const SKY = 210;

type Landed = PlayerView['own']['spots'][number];

interface Strike {
  player: PlayerId;
  spot: Landed;
  age: number;
  name: GameObjects.Text;
  /** Where lightning hits, on the screen. */
  bolts: Point[];
}

/**
 * Where the Commands of both players land. A simple stand-in: the road takes the colour of the
 * element, springs shine for as long as they flow, and lightning is a line.
 */
export class LandedSpots {
  readonly #scene: Scene;
  readonly #ground: GameObjects.Graphics;
  readonly #sky: GameObjects.Graphics;
  #strikes: Strike[] = [];
  #clock = -1;

  constructor(scene: Scene) {
    this.#scene = scene;
    this.#ground = scene.add.graphics({ lineJoin: 'round' }).setDepth(-0.45);
    this.#sky = scene.add.graphics({ lineJoin: 'round' }).setDepth(0.3);
  }

  /** Call after every simulation tick, because most spots only exist for one. */
  recordTick(view: PlayerView, rules: DeepReadonly<Rules>): void {
    if (view.clock === this.#clock) return;
    this.#clock = view.clock;
    const { own, enemy } = view;
    const sides = [
      { player: 0, of: own, against: enemy },
      { player: 1, of: enemy, against: own },
    ] as const;
    for (const { player, of, against } of sides) {
      for (const spot of of.spots) {
        // The tick that just ended.
        if (spot.landsAt !== view.clock - 1) continue;
        const { x, y } = roadPosition(player, spot.at);
        const bolts =
          ORDERS[spot.element] === 'skysWrath'
            ? spotTargets(spot, of.units, against.units, rules).map(({ progress }) =>
                roadPosition(player, LANE_LENGTH - progress),
              )
            : [];
        const name = this.#scene.add
          .text(
            Math.min(1150, Math.max(130, x)),
            y + NAME + player * 34,
            POWER_NAMES[ORDERS[spot.element]],
            outlinedTextStyle(30),
          )
          .setOrigin(0.5)
          .setDepth(0.4);
        this.#strikes.push({ player, spot, age: 0, name, bolts });
      }
    }
  }

  /** Call every frame, with the milliseconds of play since the last one. */
  draw({ own, enemy, clock }: PlayerView, rules: DeepReadonly<Rules>, elapsed: number): void {
    const { reach } = rules.orders;
    this.#ground.clear();
    this.#sky.clear();
    const section = (player: PlayerId, at: number, share = 1) =>
      roadSection(
        player,
        Math.max(0, at - reach * share),
        Math.min(LANE_LENGTH, at + reach * share),
      );
    ([own, enemy] as const).forEach(({ spots }, i) => {
      const player = i === 0 ? 0 : 1;
      for (const spot of spots) {
        if (spot.landsAt >= clock) {
          // Something is coming: the reach fills up until it lands.
          const wait = Math.max(1, rules.orders.landTicks);
          const near = Math.max(0, 1 - (spot.landsAt - clock) / wait);
          paintRoad(this.#ground, section(player, spot.at), PLAYER_COLORS[player], 0.8, 12);
          paintRoad(this.#ground, section(player, spot.at), COLORS.shade, 0.5, 0);
          paintRoad(this.#ground, section(player, spot.at, near), COLORS[spot.element], 0.7, 0);
          continue;
        }
        if (!isHealing(spot.element) || !isFlowing(spot, clock, rules)) continue;
        const shine = 0.55 + 0.15 * Math.sin(this.#scene.time.now / 260);
        paintRoad(this.#ground, section(player, spot.at), PLAYER_COLORS[player], 0.8, 12);
        paintRoad(this.#ground, section(player, spot.at), COLORS[spot.element], shine, 0);
      }
    });
    this.#strikes = this.#strikes.filter((strike) => {
      strike.age += elapsed;
      const left = 1 - strike.age / FADE_MS;
      if (left <= 0) {
        strike.name.destroy();
        return false;
      }
      const { player, spot, name, bolts } = strike;
      name.setAlpha(Math.min(1, left * 2));
      const color = COLORS[spot.element];
      paintRoad(this.#ground, section(player, spot.at), PLAYER_COLORS[player], left * 0.8, 12);
      paintRoad(this.#ground, section(player, spot.at), color, left * 0.8, 0);
      if (left > 0.6) {
        for (const { x, y } of bolts) {
          this.#sky
            .lineStyle(7, color, 1)
            .beginPath()
            .moveTo(x - 26, y - SKY)
            .lineTo(x + 14, y - SKY * 0.62)
            .lineTo(x - 12, y - SKY * 0.45)
            .lineTo(x, y)
            .strokePath();
        }
      }
      return true;
    });
  }
}

/** Colours a part of the road, a little wider than it is. */
export function paintRoad(
  g: GameObjects.Graphics,
  points: readonly Point[],
  color: number,
  alpha: number,
  wider: number,
): void {
  g.lineStyle(ROAD_WIDTH + wider, color, alpha).beginPath();
  points.forEach(({ x, y }, i) => (i === 0 ? g.moveTo(x, y) : g.lineTo(x, y)));
  g.strokePath();
}
