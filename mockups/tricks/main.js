/* global document, location, performance, requestAnimationFrame, setInterval, URLSearchParams, window */
// Throwaway. A small battle on a straight road, with the game's own effects for ordinary attacks.
import { Game, Scale, AUTO, Scene, TintModes } from 'phaser';
import { DEFAULT_RULES } from '../../src/sim/index.ts';
import { frameKey } from '../../src/render/bake.ts';
import { bake } from '../../src/render/sheets.ts';
import { ROAD_LENGTH } from '../../src/render/map.ts';
import { PICTURES } from '../../src/render/drawings/sparks.ts';
import { createEffectArt } from '../../src/render/effects/effectArt.ts';
import { Effects } from '../../src/render/effects/Effects.ts';
import { FlashLimiter, MOST_FLASHES } from '../../src/render/effects/FlashLimiter.ts';
import { isCalm, setCalm } from '../../src/render/effects/calm.ts';
import { mixOf } from '../../src/render/effects/recipes.ts';
import { drawUnit, settings } from '../levels/units.js';
import { TRICK_PICTURES } from './art.js';
import { Tricks } from './Tricks.js';

const query = new URLSearchParams(location.search);
if (query.has('calm')) setCalm(query.get('calm') === '1');
const [W, H] = [1280, 720];
/** "Nearby", and how far a Whirlwind pushes, in pixels on the real road. */
const NEAR = ROAD_LENGTH * 0.05;
const PUSH = ROAD_LENGTH * 0.02;
const BURN_MS = 3000;
const TYPES = ['melee', 'ranged', 'antiArmor', 'armored'];
/** Seconds between attacks, seconds that one takes, pixels per second, hits it survives, and rows from which it reaches. */
const STATS = {
  melee: { every: 1, attack: 0.9, speed: 95, health: 4, rows: 2 },
  ranged: { every: 1.5, attack: 1.1, speed: 70, health: 4, rows: 7 },
  antiArmor: { every: 3, attack: 1.5, speed: 70, health: 6, rows: 3 },
  armored: { every: 2, attack: 1.3, speed: 45, health: 14, rows: 2 },
};
const STRIKE = 0.46;
const SCALE = 0.35 * 1.3;
const SHARP = 1.4;
const FRAME = { width: 420, height: 316, x: 196, y: 288 };
const MOVES = { idle: [10, 2], walk: [10, 1], attack: [10, 1] };

const foes = (type, level = 1, count = 3) => Array.from({ length: count }, () => [type, level]);
/** `only` shows one trick at a time, although a unit at level 3 has both of its tricks. */
const DEMOS = {
  kindle: { title: 'Kindle', unit: 'Ember Dancer, level 2', text: 'Hits burn on. Flames cling to the target for 3 seconds after each hit.', left: [['melee', 2]], right: foes('armored', 1, 2) },
  lastBlaze: { title: 'Last Blaze', unit: 'Ember Dancer, level 3', text: 'It explodes when it falls. Its burning skull rears up, and fire runs along the ground exactly as far as it does damage.', left: [['melee', 3], ['armored', 1]], right: foes('melee') },
  twinBlades: { title: 'Twin Blades', unit: 'Wind Slinger, level 2', text: 'Hits two enemies. One blade of air goes over and one of fire goes under, and each leaves a cut.', left: [['ranged', 2]], right: foes('armored') },
  whirlwind: { title: 'Whirlwind', unit: 'Wind Slinger, level 3', text: 'Every fourth throw pushes its targets back. A tall twister runs through them. Here it is every second throw.', left: [['ranged', 3]], right: foes('armored') },
  stoneSkin: { title: 'Stone Skin', unit: 'Stone Bearer, level 2', text: 'Takes half damage from ranged units. Slabs slam together in front of it, and the shot breaks on them.', left: [['armored', 2]], right: foes('ranged', 1, 2) },
  livingWall: { title: 'Living Wall', unit: 'Stone Bearer, level 3', text: 'Units nearby take less damage. Standing stones mark how far it reaches, and leaves shield whoever is hit inside.', left: [['melee', 1], ['armored', 3], ['antiArmor', 1]], right: foes('melee', 1, 2) },
  undertow: { title: 'Undertow', unit: 'Tide Spear, level 2', text: "Each hit takes a share of the target's full health. A whirlpool opens, and arms of water pull it down.", left: [['antiArmor', 2]], right: foes('armored', 1, 2) },
  riptide: { title: 'Riptide', unit: 'Tide Spear, level 3', text: 'Hits the three closest enemies. A low wave runs along the road and breaks over all of them.', left: [['antiArmor', 3]], right: foes('melee') },
};
const CROWD = { title: '80 units', text: 'Forty units on each side at levels 1 to 3, with every trick at once. The numbers above it are measured live.' };

