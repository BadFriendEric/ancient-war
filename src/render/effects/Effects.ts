import type { GameObjects, Scene } from 'phaser';
import { type CombatantType, type ElementType, isGiant } from '../../sim';
import { BLOOM_FRAMES, ROCKS } from '../drawings/sparks';
import type { Thrown } from '../fileArt';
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

/** Those who fall at the same moment within this many pixels share a burst. */
const TOGETHER = 75;
/** The cloud of a Stormcaller's attack, in pixels and milliseconds. */
const CLOUD = { above: 92, ms: 620, spread: 62, between: 45 };

const random = (low: number, high: number) => low + Math.random() * (high - low);

export interface Strike {
  type: CombatantType;
  mix: Mix;
  /** Feet of the attacker and of whatever it hits. */
  from: Point;
  to: Point;
  /** Further enemies hit by the same attack. */
  others: readonly Point[];
  /** How long a thrown blade is in the air, in milliseconds. */
  flight: number;
  /** What it throws, if that has a picture of its own. */
  weapon?: Weapon | null;
  /** Whether that arrives without any effect, because others arrive with it. */
  isQuiet?: boolean;
}

export interface Weapon {
  thrown: Thrown;
  level: number;
  /** How long the whole attack takes, in milliseconds. */
  attackMs: number;
}

/** Where someone fell, and whether they are as large as a champion. */
export interface Killed extends Point {
  big: boolean;
}

