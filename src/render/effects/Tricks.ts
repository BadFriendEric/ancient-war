import type { GameObjects, Scene } from 'phaser';
import { LANE_LENGTH, type PlayerId } from '../../sim';
import { TRICK_FRAMES } from '../drawings/tricks';
import { type Point, ROAD_LENGTH, ROAD_WIDTH, roadPosition, roadSection } from '../map';
import { isCalm } from './calm';
import { EFFECTS, SHARPNESS } from './effectArt';
import type { Effects } from './Effects';
import type { FlashLimiter } from './FlashLimiter';
import type { Piece } from './Pieces';
import type { Span } from './trickMoments';

/** From a unit's feet up to its chest. */
const CHEST = 42;
/** Radius of the picture of Last Blaze, whose tongues of fire reach as far as it hurts. */
const BLAZE_RADIUS = 78;
/** From a unit's feet forward to its front, which is where the rules say it stands. */
const FRONT = 18;
const MOSS = { color: 0x5f9c2c, alpha: 0.42, depth: -0.4 };
/** The standing stones of a Living Wall: pixels between them, and rows from the middle of the road. */
const STONES = { every: 40, back: -ROAD_WIDTH / 2, front: ROAD_WIDTH / 2 + 8, scale: 0.8 };

const random = (low: number, high: number) => low + Math.random() * (high - low);

/** Where a unit stands, with a key that no other unit has. */
export interface Standing extends Point {
  key: string;
  /** Stone Bearers are wide. */
  big: boolean;
}

/**
 * The effects of the units' tricks, smaller than any ability of a champion. They share their pieces
 * and flashes with all other effects.
 *
 * Everyone attacks whoever is in front. Ten tricks on top of each other can't be told apart, so
 * each kind shows once at a time: per target, or per side for those that travel.
 */
export class Tricks {
  readonly #scene: Scene;
  readonly #effects: Effects;
  readonly #flashes: FlashLimiter;
  readonly #moss: GameObjects.Graphics;
  readonly #stones: GameObjects.Image[] = [];
  /** Until when each trick is still showing somewhere. */
  readonly #busy = new Map<string, number>();
  #now = 0;

  constructor(scene: Scene, effects: Effects, flashes: FlashLimiter) {
    this.#scene = scene;
    this.#effects = effects;
    this.#flashes = flashes;
    this.#moss = scene.add.graphics().setDepth(MOSS.depth);
  }

  /** `elapsed` is play time in milliseconds. */
  update(elapsed: number): void {
    this.#now += elapsed;
  }

  #turn(trick: string, where: string | number, ms: number): boolean {
    const key = `${trick} ${where}`;
    if ((this.#busy.get(key) ?? 0) > this.#now) return false;
    this.#busy.set(key, this.#now + ms);
    return true;
  }

  #add(piece: Piece): void {
    this.#effects.pieces.add(piece);
  }

