import type { GameObjects, Scene } from 'phaser';
import { type ElementType, LANE_LENGTH, type PlayerId } from '../sim';
import { boltPoints } from './drawings/evolving';
import { isCalm } from './effects/calm';
import type { FlashLimiter } from './effects/FlashLimiter';
import { type Point, roadPosition } from './map';
import { SHAKE } from './screenShake';
import { PLAYER_COLORS } from './style';

/** Above the units: the dark, then the cloud, then its lightning. All below the texts that rise. */
const DEPTH = { dark: 0.231, cloud: 0.233, bolts: 0.236 };
/** From the road up to the middle of the cloud. */
const CLOUD_UP = 176;
/** How much of the way it takes to rise from its village to the road. */
const RISE = 0.14;
const FADE_MS = 900;
/** Lightning strikes in volleys, this far apart, which are three flashes in a second at most. */
const VOLLEY_MS = 360;
const BOLT_MS = 340;
const CRACKLE_MS = 420;
const MARK_MS = 800;
/** More at once would only be a white wall. Everyone else still gets the ring on the ground. */
const MOST_BOLTS = 8;
const DARKEST = 0.5;
/** Outside first: its width and how strong it is. */
const BOLT = [
  [22, 0.35],
  [10, 0.9],
  [4, 1],
] as const;
interface Colors {
  /** Outside first. */
  bolt: readonly [number, number, number];
  rain: number;
}
const USUAL: Colors = { bolt: [0x5f8dff, 0xa9d0ff, 0xffffff], rain: 0xa9c6ea };
/** What falls from a cloud says what it was infused with: sparks, rain that heals, or mud. */
const INFUSED: Partial<Record<ElementType, Colors>> = {
  fire: { bolt: [0xff5a1c, 0xffb04a, 0xfff3c4], rain: 0xff8a3a },
  water: { bolt: USUAL.bolt, rain: 0x4fe0ff },
  earth: { bolt: [0xa8742c, 0xf0c36a, 0xfffbe0], rain: 0x9a6a3c },
};
/** Parts of the cloud: across, up, and how wide. The first ones lie behind. */
const PUFFS = [
  [-215, 14, 170],
  [205, 10, 180],
  [-130, -26, 190],
  [125, -30, 200],
  [0, -46, 230],
  [-170, 24, 180],
  [165, 26, 190],
  [-70, 18, 210],
  [75, 20, 220],
  [0, 30, 240],
] as const;

interface Storm {
  player: PlayerId;
  /** Where the cloud grew. */
  from: Point;
  age: number;
  /** How long it takes to cross the valley. */
  ms: number;
  colors: Colors;
}

interface Bolt {
  points: readonly (readonly [number, number])[];
  age: number;
  /** 1 for those that strike, and less for those that stay in the cloud. */
  size: number;
  colors: Colors;
}

interface Strike {
  at: Point;
  isGiant: boolean;
  colors: Colors;
}

/** A Thunderhead on its way: a dark sky, a cloud that crosses the valley, and its lightning. */
export class StormView {
  readonly #scene: Scene;
  readonly #flashes: FlashLimiter;
  readonly #dark: GameObjects.Rectangle;
  readonly #cloud: GameObjects.Graphics;
  readonly #lines: GameObjects.Graphics;
  #storms: Storm[] = [];
  /** Who was struck since the last volley. */
  #waiting: Strike[] = [];
  #marks: (Strike & { age: number })[] = [];
  #bolts: Bolt[] = [];
  #sinceCrackle = 0;
  #sinceVolley = VOLLEY_MS;
  #light = 0;
  #seed = 0;

  constructor(scene: Scene, flashes: FlashLimiter) {
    this.#scene = scene;
    this.#flashes = flashes;
    this.#dark = scene.add
      .rectangle(640, 360, 1280, 720, 0x0a0f24)
      .setDepth(DEPTH.dark)
      .setVisible(false);
    this.#cloud = scene.add.graphics().setDepth(DEPTH.cloud);
    this.#lines = scene.add.graphics({ lineJoin: 'round' }).setDepth(DEPTH.bolts);
  }

