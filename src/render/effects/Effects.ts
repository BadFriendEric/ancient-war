import type { Scene } from 'phaser';
import type { CombatantType, ElementType } from '../../sim';
import { BLOOM_FRAMES, ROCKS } from '../drawings/sparks';
import type { Point } from '../map';
import { isCalm } from './calm';
import { FlashLimiter } from './FlashLimiter';
import { Pieces } from './Pieces';
import { divide, type Mix } from './recipes';

/** Units stand in front of what lies on the ground. Health bars stay in front of everything. */
const DEPTHS = { ground: 0.0001, air: 0.15 };
const BUDGET = { most: 420, calm: 130, least: 120 };
/** Below about 50 frames per second there are too many pieces for this device. */
const SLOW_MS = 20;
const FAST_MS = 17.5;
const REVIEW_MS = 1000;
const HIDDEN_MS = 250;
/** From a unit's feet up to its chest. */
const CHEST = 42;
/** How long a thrown blade is in the air. Short, because the damage has already landed. */
const FLIGHT_MS = 150;

const random = (low: number, high: number) => low + Math.random() * (high - low);

export interface Strike {
  type: CombatantType;
  mix: Mix;
  /** Feet of the attacker and of whatever it hits. */
  from: Point;
  to: Point;
}

/**
 * Every battle effect. Each element has its own way to burst, and each unit its own way to strike.
 * The unit's recipe decides which elements it uses, so a new unit gets fitting effects for free.
 */
export class Effects {
  readonly #scene: Scene;
  readonly #pieces: Pieces;
  readonly #flashes = new FlashLimiter();
  /** What this device can handle. Shrinks when frames take too long. */
  #budget = BUDGET.most;
  #frames = { time: 0, count: 0 };

  constructor(scene: Scene) {
    this.#scene = scene;
    this.#pieces = new Pieces(scene, DEPTHS);
    this.#limit();
  }

