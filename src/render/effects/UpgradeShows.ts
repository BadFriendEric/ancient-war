import { type GameObjects, Math as PhaserMath, type Scene, TintModes } from 'phaser';
import type { ElementType } from '../../sim';
import { clamp } from '../drawings/draw';
import { BUILDS, PALETTES } from '../drawings/drawFigure';
import type { LevelledUnit } from '../drawings/levelUnits';
import { BLOOM_FRAMES } from '../drawings/sparks';
import { addLandArt, LODGE_SCALE, lodgeLook } from '../landArt';
import type { Point } from '../map';
import { isCalm } from './calm';
import { EFFECTS, SHARPNESS } from './effectArt';
import type { FlashLimiter } from './FlashLimiter';

/** In seconds. At `POP` the old lodge disappears in the light, and the new one breaks out of it. */
const SECONDS = 2.2;
const POP = 0.72;
/** From this share of the way to `POP`, everything turns bright. */
const BRIGHT = 0.82;
/** How long the new lodge stays white. */
const WHITE = 0.22;
/** Rings lie on the ground. */
const FLAT = 0.3;
/** Above buildings, and below totems and units. */
const DEPTH = 0.0004;

const ease = (t: number) => 1 - (1 - clamp(t)) ** 3;
const DEGREES = 180 / Math.PI;
const TAU = Math.PI * 2;
const hex = (color: string) => parseInt(color.slice(1), 16);

/** A building right after its level went up. */
export interface Upgrade {
  type: LevelledUnit;
  from: number;
  to: number;
}

/** The moment a building reaches its next level: its elements rush in, and the new lodge bursts out. */
export class UpgradeShows {
  readonly #scene: Scene;
  readonly #flashes: FlashLimiter;
  readonly #shows = new Map<number, Show>();

  constructor(scene: Scene, flashes: FlashLimiter) {
    this.#scene = scene;
    this.#flashes = flashes;
  }

  /** `at` is the doorstep of the building. */
  start(slot: number, at: Point, upgrade: Upgrade): void {
    this.stop(slot);
    this.#shows.set(slot, new Show(this.#scene, this.#flashes, at, upgrade));
  }

  stop(slot: number): void {
    this.#shows.get(slot)?.destroy();
    this.#shows.delete(slot);
  }

  /** While this is true, the show draws the building. */
  isShowing(slot: number): boolean {
    return this.#shows.has(slot);
  }

  /** `elapsed` is play time in milliseconds. */
  update(elapsed: number): void {
    for (const [slot, show] of this.#shows) if (!show.play(elapsed)) this.stop(slot);
  }
}

/** Drawn in the same units as the lodges, around their doorstep. */
class Show {
  readonly #scene: Scene;
  readonly #flashes: FlashLimiter;
  readonly #upgrade: Upgrade;
  readonly #main: ElementType;
  readonly #second: ElementType;
  readonly #whole: GameObjects.Container;
  readonly #rays: GameObjects.Graphics;
  readonly #flat: GameObjects.Container;
  readonly #upright: GameObjects.Container;
  readonly #lodges: GameObjects.Container;
  readonly #motes: GameObjects.Graphics;
  /** The calm version has a ring in front of the lodge. */
  readonly #front: GameObjects.Container;
  readonly #old: Lodge;
  #new: Lodge | null = null;
  readonly #pieces = new Map<GameObjects.Container, GameObjects.Image[]>();
  #used = new Map<GameObjects.Container, number>();
  /** Whether it may be bright. Asked once, just before. */
  #bright: boolean | null = null;
  #seconds = 0;

