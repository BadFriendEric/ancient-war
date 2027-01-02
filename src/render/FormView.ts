import type { GameObjects, Scene } from 'phaser';
import {
  type ChampionForm,
  type DeepReadonly,
  LANE_LENGTH,
  type PlayerId,
  type PlayerView,
  type Rules,
  TICK_MS,
  TICK_RATE,
} from '../sim';
import { EMERGES } from './championShape';
import { isCalm } from './effects/calm';
import { type Point, roadPosition, toLane } from './map';
import type { Payoff } from './payoffs';

/** What a form does on the road. */
export type FormMoment = Extract<
  Payoff,
  { kind: 'relic' | 'transform' | 'formed' | 'wave' | 'breaks' | 'charge' | 'dive' }
>;

type Spots = readonly [ReadonlyMap<number, Point>, ReadonlyMap<number, Point>];

/** In front of the units, right behind all of them, and below everyone’s feet. */
const DEPTH = { front: 0.235, behind: 0.0155, ground: 0.000_25 };
const FEET = 14;
/** From white to the darkest. */
const LIGHTS: Record<ChampionForm, readonly [number, number, number]> = {
  tideShaman: [0xf1fcff, 0x62d4ff, 0x2f86dc],
  magmaGolem: [0xfff3c4, 0xffa62a, 0xe4482a],
  mammothRider: [0xf4ffd0, 0xb4e84e, 0x5f8636],
  thunderbird: [0xffffff, 0xc9b8ff, 0x7a5cf0],
};
const MS = { relic: 1_000, formed: 1_400, wave: 1_250, breaks: 900, charge: 1_000, dive: 620 };
/** The wave is where it ends after this share of its time, and then it falls back into the ground. */
const RUNS = 0.72;
/** Burning ground goes out during its last second. */
const GOES_OUT = TICK_RATE;

interface Show {
  moment: FormMoment;
  age: number;
  ms: number;
}

/**
 * How a champion takes up its relic and becomes its form, and what the forms do: a great wave,
 * ground that burns, and a golem that breaks into small ones. Both players see the same.
 */
export class FormView {
  readonly #front: GameObjects.Graphics;
  /** A pillar of light, behind the one who stands in it. */
  readonly #behind: GameObjects.Graphics;
  readonly #ground: GameObjects.Graphics;
  #shows: Show[] = [];
  #time = 0;

  constructor(scene: Scene) {
    this.#front = scene.add.graphics().setDepth(DEPTH.front);
    this.#behind = scene.add.graphics().setDepth(DEPTH.behind);
    this.#ground = scene.add.graphics().setDepth(DEPTH.ground);
  }

  begin(moment: FormMoment, rules: DeepReadonly<Rules>): void {
    const ms =
      moment.kind === 'transform'
        ? Math.max(1, rules.forms.transformTicks - EMERGES) * TICK_MS
        : MS[moment.kind];
    this.#shows.push({ moment, age: 0, ms });
  }

