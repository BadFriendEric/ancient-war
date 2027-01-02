import { type Cameras, GameObjects, type Scene } from 'phaser';
import { CRACKS, MOON, scatter } from '../../drawings/clash';
import { clamp, lerp, type Point } from '../../drawings/draw';
import { FOUR, PALETTES, TRIBES } from '../../drawings/drawFigure';
import { roadPosition } from '../../map';
import type { CinematicMoment } from '../AscensionCinematic';
import type { FlashLimiter } from '../FlashLimiter';
import { Brush } from './Brush';
import { ClashChampion } from './ClashChampion';
import { addPlace } from './clashArt';
import { Gaze } from './Gaze';
import { clashDrawings } from '../../fileArt';
import { drawPaintedBlow, drawPaintedPower, drawRing } from './paintedPowers';
import { drawPower } from './powers';
import { Stamps } from './Stamps';
import {
  APART,
  AT,
  BLOW_Y,
  ease,
  GROUND,
  leapPoint,
  leapt,
  MEET,
  MIDDLE,
  mirror,
  part,
  SCALE,
  showing,
  soft,
  type Stage,
  stageOf,
  standing,
  WIDTH,
} from './story';
import { CROSSED } from './champion';

const HEIGHT = 720;
const TAU = Math.PI * 2;
const NIGHT = 0x0b0713;
const PLAYERS = [0, 1] as const;
/** Where a champion that is not on the road yet will soon be. */
const ARRIVAL = 13_000;

/**
 * "They meet": two pairs of eyes, a leap, a blow in front of a red moon, and a lock that holds
 * while the players choose. Follows only the moment it is given, and remembers nothing else.
 */
export class FirstClash {
  readonly #scene: Scene;
  readonly #flashes: FlashLimiter;
  readonly #screen: GameObjects.Container;
  readonly #shaking: GameObjects.Container;
  readonly #world: GameObjects.Container;
  readonly #sky: GameObjects.Image;
  readonly #moon: GameObjects.Container;
  readonly #moonCracks: Brush;
  readonly #hills: GameObjects.Image;
  readonly #crater: Brush;
  readonly #glows: Stamps;
  readonly #behind: Brush;
  readonly #champions: readonly [ClashChampion, ClashChampion];
  readonly #front: Brush;
  readonly #sparks: Stamps;
  readonly #flash: GameObjects.Rectangle;
  readonly #gaze: Gaze;
  readonly #dusk: GameObjects.Rectangle;
  /** Light that flies to the road, over everything. */
  readonly #comets: Brush;
  /** Whether the style has painted pieces for powers and blows. */
  readonly #isPainted = clashDrawings().isPainted;
  /** Whether the blow that shows now may flash. */
  #bright: boolean | null = null;

