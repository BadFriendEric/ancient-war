import type { GameObjects, Scene } from 'phaser';
import type { CombatantType, ElementType } from '../../sim';
import { BEAST_FRAMES, BLOOM_FRAMES, ROCKS } from '../drawings/sparks';
import type { Point } from '../map';
import type { AbilityShow } from './abilityShows';
import { isCalm } from './calm';
import { Bolts } from './Bolts';
import { FlashLimiter } from './FlashLimiter';
import { Pieces } from './Pieces';
import { divide, EVERYTHING, type Mix } from './recipes';

/** Units stand in front of what lies on the ground. Health bars stay in front of everything. */
const DEPTHS = { shade: 0.00005, ground: 0.0001, air: 0.15 };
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

/** The cloud of a Stormcaller's attack, in pixels and milliseconds. */
const CLOUD = { above: 92, ms: 620, spread: 62, between: 45 };

/** How fast an ability spreads from the champion to the end of its reach. */
const SPREAD_MS = 260;

/** The herd of a stampede. `runUp` is how far behind the champion it appears, in pixels. */
const HERD = { count: 9, calm: 3, runUp: 150, beyond: 60, ms: 760, spread: 420 };
/** From the middle of a beast's picture down to its hooves. */
const HOOVES = 55;

const random = (low: number, high: number) => low + Math.random() * (high - low);

export interface Strike {
  type: CombatantType;
  mix: Mix;
  /** Feet of the attacker and of whatever it hits. */
  from: Point;
  to: Point;
  /** Further enemies hit by the same attack. */
  others: readonly Point[];
}

/** Somewhere an ability comes out of the ground. `share` is how far along its reach that is. */
export interface Place extends Point {
  share: number;
}

/**
 * Every battle effect. Each element has its own way to burst, and each unit its own way to strike.
 * The unit's recipe decides which elements it uses, so a new unit gets fitting effects for free.
 */
export class Effects {
  readonly #scene: Scene;
  /** Shared with the tricks, so that all effects have one budget. */
  readonly pieces: Pieces;
  readonly #shade: GameObjects.Rectangle;
  #mood = { color: 0, alpha: 0, ms: 1, age: Infinity };
  readonly #bolts: Bolts;
  readonly #flashes: FlashLimiter;
  /** What starts later, in play time. */
  #later: { left: number; run: () => void }[] = [];
  /** What this device can handle. Shrinks when frames take too long. */
  #budget = BUDGET.most;
  #frames = { time: 0, count: 0 };

  constructor(scene: Scene, flashes = new FlashLimiter()) {
    this.#scene = scene;
    this.#flashes = flashes;
    this.pieces = new Pieces(scene, DEPTHS);
    this.#bolts = new Bolts(scene, DEPTHS.air);
    const { width, height } = scene.scale.gameSize;
    this.#shade = scene.add
      .rectangle(width / 2, height / 2, width, height)
      .setDepth(DEPTHS.shade)
      .setVisible(false);
    this.#limit();
  }

  /** For measuring. */
  get status(): { pieces: number; budget: number } {
    return { pieces: this.pieces.count, budget: this.pieces.budget };
  }

