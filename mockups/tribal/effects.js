/* global document */
// Effects from mockups/effects.html, resized for the scene and adjusted so that overlapping
// light keeps its colour instead of turning white.
import * as Phaser from 'phaser';
import { ELEMENTS } from './styles.js';
import { H, W } from './world.js';

const rnd = Phaser.Math.FloatBetween;
const ADD = Phaser.BlendModes.ADD;
const number = (color) => parseInt(color.slice(1), 16);
export const GLOW = Object.fromEntries(Object.entries(ELEMENTS).map(([name, { glow, deep }]) => [name, [...glow, deep].map(number)]));
const FOUR = ['fire', 'air', 'earth', 'water'];

const FLAME = `
  #pragma phaserTemplate(shaderName)
  precision highp float;
  uniform float uTime; uniform float uPower; uniform float uSeed;
  varying vec2 outTexCoord;
  float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
  }
  float fbm(vec2 p) { float v = 0.0, a = 0.5; for (int i = 0; i < 4; i++) { v += a * noise(p); p = p * 2.03 + 7.1; a *= 0.5; } return v; }
  void main() {
    vec2 uv = outTexCoord;
    float n = fbm(vec2(uv.x * 4.6 + uSeed, uv.y * 3.0 - uTime * 2.4));
    n = clamp((n - 0.5) * 1.7 + 0.5, 0.0, 1.0);
    float wide = 1.0 - pow(abs(uv.x - 0.5 + (n - 0.5) * 0.5 * uv.y) * 2.0 / (1.0 - 0.45 * uv.y), 2.0);
    float f = clamp((wide * 1.0 + n * 1.25 - uv.y * 1.7 - 0.62 + (uPower - 1.0)) * smoothstep(0.0, 0.08, uv.y), 0.0, 1.0);
    // Flat bands of colour, like the drawn flames.
    vec3 c = mix(vec3(0.66, 0.1, 0.04), vec3(1.0, 0.33, 0.06), smoothstep(0.1, 0.14, f));
    c = mix(c, vec3(1.0, 0.68, 0.16), smoothstep(0.34, 0.4, f));
    c = mix(c, vec3(1.0, 0.94, 0.68), smoothstep(0.72, 0.8, f));
    float a = smoothstep(0.02, 0.08, f) * 0.94;
    gl_FragColor = vec4(c * a, a);
  }`;

const WAVES = `
  #pragma phaserTemplate(shaderName)
  precision highp float;
  uniform sampler2D uMainSampler;
  uniform vec4 uA; uniform vec4 uB; uniform vec4 uC;
  varying vec2 outTexCoord;
  vec2 push(vec4 w) {
    vec2 d = (outTexCoord - w.xy) * vec2(1.7778, 1.0);
    float r = length(d) + 0.0001;
    float edge = 1.0 - clamp(abs(r - w.z) / 0.06, 0.0, 1.0);
    return d / r * edge * edge * w.w;
  }
  void main() {
    vec2 off = push(uA) + push(uB) + push(uC);
    vec2 uv = clamp(outTexCoord - off, 0.0, 1.0);
    float split = length(off) * 0.2;
    vec4 c = texture2D(uMainSampler, uv);
    c.r = texture2D(uMainSampler, clamp(uv + split, 0.0, 1.0)).r;
    c.b = texture2D(uMainSampler, clamp(uv - split, 0.0, 1.0)).b;
    gl_FragColor = c;
  }`;

const waves = [0, 1, 2].map(() => ({ x: 0, y: 0, r: 0, s: 0 }));
export class Waves extends Phaser.Filters.Controller {
  constructor(camera) {
    super(camera, 'FilterWaves');
  }
}
export class FilterWaves extends Phaser.Renderer.WebGL.RenderNodes.BaseFilterShader {
  constructor(manager) {
    super('FilterWaves', manager, null, WAVES);
  }
  setupUniforms() {
    ['uA', 'uB', 'uC'].forEach((name, i) => {
      const { x, y, r, s } = waves[i];
      this.programManager.setUniform(name, [x / W, 1 - y / H, r, s]);
    });
  }
}