// One limiter for everything on screen, so that both kinds of effects share its three flashes a second.
const shared = new FlashLimiter();
const ask = FlashLimiter.prototype.allow;
const flashes = [];
let mostFlashes = 0;
FlashLimiter.prototype.allow = function (now, calm) {
  const yes = ask.call(shared, now, calm);
  if (yes) {
    flashes.push(now);
    while (now - flashes[0] >= 1000) flashes.shift();
    mostFlashes = Math.max(mostFlashes, flashes.length);
  }
  return yes;
};

// The effects throw the blades here.
settings.throws = false;
let mode = location.hash.slice(1) || 'kindle';
let slow = query.has('slow');
let ids = 0;

class Battle extends Scene {
  units = [];
  recent = Object.fromEntries(Object.keys(DEMOS).map((name) => [name, 0]));

  create() {
    if (!PICTURES.some(({ name }) => name === 'slab')) PICTURES.push(...TRICK_PICTURES);
    createEffectArt(this);
    for (const type of TYPES) for (const level of [1, 2, 3]) {
      bake(this, { key: `${type}${level}`, frame: { width: Math.ceil(FRAME.width * 0.68 * SHARP), height: Math.ceil(FRAME.height * 0.68 * SHARP), x: FRAME.x * 0.68 * SHARP, y: FRAME.y * 0.68 * SHARP }, scale: SCALE * SHARP,
        movements: () => Object.entries(MOVES).map(([name, [count, seconds]]) => ({ name, count, paint: (g, phase) => drawUnit(g, type, level, name, phase, phase * seconds) })) });
    }
    this.add.rectangle(W / 2, H / 2, W, H, 0x8fb95c).setDepth(-3);
    for (let i = 0; i < 40; i++) this.add.ellipse((i * 211) % W, (i * 167) % H, 90, 22, 0x86b055).setDepth(-2.5);
    this.road = this.add.rectangle(W / 2, 0, W, 104, 0xd8c39a).setDepth(-2);
    this.rings = this.add.graphics().setDepth(-1);
    this.effects = new Effects(this);
    this.tricks = new Tricks(this, this.effects, shared, NEAR);
    this.begin();
  }

  begin() {
    for (const { picture } of this.units) picture.destroy();
    this.tricks.clear();
    this.units = [];
    this.crowd = mode === 'crowd';
    this.demo = DEMOS[mode];
    this.mid = 380;
    this.road.setY(this.mid + 6);
    this.tricks.road = [this.mid - 40, this.mid + 54];
    this.cameras.main.setZoom(this.crowd ? 1 : 2.3).centerOn(W / 2, this.crowd ? H / 2 : this.mid - 26);
    if (this.crowd) for (let i = 0; i < 80; i++) this.spawn(i % 2, ...this.pick(), true);
    else {
      this.demo.left.forEach((u) => this.spawn(0, ...u, true));
      this.demo.right.forEach((u) => this.spawn(1, ...u, true));
    }
  }

  pick() {
    const r = Math.random();
    return [TYPES[Math.floor(Math.random() * 4)], r < 0.3 ? 1 : r < 0.7 ? 2 : 3];
  }

