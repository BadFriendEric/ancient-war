/* global addEventListener, devicePixelRatio, document, location, performance, requestAnimationFrame, URLSearchParams */
import { drawFigure } from '../../src/render/drawings/drawFigure.ts';
import { poseOf } from '../../src/render/drawings/poses.ts';
import { at, label, shadow, SIZE } from '../evolving/common.js';
import { drawDancer } from './dancer.js';
import { drawLevelLodge } from './lodges.js';

const W = 1280;
const H = 860;
const WAYS = {
  beast: { name: 'A. The beast takes over', text: 'The hide it wears comes alive. Level 1 is a pup. Level 2 grows horns, a mane and two burning tails. Level 3 is a hunched monster with three tails and open jaws. The lodge turns into the same beast, and at level 3 its jaws are the door.' },
  gear: { name: 'B. Battle gear', text: 'The same dancer, better armed. Level 2 has bone axes, a spiked shoulder and two pennants. Level 3 has double axes, a rack of burning ribs, gold and a breastplate of bone. The lodge grows from a tent into a war hall.' },
  flame: { name: 'C. The fire takes over', text: 'The dancer becomes its element. At level 2 its scarves and skirt burn. At level 3 it is a burnt black shell that floats in front of a turning wheel of fire and stones. The lodge burns down to its ribs, and the same wheel turns above it.' },
};
const LEVELS = [1, 2, 3];
const query = new URLSearchParams(location.search);
const SECONDS = { idle: 2, walk: 0.9, attack: 1.2 };
let movement = query.get('move') ?? 'all';

/** Everyone shows all three movements in turn, unless one is picked. */
function dancer(g, way, level, time) {
  let [action, t] = [movement, time];
  if (action === 'all') {
    t = time % 7.6;
    action = t < 2 ? 'idle' : t < 4.7 ? 'walk' : t < 7.1 ? 'attack' : 'idle';
    if (action === 'walk') t -= 2;
    if (action === 'attack') t -= 4.7;
  }
  drawDancer(g, way, level, action, (t / SECONDS[action]) % 1, time);
}
const black = (g, paint) => { g.save(); g.filter = 'brightness(0)'; paint(); g.restore(); };
function panel(g, x, y, w, h, color) { g.fillStyle = color; g.beginPath(); g.roundRect(x, y, w, h, 14); g.fill(); }

function direction(way) {
  return (g, time) => {
    panel(g, 8, 8, W - 16, 486, '#7ba455');
    LEVELS.forEach((level, i) => {
      const x = [170, 575, 1030][i];
      label(g, `Level ${level}`, x, 42, { size: 24, color: '#16210f' });
      at(g, x + [92, 112, 136][i], 440, 0.56, () => drawLevelLodge(g, way, level, time));
      shadow(g, x - [94, 108, 122][i], 466, 56);
      at(g, x - [94, 108, 122][i], 464, 1, () => dancer(g, way, level, time));
    });
    panel(g, 8, 504, 770, 168, '#d8c39a');
    label(g, 'Game size', 26, 532, { size: 19, align: 'left', color: '#2a1c12' });
    panel(g, 788, 504, 484, 168, '#d8c39a');
    label(g, 'On a phone (half)', 806, 532, { size: 19, align: 'left', color: '#2a1c12' });
    LEVELS.forEach((level, i) => {
      at(g, [56, 262, 510][i], 658, SIZE.unit, () => dancer(g, way, level, time));
      at(g, [142, 370, 660][i], 658, SIZE.building, () => drawLevelLodge(g, way, level, time));
      at(g, [830, 960, 1110][i], 640, SIZE.unit / 2, () => dancer(g, way, level, time));
      at(g, [874, 1016, 1186][i], 640, SIZE.building / 2, () => drawLevelLodge(g, way, level, time));
    });
    panel(g, 8, 682, W - 16, 170, '#e9e2d2');
    label(g, 'As a black shape', 26, 710, { size: 19, align: 'left', color: '#2a1c12' });
    black(g, () => LEVELS.forEach((level, i) => {
      at(g, [110, 470, 900][i], 838, 0.5, () => dancer(g, way, level, time));
      at(g, [240, 620, 1080][i], 834, 0.4, () => drawLevelLodge(g, way, level, time));
    }));
  };
}