/** One piece of a ribbon. Its ends are upright, so that pieces join without gaps. */
function ribbon(g, x1, y1, x2, y2, width, color) {
  const w = width / 2;
  g.fillStyle(color, 1).fillPoints([{ x: x1, y: y1 - w }, { x: x2 + 0.6, y: y2 - w }, { x: x2 + 0.6, y: y2 + w }, { x: x1, y: y1 + w }], true);
}

export class Effects {
  constructor(scene) {
    this.scene = scene;
    this.calm = false;
    this.nextWave = 0;
    this.emitters = new Map();
    this.paintTextures();
    this.dim = scene.add.rectangle(W / 2, H / 2, W + 80, H + 80, 0x070414).setAlpha(0).setDepth(900);
  }

  update(delta) {
    for (const wave of waves) {
      wave.r += delta * 0.0011;
      wave.s = Math.max(0, wave.s - delta * 0.00006);
    }
  }

  paintTextures() {
    const paint = (key, width, height, draw) => {
      const texture = this.scene.textures.createCanvas(key, width, height);
      const g = texture.getContext();
      g.fillStyle = g.strokeStyle = '#fff';
      draw(g);
      texture.refresh();
    };
    const soft = (key, stops) =>
      paint(key, 128, 128, (g) => {
        const fill = g.createRadialGradient(64, 64, 0, 64, 64, 64);
        stops.forEach(([at, alpha]) => fill.addColorStop(at, `rgba(255,255,255,${alpha})`));
        g.fillStyle = fill;
        g.fillRect(0, 0, 128, 128);
      });
    soft('soft', [[0, 1], [0.25, 0.5], [0.6, 0.12], [1, 0]]);
    soft('shadow', [[0, 0.85], [0.6, 0.6], [1, 0]]);
    soft('ring', [[0, 0], [0.72, 0], [0.78, 0.9], [0.93, 0.9], [0.97, 0]]);
    // Hard edges suit the drawings better than soft light.
    paint('dot', 32, 32, (g) => {
      g.beginPath();
      g.arc(16, 16, 14, 0, 7);
      g.fill();
    });
    paint('puff', 96, 96, (g) => {
      for (const [x, y, r] of [[34, 56, 24], [58, 60, 26], [48, 36, 25], [68, 42, 18]]) {
        g.beginPath();
        g.arc(x, y, r, 0, 7);
        g.fill();
      }
    });
    paint('streak', 96, 16, (g) => {
      g.beginPath();
      g.moveTo(0, 8);
      g.quadraticCurveTo(70, -2, 95, 8);
      g.quadraticCurveTo(70, 18, 0, 8);
      g.fill();
    });
    paint('star', 128, 128, (g) => {
      g.beginPath();
      for (let i = 0; i < 18; i++) {
        const [a, r] = [(i / 18) * Math.PI * 2, i % 2 ? 30 : i % 4 ? 62 : 48];
        g.lineTo(64 + Math.cos(a) * r, 64 + Math.sin(a) * r);
      }
      g.fill();
    });
    paint('blade', 128, 128, (g) => {
      g.beginPath();
      g.arc(64, 64, 58, -1.25, 1.25);
      g.quadraticCurveTo(108, 64, 82, 9);
      g.fill();
    });
    for (let i = 0; i < 3; i++) {
      paint(`rock${i}`, 110, 160, (g) => {
        const tip = 8 + i * 9;
        const shape = (points, color, line) => {
          g.beginPath();
          points.forEach(([x, y]) => g.lineTo(x, y));
          g.closePath();
          g.fillStyle = color;
          g.fill();
          if (line) {
            g.lineWidth = 5;
            g.lineJoin = 'round';
            g.strokeStyle = '#241a24';
            g.stroke();
          }
        };
        shape([[6, 154], [20, 104], [26, 66], [60, tip], [78, 62], [88, 112], [106, 154]], '#8d8c78', true);
        shape([[61, tip + 8], [76, 63], [86, 113], [102, 152], [62, 152], [52, 82]], '#5e5c55');
        shape([[25, 78], [28, 66], [60, tip + 3], [76, 62], [79, 76], [66, 62], [55, 78], [42, 62]], ELEMENTS.earth.main);
        g.lineWidth = 6;
        g.lineCap = 'round';
        g.strokeStyle = ELEMENTS.water.glow[1];
        g.beginPath();
        [[50, 80], [38, 100], [58, 116], [46, 144]].forEach(([x, y]) => g.lineTo(x + i * 5, y));
        g.stroke();
      });
    }
  }

