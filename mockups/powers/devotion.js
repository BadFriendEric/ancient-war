// How a unit shows that its element has a Devotion. Its level is its whole body, and its infusion is
// the small symbol above it, so neither of them may be covered.
import { drawIcon } from '../../src/render/drawings/icons.ts';
import { drawUnit } from '../../src/render/drawings/levelUnits.ts';
import { LIGHT } from '../clash/champion.js';
import { at, bloom, disc, label, lit, PALETTES, Pen, poly, TAU, tube, WOOD } from '../evolving/common.js';
import { ELEMENTS, UNIT, UNITS } from './data.js';
import { UNIT_SIZE } from './field.js';
import { ringAt, shine } from './pictures.js';

export const LOOKS = {
  ground: { name: 'A: Sacred ground', note: 'Its element wakes up under its feet with every step, inside a golden ring. The unit itself stays as it is. More Devotions add more rings.' },
  crown: { name: 'B: Crown of light', note: 'It wears a small version of the crown that your champion gets when it awakens in the clash: smooth and blue, or jagged and red. This says "blessed by the champion" and shows whose it is. More Devotions add more points.' },
  banner: { name: 'C: War banner', note: 'It carries a banner with the sign of its element on its back. Easy to understand, but the tallest, and it gets crowded in a large army. More Devotions add more tails.' },
};
/** How high the head of each unit is, by level. */
const HEADS = { fire: [-196, -214, -236], air: [-206, -222, -268], water: [-208, -226, -268], earth: [-190, -200, -224] };
const HEAD_X = { fire: [12, 14, 16], air: [8, 8, 8], water: [16, 18, 22], earth: [10, 10, 8] };

function under(g, look, element, level, count, time, player, calm) {
  const [, warm, deep] = PALETTES[element].glow;
  if (look === 'ground') {
    for (let i = 0; i < count; i++) ringAt(g, 0, 2, 74 + i * 20, '#7a4c12', 9, 1, 0.3), ringAt(g, 0, 2, 74 + i * 20, '#ffe08a', 5, 1, 0.3);
    shine(g, 0, 0, 120, warm, 0.6);
    new Pen(g).fill(disc(0, 2, 66, 19), deep, lit);
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * TAU + 0.4;
      bloom(g, element, Math.cos(a) * 66, 4 + Math.sin(a) * 18, 0.72, calm ? 0.45 : (time * 0.7 + i * 0.21) % 1);
    }
  } else if (look === 'banner') {
    const y = HEADS[element][level - 1];
    const pen = new Pen(g);
    const wave = (k) => (calm ? 0 : Math.sin(time * 5 + k) * 7);
    pen.fill(tube([[-26, -70], [-40, y - 70]], [8, 7]), WOOD);
    const [ax, ay] = [-40, y - 66];
    for (let i = 0; i < count; i++) pen.fill(poly([[ax - 6, ay + 14 + i * 24], [ax - 88 + wave(i), ay + 10 + i * 26], [ax - 66 + wave(i), ay + 26 + i * 25], [ax - 92 + wave(i + 1), ay + 42 + i * 26], [ax - 4, ay + 40 + i * 24]]), i % 2 ? warm : deep, { bright: true });
    pen.fill(disc(ax - 28 + wave(0) * 0.3, ay + 20, 25), '#fff3c4', lit);
    pen.fill(disc(ax - 28 + wave(0) * 0.3, ay + 20, 21), '#2a1630', lit);
    at(g, ax - 28 + wave(0) * 0.3, ay + 20, 1.2, () => drawIcon(g, element));
  } else {
    // Light rises behind it.
    const { warm: mine, deep: dark, hot } = LIGHT[player];
    const [x, y] = [HEAD_X[element][level - 1], HEADS[element][level - 1]];
    shine(g, x, y - 20, 92 + level * 12, mine, 0.7);
    const n = count;
    for (const side of [-1, 1]) {
      for (let i = 0; i <= n; i++) {
        const a = 0.35 + i * 0.42;
        const long = 78 + (level - 1) * 26 - i * 15 + (calm ? 0 : Math.sin(time * 4 + i) * 3);
        const base = [x + side * (8 + i * 9), y + 6 + i * 5];
        const tip = [base[0] + side * Math.sin(a) * long, base[1] - Math.cos(a) * long];
        const bent = [base[0] + side * Math.sin(a + 0.5) * long * 0.55, base[1] - Math.cos(a + 0.5) * long * 0.55];
        const pen = new Pen(g);
        for (const [w, c] of [[17, dark], [10, mine], [4, hot]]) {
          if (player === 0) pen.fill(tube([base, bent, tip], [w, w * 0.8, 1]), c, lit);
          else pen.fill(poly([[base[0] - w / 2, base[1]], [bent[0] - side * w * 0.2, bent[1] - w * 0.6], tip, [bent[0] + side * w * 0.5, bent[1] + w * 0.4], [base[0] + w / 2, base[1]]]), c, lit);
        }
      }
    }
  }
}