  spawn(player, type, level, ready = false) {
    const picture = this.add.image(0, 0, `${type}${level}`, frameKey('idle', 0)).setOrigin(player ? 1 - FRAME.x / FRAME.width : FRAME.x / FRAME.width, FRAME.y / FRAME.height).setScale(1 / SHARP).setFlipX(player === 1);
    const unit = { id: ids++, player, type, level, picture, dead: false, health: STATS[type].health * (1 + level * 0.6), wait: 0.6 + (ids % 7) * 0.22, clock: null, throws: 0, shove: null, white: 0, x: null, walked: Math.random(), y: this.mid };
    this.units.push(unit);
    this.arrange();
    unit.x = ready ? unit.slot : player ? W + 60 : -60;
    unit.shownX = unit.x;
  }

  /** Rows of three. Those who reach far stand behind the first nine, as in the game, and later arrivals wait behind them. */
  arrange() {
    for (const player of [0, 1]) {
      let own = this.units.filter((u) => u.player === player && !u.dead);
      if (this.crowd) {
        const close = own.filter((u) => u.type !== 'ranged');
        own = [...close.slice(0, 9), ...own.filter((u) => u.type === 'ranged'), ...close.slice(9)];
      }
      own.forEach((u, i) => {
        const row = this.crowd ? Math.floor(i / 3) : i;
        const gap = this.crowd ? 34 : 46;
        u.row = this.crowd ? row : 0;
        const far = this.crowd ? 30 : own[0].type === 'ranged' || this.units.some((o) => o.player !== player && o.type === 'ranged') ? 84 : 38;
        u.slot = W / 2 + (player ? 1 : -1) * (far + row * gap);
        u.y = this.mid + (this.crowd ? [-24, 4, 30][i % 3] : [6, -10, 16][i % 3]);
      });
    }
  }

  enemiesOf(player) {
    return this.units.filter((u) => u.player !== player && !u.dead).sort((a, b) => (player ? b.x - a.x : a.x - b.x));
  }

  near(unit, list) { return list.filter((o) => Math.abs(o.x - unit.x) <= NEAR); }

  shows(name) {
    if (!this.crowd && this.demo !== DEMOS[name]) return false;
    this.recent[name] += 1;
    return true;
  }

  hurt(target, by, share = 1) {
    const mix = mixOf(by.type, DEFAULT_RULES);
    const forward = by.player ? -1 : 1;
    if (this.effects.hit({ x: target.shownX, y: target.y }, mix)) target.white = 70;
    target.bump = 1;
    if (by.type === 'ranged' && target.type === 'armored' && target.level > 1 && this.shows('stoneSkin')) this.tricks.stoneSkin(target, -forward);
    const wall = this.units.some((u) => u !== target && !u.dead && u.player === target.player && u.type === 'armored' && u.level === 3 && Math.abs(u.x - target.x) <= NEAR);
    if (wall && this.shows('livingWall')) this.tricks.guard(target, -forward);
    if (this.crowd) target.health -= share * 1.4 ** (by.level - 1);
    if (target.health <= 0) this.kill(target);
  }

  kill(unit) {
    if (unit.dead) return;
    unit.dead = true;
    unit.picture.destroy();
    const feet = { x: unit.shownX, y: unit.y };
    // Last Blaze takes the place of an ordinary death.
    if (unit.type === 'melee' && unit.level === 3 && this.shows('lastBlaze')) {
      const hit = this.near(unit, this.enemiesOf(unit.player));
      this.tricks.lastBlaze(feet, unit.player ? -1 : 1, hit);
      for (const one of hit) { one.bump = 1; if (this.crowd) one.health -= 1; }
    } else this.effects.kills([{ ...feet, big: false }]);
    this.units = this.units.filter((u) => u !== unit);
    this.arrange();
    if (this.crowd) this.spawn(unit.player, ...this.pick());
    else this.time.delayedCall(900, () => { if (this.demo === DEMOS.lastBlaze) { this.begin(); } });
  }