  /** `elapsed` is play time since the last frame, in milliseconds. */
  update(view: PlayerView, rules: DeepReadonly<Rules>, spots: Spots, elapsed: number): void {
    this.#time += (elapsed / 1000) * (isCalm() ? 0.3 : 1);
    this.#front.clear();
    this.#behind.clear();
    this.#ground.clear();
    this.#burn(0, view.own.burning, rules);
    this.#burn(1, view.enemy.burning, rules);
    this.#shows = this.#shows.filter((show) => (show.age += elapsed) < show.ms);
    for (const { moment, age, ms } of this.#shows) {
      const { player, at } = moment;
      const t = age / ms;
      const spot = 'id' in moment && moment.id !== null ? spots[player].get(moment.id) : undefined;
      const road = roadPosition(player, at);
      const feet = spot ?? { x: road.x, y: road.y + FEET };
      if (moment.kind === 'wave') {
        this.#wave(player, at, rules.forms.tideShaman.waveReach, t);
      } else if (moment.kind === 'charge') {
        this.#charge(player, at, moment.to, t);
      } else if (moment.kind === 'dive') {
        this.#dive({ x: road.x, y: road.y + FEET }, spot, t);
      } else if (moment.kind === 'breaks') {
        rings(this.#front, feet, LIGHTS.magmaGolem, t, 420);
        pieces(this.#front, feet, 'magmaGolem', t, 30, 1.1);
      } else if (moment.id === null) {
        // Nobody is there to see. It shows when they return.
      } else if (moment.kind === 'relic') {
        rings(this.#front, feet, LIGHTS[moment.form], t, 300);
        pieces(this.#front, feet, moment.form, t, 14, 0.7);
      } else if (moment.kind === 'transform') this.#gather(feet, moment.form, t);
      else {
        rings(this.#front, feet, LIGHTS[moment.form], t, 1_300);
        pieces(this.#front, feet, moment.form, t, 34, 1.35);
        // The light goes out from the sides to the middle.
        this.#pillar(feet, moment.form, 1 - Math.min(1, t * 2.4), 330);
      }
    }
  }

  /** Light rises higher and wider, and everything around is drawn into it. */
  #gather(feet: Point, form: ChampionForm, t: number): void {
    const [white, light, deep] = LIGHTS[form];
    this.#pillar(feet, form, t * t, 90 + 240 * t);
    const g = this.#front;
    const { x, y } = feet;
    this.#ground.fillStyle(deep, 0.3 + 0.4 * t).fillEllipse(x, y, 110 + 110 * t, 44 + 40 * t);
    this.#ground.fillStyle(light, 0.3 + 0.5 * t).fillEllipse(x, y, 60 + 70 * t, 24 + 26 * t);
    if (isCalm()) return;
    for (let i = 0; i < 3; i++) {
      // Faster and faster.
      const close = (t * t * 5 + i / 3) % 1;
      const wide = 330 * (1 - close) + 40;
      g.lineStyle(2 + 7 * close, i % 2 === 0 ? light : white, close * 0.9);
      g.strokeEllipse(x, y, wide, wide * 0.36);
    }
    for (let i = 0; i < 22; i++) {
      const way = (t * 3.2 + i * 0.37) % 1;
      const turn = i * 2.4 + way * 3.5;
      const far = (1 - way) * (120 + ((i * 41) % 80));
      const up = way * (60 + ((i * 29) % 110));
      g.fillStyle(i % 3 === 0 ? white : light, way);
      g.fillCircle(
        x + Math.cos(turn) * far,
        y - up + Math.sin(turn) * far * 0.35,
        (2 + 5 * t) * (1.2 - way * 0.5),
      );
    }
  }

  #pillar({ x, y }: Point, form: ChampionForm, power: number, tall: number): void {
    if (power <= 0) return;
    const [white, light, deep] = LIGHTS[form];
    for (const [wide, color, alpha] of [
      [190, deep, 0.22],
      [130, light, 0.34],
      [72, white, 0.6],
    ] as const) {
      const half = (wide * power) / 2;
      this.#behind.fillStyle(color, alpha * Math.min(1, power * 2));
      this.#behind.fillRect(x - half, y - tall, half * 2, tall);
      this.#behind.fillEllipse(x, y, half * 2, half * 0.7);
    }
  }

  /** Dust and stones where a mammoth ran, and a blow where it stopped. */
  #charge(player: PlayerId, from: number, to: number, t: number): void {
    const g = this.#front;
    const forward = player === 0 ? 1 : -1;
    const run = Math.min(1, t / 0.5);
    for (let i = 0; i < 9; i++) {
      const k = i / 8;
      // It starts where the mammoth has already been.
      const life = (t - k * 0.45) / 0.55;
      if (life <= 0 || life >= 1) continue;
      const { x, y } = roadPosition(player, from + (to - from) * k, ((i * 37) % 70) - 35);
      const size = (20 + ((i * 11) % 16)) * (0.5 + life);
      g.fillStyle(i % 2 === 0 ? 0xe2c391 : 0xc9a06a, 0.7 * (1 - life));
      g.fillCircle(x - forward * 26 * life, y + FEET - 34 * life, size);
      g.lineStyle(7, 0x6b4a30, 0.7 * (1 - life));
      g.lineBetween(x - 15, y + FEET + 5, x + 15, y + FEET);
    }
    if (run < 1) return;
    const { x, y } = roadPosition(player, to);
    const hit = (t - 0.5) / 0.5;
    const feet = { x: x + forward * 46, y: y + FEET };
    rings(g, feet, LIGHTS.mammothRider, hit, 340);
    pieces(g, feet, 'mammothRider', hit, 18, 0.9);
  }

  /** Lightning from the bird to whom it strikes, and then out over the ground. */
  #dive(feet: Point, bird: Point | undefined, t: number): void {
    const g = this.#front;
    const [white, light, deep] = LIGHTS.thunderbird;
    const from = bird ? { x: bird.x, y: bird.y - 110 } : { x: feet.x - 60, y: feet.y - 260 };
    const fades = 1 - t;
    const turn = isCalm() ? 0 : Math.floor(t * 9);
    for (const k of isCalm() ? [0] : [0, 1, 2]) {
      const bends = Array.from({ length: 7 }, (_, i) => {
        const share = i / 6;
        const off = i === 0 || i === 6 ? 0 : (((turn * 31 + k * 47 + i * 59) % 60) - 30) * 0.9;
        return {
          x: from.x + (feet.x - from.x) * share + off * 0.5,
          y: from.y + (feet.y - from.y) * share + off,
        };
      });
      for (const [wide, color, alpha] of [
        [26, deep, 0.35],
        [12, light, 0.9],
        [5, white, 1],
      ] as const) {
        g.lineStyle(k === 0 ? wide : wide * 0.5, color, alpha * fades);
        bends.slice(1).forEach((b, i) => {
          const a = bends[i];
          if (a) g.lineBetween(a.x, a.y, b.x, b.y);
        });
      }
    }
    g.fillStyle(light, 0.5 * fades).fillEllipse(feet.x, feet.y, 150, 60);
    g.fillStyle(white, 0.8 * fades).fillEllipse(feet.x, feet.y, 76, 30);
    rings(g, feet, LIGHTS.thunderbird, t, 280);
    pieces(g, feet, 'thunderbird', t, 14, 0.75);
  }

  /** A wall of water across the whole road, which carries whoever stands in its way. */
  #wave(player: PlayerId, from: number, reach: number, t: number): void {
    const g = this.#front;
    const forward = player === 0 ? 1 : -1;
    const run = Math.min(1, t / RUNS);
    const fades = t <= RUNS ? 1 : 1 - (t - RUNS) / (1 - RUNS);
    const head = from + reach * (1 - (1 - run) ** 1.6);
    const rise = Math.min(1, t * 7) * (0.35 + 0.65 * fades);
    const point = (at: number, across = 0) =>
      roadPosition(player, Math.min(LANE_LENGTH, Math.max(0, at)), across);
    // What it leaves behind: a wet road that dries.
    for (let i = 0; i < 9; i++) {
      const { x, y } = point(from + (head - from) * (i / 9));
      this.#ground.fillStyle(0x2f86dc, 0.34 * (1 - t)).fillEllipse(x, y + FEET, 96, 104);
      this.#ground.fillStyle(0x9fe6ff, 0.3 * (1 - t)).fillEllipse(x, y + FEET + 8, 52, 46);
    }
    const rows = 5;
    for (let i = 0; i < rows; i++) {
      const across = -58 + (116 * i) / (rows - 1);
      const late = ((i * 3) % 5) * 13;
      const { x: middle, y: ground } = point(head - toLane(late), across);
      const y = ground + FEET;
      const swell = isCalm() ? 1 : 1 + 0.08 * Math.sin(this.#time * 16 + i * 1.9);
      const tall = (78 + 9 * i) * rise * swell;
      const at = (ahead: number, up: number) => ({ x: middle + forward * ahead, y: y - tall * up });
      const shape = [
        at(-96, 0),
        at(-62, 0.24),
        at(-34, 0.6),
        at(-4, 0.92),
        at(26, 1),
        at(50, 0.86),
        at(56, 0.64),
        at(38, 0.72),
        at(22, 0.62),
        at(16, 0.36),
        at(28, 0),
      ];
      g.fillStyle([0x1f5aa6, 0x2467b6, 0x2a77cc, 0x2f86dc, 0x3f98ea][i] ?? 0x2f86dc, 0.84 * fades);
      fan(g, at(0, 0), shape);
      g.lineStyle(9, 0x8fd6ff, fades);
      for (let k = 1; k < 5; k++) {
        const [a, b] = [shape[k], shape[k + 1]];
        if (a && b) g.lineBetween(a.x, a.y, b.x, b.y);
      }
      for (const [ahead, up, size] of [
        [26, 1.03, 9],
        [45, 0.91, 8],
        [57, 0.68, 6],
        [4, 0.99, 6],
      ] as const) {
        const foam = at(ahead, up);
        g.fillStyle(0xf1fcff, fades).fillCircle(foam.x, foam.y, size * rise);
      }
    }
    if (isCalm()) return;
    for (let i = 0; i < 16; i++) {
      const life = (t * 3 + i * 0.29) % 1;
      const { x, y } = point(head, ((i * 53) % 120) - 60);
      const size = (4 + ((i * 7) % 5)) * (1 - life) * fades;
      g.fillStyle(i % 2 === 0 ? 0xf1fcff : 0x8be6ff, 0.9);
      g.fillCircle(
        x + forward * (30 + 90 * life),
        y - 60 - Math.sin(life * Math.PI) * (40 + ((i * 31) % 60)),
        size,
      );
    }
  }

  /** Dark ground with fire in its cracks, as far as the rules say. */
  #burn(
    player: PlayerId,
    patches: PlayerView['own']['burning'],
    { forms }: DeepReadonly<Rules>,
  ): void {
    const g = this.#ground;
    const half = forms.magmaGolem.groundReach / toLane(1);
    const places = patches.map(({ at, ticksLeft }) => {
      const { x, y } = roadPosition(player, at);
      return { x, y: y + FEET, lit: Math.min(1, ticksLeft / GOES_OUT), seed: Math.round(at / 97) };
    });
    // All of the dark first, so that no patch hides the fire of another.
    for (const { x, y, lit } of places) {
      g.fillStyle(0x3a1a12, 0.5 * lit).fillEllipse(x, y, half * 2, 116);
      g.fillStyle(0xd8431f, 0.26 * lit).fillEllipse(x, y, half * 1.5, 84);
    }
    for (const { x, y, lit, seed } of places) {
      for (let i = 0; i < 7; i++) {
        const turn = seed + i * 2.4;
        const far = 0.3 + 0.62 * ((i * 0.37) % 1);
        const px = x + Math.cos(turn) * half * far;
        const py = y + Math.sin(turn) * 48 * far;
        g.lineStyle(5, 0xff7a2f, 0.9 * lit).lineBetween(px - 13, py + 3, px + 11, py - 2);
        g.lineStyle(2, 0xfff0b0, lit).lineBetween(px - 8, py + 2, px + 7, py - 1);
        if (i % 2 === 1) continue;
        const beat = 0.75 + 0.25 * Math.sin(this.#time * 11 + seed + i * 2);
        const tall = 30 * beat * lit;
        const lean = Math.sin(this.#time * 5 + i) * 5;
        for (const [share, color] of [
          [1, 0xe4482a],
          [0.68, 0xffa62a],
          [0.36, 0xfff3c4],
        ] as const) {
          const wide = 9 * share;
          g.fillStyle(color, lit);
          g.fillTriangle(px - wide, py, px + wide, py, px + lean * share, py - tall * share);
        }
      }
    }
  }
}

/** Fills a shape that can be seen as a whole from one point on its edge. */
function fan(g: GameObjects.Graphics, from: Point, shape: readonly Point[]): void {
  shape.forEach((a, i) => {
    const b = shape[i + 1];
    if (b !== undefined) g.fillTriangle(from.x, from.y, a.x, a.y, b.x, b.y);
  });
}

/** Rings that spread over the ground. The calm version shows only one. */
function rings(
  g: GameObjects.Graphics,
  { x, y }: Point,
  [white, light]: readonly [number, number, number],
  t: number,
  size: number,
): void {
  for (const delay of isCalm() ? [0] : [0, 0.1, 0.22]) {
    const wave = (t - delay) / (1 - delay);
    if (wave <= 0) continue;
    const wide = size * Math.sqrt(wave);
    g.lineStyle(24 * (1 - wave) + 2, delay === 0.1 ? white : light, 1 - wave);
    g.strokeEllipse(x, y, wide, wide * 0.4);
  }
}

/** Drops of water, or glowing stones, that fly up and fall. */
function pieces(
  g: GameObjects.Graphics,
  { x, y }: Point,
  form: ChampionForm,
  t: number,
  count: number,
  power: number,
): void {
  if (isCalm()) return;
  const [white, light, deep] = LIGHTS[form];
  for (let i = 0; i < count; i++) {
    const side = ((i * 0.618) % 1) * 2 - 1;
    const px = x + side * 250 * power * Math.sqrt(t);
    const high = (110 + ((i * 53) % 130)) * power;
    const py = y + ((i * 31) % 36) - 18 - 4 * high * t * (1 - t);
    const size = (5 + ((i * 13) % 9)) * (1 - t * 0.4);
    const alpha = Math.min(1, (1 - t) * 3);
    if (form === 'tideShaman') {
      g.fillStyle([light, white, deep][i % 3] ?? light, alpha).fillEllipse(
        px,
        py,
        size,
        size * 1.5,
      );
    } else if (form === 'thunderbird') {
      // Feathers and sparks.
      g.fillStyle([light, white, 0x46549a][i % 3] ?? light, alpha);
      g.fillTriangle(px - size * 0.4, py, px + size * 0.4, py, px + size * 0.3, py + size * 2.2);
    } else {
      const stone = form === 'mammothRider' ? 0x8a6546 : 0x43353f;
      g.fillStyle(i % 2 === 0 ? stone : light, alpha);
      g.fillTriangle(px - size, py + size, px + size, py + size * 0.5, px, py - size);
      if (i % 2 === 0) g.fillStyle(light, alpha).fillCircle(px, py + size * 0.2, size * 0.35);
    }
  }
}