  constructor(scene: Scene, flashes: FlashLimiter, depth: number) {
    this.#scene = scene;
    this.#flashes = flashes;
    const group = (children: GameObjects.GameObject[]) =>
      scene.make.container({}, false).add(children);
    const brush = () => new Brush(scene.make.graphics({}, false));
    const cover = (color: number) =>
      new GameObjects.Rectangle(scene, MIDDLE, 360, 2000, 1200, color);

    this.#sky = addPlace(scene, 'sky');
    this.#moonCracks = brush();
    this.#moon = group([addPlace(scene, 'moon'), this.#moonCracks.graphics]);
    this.#hills = addPlace(scene, 'hills');
    this.#crater = brush();
    this.#glows = new Stamps(scene);
    this.#behind = brush();
    this.#champions = [new ClashChampion(scene, 0), new ClashChampion(scene, 1)];
    this.#front = brush();
    this.#sparks = new Stamps(scene);
    this.#world = group([
      this.#sky,
      this.#moon,
      this.#hills,
      addPlace(scene, 'floor'),
      this.#crater.graphics,
      this.#glows.container,
      this.#behind.graphics,
      ...this.#champions.map(({ container }) => container),
      this.#front.graphics,
      this.#sparks.container,
    ]);
    this.#shaking = group([this.#world]);
    this.#flash = cover(0xfff8e6);
    this.#gaze = new Gaze(scene);
    this.#dusk = cover(NIGHT);
    this.#screen = group([this.#shaking, this.#flash, this.#gaze.container, this.#dusk]);
    this.#comets = brush();
    // Lets it fade as one picture. Does nothing without WebGL.
    this.#screen.enableFilters();
    for (const object of [this.#screen, this.#comets.graphics]) {
      scene.add.existing(object);
      object.setDepth(depth).setVisible(false);
    }
  }

  hide(): void {
    this.#screen.setVisible(false);
    this.#comets.graphics.setVisible(false);
  }

  update(moment: CinematicMoment | null): void {
    if (moment === null) {
      this.hide();
      this.#bright = null;
      return;
    }
    const stage = stageOf(moment);
    const { cut, t, calm, shown } = stage;
    this.#screen.setVisible(shown > 0);
    this.#fade(shown);
    this.#dusk.setVisible(stage.dusk > 0).setAlpha(stage.dusk);

    const gazing = cut === 'gaze';
    this.#gaze.container.setVisible(gazing);
    this.#shaking.setVisible(!gazing);
    this.#drawFlash(gazing ? -1 : cut === 'crash' ? t - AT.blow : -1, calm);
    this.#comets.clear();
    this.#comets.graphics.setVisible(cut === 'reveal');
    if (gazing) {
      this.#gaze.update(t, stage.champions.poses);
      return;
    }

    this.#drawPlace(stage);
    this.#drawChampions(stage);
    for (const layer of [this.#glows, this.#behind, this.#front, this.#sparks]) layer.clear();
    this.#shadows(stage);
    this.#embers(stage);
    if (cut === 'leap') this.#leap(stage);
    if (cut === 'crash') this.#crash(stage);
    if (cut === 'choosing') this.#lock(stage);
    if (cut === 'calm' && stage.champions.x >= MIDDLE - APART.locked) {
      this.#contact(MIDDLE, MEET, stage.champions.time, 0, 0.5);
    }
    if (cut === 'reveal') this.#reveal(stage, moment);
  }

  /** Fades as one picture. Otherwise every part would show the parts behind it. */
  #fade(shown: number): void {
    const camera = this.#screen.filterCamera as Cameras.Scene2D.Camera | null;
    if (camera === null) this.#screen.setAlpha(shown);
    else {
      camera.setAlpha(shown);
      this.#screen.setFiltersForceComposite(shown < 1);
    }
  }

  /** Only one, at the blow, and only if nothing else on screen has flashed too often. */
  #drawFlash(since: number, calm: boolean): void {
    const during = since >= 0 && since < 0.14;
    if (!during) this.#bright = null;
    else this.#bright ??= this.#flashes.allow(this.#scene.time.now, calm);
    this.#flash.setVisible(this.#bright === true).setAlpha(0.9 * (1 - part(since, 0.02, 0.14)));
  }

  // ---------- The place ----------

  #drawPlace({ camera, rise, broken, crater, heat }: Stage): void {
    const { zoom, y, shake } = camera;
    this.#shaking.setPosition(...shake);
    this.#world.setScale(zoom).setPosition(MIDDLE - MIDDLE * zoom, HEIGHT / 2 - y * zoom);
    // Things far away move less.
    this.#sky.setY(-rise * 0.9);
    this.#moon.setPosition(MOON.x, MOON.y - rise * 0.72);
    this.#hills.setY(-rise * 0.25);
    this.#moonCracks.clear();
    const moonLight = 0.55 + heat * 0.45;
    drawCracks(this.#moonCracks, 0, 10, broken, 1.25, 1, ['#8a2f22', '#ffe2a0'], moonLight);
    this.#crater.clear();
    const glow = 0.5 + heat * 0.5;
    drawCracks(this.#crater, MIDDLE, GROUND + 6, crater, 1.7, 0.16, ['#1a0a16', '#ff9a4a'], glow);
  }

  #drawChampions({ champions }: Stage): void {
    const { x, y, push, time, wind, poses } = champions;
    for (const player of PLAYERS) {
      const { container } = this.#champions[player];
      container
        .setPosition(mirror(player, x) + push, y[player])
        .setScale(player === 0 ? SCALE : -SCALE, SCALE);
      this.#champions[player].pose(poses[player], time, wind);
    }
  }

  #shadows({ cut, t, champions, rise, sides }: Stage): void {
    this.#glows.glow(MOON.x, MOON.y - rise * 0.72, 440, 440, '#ff7a4a', 0.4);
    for (const player of PLAYERS) {
      this.#glows.glow(mirror(player, 0), 260, 420, 700, TRIBES[player][2], sides * 1.4);
      const flying = (cut === 'leap' && leapt(t) > 0.3) || (cut === 'crash' && t < AT.crash);
      if (flying) continue;
      const x = cut === 'leap' ? MIDDLE - APART.start : champions.x;
      this.#behind.disc(mirror(player, x), GROUND + 4, 100, 9, '#08030c', 0.6);
    }
  }

  #embers({ t, embers }: Stage): void {
    for (let i = 0; i < 26; i++) {
      const k = (t * (0.05 + scatter(i) * 0.06) + Math.abs(scatter(i * 9))) % 1;
      const x = scatter(i * 3) * WIDTH + Math.sin(t + i) * 20;
      const r = 1.6 + scatter(i) * 2;
      const alpha = embers * Math.sin(k * Math.PI);
      this.#behind.disc(x, GROUND + 10 - k * 420, r, r, i % 2 ? '#ffb27a' : '#ffd9a0', alpha);
    }
  }

  // ---------- What happens ----------

  #leap({ t }: Stage): void {
    const k = leapt(t);
    const power = soft(part(t, 1.06, 1.24));
    const ring = part(t, 1.08, 1.4);
    for (const player of PLAYERS) {
      const x = mirror(player, MIDDLE - APART.start);
      this.#pebbles(x, t, power * (1 - part(t, 1.5, 1.7)), 110);
      if (ring > 0 && ring < 1) {
        // The power runs out along the ground.
        const r = 30 + 260 * ease(ring);
        const color = TRIBES[player][1];
        this.#behind.arc(x, GROUND + 6, [r, r * 0.16], [0, TAU], 16 * (1 - ring), color);
      }
      this.#dust(x, part(t, AT.leap, 1.75), 8, 110);
      this.#wake(player, k, t);
    }
  }

  /** Bands of the four elements along the way they came. */
  #wake(player: 0 | 1, k: number, time: number): void {
    if (k <= 0.03) return;
    const from = Math.max(0, k - 0.62);
    FOUR.forEach((name, i) => {
      const points = Array.from({ length: 6 }, (_, n): Point => {
        const [x, y] = leapPoint(lerp(from, k, n / 5));
        const off = (i - 1.5) * 17 * (0.4 + n * 0.12) + Math.sin(time * 16 + i * 2 - n) * 5;
        return [mirror(player, x + off * 0.8 - 6), y + off * 0.5 + 6];
      });
      const [, warm, deep] = PALETTES[name].glow;
      this.#behind.ribbon(points, [1, 8, 13, 17, 19, 12], deep);
      this.#behind.ribbon(points, [1, 3, 6, 9, 10, 6], warm);
    });
  }

  #crash({ t, champions }: Stage): void {
    this.#contact(MIDDLE, champions.y[0] - standing(CROSSED) + MEET, t, 1, 0.75);
    if (t >= AT.crash) {
      this.#dust(MIDDLE, part(t, AT.crash, 2.9), 22, 420);
      this.#rocks(MIDDLE, t - AT.crash);
      const tension = 0.35 * soft(part(t, 2.6, 3));
      for (const off of [-230, 230]) this.#pebbles(MIDDLE + off, 0, tension, 190);
    }
    this.#blow(MIDDLE, BLOW_Y, t - AT.blow, 0.8);
  }

  #lock({ t, calm, heat, champions }: Stage): void {
    if (!calm)
      for (const off of [-230, 230]) this.#pebbles(MIDDLE + off, t, 0.35 + heat * 0.65, 190);
    this.#contact(MIDDLE + champions.push, MEET, calm ? t * 0.4 : t, heat, 0.5);
  }

  #reveal({ t, calm, champions }: Stage, { own, enemy, champions: road }: CinematicMoment): void {
    const gain = showing(t, calm);
    const time = calm ? t * 0.4 : t;
    const skid = calm ? 0 : part(t, 0, 0.5);
    for (const player of PLAYERS) {
      const x = mirror(player, champions.x);
      const power = player === 0 ? own : enemy;
      const side = player === 0 ? 1 : -1;
      if (power !== null) {
        if (this.#isPainted) drawPaintedPower(this.#glows, power, x, side, gain, time);
        else drawPower(this.#behind, this.#glows, power, x, side, gain, time);
      }
      if (skid > 0) this.#dust(x + side * 60, skid, 9, 120);
    }
    if (calm) return;
    // Where they were locked, everything bursts apart. No flash.
    this.#ring(MIDDLE, MEET, part(t, 0, 0.42), 40, 460, 34);
    this.#fly(part(t, 1.04, 1.4), road);
  }

  /** The light of the clash splits, and flies to where each champion really stands on the road. */
  #fly(k: number, road: CinematicMoment['champions']): void {
    if (k <= 0 || k >= 1) return;
    const s = soft(k);
    for (const player of PLAYERS) {
      const to = roadPosition(player, road[player] ?? ARRIVAL);
      const at = (n: number): Point => {
        const m = clamp(n);
        return [lerp(MIDDLE, to.x, m), lerp(MEET, to.y - 40, m) - Math.sin(m * Math.PI) * 60];
      };
      const path = [at(s - 0.4), at(s - 0.2), at(s - 0.08), at(s)];
      const [hot, warm, deep] = TRIBES[player];
      for (const [size, color] of [
        [1, deep],
        [0.66, warm],
        [0.34, hot],
      ] as const) {
        this.#comets.ribbon(path, [1, 16 * size, 34 * size, 46 * size], color);
        this.#comets.disc(...at(s), 23 * size, 23 * size, color);
      }
    }
  }

  // ---------- Pieces ----------

  /** The shapes that fly out of a blow. */
  #blow(x: number, y: number, t: number, size: number): void {
    if (t < 0 || t > 1.1) return;
    if (this.#isPainted) drawPaintedBlow(this.#sparks, x, y, t, size);
    const fade = this.#isPainted ? 0 : 1 - part(t, 0.12, 0.42);
    for (let i = 0; i < 14 && fade > 0; i++) {
      const a = (i / 14) * TAU + 0.17;
      const long = size * (340 + ((i * 83) % 240)) * ease(t / 0.16);
      const [dx, dy, w] = [Math.cos(a), Math.sin(a), 17 * size * fade];
      const color = PALETTES[FOUR[i % 4] ?? 'fire'].glow[1];
      this.#front.shape(
        [
          [x - dy * w, y + dx * w],
          [x + dx * long, y + dy * long],
          [x + dy * w, y - dx * w],
        ],
        color,
      );
    }
    const k = part(t, 0.02, 0.6);
    if (!this.#isPainted) this.#ring(x, y, k, size * 60, size * 760, 60 * size);
    if (k <= 0 || k >= 1) return;
    const far = 360 * size;
    FOUR.forEach((name, e) => {
      for (let i = 0; i < 8; i++) {
        const a = i * 2.4 + e * 0.62;
        const reach = far * (0.45 + ((i * 37) % 55) / 100) * ease(t);
        this.#sparks.piece(
          `${name}-${i % 3 ? 'shard' : 'streak'}`,
          x + Math.cos(a) * reach,
          y + Math.sin(a) * reach * 0.8 + t * t * far * 0.5,
          1.7 * (1 - t * 0.7),
          a,
          (1 - t) * 2.5,
        );
      }
    });
  }

  /** A ring that grows, with a quarter for each element. */
  #ring(x: number, y: number, k: number, from: number, by: number, width: number): void {
    if (k <= 0 || k >= 1) return;
    const r = from + by * ease(k);
    if (this.#isPainted) {
      const colors = FOUR.map((name) => PALETTES[name].glow[1]);
      drawRing(this.#sparks, x, y, r, 0.5 + k, 1.3 * (1 - k), colors);
      return;
    }
    FOUR.forEach((name, i) => {
      const a = i * (TAU / 4) + 0.5 + k;
      this.#front.arc(
        x,
        y,
        [r, r],
        [a, a + TAU / 4 - 0.06],
        width * (1 - k),
        PALETTES[name].glow[1],
      );
    });
  }

  /** Where the weapons touch: a hot point that spits sparks. */
  #contact(x: number, y: number, time: number, heat: number, size: number): void {
    const r = 13 * size * (1 + Math.sin(time * 9) * 0.08);
    this.#sparks.glow(x, y, 130 * size, 130 * size, '#ffb84a', 0.5);
    this.#sparks.glow(x, y, 50 * size, 50 * size, '#fff3c4', 0.9);
    this.#front.disc(x, y, r, r, '#fff8e0');
    const count = Math.round(8 + heat * 12);
    for (let i = 0; i < count; i++) {
      const k = (time * (0.9 + (i % 3) * 0.2) + i * 0.37) % 1;
      const a = -Math.PI / 2 + Math.sin(i * 7.3) * 1.5;
      const far = (60 + ((i * 41) % 90)) * size * ease(k);
      const [dx, dy] = [Math.cos(a), Math.sin(a)];
      const [px, py] = [x + dx * far, y + dy * far + k * k * 70 * size];
      this.#front.band(
        [
          [px, py],
          [px - dx * 13, py - dy * 13 - k * 8],
        ],
        [6 * (1 - k) * size, 1],
        PALETTES[FOUR[i % 4] ?? 'fire'].glow[1],
      );
    }
  }

  #dust(x: number, k: number, count: number, reach: number): void {
    if (k <= 0 || k >= 1) return;
    const out = ease(k);
    for (let i = 0; i < count; i++) {
      const side = i % 2 ? 1 : -1;
      if (this.#isPainted) {
        const far = scatter(i) * 0.4 + out * (0.4 + scatter(i * 3) * 0.7);
        const size = (16 + 30 * out * (0.5 + scatter(i))) / 30;
        const y = GROUND - 4 - scatter(i * 5) * 34 * out;
        const color = i % 3 ? '#b58aa0' : '#f0b898';
        const turn = scatter(i * 7) * 0.6;
        this.#glows.light(
          'puff',
          x + side * (12 + reach * far),
          y,
          [side * size, size],
          turn,
          1 - k,
          color,
        );
        continue;
      }
      this.#behind.disc(
        x + side * (12 + reach * (scatter(i) * 0.4 + out * (0.4 + scatter(i * 3) * 0.7))),
        GROUND - 4 - scatter(i * 5) * 34 * out,
        12 + 26 * out * (0.5 + scatter(i)),
        9 + 17 * out,
        i % 3 ? '#8a5a62' : '#b98672',
        0.75 * (1 - k),
      );
    }
  }

  /** Small stones that hang in the air when the power is great. */
  #pebbles(x: number, time: number, k: number, spread: number): void {
    if (k <= 0) return;
    for (let i = 0; i < 12; i++) {
      const up = ((time * (0.25 + scatter(i) * 0.3) + scatter(i * 3)) % 1) * k;
      const size = (3 + scatter(i * 7) * 6) * Math.sin(Math.min(1, up * 1.4) * Math.PI);
      if (size <= 0) continue;
      const px = x + (scatter(i * 5) - 0.5) * 2 * spread;
      if (this.#isPainted) {
        const grown = size / 9;
        this.#glows.light(
          'chunk',
          px,
          GROUND - up * 210,
          [grown, grown],
          time * 2 + i,
          1,
          '#c9a0c4',
        );
        continue;
      }
      const at = turned(px, GROUND - up * 210, size, time * 2 + i);
      this.#behind.shape(STONE.map(at), i % 3 ? '#5a3a58' : '#8a5a6a');
    }
  }

  /** Pieces of the ground, thrown up by the crash. */
  #rocks(x: number, t: number): void {
    if (t > 0.9) return;
    for (let i = 0; i < 16; i++) {
      const side = i % 2 ? 1 : -1;
      const y = GROUND - (260 + scatter(i * 3) * 420) * t + 900 * t * t;
      if (y > GROUND + 12) continue;
      const px = x + side * (40 + (120 + scatter(i) * 420) * t);
      const size = 7 + scatter(i * 7) * 13;
      if (this.#isPainted) {
        this.#sparks.light('chunk', px, y, [size / 13, size / 13], t * 7 + i, 1, '#c9a0c4');
        continue;
      }
      const at = turned(px, y, size, t * 7 + i);
      this.#front.shape(STONE.map(at), '#3a1f3c');
      this.#front.shape(STONE_TOP.map(at), '#7a4658');
    }
  }
}