  // ---------- Building blocks. `s` is the size: 1 for the close-up, about 0.5 in the game ----------

  wait(ms) {
    return new Promise((done) => this.scene.time.delayedCall(ms, done));
  }

  /** Emitters are kept and used again, as the game should do. */
  burst(key, x, y, texture, count, config) {
    let emitter = this.emitters.get(key);
    if (!emitter) {
      emitter = this.scene.add.particles(0, 0, texture, { emitting: false, ...config }).setDepth(config.depth ?? 1000);
      this.emitters.set(key, emitter);
    }
    emitter.explode(Math.max(1, Math.round(count * (this.calm ? 0.45 : 1))), x, y);
  }

  sparks(x, y, element, s, count = 22) {
    this.burst(`sparks-${element}-${s}`, x, y, 'streak', count, {
      speed: { min: 120 * s, max: 620 * s },
      rotate: { onEmit: () => 0, onUpdate: (p) => (Math.atan2(p.velocityY, p.velocityX) * 180) / Math.PI },
      lifespan: { min: 200, max: 560 },
      scaleX: { start: 0.62 * s, end: 0.05 },
      scaleY: { start: 0.8 * s, end: 0.1 },
      tint: GLOW[element].slice(0, 3),
    });
  }

  /** Drops, embers and chips that fly up and fall back. */
  fountain(x, y, element, s, count = 20) {
    this.burst(`fountain-${element}-${s}`, x, y, 'dot', count, {
      speedX: { min: -230 * s, max: 230 * s },
      speedY: { min: -560 * s, max: -130 * s },
      gravityY: (element === 'fire' || element === 'air' ? 260 : 1150) * s,
      lifespan: { min: 420, max: 950 },
      scale: { start: 0.42 * s, end: 0 },
      tint: GLOW[element].slice(0, 3),
    });
  }

  chips(x, y, s, count = 10) {
    this.burst(`chips-${s}`, x, y, 'rock1', count, {
      speedX: { min: -280 * s, max: 280 * s },
      speedY: { min: -640 * s, max: -200 * s },
      gravityY: 1600 * s,
      rotate: { start: 0, end: 500 },
      lifespan: 850,
      scale: { min: 0.08 * s, max: 0.24 * s },
    });
  }

  smoke(x, y, color, s, count = 7) {
    this.burst(`smoke-${color}-${s}`, x, y, 'puff', count, {
      speed: { min: 12 * s, max: 130 * s },
      angle: { min: 180, max: 360 },
      lifespan: { min: 450, max: 1000 },
      scale: { start: 0.45 * s, end: 1 * s },
      alpha: { start: 0.6, end: 0 },
      rotate: { min: 0, max: 360 },
      tint: color,
      depth: 880,
    });
  }

  fade(image, to, duration, ease = 'Cubic.out') {
    this.scene.tweens.add({ targets: image, alpha: 0, ...to, duration, ease, onComplete: () => image.destroy() });
  }

  glow(x, y, element, size, ms = 420, alpha = 0.45) {
    const image = this.scene.add.image(x, y, 'soft').setTint(GLOW[element][2]).setBlendMode(ADD).setDepth(990);
    image.setScale(size * 0.5).setAlpha(alpha);
    this.fade(image, { scale: size }, ms, 'Quad.out');
  }

  ring(x, y, element, size, ms = 460, flat = 0.4, layer = 1) {
    const image = this.scene.add.image(x, y, 'ring').setTint(GLOW[element][layer]).setDepth(985).setAlpha(0.9);
    image.setScale(size * 0.2, size * 0.2 * flat);
    this.fade(image, { scaleX: size, scaleY: size * flat }, ms);
  }

  /** A comic-book burst: main colour behind, second colour in front. */
  pop(x, y, main, second, s) {
    [[GLOW[main][2], 1.5], [GLOW[second][1], 1.05], [GLOW[main][0], 0.6]].forEach(([tint, size], i) => {
      const image = this.scene.add.image(x, y, 'star').setTint(tint).setDepth(995 + i).setAngle(rnd(0, 90)).setScale(size * s * 0.35);
      this.scene.tweens.add({ targets: image, scale: size * s, angle: '+=25', duration: 90, ease: 'Back.out', onComplete: () => this.fade(image, { scale: size * s * 0.4 }, 150 - i * 20) });
    });
  }