export function drawDevoted(g, look, element, level, count, time, { player = 0, calm = false, action = 'walk' } = {}) {
  // The crown is drawn on top, because the great shapes of level 3 would hide it.
  if (count > 0 && look !== 'crown') under(g, look, element, level, count, time, player, calm);
  drawUnit(g, UNIT[element], level, action, (time * 0.8) % 1, time);
  if (count > 0 && look === 'crown') under(g, look, element, level, count, time, player, calm);
}
function badge(g, x, y, element, infusion) {
  const plate = (px, py, r, e, s) => { new Pen(g).fill(disc(px, py, r), '#14161c', lit); g.strokeStyle = '#b8bfcc'; g.lineWidth = 2; g.stroke(disc(px, py, r)); at(g, px, py, s, () => drawIcon(g, e)); };
  plate(x, y, 14, element, 0.72);
  if (infusion) plate(x + 14, y + 9, 9, infusion, 0.46);
}
const grass = (g, x, y, w, h) => {
  g.fillStyle = '#86b055';
  g.fillRect(x, y, w, h);
  g.fillStyle = '#d3b483';
  g.fillRect(x, y + h - 74, w, 60);
};

/** Large on top: one unit at every level, without and with. Below, everyone at the size of the game. */
export function drawDevotions(g, look, element, count, time, calm) {
  g.fillStyle = '#241a30';
  g.fillRect(0, 0, 1280, 720);
  label(g, `${UNITS[element]}, large`, 30, 36, { size: 26, align: 'left' });
  [1, 2, 3].forEach((level, i) => {
    const x = 215 + i * 425;
    g.fillStyle = '#5f7f45';
    g.fillRect(x - 200, 54, 405, 346);
    label(g, `Level ${level}`, x - 188, 84, { size: 24, align: 'left' });
    g.save();
    g.beginPath();
    g.rect(x - 200, 54, 405, 346);
    g.clip();
    at(g, x - 95, 356, 0.68, () => drawDevoted(g, look, element, level, 0, time, { calm }));
    at(g, x + 100, 356, 0.68, () => drawDevoted(g, look, element, level, count, time, { calm }));
    g.restore();
  });
  label(g, 'As large as in the game: without, with, and the enemy\u2019s', 30, 440, { size: 26, align: 'left' });
  ELEMENTS.forEach((e, i) => {
    const x = 15 + i * 314;
    g.save();
    g.beginPath();
    g.rect(x, 456, 306, 258);
    g.clip();
    grass(g, x, 456, 306, 258);
    [1, 2, 3].forEach((level, k) => {
      const infusion = level > 1 ? ELEMENTS[(i + 1 + k) % 4] : null;
      const px = x + 40 + k * 62;
      const head = 660 - 94 - (level - 1) * 18;
      at(g, px, 664, UNIT_SIZE, () => drawDevoted(g, look, e, level, k === 0 ? 0 : count, time + k * 0.3, { calm }));
      badge(g, px, head, e, infusion);
    });
    at(g, x + 262, 664, UNIT_SIZE, () => { g.scale(-1, 1); drawDevoted(g, look, e, 2, count, time, { player: 1, calm }); });
    badge(g, x + 256, 694, e, ELEMENTS[(i + 2) % 4]);
    g.restore();
  });
}
