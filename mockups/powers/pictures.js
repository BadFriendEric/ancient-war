// What each power looks like on a card. Every picture is 390 wide and 150 high around 0,0, with the
// ground at y = 62, and is drawn from the figures and effects of the game.
import { drawLevelLodge } from '../../src/render/drawings/levelLodges.ts';
import { drawUnit } from '../../src/render/drawings/levelUnits.ts';
import { drawEvolvedGatherer, drawSeed, drawStormCloud } from '../../src/render/drawings/evolving.ts';
import { drawIcon } from '../../src/render/drawings/icons.ts';
import { drawFigure } from '../../src/render/drawings/drawFigure.ts';
import { poseOf } from '../../src/render/drawings/poses.ts';
import { at, bloom, bolt, clamp, disc, ease, lit, PALETTES, Pen, pic, poly, TAU, tube } from '../evolving/common.js';
import { ELEMENTS, LOSES_TO, UNIT } from './data.js';

export const GROUND = 62;
export const NIGHT = '#140d1e';
/** Lightning of Air. The Stormcaller's is made of Fire as well, and would look like a power of Fire here. */
export const AIR_BOLT = ['#ffffff', '#9ff3ff', '#1f7f9a'];
/** Behind everything: the darkest shade of an element, or violet for a wild card. */
export const BACK = {
  fire: ['#5a1518', '#24090f'], water: ['#173a7a', '#0b1733'], earth: ['#3c5428', '#141d10'], air: ['#2f6d70', '#0f2a2e'], wild: ['#5a2f86', '#1c0f30'],
};
export const WILD = ['#fbeaff', '#d79bff', '#8a3fe0'];
export const glowFor = (element) => (element === null ? WILD : PALETTES[element].glow);

export function shine(g, x, y, r, color, alpha) {
  const light = g.createRadialGradient(x, y, 0, x, y, r);
  light.addColorStop(0, color);
  light.addColorStop(1, `${color}00`);
  g.save();
  g.globalAlpha *= clamp(alpha);
  g.fillStyle = light;
  g.fillRect(x - r, y - r, r * 2, r * 2);
  g.restore();
}
/** Wedges of light that turn slowly. */
function rays(g, x, y, r, color, alpha, time, n = 12) {
  g.save();
  g.globalAlpha *= alpha;
  g.fillStyle = color;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU + time * 0.15;
    g.fill(poly([[x, y], [x + Math.cos(a) * r, y + Math.sin(a) * r], [x + Math.cos(a + 0.26) * r, y + Math.sin(a + 0.26) * r]]));
  }
  g.restore();
}
function unit(g, element, x, y, scale, time, { level = 2, action = 'walk', flip = false } = {}) {
  at(g, x, y, scale, () => {
    if (flip) g.scale(-1, 1);
    drawUnit(g, UNIT[element], level, action, (time * (action === 'walk' ? 0.9 : 0.6)) % 1, time);
  });
}
function road(g, color = '#8a6a4a') {
  g.fillStyle = color;
  g.fill(poly([[-220, 34], [220, 22], [220, 80], [-220, 84]]));
}
/** Flat, on the ground: where a spot lands. */
export function ringAt(g, x, y, r, color, width = 5, alpha = 1, flat = 0.42) {
  g.save();
  g.globalAlpha *= clamp(alpha);
  g.strokeStyle = color;
  g.lineWidth = width;
  g.stroke(disc(x, y, r, r * flat));
  g.restore();
}
const emblem = (g, element, x, y, scale) => at(g, x, y, scale, () => drawIcon(g, element));