  wave(x, y, strength = 0.03) {
    if (!this.calm) Object.assign(waves[this.nextWave++ % 3], { x, y, r: 0, s: strength });
  }

  shake(ms, amount) {
    if (!this.calm) this.scene.cameras.main.shake(ms, amount);
  }

  darken(ms, alpha = 0.5) {
    this.scene.tweens.killTweensOf(this.dim);
    this.scene.tweens.chain({ targets: this.dim, tweens: [{ alpha, duration: 220 }, { alpha, duration: ms }, { alpha: 0, duration: 450 }] });
  }

  flame(x, y, width, height, ms) {
    const seed = rnd(0, 50);
    const quad = this.scene.add.shader({
      name: 'ToonFlame',
      fragmentSource: FLAME,
      setupUniforms: (set) => {
        set('uTime', this.scene.time.now / 1000);
        set('uPower', quad.power);
        set('uSeed', seed);
      },
    }, x, y, width, height);
    quad.power = 0.1;
    quad.setOrigin(0.5, 1).setDepth(960 + y / 100);
    this.scene.tweens.chain({
      targets: quad,
      tweens: [{ power: 1.15, duration: 130, ease: 'Quad.out' }, { power: 1, duration: ms }, { power: 0, duration: 380 }],
      onComplete: () => quad.destroy(),
    });
  }

  spike(x, y, s, ms, turn = 0) {
    const rock = this.scene.add.image(x, y, `rock${Math.floor(rnd(0, 2.99))}`).setOrigin(0.5, 0.95).setScale(s, 0).setAngle(turn).setDepth(950 + y / 100);
    this.scene.tweens.chain({
      targets: rock,
      tweens: [{ scaleY: s * 1.18, duration: 100, ease: 'Back.out' }, { scaleY: s, duration: 80 }, { scaleY: s, duration: ms }, { scaleY: 0, duration: 260, ease: 'Quad.in' }],
      onComplete: () => rock.destroy(),
    });
  }

  /** Two blades of air and one of fire, like the recipe. */
  blade(from, to, s, ms, lift, done) {
    const box = this.scene.add.container(from.x, from.y).setDepth(1001);
    [GLOW.air[1], GLOW.fire[1], GLOW.air[1]].forEach((tint, k) => {
      const back = this.scene.add.image(0, 0, 'blade').setTint(k === 1 ? 0xa02c0a : 0x2b6a70).setScale(0.66 * s).setAngle(k * 120);
      const front = this.scene.add.image(0, 0, 'blade').setTint(tint).setScale(0.58 * s).setAngle(k * 120);
      box.add([back, front]);
    });
    this.scene.tweens.add({ targets: box, angle: 1080, duration: ms });
    let last = 0;
    this.scene.tweens.addCounter({
      from: 0,
      to: 1,
      duration: ms,
      ease: 'Sine.in',
      onUpdate: (tween) => {
        const t = tween.getValue();
        box.setPosition(from.x + (to.x - from.x) * t, from.y + (to.y - from.y) * t + Math.sin(t * Math.PI) * lift);
        if (t - last > 0.06) {
          last = t;
          this.burst(`trail-${s}`, box.x, box.y, 'dot', 2, { speed: { min: 5, max: 70 * s }, lifespan: 380, scale: { start: 0.4 * s, end: 0 }, tint: [GLOW.air[1], GLOW.air[2], GLOW.fire[1]] });
        }
      },
      onComplete: () => {
        box.destroy();
        done();
      },
    });
  }

  // ---------- What each character does when its blow lands ----------

