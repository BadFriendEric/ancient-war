/* global document */
import * as Phaser from 'phaser';
import { DURATION, poseOf, STRIKE } from './rig.js';
import { drawFigure } from './figures.js';
import { Effects, Waves } from './effects.js';
import { LIGHTS, OFFERED, STYLES, UNITS } from './styles.js';
import { drawLodge, drawStone, drawVent, H, paintBattle, paintCloseUp, penFor, ROAD_Y, W } from './world.js';

const rnd = Phaser.Math.FloatBetween;
const ADD = Phaser.BlendModes.ADD;
/** An ordinary unit is about 50 game pixels tall, as in today's game. */
const GAME = 0.25;
const CLOSE = 1.04;
const SHEET = { width: 150, height: 122, x: 62, y: 108 };
const FRAMES = { idle: 12, walk: 10, attack: 14, work: 24 };
const FIGHTERS = ['dancer', 'slinger', 'bearer', 'spear', 'champion'];
const POWERS = { fire: 'dancer', wind: 'slinger', earth: 'bearer', water: 'spear', all: 'champion' };
/** Where the blow lands in the close-up, from the feet. */
const REACH = { dancer: [142, -64], slinger: [170, -110], bearer: [105, -40], spear: [215, -92], champion: [150, -150] };

function paintPlain(g, style, light) {
  const colors = { dusk: ['#2c4a55', '#243e4b'], sunset: ['#a56a52', '#965c4c'], day: ['#a5c877', '#97bb6a'] }[light];
  const row = H / OFFERED.length;
  OFFERED.forEach((_, i) => {
    g.fillStyle = colors[i % 2];
    g.fillRect(0, i * row, W, row);
  });
}

export class Tribal extends Phaser.Scene {
  constructor() {
    super('Tribal');
    this.choice = { style: 'beast', light: 'dusk', view: 'compare', move: 'auto' };
    this.auto = true;
  }

  create() {
    this.effects = new Effects(this);
    const camera = this.cameras.main;
    camera.filters.internal.add(new Waves(camera));
    Phaser.Actions.AddEffectBloom(camera, { threshold: 0.82, blurRadius: 4, blurSteps: 3, blendAmount: 0.3 });
    this.built = [];
    this.build();
  }

  /** Draws everything again after a change of style, light or view. */
  build() {
    this.built.forEach((thing) => thing.destroy());
    this.built = [];
    this.live = [];
    this.figures = [];
    this.fighters = [];
    this.gatherers = [];
    this.marchers = [];
    this.nextTurn = 900;
    this.turn = 0;
    this.powerIn = 2600;
    const { view } = this.choice;
    this.canvas('ground', W, H, (g) => (view === 'battle' ? paintBattle : view === 'close' ? paintCloseUp : paintPlain)(g, this.choice.style, this.choice.light));
    this.keep(this.add.image(W / 2, H / 2, 'ground').setScale(1.016).setDepth(-10));
    this.bake();
    if (view === 'compare') return this.buildCompare();
    if (view === 'close') this.buildCloseUp();
    else this.buildBattle();
    this.embers();
  }

  keep(thing) {
    this.built.push(thing);
    return thing;
  }

  canvas(key, width, height, paint) {
    let texture = this.textures.get(key);
    if (texture.key !== key) texture = this.textures.createCanvas(key, width, height);
    const g = texture.getContext();
    g.clearRect(0, 0, width, height);
    paint(g);
    texture.refresh();
    return texture;
  }