  begin(player: PlayerId, from: Point, ms: number, infusion: ElementType | null): void {
    const colors = (infusion && INFUSED[infusion]) ?? USUAL;
    this.#storms.push({ player, from, age: 0, ms, colors });
  }

  /** Lightning hits a unit of this player. */
  strike(player: PlayerId, at: number, isGiant: boolean): void {
    const storm = this.#storms.find((one) => one.player !== player);
    const { colors } = storm ?? { colors: USUAL };
    this.#waiting.push({ at: roadPosition(player, at), isGiant, colors });
  }

  /** `elapsed` is play time since the last frame, in milliseconds. */
  update(elapsed: number): void {
    const g = this.#cloud.clear();
    this.#lines.clear();
    this.#sinceVolley += elapsed;
    this.#light = Math.max(0, this.#light - elapsed / 260);
    this.#storms = this.#storms.filter((storm) => (storm.age += elapsed) < storm.ms + FADE_MS);
    if (this.#waiting.length > 0 && this.#sinceVolley >= VOLLEY_MS) this.#volley();
    this.#sinceCrackle += elapsed;
    if (!isCalm() && this.#sinceCrackle >= CRACKLE_MS) this.#crackle();
    const darkness = Math.max(0, ...this.#storms.map(strengthOf));
    // Lightning makes the land bright for a moment.
    this.#dark.setVisible(darkness > 0).setAlpha(DARKEST * darkness * (1 - 0.75 * this.#light));
    for (const storm of this.#storms) drawCloud(g, storm, this.#light);
    this.#drawMarks(elapsed);
    this.#drawBolts(elapsed);
  }

  #volley(): void {
    const strikes = this.#waiting;
    this.#waiting = [];
    this.#sinceVolley = 0;
    this.#marks.push(...strikes.map((strike) => ({ ...strike, age: 0 })));
    strikes.slice(0, MOST_BOLTS).forEach(({ at, isGiant, colors }, i) => {
      const count = isGiant && !isCalm() ? 3 : 1;
      for (let n = 0; n < count; n++) {
        this.#seed = (this.#seed + 1) % 1_000;
        const lean = ((i * 47 + n * 83) % 130) - 65;
        const from: [number, number] = [at.x + lean, at.y - CLOUD_UP + 20];
        const points = boltPoints(from, [at.x, at.y - 6], this.#seed);
        this.#bolts.push({ points, age: 0, size: 1, colors });
      }
    });
    if (isCalm()) return;
    if (this.#flashes.allow(this.#scene.time.now, false)) this.#light = 1;
    const strength = 0.006 + Math.min(4, strikes.length) * 0.0015;
    this.#scene.cameras.main.shake(240, strength * SHAKE, true);
  }

  /** Small lightning along the cloud, so that it lives even while it passes over nobody. */
  #crackle(): void {
    this.#sinceCrackle = 0;
    for (const storm of this.#storms) {
      const { x, y, size } = placeOf(storm);
      if (storm.age > storm.ms) continue;
      this.#seed = (this.#seed + 1) % 1_000;
      const start = x + (((this.#seed * 53) % 240) - 200) * size;
      const from: [number, number] = [start, y + 20 * size];
      const points = boltPoints(from, [start + 170 * size, y + 58 * size], this.#seed);
      this.#bolts.push({ points, age: 0, size: 0.45, colors: storm.colors });
    }
  }

  /** Scorched ground and a ring where someone was struck. */
  #drawMarks(elapsed: number): void {
    const g = this.#lines;
    this.#marks = this.#marks.filter((mark) => (mark.age += elapsed) < MARK_MS);
    for (const { at, isGiant, age, colors } of this.#marks) {
      const t = age / MARK_MS;
      const wide = (isGiant ? 230 : 130) * Math.sqrt(t);
      g.fillStyle(colors.bolt[1], 0.45 * (1 - t) ** 2).fillEllipse(
        at.x,
        at.y + 6,
        wide,
        wide * 0.4,
      );
      g.lineStyle(8 * (1 - t) + 1, 0xdcecff, 1 - t);
      g.strokeEllipse(at.x, at.y + 6, wide, wide * 0.4);
    }
  }

  #drawBolts(elapsed: number): void {
    const g = this.#lines;
    this.#bolts = this.#bolts.filter((bolt) => (bolt.age += elapsed) < BOLT_MS);
    // The calm version leaves out the white core.
    const layers = isCalm() ? BOLT.slice(0, 2) : BOLT;
    for (const { points, age, size, colors } of this.#bolts) {
      const left = Math.min(1, (1 - age / BOLT_MS) * 2) * (isCalm() ? 0.5 : 1);
      for (const [i, [width, alpha]] of layers.entries()) {
        g.lineStyle(width * size, colors.bolt[i] ?? 0xffffff, alpha * left).beginPath();
        points.forEach(([x, y], i) => (i === 0 ? g.moveTo(x, y) : g.lineTo(x, y)));
        g.strokePath();
      }
    }
  }
}

/** From 0 to 1: how dark the sky is now. It breaks loose quickly, and leaves slowly. */
function strengthOf({ age, ms }: Storm): number {
  return Math.max(0, Math.min(1, age / 350, (ms + FADE_MS - age) / FADE_MS));
}

/** Where its cloud is now, and the point on the road below it. */
function placeOf({ player, from, age, ms }: Storm): Point & { size: number; over: Point } {
  const way = Math.min(1, age / ms);
  const risen = Math.min(1, way / RISE);
  const over = roadPosition(player, LANE_LENGTH * way);
  // It leaves over the enemy's castle.
  const beyond = (Math.max(0, age - ms) / FADE_MS) * 160 * (player === 0 ? 1 : -1);
  return {
    x: from.x + (over.x - from.x) * risen + beyond,
    y: from.y + (over.y - CLOUD_UP - from.y) * risen,
    size: 0.35 + 0.75 * risen,
    over: { x: over.x + beyond, y: over.y },
  };
}

function drawCloud(g: GameObjects.Graphics, storm: Storm, light: number): void {
  const { player, age, colors } = storm;
  const { x, y, size, over } = placeOf(storm);
  const alpha = strengthOf(storm);

  g.fillStyle(0x05070f, 0.3 * alpha).fillEllipse(over.x, over.y + 8, 470 * size, 120);
  const drops = isCalm() ? 14 : 34;
  for (let i = 0; i < drops; i++) {
    const across = (((i * 61) % 100) / 100 - 0.5) * 430 * size;
    const fall = isCalm() ? 0.5 : (age / 420 + ((i * 37) % 100) / 100) % 1;
    const top = y + 30 * size + fall * (over.y - y - 30);
    g.lineStyle(3, colors.rain, (colors === USUAL ? 0.5 : 0.85) * alpha);
    g.lineBetween(x + across, top, x + across - 9, top + 30);
  }
  for (const [layer, [dark, bright]] of LAYERS.entries()) {
    PUFFS.forEach(([dx, up, wide], i) => {
      const drift = isCalm() ? 0 : Math.sin(age / 500 + i * 1.9) * 7;
      const shrink = 1 - layer * 0.24;
      const color = mix(dark, bright, light);
      g.fillStyle(layer === 0 ? mix(color, PLAYER_COLORS[player], 0.3) : color, alpha);
      g.fillEllipse(
        x + (dx + drift) * size,
        y + (up - layer * 15) * size,
        wide * size * shrink,
        wide * 0.56 * size * shrink,
      );
    });
  }
}

/** Of the cloud, from its rim to its top: as it is, and lit by lightning. */
const LAYERS = [
  [0x12162a, 0x5b74b8],
  [0x242b48, 0xa9c4f5],
  [0x3a4468, 0xe8f2ff],
] as const;

function mix(a: number, b: number, share: number): number {
  const part = (shift: number) => {
    const [from, to] = [(a >> shift) & 0xff, (b >> shift) & 0xff];
    return Math.round(from + (to - from) * share) << shift;
  };
  return part(16) | part(8) | part(0);
}