  strike(unit) {
    const { type, level, player } = unit;
    const enemies = this.enemiesOf(player);
    const [first] = enemies;
    if (!first) return;
    const forward = player ? -1 : 1;
    const from = { x: unit.shownX, y: unit.y };
    // Shots break on the slabs of Stone Skin, not on the bearer behind them.
    const stopped = type === 'ranged' && first.type === 'armored' && first.level > 1 ? forward * -38 : 0;
    const ordinary = () => this.effects.strike({ type, mix: mixOf(type, DEFAULT_RULES), from, to: { x: first.shownX + stopped, y: first.y }, others: [] });
    if (type === 'ranged') {
      unit.throws += 1;
      const two = enemies.slice(0, level > 1 ? 2 : 1);
      const every = this.crowd ? 4 : 2;
      if (level === 3 && unit.throws % every === 0 && this.shows('whirlwind')) {
        this.tricks.whirlwind(from, two, forward);
        two.forEach((one, i) => this.time.delayedCall(220 + i * 90, () => { if (!one.dead) one.shove = { distance: PUSH, age: 0, forward }; }));
      } else if (level > 1 && (level === 2 || this.crowd) && this.shows('twinBlades')) this.tricks.twinBlades(from, two, forward);
      else ordinary();
      this.time.delayedCall(170, () => two.forEach((one) => !one.dead && this.hurt(one, unit)));
      return;
    }
    ordinary();
    if (type === 'antiArmor' && level === 3 && this.shows('riptide')) {
      const three = enemies.slice(0, 3);
      this.tricks.riptide(from, three, forward);
      three.slice(1).forEach((one, i) => this.time.delayedCall(140 + i * 110, () => !one.dead && this.hurt(one, unit, 2)));
    }
    if (type === 'antiArmor' && level > 1 && this.shows('undertow')) this.tricks.undertow(first);
    if (type === 'melee' && level > 1 && this.shows('kindle')) this.tricks.kindle(first, BURN_MS);
    this.hurt(first, unit, type === 'antiArmor' ? 3 : 1);
  }

  update(now, delta) {
    const ms = Math.min(delta, 50) * (slow ? 0.25 : 1);
    this.time.timeScale = slow ? 0.25 : 1;
    const s = ms / 1000;
    this.rings.clear();
    if (this.demo === DEMOS.lastBlaze) {
      // The dancer marches in and falls.
      this.fall = (this.fall ?? 0) + s;
      if (this.fall > 1.5) { this.fall = 0; const dancer = this.units.find((u) => u.player === 0 && u.type === 'melee'); if (dancer) this.kill(dancer); }
    }
    for (const unit of [...this.units]) {
      const { type, player, picture } = unit;
      if (unit.dead) continue;
      const stats = STATS[type];
      const forward = player ? -1 : 1;
      let [action, phase] = ['idle', (now / 2000 + unit.id * 0.37) % 1];
      let [shift, lean] = [0, 0];
      const left = unit.slot - unit.x;
      if (unit.shove) {
        unit.shove.age += ms / 480;
        const k = Math.min(1, unit.shove.age);
        const out = k < 0.35 ? 1 - (1 - k / 0.35) ** 2 : 1 - (k - 0.35) / 0.65;
        shift = unit.shove.forward * unit.shove.distance * out;
        lean = isCalm() ? 0 : Math.sin(Math.min(1, k * 1.6) * Math.PI) * -26;
        if (k >= 1) unit.shove = null;
      }
      if (unit.clock !== null) {
        const before = unit.clock;
        unit.clock += s / stats.attack;
        if (before < STRIKE && unit.clock >= STRIKE) this.strike(unit);
        if (unit.dead) continue;
        action = 'attack';
        phase = Math.min(0.999, unit.clock);
        if (unit.clock >= 1) unit.clock = null;
      } else if (Math.abs(left) > 2) {
        const step = Math.sign(left) * Math.min(Math.abs(left), stats.speed * s);
        unit.x += step;
        unit.walked += s * (type === 'armored' ? 0.7 : type === 'melee' ? 1.3 : 1);
        if (Math.sign(step) === forward) { action = 'walk'; phase = unit.walked % 1; }
      } else {
        unit.wait -= s;
        const fights = this.crowd ? unit.row < stats.rows : this.demo.left.length === 1 || player === 1 || this.demo === DEMOS.livingWall;
        const target = this.demo === DEMOS.stoneSkin || this.demo === DEMOS.livingWall ? player === 1 : this.crowd || player === 0;
        if (unit.wait <= 0 && fights && target && this.demo !== DEMOS.lastBlaze) { unit.clock = 0; unit.wait = Math.max(0.05, stats.every - stats.attack); }
      }
      unit.bump = Math.max(0, (unit.bump ?? 0) - ms / 160);
      unit.white -= ms;
      unit.shownX = unit.x + shift - forward * (isCalm() ? 0 : Math.sin(unit.bump * Math.PI) * 5);
      picture.setFrame(frameKey(action, Math.floor(phase * MOVES[action][0]))).setPosition(unit.shownX, unit.y).setDepth(unit.y / 10_000).setAngle(lean * forward)
        .setTint(0xffffff).setTintMode(unit.white > 0 ? TintModes.FILL : TintModes.MULTIPLY);
      const wide = type === 'armored' ? 36 : 24;
      this.rings.fillStyle(0x1d1626, 0.3).lineStyle(3, player ? 0xe0405a : 0x4fb4ea).fillEllipse(unit.shownX, unit.y, wide * 2, 18).strokeEllipse(unit.shownX, unit.y, wide * 2, 18);
    }
    this.tricks.walls(this.crowd || this.demo === DEMOS.livingWall ? this.units.filter((u) => u.type === 'armored' && u.level === 3) : []);
    this.effects.update(ms);
    this.tricks.update(ms, now);
  }
}

