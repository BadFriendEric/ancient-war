import type { Scene } from 'phaser';
import {
  type DeepReadonly,
  type ElementType,
  isHealing,
  LANE_LENGTH,
  type PlayerId,
  type PlayerView,
  type Rules,
  TICK_RATE,
} from '../../sim';
import { clamp, type Point as Pair } from '../drawings/draw';
import { PALETTES } from '../drawings/drawFigure';
import { boltPoints } from '../drawings/evolving';
import { AIR_BOLT, eased, NIGHT, TAU } from '../drawings/pieces';
import { BEAST_FRAMES, BLOOM_FRAMES } from '../drawings/sparks';
import { type Point, roadAngle, roadPosition } from '../map';
import { throwFrom } from './Beasts';
import { isCalm } from './calm';
import { Brush } from './clash/Brush';
import { Stamps } from './clash/Stamps';
import type { FlashLimiter } from './FlashLimiter';
import { drawMark, drawRim, FLAT, reachOf } from './spotMark';

/** On the road below everyone, and over the units. */
const DEPTHS = { ground: 0.00008, air: 0.14 };
/** Seconds until nothing is left of a spot. Springs stay for as long as they flow. */
const LASTS = 3.5;
/** Pools are a little rounder than other marks, so that they reach out below a dense army. */
const POOL = 0.6;
const HEALING = { dark: '#0b2a4a', light: '#c8ffe0' };

interface Landing {
  player: PlayerId;
  element: ElementType;
  at: number;
  /** In ticks of the match, like `seenAt`, when it was placed. */
  landsAt: number;
  seenAt: number;
  /** Counts up for each player, so that not all look alike. */
  index: number;
  /** Where those it struck were standing. */
  struck: readonly Point[];
  /** Whether it may be bright. `null` until it lands. */
  bright: boolean | null;
}

/** What one landing is drawn with. `t` counts seconds since it landed, and `slow` is for calm. */
interface Show {
  landing: Landing;
  spot: Point;
  t: number;
  reach: number;
  calm: boolean;
  slow: number;
}

const part = (t: number, from: number, to: number) => clamp((t - from) / (to - from));

/**
 * The spots of all Commands, from the moment they are placed: what their beast throws, and how
 * their element breaks out of the road. Follows match time, so it waits while the match does.
 */
export class Landings {
  readonly #scene: Scene;
  readonly #flashes: FlashLimiter;
  readonly #ground: Brush;
  readonly #air: Brush;
  readonly #glows: Stamps;
  readonly #pieces: Stamps;
  #known: Landing[] = [];
  #count = 0;

  constructor(scene: Scene, flashes: FlashLimiter) {
    this.#scene = scene;
    this.#flashes = flashes;
    const brush = (depth: number) => new Brush(scene.add.graphics().setDepth(depth));
    const stamps = () => {
      const layer = new Stamps(scene);
      scene.add.existing(layer.container).setDepth(DEPTHS.air);
      return layer;
    };
    this.#ground = brush(DEPTHS.ground);
    this.#glows = stamps();
    this.#pieces = stamps();
    this.#air = brush(DEPTHS.air);
  }