  #bits(
    picture: string,
    { x, y }: Point,
    count: number,
    { force = 1, forward = 0, gravity = 500 } = {},
  ): void {
    for (let i = 0; i < (isCalm() ? Math.ceil(count * 0.35) : count); i++) {
      const angle = random(-Math.PI, Math.PI);
      const speed = random(60, 190) * force;
      this.#add({
        picture,
        x,
        y,
        vx: Math.cos(angle) * speed + forward * 90,
        vy: Math.sin(angle) * speed * 0.7 - 90,
        gravity,
        life: random(280, 520),
        from: random(0.9, 1.5),
        to: 0.4,
        aims: true,
      });
    }
  }

  // ---------- Ember Dancer ----------

  /** Last Blaze: its burning skull rears up, and fire runs along the ground as far as it hurts. */
  lastBlaze({ x, y }: Point, forward: number, reached: readonly Point[], nearby: number): void {
    const calm = isCalm();
    const size = toPixels(nearby) / BLAZE_RADIUS;
    this.#add({
      picture: 'blaze-ring',
      x: x + forward * FRONT,
      y,
      life: 460,
      from: size * 0.25,
      to: size,
      alpha: calm ? 0.6 : 0.95,
      fadesAfter: 0.5,
      ground: true,
      vital: true,
    });
    this.#add({
      picture: 'blaze-skull',
      x,
      y: y - 46,
      vy: calm ? -20 : -80,
      life: 620,
      from: calm ? 0.55 : 0.32,
      to: calm ? 0.62 : 0.8,
      alpha: calm ? 0.7 : 1,
      fadesAfter: 0.6,
      flip: forward < 0,
      vital: true,
    });
    if (this.#flashes.allow(this.#scene.time.now, calm)) {
      this.#add({
        picture: 'fire-star',
        x,
        y: y - 40,
        life: 200,
        from: 0.7,
        to: 1.5,
        spin: 120,
        fadesAfter: 0.5,
      });
    }
    reached.forEach((feet, i) => {
      this.#effects.bloom('fire', { x: feet.x, y: feet.y + 3 }, 0.62, 90 + i * 25);
    });
    this.#bits('fire-streak', { x, y: y - 40 }, 9, { force: 1.5, gravity: 200 });
  }

  // ---------- Wind Slinger ----------

  /** Whirlwind: a tall twister runs through its targets, and carries them back. */
  whirlwind(player: PlayerId, from: Point, targets: readonly Point[], forward: number): void {
    const last = targets.at(-1);
    if (last === undefined || !this.#turn('whirlwind', player, 620)) return;
    const calm = isCalm();
    const start = from.x + forward * 34;
    const end = last.x + forward * 46;
    const life = 620;
    this.#add({
      picture: 'twister',
      frames: TRICK_FRAMES,
      repeats: calm ? 1 : 3,
      x: start,
      y: from.y - 66,
      vx: ((end - start) * 1000) / life,
      vy: ((last.y - from.y) * 1000) / life,
      life,
      from: 0.5,
      to: 0.94,
      alpha: calm ? 0.6 : 0.96,
      fadesAfter: 0.72,
      vital: true,
    });
    for (let i = 0; i < (calm ? 1 : 4); i++) {
      this.#add({
        picture: 'dust',
        x: start + ((end - start) * i) / 3,
        y: from.y,
        vx: random(-40, 40),
        vy: -30,
        life: 520,
        delay: i * 130,
        from: 0.4,
        to: 1,
        alpha: 0.5,
        fadesAfter: 0.2,
      });
    }
  }

  // ---------- Stone Bearer ----------

  /** Living Wall: moss between two rows of standing stones, as far as it protects. Call every frame. */
  walls(spans: readonly (Span & { player: PlayerId })[]): void {
    this.#moss.clear();
    const places = spans.flatMap(({ player, from, to }) => {
      const [first, ...rest] = roadSection(player, from, to);
      if (first === undefined) return [];
      this.#moss.lineStyle(ROAD_WIDTH, MOSS.color, MOSS.alpha).beginPath().moveTo(first.x, first.y);
      for (const { x, y } of rest) this.#moss.lineTo(x, y);
      this.#moss.strokePath();
      const count = Math.max(2, Math.round(toPixels(to - from) / STONES.every));
      const at = (share: number, across: number) =>
        roadPosition(player, from + (to - from) * share, across);
      return [
        ...Array.from({ length: count + 1 }, (_, i) => at(i / count, STONES.back)),
        ...[0, 0.5, 1].map((share) => at(share, STONES.front)),
      ];
    });
    places.forEach(({ x, y }, i) => {
      const stone = (this.#stones[i] ??= this.#scene.add
        .image(0, 0, EFFECTS, 'menhir')
        .setScale(STONES.scale / SHARPNESS));
      stone
        .setVisible(true)
        .setPosition(x, y - 16)
        .setDepth((y - 14) / 10_000);
    });
    for (const stone of this.#stones.slice(places.length)) stone.setVisible(false);
  }

  /** Someone near a Living Wall was hit: a shield of leaves catches part of it. */
  guard({ key, x, y }: Standing, forward: number): void {
    if (!this.#turn('guard', key, 420)) return;
    this.#add({
      picture: 'guard',
      x: x + forward * 20,
      y: y - CHEST,
      vx: -forward * 24,
      life: 340,
      from: 0.7,
      to: 0.92,
      flip: forward < 0,
      alpha: isCalm() ? 0.6 : 0.95,
      fadesAfter: 0.5,
    });
  }

  // ---------- Tide Spear ----------

  /** Riptide: a low wave runs along the road and breaks over everyone it hits. */
  riptide(player: PlayerId, from: Point, targets: readonly Point[], forward: number): void {
    const last = targets.at(-1);
    if (last === undefined || !this.#turn('riptide', player, 460)) return;
    const start = from.x + forward * 40;
    const end = last.x + forward * 34;
    const life = 460;
    this.#add({
      picture: 'breaker',
      frames: TRICK_FRAMES,
      x: start,
      y: from.y - 24,
      vx: ((end - start) * 1000) / life,
      vy: ((last.y - from.y) * 1000) / life,
      life,
      from: 0.6,
      to: 0.92,
      flip: forward < 0,
      alpha: isCalm() ? 0.65 : 1,
      fadesAfter: 0.75,
      vital: true,
    });
    for (const { x, y } of targets) {
      const share = Math.abs(x - start) / Math.max(1, Math.abs(end - start));
      this.#effects.bloom('water', { x, y: y + 4 }, 0.72, share * life * 0.8, true);
    }
  }
}

const toPixels = (distance: number) => (distance / LANE_LENGTH) * ROAD_LENGTH;