  /** `s` is 1 in the close-up. (x, y) is where the weapon ends up, `ground` its feet. */
  strike(type, x, y, ground, s) {
    if (type === 'dancer') {
      this.pop(x, y, 'fire', 'earth', s * 0.9);
      for (let i = 0; i < 3; i++) this.flame(x + (i - 0.1) * 46 * s, ground + 8 * s, (120 - i * 12) * s, (150 + [0, 60, 10][i]) * s, 260);
      this.fountain(x, y, 'fire', s, 26);
      this.sparks(x, y, 'earth', s, 6);
      this.glow(x, y, 'fire', 4 * s, 520);
      this.wave(x, y, 0.02 * s);
    } else if (type === 'bearer') {
      [-0.5, 0.25, 1].forEach((k, i) => this.spike(x + k * 74 * s, ground + (i % 2) * 10 * s, (0.62 + i * 0.2) * s, 420, k * 10));
      this.ring(x, ground, 'earth', 3.6 * s, 560);
      this.ring(x, ground, 'water', 2.4 * s, 460);
      this.chips(x, ground - 10 * s, s, 14);
      this.fountain(x, ground - 20 * s, 'water', s, 16);
      this.smoke(x, ground, 0xb9a78c, s, 8);
      this.wave(x, ground, 0.034 * s);
      this.shake(200, 0.006 * s);
    } else if (type === 'spear') {
      this.pop(x, y, 'water', 'air', s * 0.75);
      this.fountain(x, y, 'water', s, 34);
      this.sparks(x, y, 'air', s, 14);
      this.ring(x, y, 'water', 2.2 * s, 420, 1);
      this.ring(x - 26 * s, y, 'air', 1.5 * s, 380, 1);
      this.wave(x, y, 0.022 * s);
    } else if (type === 'slinger') {
      this.pop(x, y, 'air', 'fire', s * 0.85);
      this.sparks(x, y, 'air', s, 24);
      this.sparks(x, y, 'fire', s, 12);
      this.ring(x, y, 'air', 2.4 * s, 420, 1);
      this.wave(x, y, 0.02 * s);
    } else {
      FOUR.forEach((name, i) => {
        this.ring(x, y, name, (3.4 - i * 0.6) * s, 520 + i * 50, 1);
        this.sparks(x, y, name, s, 12);
      });
      this.pop(x, y, 'fire', 'air', s);
      this.glow(x, y, 'fire', 4 * s);
      this.wave(x, y, 0.036 * s);
      this.shake(220, 0.006 * s);
    }
  }

  /** A fallen warrior bursts into its elements. */
  burstApart(x, y, [main, second, share], s) {
    this.fountain(x, y, main, s, 26 * share);
    this.fountain(x, y, second, s, 26 * (1 - share));
    this.ring(x, y + 30 * s, main, 1.8 * s, 420);
    this.smoke(x, y, 0xd8cfe0, s, 4);
  }

  // ---------- The big powers, across the whole battlefield ----------

  /** Light streams into the caster first. */
  async charge(caster, elements, ms, s) {
    const emitter = this.scene.add.particles(0, 0, 'dot', {
      x: { onEmit: () => caster.x + rnd(-190, 190) * s },
      y: { onEmit: () => caster.y + rnd(-160, 110) * s },
      moveToX: caster.x,
      moveToY: caster.y,
      lifespan: { min: 240, max: 460 },
      frequency: this.calm ? 30 : 12,
      scale: { start: 0.08 * s, end: 0.36 * s },
      tint: elements.flatMap((name) => GLOW[name].slice(0, 3)),
    }).setDepth(1000);
    await this.wait(ms);
    emitter.stop();
    this.scene.time.delayedCall(500, () => emitter.destroy());
  }

  async fire({ caster, targets, ground, s, hit }) {
    this.darken(1000, 0.4);
    await this.charge(caster, ['fire', 'earth'], 420, s);
    this.shake(600, 0.004);
    const [from, to] = [caster.x + 60 * s, Math.max(...targets().map((e) => e.x)) + 30];
    for (let i = 0; i < 10; i++) {
      const x = from + ((to - from) * i) / 9;
      const size = s * (0.8 + i * 0.07);
      this.flame(x, ground + 34 + (i % 3) * 12 - 12, 200 * size, 260 * size, 480);
      this.fountain(x, ground, 'fire', s, 12);
      if (i % 2) this.chips(x, ground, s, 3);
      this.glow(x, ground - 30, 'fire', 3.4 * size, 600, 0.3);
      if (i % 3 === 2) this.wave(x, ground, 0.014);
      targets().filter((e) => Math.abs(e.x - x) < (to - from) / 16).forEach((e) => hit(e, 'fire', 'earth'));
      await this.wait(58);
    }
    this.smoke(to - 60, ground - 10, 0x3a2a30, s * 1.6, 12);
  }

