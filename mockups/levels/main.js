/* global addEventListener, devicePixelRatio, document, location, performance, requestAnimationFrame, URLSearchParams */
import { drawFigure } from '../../src/render/drawings/drawFigure.ts';
import { poseOf } from '../../src/render/drawings/poses.ts';
import { at, label, shadow, SIZE } from '../evolving/common.js';
import { drawLevelLodge } from './lodges.js';
import { drawUnit } from './units.js';
import { drawUpgrade, UPGRADE_SECONDS } from './upgrade.js';

const W = 1280;
const H = 860;
const UNITS = {
  melee: { name: 'Ember Dancer', walk: 0.8, attack: 1.1, text: 'The fire takes over. Moves in quick, leaning steps and strikes with both clubs. Level 2: burning mane, scarves and skirt. Level 3: a burnt shell floating in front of a wheel of fire.' },
  ranged: { name: 'Wind Slinger', walk: 0.75, attack: 1.4, text: 'The wind takes over. It skips more than it walks, and twirls in the air before it throws. Level 2: scarves of wind and a blade in each hand. Level 3: rides a whirlwind instead of legs, with wings of wind.' },
  antiArmor: { name: 'Tide Spear', walk: 1.1, attack: 2.2, text: 'The water takes over. It prowls low, coils up slowly, then strikes once with everything it has. Level 2: a cloak and fin of water. Level 3: rides a great wave, with a three-pointed spear.' },
  armored: { name: 'Stone Bearer', walk: 1.5, attack: 1.9, text: 'The mountain takes over. It rocks from side to side and slams down both fists. Level 2: slabs on its back and glowing cracks. Level 3: carries a mountain with a waterfall, and its fists float on streams of water.' },
};
const TYPES = Object.keys(UNITS);
const LEVELS = [1, 2, 3];
const query = new URLSearchParams(location.search);
let movement = query.get('move') ?? 'all';
let calm = query.has('calm');

/** Everyone shows all three movements in turn, unless one is picked. */
function unit(g, type, level, time) {
  const { walk, attack } = UNITS[type];
  const seconds = { idle: 2, walk, attack };
  let [action, t] = [movement, time];
  if (action === 'all') {
    const [a, b] = [2 + walk * 3, 2 + walk * 3 + attack * 2];
    t = time % b;
    action = t < 2 ? 'idle' : t < a ? 'walk' : 'attack';
    t -= action === 'walk' ? 2 : action === 'attack' ? a : 0;
  }
  // Everything around it repeats every two seconds.
  drawUnit(g, type, level, action, (t / seconds[action]) % 1, time);
}
const black = (g, paint) => { g.save(); g.filter = 'brightness(0)'; paint(); g.restore(); };
function panel(g, x, y, w, h, color) { g.fillStyle = color; g.beginPath(); g.roundRect(x, y, w, h, 14); g.fill(); }

const one = (type) => (g, time) => {
  panel(g, 8, 8, W - 16, 486, '#7ba455');
  LEVELS.forEach((level, i) => {
    const x = [180, 575, 1020][i];
    label(g, `Level ${level}`, x, 42, { size: 24, color: '#16210f' });
    at(g, x + [92, 112, 146][i], 440, 0.54, () => drawLevelLodge(g, type, level, time));
    shadow(g, x - [84, 98, 112][i], 466, 56);
    at(g, x - [84, 98, 112][i], 464, 1, () => unit(g, type, level, time));
  });
  panel(g, 8, 504, 770, 168, '#d8c39a');
  label(g, 'Game size', 26, 532, { size: 19, align: 'left', color: '#2a1c12' });
  panel(g, 788, 504, 484, 168, '#d8c39a');
  label(g, 'On a phone (half)', 806, 532, { size: 19, align: 'left', color: '#2a1c12' });
  LEVELS.forEach((level, i) => {
    at(g, [56, 262, 510][i], 658, SIZE.unit, () => unit(g, type, level, time));
    at(g, [148, 376, 670][i], 658, SIZE.building, () => drawLevelLodge(g, type, level, time));
    at(g, [830, 960, 1110][i], 640, SIZE.unit / 2, () => unit(g, type, level, time));
    at(g, [878, 1020, 1192][i], 640, SIZE.building / 2, () => drawLevelLodge(g, type, level, time));
  });
  panel(g, 8, 682, W - 16, 170, '#e9e2d2');
  label(g, 'As a black shape', 26, 710, { size: 19, align: 'left', color: '#2a1c12' });
  black(g, () => LEVELS.forEach((level, i) => {
    at(g, [110, 470, 900][i], 838, 0.5, () => unit(g, type, level, time));
    at(g, [240, 620, 1080][i], 834, 0.4, () => drawLevelLodge(g, type, level, time));
  }));
};

function everyone(g, time) {
  TYPES.forEach((type, row) => {
    const y = 6 + row * 213;
    panel(g, 8, y, 826, 207, '#7ba455');
    panel(g, 844, y, 428, 207, '#e9e2d2');
    label(g, UNITS[type].name, 26, y + 28, { size: 20, align: 'left', color: '#16210f' });
    LEVELS.forEach((level, i) => {
      at(g, [80, 300, 570][i], y + 196, 0.56, () => unit(g, type, level, time));
      at(g, [180, 420, 730][i], y + 194, 0.36, () => drawLevelLodge(g, type, level, time));
      black(g, () => {
        at(g, 890 + i * 138, y + 104, 0.34, () => unit(g, type, level, time));
        at(g, 900 + i * 138, y + 200, 0.24, () => drawLevelLodge(g, type, level, time));
      });
    });
  });
}

