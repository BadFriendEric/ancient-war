// The effects of the eight tricks, with the game's own pieces. Smaller than any ability of the champion.
import { isCalm } from '../../src/render/effects/calm.ts';
import { EFFECTS, SHARPNESS } from '../../src/render/effects/effectArt.ts';
import { Pieces } from '../../src/render/effects/Pieces.ts';
import { FRAMES } from './art.js';

const DEPTHS = { ground: 0.0001, air: 0.151 };
const CHEST = 42;
/** Together with the ordinary effects, never more than the game's budget. */
const SHARE = { full: 170, calm: 50 };
const random = (low, high) => low + Math.random() * (high - low);

export class Tricks {
  #scene; #effects; #pieces; #flashes;
  #burning = new Map();
  #walls = [];
  #band;
  #free = [];
  #time = 0;
  #busy = new Map();

  /** `range` is how far "nearby" reaches, in pixels. */
  constructor(scene, effects, flashes, range) {
    this.#scene = scene;
    this.#effects = effects;
    this.#flashes = flashes;
    this.range = range;
    this.#pieces = new Pieces(scene, DEPTHS);
    this.#band = scene.add.graphics().setDepth(-1.5);
  }

  get count() { return this.#pieces.count + this.#burning.size; }

  update(ms, now) {
    this.#time += ms;
    const { pieces, budget } = this.#effects.status;
    this.#pieces.budget = Math.max(20, Math.min(isCalm() ? SHARE.calm : SHARE.full, budget - pieces + 60));
    this.#pieces.update(ms);
    // Whoever burns wears the flames until they go out.
    for (const [unit, fire] of this.#burning) {
      fire.left -= ms;
      if (fire.left <= 0 || unit.dead) { fire.image.setVisible(false); this.#free.push(fire.image); this.#burning.delete(unit); continue; }
      const calm = isCalm();
      const frame = Math.floor((now / (calm ? 260 : 90) + unit.id) % FRAMES);
      fire.image.setFrame(`kindle${frame}`).setPosition(unit.shownX, unit.y - 40).setDepth(unit.y / 10_000 + 0.00001)
        .setAlpha((calm ? 0.65 : 1) * Math.min(1, fire.left / 400)).setScale((unit.type === 'armored' ? 1.05 : 0.82) / SHARPNESS);
    }
  }

  clear() { this.#busy.clear(); for (const [, { image }] of this.#burning) image.destroy(); this.#burning.clear(); this.walls([]); }

  /** Everyone attacks whoever is in front. One of a kind at a time stays recognisable, ten on top of each other don't. */
  #turn(trick, where, ms) {
    const key = `${trick}${where}`;
    if ((this.#busy.get(key) ?? 0) > this.#time) return false;
    this.#busy.set(key, this.#time + ms);
    return true;
  }

  #add(piece) { this.#pieces.add(piece); }
  #bits(picture, { x, y }, count, { force = 1, forward = 0, up = 90, gravity = 500 } = {}) {
    for (let i = 0; i < (isCalm() ? Math.ceil(count * 0.35) : count); i++) {
      const a = random(-Math.PI, Math.PI);
      const speed = random(60, 190) * force;
      this.#add({ picture, x, y, vx: Math.cos(a) * speed + forward * 90, vy: Math.sin(a) * speed * 0.7 - up, gravity, life: random(280, 520), from: random(0.9, 1.5), to: 0.4, aims: true });
    }
  }

  // ---------- Ember Dancer ----------

  /** Kindle: flames cling to the target, and keep burning after the dancer has moved on. */
  kindle(unit, ms) {
    const known = this.#burning.get(unit);
    if (known) { known.left = ms; return; }
    const image = this.#free.pop() ?? this.#scene.add.image(0, 0, EFFECTS);
    this.#burning.set(unit, { image: image.setVisible(true), left: ms });
    this.#bits('fire-shard', { x: unit.shownX, y: unit.y - CHEST }, 4, { gravity: 100 });
  }

  /** Last Blaze: its burning skull rears up out of the body, and fire runs along the ground as far as it hits. */
  lastBlaze({ x, y }, forward, hit) {
    const calm = isCalm();
    const size = this.range / 78;
    this.#add({ picture: 'blaze-ring', x, y, life: 460, from: size * 0.25, to: size, alpha: calm ? 0.6 : 0.95, fadesAfter: 0.5, ground: true, vital: true });
    this.#add({ picture: 'blaze-skull', x, y: y - 46, vy: calm ? -20 : -80, life: 620, from: calm ? 0.55 : 0.32, to: calm ? 0.62 : 0.8, alpha: calm ? 0.7 : 1, fadesAfter: 0.6, flip: forward < 0, vital: true });
    if (this.#flashes.allow(this.#scene.time.now, calm)) this.#add({ picture: 'fire-star', x, y: y - 40, life: 200, from: 0.7, to: 1.5, spin: 120, fadesAfter: 0.5 });
    for (const [i, one] of hit.entries()) this.#effects.bloom('fire', { x: one.shownX, y: one.y + 3 }, 0.62, 90 + i * 25);
    this.#bits('fire-streak', { x, y: y - 40 }, 9, { force: 1.5, gravity: 200 });
  }

  // ---------- Wind Slinger ----------

  /** Twin Blades: two curved flights that cross, one over the units and one under, each with its own cut. */
  twinBlades(from, targets, forward) {
    if (!this.#turn('twin', forward, 330)) {
      for (const one of targets) this.#bits('air-shard', { x: one.shownX, y: one.y - CHEST }, 2, { forward });
      return;
    }
    const seconds = 0.2;
    targets.forEach((to, i) => {
      const start = { x: from.x + forward * 26, y: from.y - CHEST - 12 };
      const end = { x: to.shownX, y: to.y - CHEST };
      const gravity = i ? -3000 : 3000;
      const fiery = i === 1;
      for (let k = 0; k < 3; k++) {
        this.#add({
          picture: `${fiery ? 'fire' : 'air'}-blade`, ...start,
          vx: (end.x - start.x) / seconds, vy: (end.y - start.y) / seconds - (gravity * seconds) / 2, gravity,
          life: seconds * 1000, from: 0.72, to: 0.8, angle: k * 120, spin: 1700 * (i ? -1 : 1), fadesAfter: 1, vital: true,
          ...(k === 0 ? { onEnd: () => {
            this.#add({ picture: fiery ? 'cut-fire' : 'cut', ...end, vx: forward * 40, life: 230, from: 0.7, to: 1.25, angle: (i ? 32 : -32) * forward, flip: forward < 0, alpha: isCalm() ? 0.7 : 1, vital: true });
            this.#bits(fiery ? 'fire-shard' : 'air-shard', end, 4, { forward });
          } } : {}),
        });
      }
    });
  }

  /** Whirlwind: a tall twister runs through its targets, and carries them back. */
  whirlwind(from, targets, forward) {
    if (!this.#turn('whirlwind', forward, 620)) return;
    const calm = isCalm();
    const last = targets.at(-1);
    const start = from.x + forward * 34;
    const end = last.shownX + forward * 46;
    const life = 620;
    this.#add({ picture: 'twister', frames: FRAMES, repeats: calm ? 1 : 3, x: start, y: from.y - 66, vx: ((end - start) * 1000) / life, vy: ((last.y - from.y) * 1000) / life, life, from: 0.5, to: 0.94, alpha: calm ? 0.6 : 0.96, fadesAfter: 0.72, vital: true });
    for (let i = 0; i < (calm ? 1 : 4); i++) this.#add({ picture: 'dust', x: start + ((end - start) * i) / 3, y: from.y, vx: random(-40, 40), vy: -30, life: 520, delay: i * 130, from: 0.4, to: 1, alpha: 0.5, fadesAfter: 0.2 });
  }

  // ---------- Stone Bearer ----------

  /** Stone Skin: slabs slam together where the shot lands, and it breaks on them. */
  stoneSkin(unit, forward) {
    if (!this.#turn('stone', unit.id, 420)) return;
    const at = { x: unit.shownX + forward * 30, y: unit.y - CHEST - 2 };
    this.#add({ picture: 'slab', ...at, life: 420, from: 0.72, to: 0.86, flip: forward < 0, alpha: isCalm() ? 0.8 : 1, fadesAfter: 0.7, vital: true });
    this.#bits('earth-shard', at, 3, { forward });
    this.#bits('air-streak', at, 4, { forward: forward * 1.6, force: 1.2 });
  }

  /** Living Wall: moss grows on the road between two rows of standing stones, as far as it reaches. It doesn't stack, so walls that overlap become one. */
  walls(bearers) {
    const spans = [];
    for (const { shownX, player } of [...bearers].sort((a, b) => a.player - b.player || a.shownX - b.shownX)) {
      const [from, to] = [shownX - this.range, shownX + this.range];
      const last = spans.at(-1);
      if (last?.player === player && from <= last.to) last.to = to; else spans.push({ from, to, player });
    }
    this.#band.clear().fillStyle(0x5f9c2c, 0.42);
    const places = spans.flatMap(({ from, to }) => {
      const [top, bottom] = this.road;
      this.#band.fillRoundedRect(from, top, to - from, bottom - top, 22);
      const count = Math.max(2, Math.round((to - from) / 40));
      return Array.from({ length: count + 1 }, (_, i) => ({ x: from + ((to - from) * i) / count, y: top })).concat([0, 0.5, 1].map((k) => ({ x: from + (to - from) * k, y: bottom })));
    });
    places.forEach(({ x, y }, i) => {
      const stone = (this.#walls[i] ??= this.#scene.add.image(0, 0, EFFECTS, 'menhir'));
      stone.setVisible(true).setPosition(x, y - 16).setDepth(y / 10_000).setScale(0.8 / SHARPNESS);
    });
    for (const stone of this.#walls.slice(places.length)) stone.setVisible(false);
  }

  /** Someone near the wall was hit: a shield of leaves catches part of it. */
  guard(unit, forward) {
    if (!this.#turn('guard', unit.id, 420)) return;
    this.#add({ picture: 'guard', x: unit.shownX + forward * 20, y: unit.y - CHEST, vx: -forward * 24, life: 340, from: 0.7, to: 0.92, flip: forward < 0, alpha: isCalm() ? 0.6 : 0.95, fadesAfter: 0.5 });
  }

  // ---------- Tide Spear ----------

  /** Undertow: a whirlpool opens under the target, and arms of water pull it down. */
  undertow(unit) {
    if (!this.#turn('undertow', unit.id, 700)) return;
    const big = unit.type === 'armored' ? 1.05 : 0.8;
    const alpha = isCalm() ? 0.6 : 1;
    this.#add({ picture: 'whirl', frames: FRAMES, repeats: isCalm() ? 1 : 2, x: unit.shownX, y: unit.y + 2, life: 760, from: big * 0.5, to: big, alpha, fadesAfter: 0.65, ground: true, vital: true });
    this.#add({ picture: 'grasp', frames: FRAMES, x: unit.shownX, y: unit.y - 40 * big, life: 620, from: big, to: big, alpha, fadesAfter: 0.85, vital: true });
  }

  /** Riptide: a low wave runs along the road and breaks over all three. */
  riptide(from, targets, forward) {
    if (!this.#turn('riptide', forward, 460)) return;
    const last = targets.at(-1);
    const start = from.x + forward * 40;
    const end = last.shownX + forward * 34;
    const life = 460;
    this.#add({ picture: 'breaker', frames: FRAMES, x: start, y: from.y - 24, vx: ((end - start) * 1000) / life, vy: ((last.y - from.y) * 1000) / life, life, from: 0.6, to: 0.92, flip: forward < 0, alpha: isCalm() ? 0.65 : 1, fadesAfter: 0.75, vital: true });
    for (const one of targets) this.#effects.bloom('water', { x: one.shownX, y: one.y + 4 }, 0.72, (Math.abs(one.shownX - start) / Math.max(1, Math.abs(end - start))) * life * 0.8, true);
  }
}
