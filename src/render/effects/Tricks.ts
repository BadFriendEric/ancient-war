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
/** Flames shrink during this time before they go out. */
const GOES_OUT_MS = 400;

const random = (low: number, high: number) => low + Math.random() * (high - low);

/** Where a unit stands, with a key that no other unit has. */
export interface Standing extends Point {
  key: string;
  /** Stone Bearers are wide. */
  big: boolean;
}

export interface Burning extends Standing {
  ms: number;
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
  readonly #burning = new Map<string, { flames: GameObjects.Image; start: number }>();
  readonly #free: GameObjects.Image[] = [];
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

  /** Kindle: flames cling to everyone on fire until they go out. Call every frame. */
  kindle(units: readonly Burning[]): void {
    const calm = isCalm();
    const left = new Set(this.#burning.keys());
    for (const { key, x, y, ms, big } of units) {
      left.delete(key);
      let fire = this.#burning.get(key);
      if (fire === undefined) {
        const flames = this.#free.pop() ?? this.#scene.add.image(0, 0, EFFECTS);
        // Neighbours flicker at different moments.
        fire = { flames: flames.setVisible(true), start: random(0, TRICK_FRAMES) };
        this.#burning.set(key, fire);
        this.#bits('fire-shard', { x, y: y - CHEST }, 4, { gravity: 100 });
      }
      const frame = Math.floor(this.#now / (calm ? 260 : 90) + fire.start) % TRICK_FRAMES;
      fire.flames
        .setFrame(`kindle${frame}`)
        .setPosition(x, y - 40)
        .setDepth(y / 10_000 + 0.00001)
        .setAlpha((calm ? 0.65 : 1) * Math.min(1, ms / GOES_OUT_MS))
        .setScale((big ? 1.05 : 0.82) / SHARPNESS);
    }
    for (const key of left) {
      const fire = this.#burning.get(key);
      this.#burning.delete(key);
      if (fire !== undefined) this.#free.push(fire.flames.setVisible(false));
    }
  }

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

  /** Twin Blades: one blade of air goes over the units and one of fire goes under. Each leaves a cut. */
  twinBlades(player: PlayerId, from: Point, targets: readonly Point[], forward: number): void {
    if (!this.#turn('twinBlades', player, 330)) {
      for (const { x, y } of targets) {
        this.#bits('air-shard', { x, y: y - CHEST }, 2, { forward });
      }
      return;
    }
    const seconds = 0.2;
    targets.slice(0, 2).forEach((to, i) => {
      const fiery = i === 1;
      const element = fiery ? 'fire' : 'air';
      const start = { x: from.x + forward * 26, y: from.y - CHEST - 12 };
      const end = { x: to.x, y: to.y - CHEST };
      const gravity = fiery ? -3000 : 3000;
      const cut = () => {
        this.#add({
          picture: fiery ? 'cut-fire' : 'cut',
          ...end,
          vx: forward * 40,
          life: 230,
          from: 0.7,
          to: 1.25,
          angle: (fiery ? 32 : -32) * forward,
          flip: forward < 0,
          alpha: isCalm() ? 0.7 : 1,
          vital: true,
        });
        this.#bits(`${element}-shard`, end, 4, { forward });
      };
      for (let k = 0; k < 3; k++) {
        this.#add({
          picture: `${element}-blade`,
          ...start,
          vx: (end.x - start.x) / seconds,
          vy: (end.y - start.y) / seconds - (gravity * seconds) / 2,
          gravity,
          life: seconds * 1000,
          from: 0.72,
          to: 0.8,
          angle: k * 120,
          spin: fiery ? -1700 : 1700,
          fadesAfter: 1,
          vital: true,
          ...(k === 0 ? { onEnd: cut } : {}),
        });
      }
    });
  }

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

  /** Stone Skin: slabs slam together where the shot lands, and it breaks on them. */
  stoneSkin({ key, x, y }: Standing, forward: number): void {
    if (!this.#turn('stoneSkin', key, 420)) return;
    const at = { x: x + forward * 30, y: y - CHEST - 2 };
    this.#add({
      picture: 'slab',
      ...at,
      life: 420,
      from: 0.72,
      to: 0.86,
      flip: forward < 0,
      alpha: isCalm() ? 0.8 : 1,
      fadesAfter: 0.7,
      vital: true,
    });
    this.#bits('earth-shard', at, 3, { forward });
    this.#bits('air-streak', at, 4, { forward: forward * 1.6, force: 1.2 });
  }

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

  /** Undertow: a whirlpool opens under the target, and arms of water pull it down. */
  undertow({ key, x, y, big }: Standing): void {
    if (!this.#turn('undertow', key, 700)) return;
    const size = big ? 1.05 : 0.8;
    const alpha = isCalm() ? 0.6 : 1;
    this.#add({
      picture: 'whirl',
      frames: TRICK_FRAMES,
      repeats: isCalm() ? 1 : 2,
      x,
      y: y + 2,
      life: 760,
      from: size * 0.5,
      to: size,
      alpha,
      fadesAfter: 0.65,
      ground: true,
      vital: true,
    });
    this.#add({
      picture: 'grasp',
      frames: TRICK_FRAMES,
      x,
      y: y - 40 * size,
      life: 620,
      from: size,
      to: size,
      alpha,
      fadesAfter: 0.85,
      vital: true,
    });
  }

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