  /** Every movement at game size, drawn once into one sheet per character. */
  bake() {
    const { style, light } = this.choice;
    const { width, height, x, y } = SHEET;
    for (const type of [...FIGHTERS, 'gatherer']) {
      const actions = type === 'gatherer' ? ['work', 'walk'] : ['idle', 'walk', 'attack'];
      const fresh = !this.textures.exists(`small-${type}`);
      const texture = this.canvas(`small-${type}`, width * (type === 'gatherer' ? 24 : 14), height * actions.length, (g) => {
        actions.forEach((action, row) => {
          for (let i = 0; i < FRAMES[action]; i++) {
            const phase = i / FRAMES[action];
            g.save();
            g.translate(i * width + x, row * height + y);
            g.scale(GAME, GAME);
            drawFigure(g, style, type, poseOf(type, action, phase, phase * DURATION[action]), light, true);
            g.restore();
          }
        });
      });
      if (fresh) actions.forEach((action, row) => Array.from({ length: FRAMES[action] }, (_, i) => texture.add(`${action}${i}`, 0, i * width, row * height, width, height)));
    }
  }

  small(type, x, y, flip = false) {
    const shadow = this.keep(this.add.image(x, y, 'shadow').setTint(0x100a20).setAlpha(0.6).setScale(type === 'champion' || type === 'bearer' ? 0.42 : 0.3, 0.11));
    const sprite = this.keep(this.add.image(x, y, `small-${type}`, type === 'gatherer' ? 'work0' : 'idle0').setOrigin(SHEET.x / SHEET.width, SHEET.y / SHEET.height).setScale(flip ? -1 : 1, 1));
    return { type, sprite, shadow, x, y, phase: Math.random(), action: 'idle' };
  }

  place(unit, depth = unit.y) {
    unit.sprite.setPosition(unit.x, unit.y).setDepth(depth);
    unit.shadow.setPosition(unit.x, unit.y - 1).setDepth(-1);
    unit.ring?.setPosition(unit.x, unit.y - 1).setDepth(-0.5);
    unit.sprite.setFrame(`${unit.action}${Math.floor(unit.phase * FRAMES[unit.action]) % FRAMES[unit.action]}`);
  }

  /** A picture that is redrawn 24 times a second. */
  redrawn(key, x, y, width, height, originX, originY, scale, paint, depth) {
    this.canvas(key, width, height, () => {});
    const image = this.keep(this.add.image(x, y, key).setOrigin(originX / width, originY / height).setDepth(depth));
    const item = {
      image,
      draw: () =>
        this.canvas(key, width, height, (g) => {
          g.save();
          g.translate(originX, originY);
          g.scale(scale, scale);
          paint(g);
          g.restore();
        }),
    };
    this.live.push(item);
    return item;
  }