function compare(g, time) {
  Object.keys(WAYS).forEach((way, row) => {
    const y = 8 + row * 284;
    panel(g, 8, y, 826, 274, '#7ba455');
    panel(g, 844, y, 428, 274, '#e9e2d2');
    label(g, WAYS[way].name, 26, y + 32, { size: 22, align: 'left', color: '#16210f' });
    LEVELS.forEach((level, i) => {
      at(g, [80, 300, 560][i], y + 256, 0.68, () => dancer(g, way, level, time));
      at(g, [175, 415, 735][i], y + 254, 0.4, () => drawLevelLodge(g, way, level, time));
      black(g, () => {
        at(g, 905 + i * 138, y + 142, 0.42, () => dancer(g, way, level, time));
        at(g, 910 + i * 138, y + 262, 0.33, () => drawLevelLodge(g, way, level, time));
      });
    });
  });
}

/** Can you pick out the dancers and their levels among everyone else? */
const CROWD = [
  [1, 0], [3, 1], ['ranged', 0], [2, 1], ['armored', 0], [1, 1], [3, 0], ['antiArmor', 1], [2, 0], ['ranged', 1], [1, 0], [2, 1], [3, 1], ['armored', 1],
];
function crowd(g, time) {
  Object.keys(WAYS).forEach((way, row) => {
    const y = 8 + row * 284;
    panel(g, 8, y, W - 16, 274, '#8fb95c');
    g.fillStyle = '#d8c39a';
    g.fillRect(8, y + 118, W - 16, 140);
    label(g, WAYS[way].name, 26, y + 32, { size: 22, align: 'left', color: '#16210f' });
    LEVELS.forEach((level, i) => at(g, 640 + i * 150, y + 122, SIZE.building, () => drawLevelLodge(g, way, level, time)));
    CROWD.map(([who, player], i) => ({ who, player, x: 70 + i * 62 + (i % 3) * 8, y: y + 186 + ((i * 37) % 60), i }))
      .sort((a, b) => a.y - b.y)
      .forEach(({ who, player, x, y: feet, i }) => {
        g.lineWidth = 4;
        g.strokeStyle = player ? '#e0405a' : '#4fb4ea';
        g.setLineDash(player ? [7, 5] : []);
        g.beginPath(); g.ellipse(x, feet, 27, 9, 0, 0, 7); g.stroke();
        g.setLineDash([]);
        at(g, x, feet, SIZE.unit, () => {
          if (player) g.scale(-1, 1);
          const t = time + i * 0.37;
          if (typeof who === 'number') dancer(g, way, who, t);
          else drawFigure(g, who, poseOf(who, 'idle', (t / 2) % 1, t));
        });
      });
    // The same dancers at half size, as on a phone.
    LEVELS.forEach((level, i) => at(g, 1040 + i * 80, y + 225, SIZE.unit / 2, () => dancer(g, way, level, time)));
    label(g, 'Phone', 1120, y + 158, { size: 16, color: '#2a1c12' });
  });
}

const PAGES = [
  { id: 'compare', title: 'All three', text: 'Every direction with its three levels, and the same as black shapes.', draw: compare },
  ...Object.entries(WAYS).map(([id, { name, text }]) => ({ id, title: name, text, draw: direction(id) })),
  { id: 'crowd', title: 'In a crowd', text: 'At game size among the other units. Try to pick out the Ember Dancers and their levels.', draw: crowd },
];

const canvas = document.querySelector('canvas');
const sharp = Math.min(2, devicePixelRatio || 1);
canvas.width = W * sharp;
canvas.height = H * sharp;
const g = canvas.getContext('2d');
let page;
function press(nav, id) { for (const b of nav.children) b.setAttribute('aria-pressed', b.dataset.id === id); }
function add(nav, id, title, pick) {
  const button = document.createElement('button');
  button.textContent = title;
  button.dataset.id = id;
  button.onclick = pick;
  nav.append(button);
}
const [pages, moves] = document.querySelectorAll('nav');
function choose(id) {
  page = PAGES.find((p) => p.id === id) ?? PAGES[0];
  press(pages, page.id);
  document.querySelector('#note').textContent = page.text;
}
for (const { id, title } of PAGES) add(pages, id, title, () => { location.hash = id; });
for (const [id, title] of [['all', 'All movements'], ['idle', 'Standing'], ['walk', 'Marching'], ['attack', 'Attacking']]) add(moves, id, title, () => { movement = id; press(moves, id); });
press(moves, movement);
addEventListener('hashchange', () => choose(location.hash.slice(1)));
choose(location.hash.slice(1));

// `?t=1.5` stops at that moment, for screenshots.
const still = query.get('t');
const start = performance.now();
const loop = (now) => {
  g.setTransform(sharp, 0, 0, sharp, 0, 0);
  g.clearRect(0, 0, W, H);
  page.draw(g, still === null ? (now - start) / 1000 : Number(still));
  if (still === null) requestAnimationFrame(loop);
};
requestAnimationFrame(loop);
