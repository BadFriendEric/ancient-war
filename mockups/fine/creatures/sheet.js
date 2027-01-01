/* global document, location, URLSearchParams */
// A contact sheet of every movement, to check the drawings: creatures-sheet.html?who=hawk
import { Brush } from '../../../src/render/drawings/fine/brush.ts';
import { ALL_OTHERS } from './cast.js';
import { RIDERS } from './riders.js';

const ALL = [...RIDERS, ...ALL_OTHERS];

const query = new URLSearchParams(location.search);
const who = ALL.find(({ id }) => id === query.get('who')) ?? ALL[0];
const big = query.get('big')?.split(' ').map((one) => one.split(','));
const c = document.getElementById('sheet');
const [w, h, n] = [210, 196, 6];
c.width = w * n; c.height = h * 6;
const g = c.getContext('2d');
g.fillStyle = '#84b357'; g.fillRect(0, 0, c.width, c.height);
if (big) big.forEach(([move, t], i) => {
  g.save(); g.translate((i % 3) * 420 + 200, Math.floor(i / 3) * 400 + 385); g.scale(1.05, 1.05);
  who.draw(new Brush(g), move, Number(t), t * who.seconds[move], i % 2);
  g.restore();
});
else Object.keys(who.seconds).forEach((move, row) => {
  for (let i = 0; i < n; i++) {
    const t = move === 'walk' || move === 'idle' ? i / n : move === 'attack' ? [0.1, 0.32, 0.42, 0.48, 0.62, 0.85][i] : (i + 0.15) / (n - 0.7);
    g.save(); g.beginPath(); g.rect(i * w, row * h, w, h); g.clip();
    g.translate(i * w + w * 0.46, row * h + h - 12); g.scale(0.5, 0.5);
    who.draw(new Brush(g), move, Math.min(0.999, t), t * who.seconds[move], row % 2);
    g.restore();
  }
});