/** From one point to another in this many milliseconds, and this far above a straight line in the middle. */
function curve(from: Point, to: Point, high: number, ms: number) {
  const seconds = ms / 1000;
  const gravity = (8 * high) / seconds ** 2;
  return {
    ...{ x: from.x, y: from.y, gravity },
    vx: (to.x - from.x) / seconds,
    vy: (to.y - from.y) / seconds - (gravity * seconds) / 2,
  };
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

  strike({ type, mix, from, to, others, flight, weapon = null, isQuiet = false }: Strike): void {
    const main = mix[0]?.element ?? 'fire';
    const second = mix[1]?.element ?? main;
    const forward = Math.sign(to.x - from.x) || 1;
    const chest = { x: to.x, y: to.y - CHEST };
    if (type === 'stormcaller') {
      this.#storm(mix, [to, ...others]);
      return;
    }
    if (type === 'ranged') {
      const hand = { x: from.x + forward * 26, y: from.y - CHEST - 14 };
      const arrive = () => {
        if (isQuiet) return;
        this.burst(chest, mix, 10, 1);
        this.bloom(main, to, 1);
        this.bloom(second, { x: to.x + forward * 16, y: to.y + 4 }, 0.6, 50);
      };
      if (weapon === null) this.#blades(mix, hand, chest, flight, arrive);
      else this.#throw(weapon, from, chest, forward, flight, arrive);
      return;
    }
    if (type === 'antiArmor') {
      const arrive = () => {
        if (isQuiet) return;
        this.burst(chest, mix, 11, 1.1, forward);
        this.bloom(main, { x: to.x + forward * 8, y: to.y }, 1.05);
        this.ring(chest, second, 0.8, 1);
      };
      if (weapon !== null) {
        this.#throw(weapon, from, chest, forward, flight, arrive);
        return;
      }
      this.#jet(main, from, chest, forward);
      arrive();
      return;
    }
    if (type === 'armored') {
      // The ground breaks between the two, towards the enemy.
      const middle = (from.x + forward * 44 + to.x) / 2;
      [0, 1, 2].forEach((i) => {
        const at = { x: middle + forward * (i - 0.5) * 22, y: to.y + ((i % 2) - 0.5) * 10 };
        this.bloom(main, at, 0.55 + i * 0.2, i * 45);
      });
      this.ring({ x: middle, y: to.y }, second, 1.2, 0.36);
      this.bloom(second, { x: middle - forward * 16, y: to.y + 7 }, 0.6, 60);
      this.cloud({ x: middle, y: to.y }, 'dust', 4);
      this.burst({ x: middle, y: to.y - 12 }, mix, 10, 1);
      return;
    }
    if (isGiant(type)) {
      // All four at once, one after another.
      mix.forEach(({ element }, i) => {
        this.bloom(element, { x: to.x + (i - 1.5) * 26, y: to.y + (i % 2) * 7 }, 1.15, i * 40);
      });
      this.ring(chest, main, 1.5, 1);
      this.ring(to, second, 1.7, 0.36, 60);
      this.burst(chest, mix, 22, 1.4);
      this.#pop(chest, 'fire', 1);
      return;
    }
    // Melee: whatever it is made of blazes up around the enemy.
    [-0.6, 0.5, 0].forEach((k, i) => {
      this.bloom(main, { x: to.x + k * 38, y: to.y + (i === 2 ? 5 : -3) }, 0.72 + i * 0.2, i * 30);
    });
    this.burst(chest, mix, 9, 1);
  }

  /** Returns whether the unit that was hit may turn white. `most` is as in `FlashLimiter`. */
  hit(feet: Point, mix: Mix, most: number): boolean {
    return this.#pop({ x: feet.x, y: feet.y - CHEST }, mix[0]?.element ?? 'fire', 0.62, most);
  }

  /**
   * The last blow pops, the same way for every unit. Several at once close to each other share one
   * larger burst, in the middle of them all.
   */
  kills(fallen: readonly Killed[]): void {
    const groups: Killed[][] = [];
    for (const point of [...fallen].sort((a, b) => a.x - b.x)) {
      const last = groups.at(-1);
      const near = last?.at(-1);
      if (last && near && point.x - near.x < TOGETHER) last.push(point);
      else groups.push([point]);
    }
    for (const group of groups) this.#kill(group);
  }

  #kill(fallen: readonly Killed[]): void {
    const [first] = fallen;
    if (first === undefined) return;
    const calm = isCalm();
    const count = fallen.length;
    const mean = (of: (point: Killed) => number) =>
      fallen.reduce((sum, point) => sum + of(point), 0) / count;
    const x = mean((point) => point.x);
    const y = mean((point) => point.y - CHEST * (point.big ? 1.6 : 1));
    const big = fallen.some((one) => one.big);
    const size = Math.min(1.6, 0.46 + 0.32 * Math.sqrt(count - 1)) * (big ? 1.7 : 1);
    const waves = calm || count === 1 ? 1 : 2;
    for (let i = 0; i < waves; i++) {
      this.pieces.add({
        picture: 'pop',
        x,
        y,
        life: 240 + count * 12,
        delay: i * 80,
        from: size * (calm ? 0.85 : 0.35) * (1 + i * 0.3),
        to: size * (1 + i * 0.35),
        angle: random(0, 360),
        alpha: calm ? 0.55 : 1,
        fadesAfter: 0.45,
        vital: true,
      });
    }
    if (calm) return;
    this.#pop({ x, y }, 'fire', size * 0.9);
    if (count >= 3) this.cloud({ x, y: mean((point) => point.y) }, 'dust', Math.min(10, count * 2));
  }

  /** A bolt of lightning. */
  bolt(from: Point, to: Point): void {
    this.#bolts.add(from, to, 0, isCalm());
  }

  /** A blow against a stronghold. Its attackers' elements, and pieces of its walls. */
  siege(gate: Point): void {
    for (const picture of ['bone', 'wood', 'wood', 'bone']) this.#chip(gate, picture);
    this.cloud(gate, 'dust', 2);
  }

  // ---------- Big moments ----------

  /** A power of the champion itself. */
  ability(show: AbilityShow, champion: Point, forward: number): void {
    if (!isCalm()) this.#mood = { ...show.mood, age: 0 };
    this.#gather(champion, show.after);
    const run = () => {
      this.#release(show, champion, forward);
    };
    this.#later.push({ left: show.after, run });
  }

  #release(show: AbilityShow, champion: Point, forward: number): void {
    if (show.spirit !== null) this.#spirit(show.spirit, champion, forward);
    show.rings.forEach((element, i) => {
      this.ring(champion, element, 3.4 - i * 0.45, 0.34, i * 130, 700);
    });
    if (show.blow) {
      const chest = { x: champion.x, y: champion.y - CHEST };
      this.#pop(chest, 'fire', 2.6);
      this.burst(chest, EVERYTHING, 48, 2.1);
      this.cloud(champion, 'dust', 8);
    }
    // All four elements stand around the champion.
    EVERYTHING.forEach(({ element }, i) => {
      const x = champion.x + (i - 1.5) * 44;
      this.bloom(element, { x, y: champion.y + (i % 2 === 0 ? 8 : -8) }, 1.4, i * 40, true);
    });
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
  burst({ x, y }: Point, mix: Mix, count: number, force: number, forward = 0): void {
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

  cloud({ x, y }: Point, picture: 'dust' | 'smoke', count: number, delay = 0): void {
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

  /** Low dust that a heavy foot presses out to both sides. */
  stepDust({ x, y }: Point, count: number): void {
    for (let i = 0; i < count * 2; i++) {
      const side = i % 2 === 0 ? 1 : -1;
      this.pieces.add({
        picture: 'step-dust',
        x: x + side * 8,
        y: y - random(0, 6),
        vx: side * random(25, 75),
        vy: random(-32, -8),
        life: random(420, 720),
        from: 0.22,
        to: random(0.45, 0.75),
        alpha: 0.85,
        fadesAfter: 0.25,
        angle: random(0, 360),
      });
    }
  }

  ring(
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
  #pop({ x, y }: Point, element: ElementType, size: number, most?: number): boolean {
    if (!this.#flashes.allow(this.#scene.time.now, isCalm(), most)) return false;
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
      this.burst(chest, mix, 9, 1);
      this.bloom(main, feet, 0.8, i * CLOUD.between);
      this.ring(feet, main, 0.8, 0.36, i * CLOUD.between);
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

  /** A weapon with a picture of its own flies to its target, and some of them fly back into the hand. */
  #throw(
    { thrown, level, attackMs }: Weapon,
    feet: Point,
    to: Point,
    forward: number,
    flight: number,
    onArrival: () => void,
  ): void {
    const { pictureOf, frames, hand, high, spin, streak, returns } = thrown;
    const at = ({ x, up }: { x: number; up: number }) => ({
      x: feet.x + forward * x,
      y: feet.y - up,
    });
    const from = at(hand(level));
    const flip = forward < 0;
    const look = {
      picture: pictureOf(level),
      ...(frames !== undefined && { frames }),
      ...{ from: 1, to: 1, fadesAfter: 1, flip, vital: true },
      ...(spin === undefined ? { aims: true } : { spin: spin * forward }),
    };
    if (streak !== undefined && !isCalm()) {
      const wind = { picture: streak, from: 0.4, to: 1, aims: true, life: flight };
      this.pieces.add({ ...wind, ...curve(from, to, high, flight) });
    }
    const back = returns === undefined ? 0 : returns.after * attackMs - flight;
    const onEnd = () => {
      onArrival();
      if (returns === undefined || back <= 0) return;
      this.pieces.add({
        ...look,
        ...curve(to, at(returns.hand(level)), returns.high, back),
        life: back,
      });
    };
    this.pieces.add({ ...look, ...curve(from, to, high, flight), life: flight, onEnd });
  }

  /** Three blades that spin together, in the colours of the recipe. */
  #blades(mix: Mix, from: Point, to: Point, flight: number, onArrival: () => void): void {
    const seconds = flight / 1000;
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
        life: flight,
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