  constructor(scene: Scene, flashes: FlashLimiter, { x, y }: Point, upgrade: Upgrade) {
    this.#scene = scene;
    this.#flashes = flashes;
    this.#upgrade = upgrade;
    const { main, second } = BUILDS[upgrade.type];
    [this.#main, this.#second] = [main, second];
    this.#rays = scene.add.graphics();
    this.#flat = scene.add.container(0, 0).setScale(1, FLAT);
    this.#upright = scene.add.container(0, 0);
    this.#lodges = scene.add.container(0, 0);
    this.#motes = scene.add.graphics();
    this.#front = scene.add.container(0, 0).setScale(1, FLAT);
    this.#whole = scene.add
      .container(x, y, [
        this.#rays,
        this.#flat,
        this.#upright,
        this.#lodges,
        this.#motes,
        this.#front,
      ])
      .setScale(LODGE_SCALE)
      .setDepth(DEPTH);
    this.#old = this.#addLodge(upgrade.from);
    this.play(0);
  }

  destroy(): void {
    this.#whole.destroy();
  }

  /** Returns whether it goes on. */
  play(elapsed: number): boolean {
    this.#seconds += elapsed / 1000;
    const t = this.#seconds;
    if (t >= SECONDS) return false;
    this.#rays.clear();
    this.#motes.clear();
    this.#used = new Map();
    if (isCalm()) this.#calm(t);
    else if (t < POP) this.#gather(t);
    else this.#burst(t - POP);
    for (const [layer, images] of this.#pieces) {
      for (const image of images.slice(this.#used.get(layer) ?? 0)) image.setVisible(false);
    }
    return true;
  }

  /** The new one fades in, and a single ring opens. Nothing flashes or shakes. */
  #calm(t: number): void {
    const share = clamp((t - 0.3) / 0.8);
    this.#lodges.setPosition(0, 0).setScale(1);
    this.#old.show(share < 1 ? 1 : 0, null, 0);
    if (share > 0) this.#upgraded().show(share, null, 0);
    if (t > 0.6) {
      const size = 2 + ease(t - 0.6) * 2.4;
      this.#stamp(this.#front, `${this.#main}-ring`, 0, 0, size, 0, 1.4 - t);
    }
  }

  /** Its elements rush in from all sides, and it draws a breath. */
  #gather(t: number): void {
    const [main, second] = [this.#main, this.#second];
    const [hot, warm] = PALETTES[main].glow;
    const k = t / POP;
    for (let i = 0; i < 26; i++) {
      const p = (k * 1.25 - (i % 13) / 26) / 0.62;
      if (p <= 0 || p >= 1) continue;
      const a = i * 2.4 - p * 1.4;
      const r = 340 * (1 - p * p);
      const picture = `${i % 3 ? main : second}-${i % 2 ? 'shard' : 'streak'}`;
      const [x, y] = [Math.cos(a) * r, -90 + Math.sin(a) * r * 0.62];
      const turn = a + Math.PI - 0.4;
      this.#stamp(this.#upright, picture, x, y, 1.6 + p * 1.4, turn, Math.min(1, p * 4));
    }
    this.#stamp(this.#flat, `${main}-ring`, 0, 4 / FLAT, 4.2 * (1 - ease(k)) + 0.8, k * 3, k * 2);
    const squash = k < 0.8 ? 1 - ease(k / 0.8) * 0.16 : 0.84 + ((k - 0.8) / 0.2) ** 2 * 0.34;
    this.#lodges
      .setPosition(Math.sin(t * 95) * k * k * 7, 0)
      .setScale(1 + (1 - squash) * 0.6, squash);
    const bright = k > BRIGHT && this.#mayFlash();
    this.#old.show(1, bright ? hot : warm, clamp((k - 0.35) * 1.7));
  }

  /** Everything bursts out behind the new lodge, `s` seconds after it appeared. */
  #burst(s: number): void {
    const [main, second] = [this.#main, this.#second];
    const [hot, warm] = PALETTES[main].glow;
    const other = PALETTES[second].glow[1];
    const bright = this.#mayFlash();
    const a = clamp(1.15 - s * 2.6);
    if (bright && a > 0) {
      for (let i = 0; i < 12; i++) {
        const turn = -Math.PI * (0.02 + (i / 11) * 0.96) + Math.sin(s * 2) * 0.08;
        const long = 170 + ease(s * 2.6) * (i % 2 ? 210 : 150);
        this.#ray(turn, long, 20 * a, i % 3 ? warm : other, a * 0.85);
      }
    }
    [main, second].forEach((element, i) => {
      const size = 1.2 + ease((s - i * 0.1) * 1.6) * (3.6 - i * 0.7);
      this.#stamp(this.#flat, `${element}-ring`, 0, 6 / FLAT, size, 0, 1.6 - (s - i * 0.1) * 2.4);
    });
    for (const [x, late, size, element] of [
      [-176, 0.02, 1.7, main],
      [176, 0.02, 1.7, main],
      [-120, 0.12, 1.3, second],
      [124, 0.14, 1.3, second],
      [-214, 0.2, 1.1, main],
      [216, 0.22, 1.1, main],
    ] as const) {
      this.#bloom(element, x, size, (s - late) / 0.55);
    }
    this.#fly(main, -120, 22, 400, s / 0.9);
    this.#fly(second, -110, 14, 340, (s - 0.05) / 0.9);
    // Springs up too tall, then settles.
    const spring = 1 + Math.exp(-s * 6.5) * Math.cos(s * 19) * 0.34;
    this.#lodges.setPosition(0, 0).setScale(2 - spring, spring);
    this.#old.show(0, null, 0);
    this.#upgraded().show(1, hot, bright ? 1 - s / WHITE : 0);
    // What is left drifts down.
    for (let i = 0; i < 9; i++) {
      const p = clamp((s - 0.25 - (i % 4) * 0.08) / 1.05);
      if (p <= 0 || p >= 1) continue;
      const x = (i - 4) * 48 + Math.sin(p * 6 + i) * 12;
      const y = -250 + (i % 3) * 40 + p * 170;
      this.#motes.fillStyle(hex(i % 3 ? warm : other)).fillCircle(x, y, 7 * (1 - p));
    }
  }

  /** An element coming out of the ground, with `t` from 0 to 1. */
  #bloom(element: ElementType, x: number, size: number, t: number): void {
    if (t < 0 || t >= 1) return;
    const layer = this.#upright;
    if (element === 'earth') {
      const picture = `rock${Math.round(x + 999) % 3}`;
      this.#stamp(layer, picture, x, 0, size * Math.min(1, t * 7, (1 - t) * 4), 0, 1);
    } else {
      const picture = `${element}-bloom${Math.floor(t * BLOOM_FRAMES)}`;
      this.#stamp(layer, picture, x, 0, size, 0, (1 - t) * 4);
    }
  }

  /** Pieces that fly out and fall. */
  #fly(element: ElementType, y: number, count: number, reach: number, t: number): void {
    if (t < 0 || t >= 1) return;
    for (let i = 0; i < count; i++) {
      const a = i * 2.4;
      const far = reach * (0.45 + ((i * 37) % 55) / 100) * ease(t);
      this.#stamp(
        this.#upright,
        `${element}-${i % 3 ? 'shard' : 'streak'}`,
        Math.cos(a) * far,
        y + Math.sin(a) * far * 0.8 + t * t * reach * 0.5,
        1.7 * (1 - t * 0.7),
        a,
        (1 - t) * 2.5,
      );
    }
  }