  async wind({ caster, targets, s, hit }) {
    this.darken(1300, 0.35);
    await this.charge(caster, ['air', 'fire'], 320, s);
    const chosen = Phaser.Utils.Array.Shuffle([...targets()]).slice(0, 7);
    for (const [i, target] of chosen.entries()) {
      this.blade(caster, { x: target.x, y: target.y - 24 }, s * 1.3, 480, (i % 2 ? -190 : 150) * s, () => {
        this.strike('slinger', target.x, target.y - 24, target.y, s);
        hit(target, 'air', 'fire');
      });
      await this.wait(105);
    }
  }

  async earth({ caster, targets, ground, s, hit }) {
    this.darken(1000, 0.35);
    await this.charge(caster, ['earth', 'water'], 460, s);
    this.shake(800, 0.007);
    this.wave(caster.x + 40, ground, 0.04);
    this.ring(caster.x + 40, ground, 'earth', 6 * s, 700);
    const [from, to] = [caster.x + 70 * s, Math.max(...targets().map((e) => e.x)) + 20];
    for (let i = 0; i < 10; i++) {
      const x = from + ((to - from) * i) / 9;
      this.spike(x, ground + 26 + (i % 2) * 16, s * (0.75 + i * 0.08), 850, rnd(-8, 14));
      this.spike(x + 14, ground - 22 - (i % 2) * 10, s * (0.6 + i * 0.06), 800, rnd(-14, 8));
      this.chips(x, ground, s, 8);
      this.smoke(x, ground + 10, 0xb9a78c, s, 4);
      this.fountain(x, ground - 10, 'water', s, 10);
      targets().filter((e) => Math.abs(e.x - x) < (to - from) / 16).forEach((e) => hit(e, 'earth', 'water'));
      await this.wait(56);
    }
  }

  async water({ caster, targets, s, hit }) {
    this.darken(1300, 0.35);
    await this.charge(caster, ['water', 'air'], 420, s);
    const g = this.scene.add.graphics().setDepth(980);
    const reach = Math.max(...targets().map((e) => e.x)) + 60 - caster.x;
    const state = { head: 0, tail: 0 };
    const at = (t, strand) => ({
      x: caster.x + t * reach,
      y: caster.y + 6 * t + Math.sin(t * 13 - this.scene.time.now / 75 + strand * 2.1) * 54 * s * Math.min(1, t * 5),
    });
    // Drawn like ink: dark edge, body, highlight. The third strand is air.
    const draw = () => {
      g.clear();
      for (let strand = 0; strand < 3; strand++) {
        const colors = GLOW[strand === 2 ? 'air' : 'water'];
        for (const [color, width] of [[0x12306a, 46], [colors[2], 36], [colors[1], 18], [colors[0], 6]]) {
          for (let i = 0; i < 46; i++) {
            const [a, b] = [i, i + 1].map((k) => at(state.tail + ((state.head - state.tail) * k) / 46, strand));
            ribbon(g, a.x, a.y, b.x, b.y, width * s * (strand ? 0.6 : 1.2) * Math.min(1, (i + 2) / 9), color);
          }
        }
      }
    };
    const struck = new Set();
    const advance = () => {
      draw();
      const tip = at(state.head, 0);
      this.fountain(tip.x, tip.y, 'water', s, 3);
      for (const enemy of targets()) {
        if (struck.has(enemy) || enemy.x > tip.x) continue;
        struck.add(enemy);
        this.strike('spear', enemy.x, enemy.y - 24, enemy.y, s * 0.9);
        hit(enemy, 'water', 'air');
      }
    };
    this.scene.tweens.chain({
      targets: state,
      tweens: [{ head: 1, duration: 480, ease: 'Quad.in', onUpdate: advance }, { head: 1, duration: 340, onUpdate: draw }, { tail: 1, duration: 340, ease: 'Quad.in', onUpdate: draw }],
      onComplete: () => g.destroy(),
    });
  }