  /** `elapsed` is play time in milliseconds, which stands still while the match is paused. */
  update(elapsed: number): void {
    this.#review(this.#scene.game.loop.rawDelta);
    this.pieces.update(elapsed);
    this.#bolts.update(elapsed);
    for (const one of this.#later) one.left -= elapsed;
    const due = this.#later.filter(({ left }) => left <= 0);
    this.#later = this.#later.filter(({ left }) => left > 0);
    for (const { run } of due) run();
    this.#mood.age += elapsed;
    const { color, alpha, ms, age } = this.#mood;
    const share = Math.min(1, age / ms);
    // Quickly there, then slowly back.
    const strength = Math.min(1, share * 10, (1 - share) * 2);
    this.#shade.setVisible(strength > 0).setFillStyle(color, alpha * strength);
  }

  // ---------- What happens in the battle ----------

  strike({ type, mix, from, to, others }: Strike): void {
    const main = mix[0]?.element ?? 'fire';
    const second = mix[1]?.element ?? main;
    const forward = Math.sign(to.x - from.x) || 1;
    const chest = { x: to.x, y: to.y - CHEST };
    if (type === 'stormcaller') {
      this.#storm(mix, [to, ...others]);
      return;
    }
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
      this.pieces.add({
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

  // ---------- Big moments ----------

  /** `places` lie along its reach, and `reached` are the feet of everyone it touches. */
  ability(
    show: AbilityShow,
    champion: Point,
    forward: number,
    places: readonly Place[],
    reached: readonly Point[],
  ): void {
    if (!isCalm()) this.#mood = { ...show.mood, age: 0 };
    if (show.wave === 'return') this.#gather(champion, show.after);
    const start = () => {
      this.#release(show, champion, forward, places, reached);
    };
    if (show.after === 0) start();
    else this.#later.push({ left: show.after, run: start });
  }

  #release(
    show: AbilityShow,
    champion: Point,
    forward: number,
    places: readonly Place[],
    reached: readonly Point[],
  ): void {
    if (show.spirit !== null) this.#spirit(show.spirit, champion, forward);
    show.rings.forEach((element, i) => {
      this.#ring(champion, element, 3.4 - i * 0.45, 0.34, i * 130, 700);
    });
    if (show.blow) {
      const chest = { x: champion.x, y: champion.y - CHEST };
      this.#pop(chest, 'fire', 2.6);
      this.#burst(chest, EVERYTHING, 48, 2.1);
      this.#cloud(champion, 'dust', 8);
    }
    if (show.wave === 'elements') this.#eruption(places);
    else if (show.wave === 'leaves') this.#leaves(places);
    else if (show.wave === 'herd') this.#herd(champion, forward, places, reached);
    else {
      // All four elements stand around the champion.
      EVERYTHING.forEach(({ element }, i) => {
        const x = champion.x + (i - 1.5) * 44;
        this.bloom(element, { x, y: champion.y + (i % 2 === 0 ? 8 : -8) }, 1.4, i * 40, true);
      });
    }
    if (show.lights === null) return;
    for (const feet of reached) this.#light(champion, feet, show.lights);
  }

  /** All four elements break out of the road, one after another. */
  #eruption(places: readonly Place[]): void {
    places.forEach(({ x, y, share }, i) => {
      const delay = share * SPREAD_MS;
      const element = EVERYTHING[i % EVERYTHING.length]?.element ?? 'fire';
      // The furthest burst the highest, like a wave that breaks.
      this.bloom(element, { x, y: y + 8 }, 1.35 + share * 0.75, delay, true);
      this.bloom('earth', { x: x + 16, y: y - 6 }, 0.7 + share * 0.3, delay + 50, true);
    });
  }

  /** Spirit beasts run along the road, on both sides of the units, and drive everyone before them. */
  #herd(
    champion: Point,
    forward: number,
    places: readonly Place[],
    reached: readonly Point[],
  ): void {
    const calm = isCalm();
    const end = places.reduce<Point>(
      (best, place) => ((place.x - best.x) * forward > 0 ? place : best),
      champion,
    );
    const from = { x: champion.x - forward * HERD.runUp, y: champion.y };
    const long = (end.x - from.x) * forward + HERD.beyond;
    const count = calm ? HERD.calm : HERD.count;
    for (let i = 0; i < count; i++) {
      // Half of them run behind the units, and those are not always the same elements.
      const behind = (i + Math.floor(i / 4)) % 2 === 0;
      const across = behind ? random(-34, -16) : random(8, 26);
      const size = behind ? random(0.78, 0.92) : random(0.92, 1.12);
      const life = HERD.ms * random(0.92, 1.1);
      const delay = (i / count) * HERD.spread;
      const element = EVERYTHING[i % EVERYTHING.length]?.element ?? 'fire';
      const y = from.y + across;
      this.pieces.add({
        picture: `${element}-beast`,
        frames: BEAST_FRAMES,
        repeats: 3,
        x: from.x - forward * random(0, 30),
        y: y - HOOVES * size,
        vx: (forward * long * 1000) / life,
        vy: ((end.y - from.y) * 1000) / life,
        life,
        delay,
        from: size * 0.7,
        to: size,
        alpha: calm ? 0.6 : 0.95,
        fadesAfter: 0.8,
        flip: forward < 0,
        ground: behind,
        vital: true,
      });
      // The ground breaks and dust rises under its hooves.
      for (const share of [0.25, 0.5, 0.75]) {
        const at = { x: from.x + forward * long * share, y: y + (end.y - from.y) * share };
        this.#cloud(at, 'dust', calm ? 1 : 3, delay + life * share);
      }
    }
    for (const { x, y, share } of places) {
      if ((x - champion.x) * forward <= 0) continue;
      this.bloom('earth', { x, y: y + 16 }, 0.5 + share * 0.3, share * HERD.ms * 0.7, true);
    }
    for (const feet of reached) this.#cloud(feet, 'dust', 3);
  }

  /** What burst out of the champion flies back into it, and arrives after `ms`. */
  #gather({ x, y }: Point, ms: number): void {
    const to = { x, y: y - 24 };
    divide(EVERYTHING, isCalm() ? 10 : 44).forEach((element, i) => {
      const angle = random(-Math.PI, Math.PI);
      const far = random(110, 240);
      const life = ms * random(0.45, 0.8);
      const from = { x: to.x + Math.cos(angle) * far, y: to.y + Math.sin(angle) * far * 0.7 };
      this.pieces.add({
        picture: `${element}-${i % 3 === 0 ? 'streak' : 'shard'}`,
        ...from,
        vx: ((to.x - from.x) * 1000) / life,
        vy: ((to.y - from.y) * 1000) / life,
        life,
        delay: random(0, ms - life),
        from: 0.8,
        to: 1.7,
        aims: true,
        fadesAfter: 0.95,
        vital: true,
      });
    });
    // Rings that close around it, instead of opening.
    EVERYTHING.slice(0, isCalm() ? 1 : 3).forEach(({ element }, i) => {
      this.pieces.add({
        picture: `${element}-ring`,
        x,
        y,
        life: ms * 0.6,
        delay: i * ms * 0.18,
        from: 2.6,
        to: 0.2,
        flat: 0.34,
        alpha: 0.85,
        fadesAfter: 0.9,
        ground: true,
        vital: true,
      });
    });
  }