  #ray(turn: number, long: number, wide: number, color: string, alpha: number): void {
    const [cos, sin] = [Math.cos(turn), Math.sin(turn)];
    const corners = [
      [60, -5],
      [long * 0.62, -wide],
      [long + 50, 0],
      [long * 0.62, wide],
      [60, 5],
    ] as const;
    const points = corners.map(
      ([x, y]) => new PhaserMath.Vector2(x * cos - y * sin, -120 + x * sin + y * cos),
    );
    this.#rays.fillStyle(hex(color), alpha).fillPoints(points, true);
  }

  /** Shows one piece until the next frame. `turn` is in radians. */
  #stamp(
    layer: GameObjects.Container,
    picture: string,
    x: number,
    y: number,
    scale: number,
    turn: number,
    alpha: number,
  ): void {
    const images = this.#pieces.get(layer) ?? [];
    this.#pieces.set(layer, images);
    const i = this.#used.get(layer) ?? 0;
    this.#used.set(layer, i + 1);
    let image = images[i];
    if (image === undefined) {
      image = this.#scene.make.image({ key: EFFECTS }, false);
      images.push(image);
      layer.add(image);
    }
    image
      .setFrame(picture)
      .setVisible(true)
      .setPosition(x, y)
      .setScale(scale / SHARPNESS)
      .setAngle((turn % TAU) * DEGREES)
      .setAlpha(clamp(alpha));
  }

  #mayFlash(): boolean {
    this.#bright ??= this.#flashes.allow(this.#scene.time.now, isCalm());
    return this.#bright;
  }

  #upgraded(): Lodge {
    this.#new ??= this.#addLodge(this.#upgrade.to);
    return this.#new;
  }

  #addLodge(level: number): Lodge {
    const lodge = new Lodge(this.#scene, this.#upgrade.type, level);
    this.#lodges.add([lodge.picture, lodge.light]);
    return lodge;
  }
}

/** A lodge, and the same shape in one colour on top of it. */
class Lodge {
  readonly picture: GameObjects.Sprite;
  readonly light: GameObjects.Image;

  constructor(scene: Scene, type: LevelledUnit, level: number) {
    this.picture = addLandArt(scene, lodgeLook(scene, type, level));
    this.picture.setScale(this.picture.scale / LODGE_SCALE);
    const { texture, originX, originY, scale } = this.picture;
    this.light = scene.add
      .image(0, 0, texture.key)
      .setOrigin(originX, originY)
      .setScale(scale)
      .setTintMode(TintModes.FILL);
  }

  show(alpha: number, color: string | null, strength: number): void {
    this.picture.setVisible(alpha > 0).setAlpha(alpha);
    this.light.setVisible(color !== null && strength > 0).setAlpha(clamp(strength));
    if (color === null) return;
    this.light.setFrame(this.picture.frame.name, false, false).setTint(hex(color));
  }
}