const battle = new Battle('battle');
window.battle = battle;
window.game = new Game({ type: AUTO, parent: 'game', backgroundColor: '#8fb95c', scale: { mode: Scale.FIT, autoCenter: Scale.CENTER_HORIZONTALLY, width: W, height: H }, scene: [battle] });

// ---------- Buttons and numbers ----------

const [pages, switches] = document.querySelectorAll('nav');
const buttons = [];
function add(nav, title, pressed, pick) {
  const button = document.createElement('button');
  button.textContent = title;
  button.onclick = () => { pick(); mark(); };
  buttons.push([button, pressed]);
  nav.append(button);
}
function mark() {
  for (const [button, pressed] of buttons) button.setAttribute('aria-pressed', pressed());
  const { title, unit, text } = DEMOS[mode] ?? CROWD;
  document.querySelector('#note').textContent = `${title}${unit ? ` (${unit})` : ''}. ${text}`;
}
for (const [id, { title }] of [...Object.entries(DEMOS), ['crowd', CROWD]]) add(pages, title, () => mode === id, () => { mode = id; location.hash = id; mostFlashes = 0; battle.begin(); });
add(switches, 'Slow motion', () => slow, () => { slow = !slow; });
add(switches, 'Calm', isCalm, () => { setCalm(!isCalm()); mostFlashes = 0; });
mark();

let frames = [];
let last = performance.now();
const measure = (now) => { frames.push(now - last); last = now; requestAnimationFrame(measure); };
requestAnimationFrame(measure);
setInterval(() => {
  if (!battle.effects) return;
  const sorted = frames.sort((a, b) => a - b);
  frames = [];
  const average = sorted.reduce((sum, ms) => sum + ms, 0) / sorted.length;
  const slowest = sorted[Math.floor(sorted.length * 0.95)] ?? 0;
  const pieces = battle.effects.status.pieces + battle.tricks.count;
  window.measured = { fps: Math.round(1000 / average), slowest: Math.round(slowest), pieces, units: battle.units.length, mostFlashes, limit: MOST_FLASHES, tricks: { ...battle.recent } };
  document.querySelector('#speed').textContent = `${Math.round(1000 / average)} fps, slow frames ${Math.round(slowest)} ms, ${battle.units.length} units, ${pieces} pieces, at most ${mostFlashes} flashes in a second`;
}, 1000);