  /** New leaves fly up and drift down. */
  #leaves(places: readonly Place[]): void {
    for (const { x, y, share } of places) {
      for (let i = 0; i < (isCalm() ? 1 : 4); i++) {
        this.pieces.add({
          picture: 'leaf',
          x: x + random(-22, 22),
          y: y - random(0, 16),
          vx: random(-30, 30),
          vy: random(-170, -90),
          gravity: 110,
          life: random(900, 1400),
          delay: share * SPREAD_MS * 1.4 + random(0, 80),
          from: random(0.9, 1.4),
          to: 0.7,
          angle: random(0, 360),
          spin: random(-260, 260),
          vital: true,
        });
      }
    }
  }

  /** A light flies from the champion into a unit, and rises up around it. */
  #light(champion: Point, feet: Point, mix: Mix): void {
    const main = mix[0]?.element ?? 'fire';
    const from = { x: champion.x, y: champion.y - 120 };
    const to = { x: feet.x, y: feet.y - CHEST };
    const seconds = 0.34;
    // Those close by are reached first.
    const delay = 60 + Math.abs(to.x - from.x) * 1.1 + random(0, 70);
    const gravity = 900;
    this.pieces.add({
      picture: `${main}-streak`,
      x: from.x,
      y: from.y,
      vx: (to.x - from.x) / seconds,
      vy: (to.y - from.y) / seconds - (gravity * seconds) / 2,
      gravity,
      life: seconds * 1000,
      delay,
      from: 1.1,
      to: 1.5,
      aims: true,
      fadesAfter: 1,
      vital: true,
    });
    this.#ring(feet, main, 0.75, 0.36, delay + seconds * 1000, 520);
    divide(mix, isCalm() ? 3 : 8).forEach((element, i) => {
      const turning = i % 2 === 0;
      this.pieces.add({
        // Life itself, when it is Earth.
        picture: turning ? (main === 'earth' ? 'leaf' : `${main}-shard`) : `${element}-streak`,
        x: feet.x + random(-24, 24),
        y: feet.y - random(0, 24),
        vy: random(-130, -70),
        life: random(600, 950),
        delay: delay + seconds * 1000 + i * 45,
        from: 0.9,
        to: 0.4,
        angle: -90,
        spin: turning ? 160 : 0,
      });
    });
  }

  /** Rises out of the champion, grows and lunges. Without the lunge in the calm version. */
  #spirit(picture: string, { x, y }: Point, forward: number): void {
    const calm = isCalm();
    this.pieces.add({
      picture,
      x: x + forward * 10,
      y: y - 120,
      vx: calm ? 0 : forward * 46,
      vy: calm ? 0 : -14,
      life: 1050,
      from: calm ? 0.75 : 0.35,
      to: calm ? 0.8 : 1.12,
      alpha: calm ? 0.6 : 0.94,
      fadesAfter: 0.55,
      flip: forward < 0,
      vital: true,
    });
  }

  // ---------- Building blocks ----------

  /** An element coming out of the ground: flames, a splash, a whirlwind or breaking stone. */
  bloom(element: ElementType, { x, y }: Point, fullSize: number, delay = 0, vital = false): void {
    const calm = isCalm();
    // The calm version only keeps the first of several.
    if (calm && delay > 0 && !vital) return;
    const size = calm ? fullSize * 0.7 : fullSize;
    const alpha = calm ? 0.75 : 1;
    if (element === 'earth') {
      this.pieces.add({
        picture: `rock${Math.floor(random(0, ROCKS - 0.01))}`,
        x,
        y,
        life: 430,
        delay,
        from: 0,
        to: size,
        alpha,
        vital,
        sprouts: true,
        angle: random(-12, 12),
        fadesAfter: 0.8,
      });
      return;
    }
    this.pieces.add({
      picture: `${element}-bloom`,
      frames: BLOOM_FRAMES,
      alpha,
      vital,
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
      this.pieces.add({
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
    this.pieces.add({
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

  #cloud({ x, y }: Point, picture: 'dust' | 'smoke', count: number, delay = 0): void {
    for (let i = 0; i < count; i++) {
      this.pieces.add({
        picture,
        x: x + random(-20, 20),
        y: y - random(0, 10),
        vx: random(-55, 55),
        vy: random(-50, -12),
        life: random(380, 720),
        delay,
        from: 0.4,
        to: random(0.8, 1.2),
        alpha: 0.5,
        fadesAfter: 0.15,
        angle: random(0, 360),
      });
    }
  }

  #ring(
    { x, y }: Point,
    element: ElementType,
    size: number,
    flat: number,
    delay = 0,
    life = 380,
  ): void {
    this.pieces.add({
      picture: `${element}-ring`,
      x,
      y,
      life,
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
    this.pieces.add({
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

  /** A dark cloud gathers over the enemies, and drops one bolt on each. */
  #storm(mix: Mix, enemies: readonly Point[]): void {
    const calm = isCalm();
    const x = enemies.reduce((sum, one) => sum + one.x, 0) / enemies.length;
    const y = Math.min(...enemies.map((one) => one.y)) - CHEST - CLOUD.above;
    const size = 0.55 + enemies.length * 0.17;
    this.pieces.add({
      picture: 'storm-cloud',
      x,
      y,
      life: CLOUD.ms,
      from: size * 0.8,
      to: size,
      alpha: calm ? 0.6 : 0.95,
      fadesAfter: 0.6,
      vital: true,
    });
    enemies.forEach((feet, i) => {
      const chest = { x: feet.x, y: feet.y - CHEST };
      const from = { x: x + (i - (enemies.length - 1) / 2) * CLOUD.spread * size, y: y + 12 };
      this.#bolts.add(from, chest, i * CLOUD.between, calm);
      const main = mix[i % mix.length]?.element ?? 'fire';
      this.#burst(chest, mix, 9, 1);
      this.bloom(main, feet, 0.8, i * CLOUD.between);
      this.#ring(feet, main, 0.8, 0.36, i * CLOUD.between);
    });
    const [first] = enemies;
    if (first) this.#pop({ x: first.x, y: first.y - CHEST }, 'fire', 0.9);
  }

  #jet(element: ElementType, from: Point, to: Point, forward: number): void {
    const x = from.x + forward * 62;
    this.pieces.add({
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
      this.pieces.add({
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
    this.pieces.budget = isCalm() ? Math.min(BUDGET.calm, this.#budget) : this.#budget;
  }
}