  /** For measuring. */
  get status(): { pieces: number; budget: number } {
    return { pieces: this.#pieces.count, budget: this.#pieces.budget };
  }

  /** `elapsed` is play time in milliseconds, which stands still while the match is paused. */
  update(elapsed: number): void {
    this.#review(this.#scene.game.loop.rawDelta);
    this.#pieces.update(elapsed);
  }

  // ---------- What happens in the battle ----------

  strike({ type, mix, from, to }: Strike): void {
    const main = mix[0]?.element ?? 'fire';
    const second = mix[1]?.element ?? main;
    const forward = Math.sign(to.x - from.x) || 1;
    const chest = { x: to.x, y: to.y - CHEST };
    if (type === 'ranged') {
      this.#blades(mix, { x: from.x + forward * 26, y: from.y - CHEST - 14 }, chest, () => {
        this.#burst(chest, mix, 10, 1);
        this.bloom(main, to, 1);
        this.bloom(second, { x: to.x + forward * 16, y: to.y + 4 }, 0.6, 50);
      });
      return;
    }
    if (type === 'antiArmor') {
      this.#jet(main, from, chest, forward);
      this.#burst(chest, mix, 11, 1.1, forward);
      this.bloom(main, { x: to.x + forward * 8, y: to.y }, 1.05);
      this.#ring(chest, second, 0.8, 1);
      return;
    }
    if (type === 'armored') {
      // The ground breaks between the two, towards the enemy.
      const middle = (from.x + forward * 44 + to.x) / 2;
      [0, 1, 2].forEach((i) => {
        const at = { x: middle + forward * (i - 0.5) * 22, y: to.y + ((i % 2) - 0.5) * 10 };
        this.bloom(main, at, 0.55 + i * 0.2, i * 45);
      });
      this.#ring({ x: middle, y: to.y }, second, 1.2, 0.36);
      this.bloom(second, { x: middle - forward * 16, y: to.y + 7 }, 0.6, 60);
      this.#cloud({ x: middle, y: to.y }, 'dust', 4);
      this.#burst({ x: middle, y: to.y - 12 }, mix, 10, 1);
      return;
    }
    if (type === 'champion') {
      // All four at once, one after another.
      mix.forEach(({ element }, i) => {
        this.bloom(element, { x: to.x + (i - 1.5) * 26, y: to.y + (i % 2) * 7 }, 1.15, i * 40);
      });
      this.#ring(chest, main, 1.5, 1);
      this.#ring(to, second, 1.7, 0.36, 60);
      this.#burst(chest, mix, 22, 1.4);
      this.#pop(chest, 'fire', 1);
      return;
    }
    // Melee: whatever it is made of blazes up around the enemy.
    [-0.6, 0.5, 0].forEach((k, i) => {
      this.bloom(main, { x: to.x + k * 38, y: to.y + (i === 2 ? 5 : -3) }, 0.72 + i * 0.2, i * 30);
    });
    this.#burst(chest, mix, 9, 1);
  }

  /** Returns whether the unit that was hit may turn white. */
  hit(feet: Point, mix: Mix): boolean {
    return this.#pop({ x: feet.x, y: feet.y - CHEST }, mix[0]?.element ?? 'fire', 0.62);
  }

  /** The fallen burst into the elements they were made of. */
  death(feet: Point, mix: Mix, big: boolean): void {
    const size = big ? 1.7 : 1;
    const chest = { x: feet.x, y: feet.y - CHEST * size };
    const shapes = divide(mix, big ? 4 : 2);
    shapes.forEach((element, i) => {
      const x = feet.x + (i - (shapes.length - 1) / 2) * 24 * size;
      this.bloom(element, { x, y: feet.y }, 1.25 * size, i * 50);
    });
    this.#burst(chest, mix, big ? 46 : 20, 1.25 * size);
    this.#cloud(feet, 'smoke', big ? 7 : 3);
    mix.slice(0, big ? 4 : 2).forEach(({ element }, i) => {
      this.#ring(feet, element, (1.15 - i * 0.2) * size, 0.36, i * 90);
    });
    // Some of it rises, as if set free.
    for (const element of divide(mix, big ? 12 : 5)) {
      this.#pieces.add({
        picture: `${element}-shard`,
        x: feet.x + random(-22, 22) * size,
        y: feet.y - random(10, 70) * size,
        vx: random(-10, 10),
        vy: random(-95, -45),
        life: random(700, 1200),
        delay: random(60, 260),
        from: 1.3,
        to: 0.4,
        aims: true,
      });
    }
  }

  /** A blow against a stronghold. Its attackers' elements, and pieces of its walls. */
  siege(gate: Point): void {
    for (const picture of ['bone', 'wood', 'wood', 'bone']) this.#chip(gate, picture);
    this.#cloud(gate, 'dust', 2);
  }

  // ---------- Building blocks ----------

  /** An element coming out of the ground: flames, a splash, a whirlwind or breaking stone. */
  bloom(element: ElementType, { x, y }: Point, fullSize: number, delay = 0): void {
    const calm = isCalm();
    // The calm version only keeps the first of several.
    if (calm && delay > 0) return;
    const size = calm ? fullSize * 0.7 : fullSize;
    const alpha = calm ? 0.75 : 1;
    if (element === 'earth') {
      this.#pieces.add({
        picture: `rock${Math.floor(random(0, ROCKS - 0.01))}`,
        x,
        y,
        life: 430,
        delay,
        from: 0,
        to: size,
        alpha,
        sprouts: true,
        angle: random(-12, 12),
        fadesAfter: 0.8,
      });
      return;
    }
    this.#pieces.add({
      picture: `${element}-bloom`,
      frames: BLOOM_FRAMES,
      alpha,
      x,
      y,
      life: element === 'fire' ? 380 : 340,
      delay,
      from: size * 0.8,
      to: size,
      fadesAfter: 0.75,
    });
  }

  /** Pieces fly out in all directions, or mostly `forward`, and fall. */
  #burst({ x, y }: Point, mix: Mix, count: number, force: number, forward = 0): void {
    const shown = isCalm() ? Math.ceil(count * 0.4) : count;
    divide(mix, shown).forEach((element, i) => {
      const angle = random(-Math.PI, Math.PI);
      const speed = random(90, 260) * force;
      const light = element === 'fire' || element === 'air';
      this.#pieces.add({
        picture: i % 3 === 0 ? `${element}-streak` : `${element}-shard`,
        x,
        y,
        vx: Math.cos(angle) * speed + forward * 130,
        vy: Math.sin(angle) * speed * 0.8 - 90,
        gravity: light ? 160 : 620,
        life: random(300, 580),
        from: random(1.2, 1.9),
        to: 0.5,
        aims: true,
      });
    });
  }

  #chip({ x, y }: Point, picture: string): void {
    if (isCalm() && Math.random() < 0.6) return;
    this.#pieces.add({
      picture,
      x,
      y: y - 40,
      vx: random(-150, 150),
      vy: random(-300, -120),
      gravity: 900,
      life: random(480, 700),
      from: random(0.4, 0.75),
      to: 0.4,
      spin: random(-700, 700),
      fadesAfter: 0.8,
    });
  }

  #cloud({ x, y }: Point, picture: 'dust' | 'smoke', count: number): void {
    for (let i = 0; i < count; i++) {
      this.#pieces.add({
        picture,
        x: x + random(-20, 20),
        y: y - random(0, 10),
        vx: random(-55, 55),
        vy: random(-50, -12),
        life: random(380, 720),
        from: 0.4,
        to: random(0.8, 1.2),
        alpha: 0.5,
        fadesAfter: 0.15,
        angle: random(0, 360),
      });
    }
  }

  #ring({ x, y }: Point, element: ElementType, size: number, flat: number, delay = 0): void {
    this.#pieces.add({
      picture: `${element}-ring`,
      x,
      y,
      life: 380,
      delay,
      from: size * 0.2,
      to: size,
      flat,
      alpha: 0.85,
      fadesAfter: 0.35,
      ground: flat < 1,
    });
  }

  /** A comic-book burst. Bright, so it counts as a flash, in real time even at higher speeds. */
  #pop({ x, y }: Point, element: ElementType, size: number): boolean {
    if (!this.#flashes.allow(this.#scene.time.now, isCalm())) return false;
    this.#pieces.add({
      picture: `${element}-star`,
      x,
      y,
      life: 210,
      from: size * 0.5,
      to: size,
      angle: random(0, 90),
      spin: 130,
      fadesAfter: 0.55,
    });
    return true;
  }

  #jet(element: ElementType, from: Point, to: Point, forward: number): void {
    const x = from.x + forward * 62;
    this.#pieces.add({
      picture: `${element}-jet`,
      x,
      y: from.y - CHEST + 4,
      vx: (to.x - x) / 0.13 + forward * 90,
      vy: (to.y - from.y + CHEST - 4) / 0.13,
      life: 190,
      from: 0.6,
      to: 1,
      aims: true,
      fadesAfter: 0.5,
    });
  }

  /** Three blades that spin together, in the colours of the recipe. */
  #blades(mix: Mix, from: Point, to: Point, onArrival: () => void): void {
    const seconds = FLIGHT_MS / 1000;
    const gravity = 1500;
    const start = random(0, 360);
    divide(mix, 3).forEach((element, i) => {
      this.#pieces.add({
        picture: `${element}-blade`,
        x: from.x,
        y: from.y,
        vx: (to.x - from.x) / seconds,
        vy: (to.y - from.y) / seconds - (gravity * seconds) / 2,
        gravity,
        life: FLIGHT_MS,
        from: 0.75,
        to: 0.85,
        angle: start + i * 120,
        spin: 1500,
        fadesAfter: 1,
        ...(i === 0 ? { onEnd: onArrival } : {}),
      });
    });
  }

  // ---------- Keeping it smooth ----------

  #review(frame: number): void {
    // The tab was hidden, which says nothing about the device.
    if (frame > HIDDEN_MS) return;
    this.#frames.time += frame;
    this.#frames.count += 1;
    if (this.#frames.time >= REVIEW_MS) {
      const average = this.#frames.time / this.#frames.count;
      if (average > SLOW_MS) this.#budget = Math.max(BUDGET.least, this.#budget * 0.75);
      else if (average < FAST_MS) this.#budget = Math.min(BUDGET.most, this.#budget + 20);
      this.#frames = { time: 0, count: 0 };
    }
    this.#limit();
  }

  #limit(): void {
    this.#pieces.budget = isCalm() ? Math.min(BUDGET.calm, this.#budget) : this.#budget;
  }
}