  light(x, y, tint, size, alpha, depth) {
    const image = this.keep(this.add.image(x, y, 'soft').setTint(tint).setBlendMode(ADD).setScale(size).setDepth(depth));
    const strength = alpha * LIGHTS[this.choice.light].glow;
    image.setAlpha(strength);
    this.tweens.add({ targets: image, alpha: strength * 0.7, duration: rnd(260, 420), yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    image.once('destroy', () => this.tweens.killTweensOf(image));
    return image;
  }

  // ---------- Large characters in front of their village ----------

  buildCloseUp() {
    const { style, light } = this.choice;
    const now = () => this.time.now / 1000;
    this.light(248, 340, 0xff7a20, 5, 0.4, 1);
    this.redrawn('lodge', 248, 430, 420, 370, 210, 345, 0.94, (g) => drawLodge(penFor(g, style, light), style, now()), 2);
    this.light(248, 420, 0xff9a30, 2.6, 0.5, 3);
    this.light(936, 410, 0xff7a20, 3, 0.5, 3);
    this.redrawn('vent', 936, 446, 190, 130, 95, 112, 0.86, (g) => drawVent(penFor(g, style, light), style, now()), 4);
    this.redrawn('worker', 847, 450, 240, 210, 100, 192, 0.96, (g) => {
      const phase = (now() / DURATION.work) % 1;
      drawFigure(g, style, 'gatherer', poseOf('gatherer', 'work', phase, now()), light);
    }, 5);

    const spots = [96, 400, 594, 772, 1100];
    this.figures = FIGHTERS.map((type, i) => {
      const [x, y] = [spots[i], 588];
      this.keep(this.add.image(x, y - 2, 'shadow').setTint(0x100a20).setAlpha(0.6).setScale({ bearer: 1.6, champion: 1.7 }[type] ?? 1.15, 0.3).setDepth(9));
      const figure = { type, x, y, action: 'idle', phase: i * 0.2, struck: true };
      figure.picture = this.redrawn(`big-${type}`, x, y, 640, 470, 270, 430, CLOSE, (g) => drawFigure(g, style, type, poseOf(type, figure.action, figure.phase, now() + i * 1.7), light), 10 + i);
      const zone = this.keep(this.add.zone(x, y - 110, type === 'champion' ? 230 : 180, 250).setInteractive({ useHandCursor: true }).setDepth(50));
      zone.on('pointerdown', () => {
        this.auto = false;
        this.attack(figure);
      });
      this.caption(type, x, 612);
      return figure;
    });

    this.keep(this.add.text(16, 664, 'Real game size', this.font(24)).setDepth(700));
    const parade = ['dancer', 'spear', 'slinger', 'bearer', 'gatherer', 'dancer', 'slinger', 'champion', 'spear', 'bearer', 'gatherer', 'dancer'];
    this.marchers = parade.map((type, i) => Object.assign(this.small(type, 230 + i * 92, 700 + (i % 3) * 5), { action: 'walk' }));
  }

  /** Every version in a row of its own, all doing the same thing. */
  buildCompare() {
    const { light } = this.choice;
    const row = H / OFFERED.length;
    this.redrawn('compare', 0, 0, W, H, 0, 0, 1, (g) => {
      const now = this.time.now / 1000;
      OFFERED.forEach((style, r) => [...FIGHTERS, 'gatherer'].forEach((type, i) => {
        const { move } = this.choice;
        const attacks = move === 'attack' || (move === 'auto' && Math.floor(now / 1.4) % 7 === i);
        const action = attacks ? (type === 'gatherer' ? 'work' : 'attack') : move === 'walk' ? 'walk' : 'idle';
        const phase = attacks ? (now / 1.4) % 1 : (now / DURATION[action] + i * 0.2) % 1;
        const draw = (x, scale, small) => {
          g.save();
          g.translate(x, (r + 1) * row - 9);
          g.scale(scale, scale);
          drawFigure(g, style, type, poseOf(type, action, phase, now + i), light, small);
          g.restore();
        };
        draw(262 + i * 126, type === 'champion' ? 0.36 : 0.5, false);
        draw([990, 1040, 1088, 1136, 1194, 1246][i], GAME, true);
      }));
    }, 1);
    OFFERED.forEach((style, r) => this.keep(this.add.text(14, (r + 0.5) * row, STYLES[style].name, this.font(26)).setOrigin(0, 0.5).setDepth(5)));
  }

  font(size) {
    return { fontFamily: 'system-ui, sans-serif', fontStyle: '600', fontSize: `${size}px`, color: '#fff8ea', stroke: '#1a1024', strokeThickness: 6 };
  }

  /** The name, over a bar that is divided like the recipe. */
  caption(type, x, y) {
    const { name, recipe: [main, second, share] } = UNITS[type];
    const bar = this.keep(this.add.graphics().setDepth(700));
    const width = 150;
    const colors = { fire: 0xff6a2a, water: 0x3a9bf0, earth: 0x86b83c, air: 0xe6fff8 };
    bar.fillStyle(0x1a1024).fillRoundedRect(x - width / 2 - 3, y + 12, width + 6, 14, 6);
    const parts = type === 'champion' ? ['fire', 'air', 'earth', 'water'].map((e) => [e, 0.25]) : [[main, share], [second, 1 - share]];
    let left = x - width / 2;
    for (const [element, part] of parts) {
      bar.fillStyle(colors[element]).fillRect(left, y + 15, width * part, 8);
      left += width * part;
    }
    this.keep(this.add.text(x, y, name, this.font(24)).setOrigin(0.5).setDepth(701));
  }

  attack(figure) {
    if (figure.action === 'attack' && figure.phase < 0.9) return;
    Object.assign(figure, { action: 'attack', phase: 0, struck: false, thrown: false });
  }

  updateCloseUp(delta) {
    const { move } = this.choice;
    this.nextTurn -= delta;
    if (this.nextTurn < 0) {
      this.nextTurn = move === 'attack' ? 520 : 1700;
      if ((move === 'auto' && this.auto) || move === 'attack') this.attack(this.figures[this.turn++ % this.figures.length]);
    }
    for (const figure of this.figures) {
      const { type, x, y } = figure;
      figure.phase += delta / 1000 / DURATION[figure.action];
      if (figure.action === 'attack') {
        const [rx, ry] = REACH[type];
        if (type === 'slinger' && !figure.thrown && figure.phase > STRIKE) {
          figure.thrown = true;
          figure.struck = true;
          const target = { x: x + 160, y: y - 200 };
          this.effects.blade({ x: x + 70, y: y - 120 }, target, 1, 300, -50, () => this.effects.strike(type, target.x, target.y, y, 0.9));
        }
        if (!figure.struck && figure.phase > STRIKE) {
          figure.struck = true;
          this.effects.strike(type, x + rx, y + ry, y, 0.95);
        }
      }
      if (figure.phase >= 1) {
        figure.phase %= 1;
        if (figure.action === 'attack') figure.action = 'idle';
      }
      const resting = move === 'walk' ? 'walk' : 'idle';
      if (figure.action !== 'attack' && figure.action !== resting) Object.assign(figure, { action: resting, phase: 0 });
    }
    for (const unit of this.marchers) {
      unit.phase = (unit.phase + delta / 1000 / DURATION.walk) % 1;
      unit.x += delta * 0.042;
      if (unit.x > W + 50) unit.x = 176;
      const fade = Phaser.Math.Clamp((unit.x - 190) / 40, 0, 1);
      unit.sprite.setAlpha(fade);
      unit.shadow.setAlpha(fade * 0.6);
      this.place(unit, 600 + unit.y / 10);
    }
  }

  // ---------- A fight at real game size ----------

  buildBattle() {
    const { style, light } = this.choice;
    const still = (key, x, y, width, height, scale, paint) => {
      this.canvas(key, width, height, (g) => {
        g.translate(width / 2, height - 14);
        g.scale(scale, scale);
        paint(penFor(g, style, light, true));
        g.setTransform(1, 0, 0, 1, 0, 0);
      });
      return this.keep(this.add.image(x, y, key).setOrigin(0.5, 1 - 14 / height).setDepth(y));
    };
    for (const x of [262, 470, 818, 1020]) {
      this.light(x, 236, 0xff7a20, 2, 0.4, 1);
      still('small-lodge', x, 262, 180, 160, 0.42, (pen) => drawLodge(pen, style, 1.3));
      this.light(x, 258, 0xff9a30, 1, 0.6, 263);
    }
    for (const x of [62, 1218]) {
      still('small-stone', x, ROAD_Y + 22, 130, 150, 0.8, (pen) => drawStone(pen, style, 1));
      this.light(x, ROAD_Y - 40, 0xb0c8ff, 1.8, 0.3, ROAD_Y + 23);
    }
    still('small-vent', 330, 566, 120, 80, 0.55, (pen) => drawVent(pen, style, 1));
    this.light(330, 546, 0xff7a20, 1.8, 0.55, 567);
    this.gatherers = [0, 1, 2].map((i) => Object.assign(this.small('gatherer', 200, 560), { share: i / 3 }));

    this.fighters = [];
    const line = [['dancer', 0, -1], ['dancer', 6, 1], ['bearer', 4, 0], ['spear', 62, -0.55], ['spear', 58, 0.6], ['champion', 112, 0.05], ['slinger', 152, -1], ['slinger', 168, 0.95], ['slinger', 206, -0.1], ['bearer', 214, -0.9]];
    for (const enemy of [false, true]) {
      for (const [type, back, row] of line) {
        const home = enemy ? 668 + back : 604 - back;
        const unit = this.small(type, home, ROAD_Y + 6 + row * 40, enemy);
        const ring = this.keep(this.add.graphics());
        const r = type === 'champion' || type === 'bearer' ? 25 : 18;
        // Smooth and pale for you, jagged and pink for the enemy.
        if (enemy) {
          ring.lineStyle(2.5, 0xff3d8b).beginPath();
          for (let i = 0; i <= 24; i++) {
            const [a, size] = [(i / 24) * Math.PI * 2, i % 2 ? r * 0.8 : r * 1.12];
            ring.lineTo(Math.cos(a) * size, Math.sin(a) * size * 0.36);
          }
          ring.strokePath();
        } else ring.lineStyle(2.5, 0xfff4d6).strokeEllipse(0, 0, r * 2, r * 0.75);
        Object.assign(unit, { enemy, home, ring, health: this.toughness(type), next: rnd(400, 2600), knock: 0, struck: true });
        this.fighters.push(unit);
      }
    }
  }

  toughness(type) {
    return { bearer: 9, champion: 1000 }[type] ?? Math.round(rnd(3, 6));
  }

  hit(unit, main, power = 1) {
    if (unit.gone) return;
    unit.knock = 7 * power * (unit.enemy ? 1 : -1);
    unit.sprite.setTint(0xfff2d0).setTintMode(Phaser.TintModes.FILL);
    this.time.delayedCall(80, () => unit.sprite.active && unit.sprite.clearTint().setTintMode(Phaser.TintModes.MULTIPLY));
    unit.health -= power;
    if (unit.health > 0) return;
    this.effects.burstApart(unit.x, unit.y - 22, UNITS[unit.type].recipe, 0.42);
    // A new one sets out from the village.
    Object.assign(unit, { health: this.toughness(unit.type), x: unit.enemy ? 1190 + rnd(0, 60) : 90 - rnd(0, 60), next: 900, action: 'walk' });
  }

  updateBattle(delta) {
    const seconds = delta / 1000;
    for (const unit of this.fighters) {
      const side = unit.enemy ? -1 : 1;
      const distance = (unit.home - unit.x) * side;
      if (distance > 3) {
        if (unit.action !== 'walk') Object.assign(unit, { action: 'walk', phase: 0 });
        unit.x += side * Math.min(distance, 74 * seconds);
      } else {
        if (unit.action === 'walk') Object.assign(unit, { action: 'idle', phase: 0 });
        unit.next -= delta;
        if (unit.next < 0 && unit.action === 'idle') Object.assign(unit, { action: 'attack', phase: 0, struck: false, next: rnd(1500, 2900) });
      }
      unit.phase += (seconds / DURATION[unit.action]) * (unit.action === 'attack' ? 1.35 : 1);
      if (unit.action === 'attack' && !unit.struck && unit.phase > STRIKE) {
        unit.struck = true;
        this.land(unit, side);
      }
      if (unit.phase >= 1) {
        unit.phase %= 1;
        if (unit.action === 'attack') Object.assign(unit, { action: 'idle', phase: 0 });
      }
      unit.knock *= 0.86;
      const x = unit.x;
      unit.x += unit.knock;
      this.place(unit);
      unit.x = x;
    }
    for (const unit of this.gatherers) {
      // Out to the vent, scoop twice, then carry it home. Only for show.
      unit.share = (unit.share + seconds / 15) % 1;
      const work = unit.share > 0.3 && unit.share < 0.68;
      const [vent, home] = [[286, 566], [164, 452]];
      const t = work ? 1 : unit.share <= 0.3 ? unit.share / 0.3 : 1 - (unit.share - 0.68) / 0.32;
      unit.x = home[0] + (vent[0] - home[0]) * t;
      unit.y = home[1] + (vent[1] - home[1]) * t;
      unit.action = work ? 'work' : 'walk';
      unit.phase = work ? (((unit.share - 0.3) / 0.38) * 2.4) % 1 : (unit.phase + seconds / DURATION.walk) % 1;
      unit.sprite.setScale(unit.share > 0.68 ? -1 : 1, 1);
      this.place(unit);
    }
    this.powerIn -= delta;
    if (this.auto && this.choice.move === 'auto' && this.powerIn < 0) {
      this.powerIn = 4600;
      this.power(Object.keys(POWERS)[this.turn++ % 5]);
    }
  }

  /** An ordinary attack: small and quick, so that the big powers stay special. */
  land(unit, side) {
    const { effects } = this;
    const others = this.fighters.filter((other) => other.enemy !== unit.enemy && Math.abs(other.home - other.x) < 40);
    if (!others.length) return;
    const target = Phaser.Utils.Array.GetRandom(others.sort((a, b) => Math.abs(a.x - unit.x) - Math.abs(b.x - unit.x)).slice(0, 3));
    const { recipe: [main, second] } = UNITS[unit.type];
    const at = { x: target.x - side * 6, y: target.y - 24 };
    const land = () => {
      effects.pop(at.x, at.y, main, second, 0.2);
      effects.sparks(at.x, at.y, main, 0.34, 6);
      effects.sparks(at.x, at.y, second, 0.34, 3);
      if (unit.type === 'bearer') effects.ring(at.x, target.y, 'earth', 0.8, 300);
      if (unit.type === 'champion') ['fire', 'water', 'earth', 'air'].forEach((name, i) => effects.ring(at.x, at.y, name, 1.1 - i * 0.2, 340, 1));
      this.hit(target, main);
    };
    if (unit.type === 'slinger') effects.blade({ x: unit.x + side * 16, y: unit.y - 30 }, at, 0.36, 260, -16, land);
    else land();
  }

  power(name) {
    const type = POWERS[name];
    if (this.choice.view === 'compare') return;
    if (this.choice.view === 'close') return this.attack(this.figures.find((figure) => figure.type === type));
    const caster = this.fighters.find((unit) => !unit.enemy && unit.type === type && Math.abs(unit.home - unit.x) < 5) ?? this.fighters.find((unit) => !unit.enemy && unit.type === 'champion');
    const wind = { fire: 420, wind: 320, earth: 460, water: 420, all: 1450 }[name];
    // Time the swing so that it lands with the release.
    this.time.delayedCall(Math.max(0, wind - 330), () => Object.assign(caster, { action: 'attack', phase: 0, struck: true, next: 2600 }));
    caster.next = 5000;
    this.effects[name]({
      caster: { x: caster.x + 18, y: caster.y - 28 },
      targets: () => this.fighters.filter((unit) => unit.enemy && Math.abs(unit.home - unit.x) < 40),
      ground: ROAD_Y + 14,
      s: 0.52,
      hit: (unit, main) => this.hit(unit, main, 2),
    });
  }

  embers() {
    const day = this.choice.light === 'day';
    const emitter = this.keep(this.add.particles(0, 0, 'dot', {
      x: { min: 0, max: W },
      y: { min: 120, max: H },
      lifespan: 5000,
      frequency: day ? 420 : 130,
      speedX: { min: 4, max: 26 },
      speedY: { min: -22, max: -4 },
      scale: { min: 0.05, max: 0.13 },
      alpha: { onEmit: () => 0, onUpdate: (p, k, t) => Math.sin(t * Math.PI) * 0.85 },
      tint: day ? [0xffffff, 0xf6f3b0] : [0xffb02c, 0xffe08a, 0xff7a30],
      advance: 4000,
    }));
    emitter.setDepth(720);
  }

  update(time, delta) {
    document.getElementById('fps').textContent = `${Math.round(this.game.loop.actualFps)} fps`;
    delta = Math.min(delta, 60);
    this.effects.update(delta);
    if (this.choice.view === 'close') this.updateCloseUp(delta);
    else if (this.choice.view === 'battle') this.updateBattle(delta);
    this.sinceDrawn = (this.sinceDrawn ?? 99) + delta;
    if (this.sinceDrawn > 41) {
      this.sinceDrawn = 0;
      this.live.forEach((item) => item.draw());
    }
  }

  change(key, value) {
    this.choice[key] = value;
    if (key !== 'move') this.build();
  }
}