const STONE: readonly Point[] = [
  [-1, 0.4],
  [-0.5, -0.9],
  [0.7, -0.7],
  [1, 0.4],
  [0, 1],
];
const STONE_TOP: readonly Point[] = [
  [-0.5, -0.9],
  [0.7, -0.7],
  [0.3, -0.2],
  [-0.5, -0.2],
];
function turned(x: number, y: number, size: number, turn: number): (point: Point) => Point {
  const [c, s] = [Math.cos(turn) * size, Math.sin(turn) * size];
  return ([px, py]) => [x + px * c - py * s, y + px * s + py * c];
}

/** Glowing cracks that grow outwards with `k`. Those in the moon end at its edge. */
function drawCracks(
  brush: Brush,
  x: number,
  y: number,
  k: number,
  size: number,
  flat: number,
  [dark, light]: readonly [string, string],
  alpha: number,
): void {
  if (k <= 0) return;
  for (const crack of CRACKS) {
    const shown = k * (crack.length - 1);
    const line: Point[] = [];
    for (const [i, point] of crack.entries()) {
      const before = crack[i - 1] ?? point;
      const step = clamp(shown - i + 1);
      if (i > 0 && step <= 0) break;
      const [px, py] = [lerp(before[0], point[0], step), lerp(before[1], point[1], step)];
      const next: Point = [x + px * size, y + py * size * flat];
      if (flat === 1 && Math.hypot(...next) > MOON.r - 4) break;
      line.push(next);
    }
    brush.band(line, [5 * size], dark, alpha);
    brush.band(line, [2.4 * size, 2 * size, 1], light, alpha);
  }
}