const SPOTS = [-120, 0, 120];
export const PICTURE = {
  // ---------- Devotions: always your own units, larger than life ----------
  twinBirth(g, e, time) {
    const [hot, warm] = PALETTES[e].glow;
    rays(g, 0, 10, 260, warm, 0.18, time);
    at(g, 0, GROUND - 4, 0.5, () => drawLevelLodge(g, UNIT[e], 2, time));
    shine(g, 0, 36, 90, warm, 0.7);
    // Two out of one light.
    const k = ease((time % 3) / 0.9);
    pic(g, `${e}-star`, 0, 30, 1.6 * (1.3 - k * 0.5), 0.2, 0.9 - k * 0.6);
    for (const side of [-1, 1]) unit(g, e, side * (30 + 72 * k), GROUND + 10, 0.52, time + 0.1 * side, { flip: side < 0 });
    g.fillStyle = hot;
  },
  unbowed(g, e, time) {
    const foe = LOSES_TO[e];
    const [hot, warm, deep] = PALETTES[foe].glow;
    const pen = new Pen(g);
    // What beats it breaks against it.
    for (let i = 0; i < 9; i++) {
      const y = -58 + i * 14 + Math.sin(time * 5 + i) * 4;
      const n = (time * 1.6 + i * 0.37) % 1;
      const [a, b] = [210 - n * 30, 66 + Math.abs(i - 4) * 7];
      pen.fill(tube([[a, y], [(a + b) / 2, y * 0.9], [b, y * 0.85]], [4, 15, 5]), i % 2 ? deep : warm, lit);
      pen.fill(tube([[b, y * 0.85], [b + 16, y * 1.25 - 6], [b + 34, y * 1.7 - 12]], [8, 6, 1]), hot, lit);
    }
    for (let i = 0; i < 6; i++) pic(g, `${foe}-shard`, 74 + ((i * 29 + time * 60) % 90), -60 + i * 24, 1.3, i + time * 2, 0.9);
    shine(g, -20, 0, 130, PALETTES[e].glow[1], 0.65);
    g.lineCap = 'round';
    for (const [r, w, c] of [[88, 13, '#a06a1c'], [88, 7, '#f6cf5a'], [88, 2.5, '#fffbe6']]) {
      g.strokeStyle = c;
      g.lineWidth = w;
      g.beginPath();
      g.arc(-46, 10, r, -0.95, 0.9);
      g.stroke();
    }
    unit(g, e, -34, GROUND + 12, 0.56, time * 0.6, { action: 'idle' });
  },
  trueNature(g, e, time) {
    const [, warm] = PALETTES[e].glow;
    rays(g, 0, -6, 260, warm, 0.22, time, 9);
    shine(g, 0, 0, 170, warm, 0.6);
    // Its element, as large as the card, and it in the middle.
    at(g, 0, -14, 5.6, () => { g.globalAlpha *= 0.55; drawIcon(g, e); });
    for (let i = 0; i < 6; i++) bloom(g, e, -150 + i * 60, GROUND + 6, 0.62 + (i % 2) * 0.2, (time * 0.55 + i * 0.37) % 1);
    unit(g, e, 0, GROUND + 12, 0.56, time, { action: 'attack' });
  },
  // ---------- Commands: always the road, three spots, and something big landing on them ----------
  fire(g, e, time) {
    road(g, '#6a3a2a');
    SPOTS.forEach((x, i) => {
      const t = (time * 0.7 + 1 - i * 0.22) % 1;
      const y = 50 - i * 4;
      ringAt(g, x, y, 48, '#ffb02c', 6);
      shine(g, x, y - 20, 80, '#ff7a2c', 0.8 * (1 - t));
      for (const [dx, s, late] of [[-22, 0.8, 0.08], [22, 0.85, 0.12], [0, 1.35, 0]]) bloom(g, 'fire', x + dx, y, s, clamp(t * 1.15 - late, 0, 0.99));
      pic(g, `rock${i}`, x + 16, y + 6, 0.34 * Math.min(1, (1 - t) * 3), 0.2);
    });
  },
  water(g, e, time) {
    road(g, '#4a6a7a');
    SPOTS.forEach((x, i) => {
      const y = 50 - i * 4;
      new Pen(g).fill(disc(x, y, 50, 19), '#1f7ff0', lit);
      new Pen(g).fill(disc(x, y, 41, 14), '#62d4ff', lit);
      ringAt(g, x, y, 20 + ((time * 0.8 + i * 0.3) % 1) * 30, '#e8feff', 3, 1 - ((time * 0.8 + i * 0.3) % 1));
      bloom(g, 'water', x, y - 2, 1.1, 0.35 + 0.25 * Math.sin(time * 3 + i));
    });
    [['fire', -62], ['earth', 62]].forEach(([u, x], i) => {
      unit(g, u, x, GROUND + 6, 0.42, time + i * 0.4, { level: 1, action: 'idle' });
      for (const k of [0, 1, 2]) {
        const n = (time * 0.6 + k / 3 + i * 0.2) % 1;
        plus(g, x + (k - 1) * 20, 10 - n * 66, 8, '#c8ffe0', Math.sin(n * Math.PI));
      }
    });
  },
  earth(g, e, time) {
    road(g, '#7a5a38');
    SPOTS.forEach((x, i) => ringAt(g, x, 50 - i * 4, 48, '#b4e84e', 6));
    for (let i = 0; i < 3; i++) {
      const n = (time * 0.4 + i / 3) % 1;
      const x = -270 + n * 540;
      const y = 32 - Math.abs(Math.sin(time * 7 + i)) * 8;
      for (const k of [0, 1]) pic(g, 'dust', x - 60 - k * 28, 50 - k * 8, 1.1 - k * 0.3, 0, 0.65);
      pic(g, `earth-beast${Math.floor((time * 11 + i) % 6)}`, x, y, 1.25);
    }
  },
  air(g, e, time) {
    road(g, '#56707a');
    at(g, 0, -56, 0.9, () => drawStormCloud(g, 2.2, time));
    SPOTS.forEach((x, i) => {
      const y = 50 - i * 4;
      ringAt(g, x, y, 48, '#d6fff5', 6);
      const t = (time * 0.9 + 1 - i * 0.24) % 1;
      const on = t < 0.55;
      if (on) bolt(g, [x * 0.6, -52], [x, y], 17, i + Math.floor(t * 3), 1, AIR_BOLT);
      shine(g, x, y - 6, 60, '#9ff3ff', on ? 0.9 : 0.3);
      pic(g, 'air-star', x, y - 4, 0.75, t * 2, on ? 1 : 0.2);
    });
  },
  // ---------- Wild cards: one rule, visibly broken ----------
  earlyWisdom(g, e, time) {
    rays(g, 0, -10, 240, WILD[1], 0.22, time);
    at(g, 0, GROUND + 14, 0.62, () => {
      drawFigure(g, 'gatherer', poseOf('gatherer', 'idle', (time / 2) % 1, time), 'air');
      drawSeed(g, ['fire', 'water'], time);
    });
    // Two of everything it learns.
    ELEMENTS.forEach((name, i) => {
      for (const k of [0, 1]) {
        const a = time * 0.9 + (i / 4) * TAU + k * 0.38;
        emblem(g, name, Math.cos(a) * (96 + k * 46), -8 + Math.sin(a) * (34 + k * 8), 1.5 - k * 0.3);
      }
    });
  },
  generousLand(g, e, time) {
    shine(g, 0, 50, 190, WILD[1], 0.7);
    new Pen(g).fill(disc(0, 76, 200, 30), '#3f6b35', lit);
    ELEMENTS.forEach((name, i) => {
      const x = -126 + i * 84;
      const bob = Math.sin(time * 3 + i) * 5;
      pic(g, name === 'earth' ? 'earth-star' : `${name}-star`, x, 18 + bob, 0.8, time * 0.3, 0.55);
      emblem(g, name, x, 26 + bob, 2.3);
      // Half as much again on top.
      emblem(g, name, x + 16, -24 + bob * 1.4, 1.35);
    });
  },
  sixthSoul(g, e, time) {
    for (let i = 0; i < 5; i++) {
      at(g, -160 + i * 54, GROUND + 8, 0.42, () => drawFigure(g, 'gatherer', poseOf('gatherer', 'idle', ((time + i * 0.3) / 2) % 1, time + i), ELEMENTS[i % 4]));
    }
    const x = 124;
    shine(g, x, 6, 110, WILD[1], 1);
    rays(g, x, 0, 120, WILD[0], 0.35, time * 2, 9);
    at(g, x, GROUND + 14, 0.72, () => drawEvolvedGatherer(g, ['fire', 'air'], poseOf('gatherer', 'idle', (time / 2) % 1, time)));
  },
  sharedBlood(g, e, time) {
    shine(g, 0, 0, 170, WILD[1], 0.8);
    const pen = new Pen(g);
    ELEMENTS.forEach((name, i) => {
      const [ax, ay] = [[-190, -50], [190, -50], [-190, 56], [190, 56]][i];
      const wave = Math.sin(time * 4 + i) * 12;
      const path = [[ax, ay], [ax * 0.6, ay * 0.5 + wave], [ax * 0.12, ay * 0.1 + 6]];
      pen.fill(tube(path, [26, 16, 5]), PALETTES[name].glow[2], lit);
      pen.fill(tube(path, [13, 8, 2]), PALETTES[name].glow[0], lit);
      emblem(g, name, ax * 0.78, ay * 0.72, 1.9);
    });
    at(g, -8, GROUND + 16, 0.42, () => drawFigure(g, 'champion', poseOf('champion', 'idle', (time / 2) % 1, time)));
  },
  reforge(g, e, time) {
    const turn = (time * 0.5) % 1;
    shine(g, 0, 10, 130, WILD[1], 0.9);
    at(g, -112, GROUND + 6, 0.6, () => { g.globalAlpha *= 0.75; drawLevelLodge(g, 'melee', 2, time); });
    at(g, 112, GROUND + 6, 0.66, () => drawLevelLodge(g, 'antiArmor', 2, time));
    // Everything it was made of flies over and becomes something else.
    for (let i = 0; i < 12; i++) {
      const n = (turn + i / 12) % 1;
      const x = -90 + n * 180;
      pic(g, `${n < 0.5 ? 'fire' : 'water'}-shard`, x, 10 - Math.sin(n * Math.PI) * (42 + (i % 3) * 14), 1.5, n * 8);
    }
  },
  beyondLimit(g, e, time) {
    rays(g, 0, 0, 260, WILD[1], 0.32, time * 1.6, 14);
    shine(g, 0, 10, 170, WILD[1], 1);
    at(g, 20, GROUND + 14, 0.56, () => drawLevelLodge(g, 'ranged', 3, time));
    // Three steps, and one that should not exist.
    for (let i = 0; i < 4; i++) {
      const y = 48 - i * 27;
      const [x, w] = [-150, 23];
      const last = i === 3;
      const push = last ? Math.sin(time * 5) * 3 : 0;
      new Pen(g).fill(poly([[x - w, y + 9 - push], [x, y - 12 - push], [x + w, y + 9 - push], [x + w, y + 20 - push], [x, y - 1 - push], [x - w, y + 20 - push]]), last ? '#fff3b0' : WILD[1], lit);
    }
  },
};
export function plus(g, x, y, r, color, alpha = 1) {
  g.save();
  g.globalAlpha *= clamp(alpha);
  g.fillStyle = color;
  g.fillRect(x - r, y - r * 0.32, r * 2, r * 0.64);
  g.fillRect(x - r * 0.32, y - r, r * 0.64, r * 2);
  g.restore();
}

/** The whole picture with its background, cut off at `path`. `zoom` fits it to the frame. */
export function drawPicture(g, power, element, path, x, y, zoom, time) {
  const [light, dark] = BACK[element ?? 'wild'];
  g.save();
  g.clip(path);
  const back = g.createRadialGradient(x, y + 10, 10, x, y, 230 * zoom);
  back.addColorStop(0, light);
  back.addColorStop(1, dark);
  g.fillStyle = back;
  g.fillRect(x - 500, y - 400, 1000, 800);
  at(g, x, y, zoom, () => PICTURE[power](g, element, time));
  g.restore();
}