  /** Call after every simulation tick, because most spots leave the match once they landed. */
  record({ own, enemy, clock }: PlayerView): void {
    for (const [player, { spots }] of [own, enemy].entries()) {
      for (const { element, at, landsAt } of spots) {
        const isKnown = this.#known.some(
          (one) => one.player === player && one.landsAt === landsAt && one.element === element,
        );
        if (isKnown) continue;
        this.#known.push({
          player: player === 0 ? 0 : 1,
          element,
          at,
          landsAt,
          seenAt: clock - 1,
          index: this.#count++,
          struck: [],
          bright: null,
        });
      }
    }
  }

  /** Whom the spot of this player that has just landed at `at` touched. */
  strike(player: PlayerId, at: number, struck: readonly Point[]): void {
    const landing = this.#known.findLast((one) => one.player === player && one.at === at);
    if (landing !== undefined) landing.struck = struck;
  }

  /** Call every frame. `time` is match time in ticks, smooth between them. */
  draw(rules: DeepReadonly<Rules>, time: number): void {
    const layers = [this.#ground, this.#air, this.#glows, this.#pieces];
    if (this.#known.length === 0) return;
    for (const layer of layers) layer.clear();
    const { springTicks, landTicks } = rules.orders;
    const calm = isCalm();
    this.#known = this.#known.filter(({ element, landsAt }) => {
      const lasts = isHealing(element) ? springTicks : LASTS * TICK_RATE;
      return time < landsAt + lasts;
    });
    for (const landing of this.#known) {
      const { player, element, at, landsAt, seenAt } = landing;
      const spot = roadPosition(player, at);
      const reach = reachOf(rules);
      const t = (time - landsAt) / TICK_RATE;
      const seen = Math.max(0, time - seenAt) / TICK_RATE;
      const alpha = Math.min(1, seen * 8) * (1 - part(t, 0.3, 0.8));
      const size = calm ? 1 : 1.5 - 0.5 * eased(seen * 5);
      if (alpha > 0) drawMark(this.#ground, spot, reach, element, player, size, alpha);
      if (t < 0) {
        const fall = 1 + (t * TICK_RATE) / Math.max(1, landTicks);
        if (!calm && fall > 0) this.#hurl(landing, spot, fall ** 1.3);
        continue;
      }
      landing.bright ??= !isHealing(element) && this.#flashes.allow(this.#scene.time.now, calm);
      const show = { landing, spot, t, reach, calm, slow: calm ? 1.6 : 1 };
      const wave = part(t, 0, 0.6 * show.slow);
      const r = reach * (0.5 + 0.55 * eased(wave));
      const [, warm] = PALETTES[element].glow;
      this.#ground.arc(spot.x, spot.y, [r, r * FLAT], [0, TAU], 12 * (1 - wave), warm);
      if (element === 'fire') this.#eruption(show);
      else if (element === 'water') this.#spring(show, springTicks / TICK_RATE);
      else if (element === 'earth') this.#herd(show);
      else this.#storm(show);
    }
  }

  /** A comet of its element, from the beast to the spot. */
  #hurl({ player, element, index }: Landing, to: Point, k: number): void {
    const from = throwFrom(player, index);
    const on = (share: number): Pair => {
      const m = clamp(share);
      return [
        from.x + (to.x - from.x) * m,
        from.y + (to.y - from.y) * m - Math.sin(m * Math.PI) * 70,
      ];
    };
    const [hot, warm, deep] = PALETTES[element].glow;
    const path = [on(k - 0.35), on(k - 0.18), on(k)];
    for (const [size, color] of [
      [1, deep],
      [0.62, warm],
      [0.3, hot],
    ] as const) {
      this.#air.ribbon(path, [1, 18 * size, 34 * size], color);
      this.#air.disc(...on(k), 17 * size, 17 * size, color);
    }
  }

  /** Everything within reach goes up, from the middle outwards. */
  #eruption({ landing, spot: { x, y }, t, reach, calm, slow }: Show): void {
    const [, , deep] = PALETTES.fire.glow;
    const scar = 0.4 * part(t, 0.1, 0.3) * (1 - part(t, 2, LASTS));
    this.#ground.disc(x, y, reach * 0.9, reach * FLAT * 0.8, NIGHT, scar);
    const light = landing.bright === true ? 1 : 0.4;
    this.#glows.glow(x, y - 20, 110, 110, deep, light * (1 - part(t, 0.1, 1.1)));
    const flames = calm ? FLAMES.slice(0, 1) : FLAMES;
    for (const [dx, dy, size, late] of flames) {
      this.#bloom('fire', x + dx, y + dy, calm ? 1.2 : size, part(t - late, 0, 0.85 * slow));
    }
    if (calm) return;
    for (let i = 0; i < 3; i++) {
      const size = 0.5 * Math.min(1, t * 8) * (1 - part(t, 0.5, 0.9));
      this.#pieces.piece(`rock${i}`, x - 34 + i * 34, y + 14, size, (i - 1) * 0.35, 1);
    }
    const k = part(t, 0, 0.8);
    if (k >= 1) return;
    for (let i = 0; i < 14; i++) {
      const a = -Math.PI * (0.08 + (i / 13) * 0.84);
      this.#pieces.piece(
        i % 3 ? 'fire-shard' : 'earth-shard',
        x + Math.cos(a) * 95 * eased(k),
        y - 10 + Math.sin(a) * 125 * eased(k) + k * k * 110,
        1.5 * (1 - k * 0.6),
        a + t * 9,
        (1 - k) * 3,
      );
    }
  }

  /**
   * A pool that stays. Units hide most of it, so its near shore, two streams at its ends and what
   * rises out of it are in front of them.
   */
  #spring({ landing, spot, t, reach, calm }: Show, lasts: number): void {
    const { x, y } = spot;
    const [hot, warm, deep] = PALETTES.water.glow;
    const open = eased(part(t, 0, 0.4)) * (1 - part(t, lasts - 0.6, lasts));
    if (open <= 0) return;
    const [rx, ry] = [reach * open, reach * POOL * open];
    const time = calm ? t * 0.4 : t;
    this.#ground.disc(x, y, rx, ry, deep);
    this.#ground.disc(x, y, rx * 0.86, ry * 0.82, warm);
    for (const late of [0, 0.5]) {
      const k = (time * 0.7 + late) % 1;
      const r = 0.85 * k;
      this.#ground.arc(x, y, [rx * r, ry * r], [0, TAU], 3, hot, 1 - k);
    }
    drawRim(this.#ground, spot, rx, ry, landing.player, hot, open);

    // The near shore, over the feet of those in front.
    this.#air.arc(x, y, [rx, ry], [0.12, Math.PI - 0.12], 10, deep, 0.9 * open);
    this.#air.arc(x, y, [rx, ry], [0.12, Math.PI - 0.12], 4, hot, open);
    this.#glows.glow(x, y - 40, reach * 1.25, 95, warm, 0.42 * open);
    for (const side of [-1, 1]) {
      const sway = Math.sin(time * 5 + side) * 4;
      const tall = 118 * open;
      const path: Pair[] = [
        [x + side * rx, y + 6],
        [x + side * (rx + 5) + sway * 0.4, y - tall * 0.5],
        [x + side * (rx - 4) + sway, y - tall],
        [x + side * (rx - 26) + sway, y - tall * 0.96],
        [x + side * (rx - 36) + sway, y - tall * 0.72],
      ];
      for (const [size, color] of [
        [1, deep],
        [0.6, warm],
        [0.24, hot],
      ] as const) {
        this.#air.ribbon(path, [22 * size, 17 * size, 14 * size, 10 * size, 1], color, 0.92);
      }
    }
    if (t < 0.8) this.#bloom('water', x, y, calm ? 1.1 : 1.9, part(t, 0, 0.8));
    for (let i = 0; i < 5; i++) {
      const n = (time * 0.55 + i * 0.37) % 1;
      const [px, py] = [x + (i - 2) * reach * 0.38, y - 62 - n * 62];
      const alpha = Math.sin(n * Math.PI) * open;
      this.#plus(px, py, 15, HEALING.dark, alpha);
      this.#plus(px, py, 12, HEALING.light, alpha);
    }
  }

  /** Breaks out of the ground, and runs over the spot towards the enemy. */
  #herd({ landing, spot: { x, y }, t, reach, calm, slow }: Show): void {
    const run = part(t, 0, 1.05 * slow);
    if (run >= 1) return;
    const { player, at } = landing;
    const forward = player === 0 ? 1 : -1;
    const angle = roadAngle(player === 0 ? at / LANE_LENGTH : 1 - at / LANE_LENGTH);
    for (let i = 0; i < (calm ? 1 : 3); i++) {
      const k = clamp(run * 1.4 - i * 0.2);
      if (k <= 0 || k >= 1) continue;
      const along = forward * reach * (k * 3 - 1.5);
      const across = calm ? -16 : ([-30, 4, -12][i] ?? 0);
      const [px, py] = [x + Math.cos(angle) * along, y + Math.sin(angle) * along + across];
      const seen = Math.min(1, k * 5, (1 - k) * 5);
      this.#pieces.piece('dust', px - forward * 40, py - 4, 0.9 + k * 0.5, 0, 0.6 * seen);
      const frame = Math.floor((t * 12 + i * 2) % BEAST_FRAMES);
      this.#pieces.piece(`earth-beast${frame}`, px, py - 26, 1.05, 0, seen, forward < 0);
    }
    if (calm) return;
    for (let i = 0; i < 6; i++) {
      const size = 0.36 * Math.sin(part(t, i * 0.06, 0.6 + i * 0.06) * Math.PI);
      this.#pieces.piece(`rock${i % 3}`, x - 50 + i * 20, y + (i % 2) * 18 - 6, size, 0.3, 1);
    }
  }

  /** A cloud gathers, and strikes all its enemies at once, so that it is a single flash. */
  #storm({ landing, spot, t, calm }: Show): void {
    const { x, y } = spot;
    const top = y - 175;
    const cloud = Math.min(1, t * 5) * (1 - part(t, 1, 1.5));
    this.#pieces.piece('storm-cloud', x, top, 1.08 + Math.sin(t * 3) * 0.02, 0, cloud);
    const k = part(t, 0.12, 0.6);
    if (k <= 0 || k >= 1) return;
    const bright = landing.bright === true;
    const [hot, warm, deep] = AIR_BOLT;
    // Without enemies, it strikes the road.
    const struck = landing.struck.length > 0 ? landing.struck : [{ x, y: y + 24 }];
    struck.forEach((feet, i) => {
      const from: Pair = [x + (i - (struck.length - 1) / 2) * 26, top + 20];
      const points = boltPoints(from, [feet.x, feet.y - 22], landing.index * 7 + i * 3);
      const width = calm ? 8 : 15;
      this.#air.band(points, [width], deep, (1 - k) * 2.2);
      this.#air.band(points, [width * 0.6], warm, (1 - k) * 2.2);
      if (bright) this.#air.band(points, [width * 0.26], hot, (1 - k) * 2.2);
      this.#glows.glow(feet.x, feet.y - 20, 60, 60, warm, (bright ? 1 : 0.4) * (1 - k));
      if (bright) {
        this.#pieces.piece('air-star', feet.x, feet.y - 24, 0.75 + k * 0.3, i + k, (1 - k) * 2);
      }
    });
  }

  /** An element coming out of the ground. `t` runs from 0 to 1. */
  #bloom(element: 'fire' | 'water', x: number, y: number, size: number, t: number): void {
    if (t <= 0 || t >= 1) return;
    const frame = Math.floor(t * BLOOM_FRAMES);
    this.#pieces.piece(`${element}-bloom${frame}`, x, y, size, 0, (1 - t) * 4);
  }

  #plus(x: number, y: number, r: number, color: string, alpha: number): void {
    const bar = (w: number, h: number): Pair[] => [
      [x - w, y - h],
      [x + w, y - h],
      [x + w, y + h],
      [x - w, y + h],
    ];
    this.#air.shape(bar(r, r * 0.32), color, alpha);
    this.#air.shape(bar(r * 0.32, r), color, alpha);
  }
}

/** Place, size, and how many seconds later than the first. */
const FLAMES = [
  [0, -10, 1.75, 0],
  [-30, 2, 1.25, 0.07],
  [30, 0, 1.3, 0.1],
  [-15, 14, 1, 0.17],
  [18, 15, 1.05, 0.2],
] as const;