/** Both armies on the road, as large as in the game. `fold` packs them closer. */
function army(g, y, time, armies) {
  armies.flatMap(({ list, player, x }) => list.map(([type, level], i) => ({ type, level, player, x: x + (player ? 1 : -1) * i * 50, y: y + ((i * 37) % 50), i })))
    .sort((a, b) => a.y - b.y)
    .forEach(({ type, level, player, x, y: feet, i }) => {
      const wide = type === 'armored' ? 1.5 : 1;
      g.lineWidth = 3;
      g.strokeStyle = player ? '#e0405a' : '#4fb4ea';
      g.setLineDash(player ? [7, 5] : []);
      g.beginPath(); g.ellipse(x, feet, 24 * wide, 9 * wide, 0, 0, 7); g.stroke();
      g.setLineDash([]);
      at(g, x, feet, SIZE.unit, () => {
        if (player) g.scale(-1, 1);
        if (type === 'champion') drawFigure(g, type, poseOf(type, 'idle', ((time + i) / 2) % 1, time));
        else unit(g, type, level, time + i * 0.37);
      });
    });
}
const early = [['melee', 1], ['melee', 1], ['ranged', 1], ['armored', 1], ['antiArmor', 1], ['melee', 1], ['ranged', 1], ['melee', 1], ['antiArmor', 1]];
const middle = [['melee', 2], ['armored', 1], ['melee', 1], ['ranged', 2], ['antiArmor', 1], ['armored', 2], ['ranged', 1], ['champion', 1], ['antiArmor', 2]];
const late = [['armored', 3], ['melee', 3], ['antiArmor', 2], ['melee', 2], ['ranged', 3], ['champion', 1], ['antiArmor', 3], ['armored', 2], ['ranged', 2]];
function crowd(g, time) {
  [['Early', early], ['Middle', middle], ['Late', late]].forEach(([name, list], row) => {
    const y = 8 + row * 284;
    panel(g, 8, y, W - 16, 274, '#8fb95c');
    g.fillStyle = '#d8c39a';
    g.fillRect(8, y + 150, W - 16, 100);
    label(g, name, 26, y + 34, { size: 24, align: 'left', color: '#16210f' });
    TYPES.forEach((type, i) => at(g, 210 + i * 280, y + 142, SIZE.building, () => drawLevelLodge(g, type, row + 1, time)));
    army(g, y + 180, time, [{ list, player: 0, x: 600 }, { list: [...list].reverse(), player: 1, x: 690 }]);
  });
}

function upgrade(g, time) {
  panel(g, 8, 8, W - 16, 560, '#7ba455');
  const each = UPGRADE_SECONDS + 0.9;
  const from = 1 + (Math.floor(time / each) % 2);
  const t = time % each;
  label(g, `Level ${from} to ${from + 1}`, 640, 44, { size: 24, color: '#16210f' });
  const scene = (type) => (t < UPGRADE_SECONDS ? drawUpgrade(g, type, from, t, time, calm) : drawLevelLodge(g, type, from + 1, time));
  TYPES.forEach((type, i) => at(g, 172 + i * 312, 470, 0.66, () => scene(type)));
  panel(g, 8, 578, W - 16, 274, '#8fb95c');
  label(g, 'Game size', 26, 608, { size: 19, align: 'left', color: '#16210f' });
  TYPES.forEach((type, i) => at(g, 172 + i * 312, 800, SIZE.building, () => scene(type)));
}

const PAGES = [
  { id: 'all', title: 'All four', text: 'Every unit and its lodge at levels 1 to 3, and the same as black shapes. The higher the level, the more the element has taken over.', draw: everyone },
  ...TYPES.map((id) => ({ id, title: UNITS[id].name, text: UNITS[id].text, draw: one(id) })),
  { id: 'crowd', title: 'In battle', text: 'At game size: an early, a middle and a late battle. Try to name the units and their levels.', draw: crowd },
  { id: 'upgrade', title: 'Upgrading a lodge', text: 'Its elements rush in, the lodge draws a breath, and the next level bursts out. About two seconds.', draw: upgrade },
];

const canvas = document.querySelector('canvas');
const sharp = Math.min(2, devicePixelRatio || 1);
canvas.width = W * sharp;
canvas.height = H * sharp;
const g = canvas.getContext('2d');
let page;
function press(nav, id) { for (const b of nav.children) if (b.dataset.id !== 'calm') b.setAttribute('aria-pressed', b.dataset.id === id); }
function add(nav, id, title, pick) {
  const button = document.createElement('button');
  button.textContent = title;
  button.dataset.id = id;
  button.onclick = pick;
  nav.append(button);
  return button;
}
const [pages, moves] = document.querySelectorAll('nav');
function choose(id) {
  page = PAGES.find((p) => p.id === id) ?? PAGES[0];
  press(pages, page.id);
  document.querySelector('#note').textContent = page.text;
}
for (const { id, title } of PAGES) add(pages, id, title, () => { location.hash = id; });
for (const [id, title] of [['all', 'All movements'], ['idle', 'Standing'], ['walk', 'Marching'], ['attack', 'Attacking']]) add(moves, id, title, () => { movement = id; press(moves, id); });
const calmButton = add(moves, 'calm', 'Calm', () => { calm = !calm; calmButton.setAttribute('aria-pressed', calm); });
calmButton.setAttribute('aria-pressed', calm);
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