  /** The four elements circle a dark core, so the charge never becomes a white ball. */
  async all({ caster, targets, s, hit }) {
    this.darken(2700, 0.68);
    const { scene } = this;
    const centre = { x: caster.x + 36 * s, y: caster.y - 10 * s };
    const core = scene.add.image(centre.x, centre.y, 'dot').setTint(0x0a0614).setScale(0).setDepth(998);
    const rim = scene.add.image(centre.x, centre.y, 'ring').setTint(0xfff0c8).setScale(0).setDepth(999);
    scene.tweens.add({ targets: core, scale: 4.6 * s, duration: 1400, ease: 'Quad.in' });
    scene.tweens.add({ targets: rim, scale: 1.3 * s, duration: 1400, ease: 'Quad.in' });
    const state = { angle: 0, radius: 380 * s };
    const orbs = FOUR.map((name) => scene.add.image(0, 0, 'dot').setTint(GLOW[name][1]).setScale(1.5 * s).setDepth(1002));
    let ticks = 0;
    const place = () => {
      ticks++;
      orbs.forEach((orb, i) => {
        const angle = state.angle + (i * Math.PI) / 2;
        orb.setPosition(centre.x + Math.cos(angle) * state.radius, centre.y + Math.sin(angle) * state.radius * 0.62);
        if (ticks % 2 === 0) this.burst(`comet-${FOUR[i]}-${s}`, orb.x, orb.y, 'dot', 2, { lifespan: 420, speed: { min: 0, max: 60 * s }, scale: { start: 1.1 * s, end: 0 }, tint: GLOW[FOUR[i]].slice(1, 3) });
      });
    };
    scene.tweens.add({ targets: state, angle: Math.PI * 6.5, radius: 74 * s, duration: 1450, ease: 'Quad.in', onUpdate: place });
    await this.wait(1450);
    orbs.forEach((orb) => orb.destroy());
    this.fade(core, { scale: 0 }, 900);
    this.fade(rim, { scale: 5 * s }, 420);
    this.wave(centre.x, centre.y, 0.05);
    this.shake(950, 0.01);
    const beam = scene.add.graphics().setDepth(997);
    const life = { width: 0 };
    const draw = () => {
      beam.clear();
      const time = scene.time.now / 60;
      const length = W + 60 - centre.x;
      beam.fillStyle(0x0a0614, 0.75).fillRect(centre.x, centre.y - life.width * 0.34, length, life.width * 0.68);
      const strands = FOUR.map((name, n) => ({ name, n, phase: (n * Math.PI) / 2 }));
      for (let i = 0; i < 110; i++) {
        const y = (k, phase) => centre.y + Math.sin(k * 0.21 - time + phase) * life.width * 0.5 * Math.min(1, k / 10);
        for (const { name, phase } of strands) {
          const [x1, x2] = [i, i + 1].map((k) => centre.x + (k * length) / 110);
          ribbon(beam, x1, y(i, phase), x2, y(i + 1, phase), life.width * 0.34, GLOW[name][2]);
          ribbon(beam, x1, y(i, phase), x2, y(i + 1, phase), life.width * 0.15, GLOW[name][1]);
        }
      }
      beam.fillStyle(0xfff6de, 0.9).fillRect(centre.x, centre.y - life.width * 0.035, length, life.width * 0.07);
    };
    const full = 190 * s;
    scene.tweens.chain({
      targets: life,
      tweens: [{ width: full, duration: 130, ease: 'Back.out', onUpdate: draw }, { width: full * 0.85, duration: 850, onUpdate: draw }, { width: 0, duration: 260, ease: 'Quad.in', onUpdate: draw }],
      onComplete: () => beam.destroy(),
    });
    for (let i = 0; i < 9; i++) {
      const enemies = targets();
      if (enemies.length) {
        const enemy = enemies[i % enemies.length];
        const name = FOUR[i % 4];
        this.pop(enemy.x, enemy.y - 24, name, FOUR[(i + 1) % 4], s * 1.2);
        this.ring(enemy.x, enemy.y - 24, name, 4 * s, 560, 0.7);
        this.sparks(enemy.x, enemy.y - 24, name, s * 1.3, 24);
        if (i % 3 === 0) this.wave(enemy.x, enemy.y, 0.026);
        hit(enemy, name, 'fire');
      }
      await this.wait(100);
    }
  }
}
export const reducedMotion = () => document.defaultView.matchMedia('(prefers-reduced-motion: reduce)').matches;
