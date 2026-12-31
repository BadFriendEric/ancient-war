/* global addEventListener, devicePixelRatio, document, location, performance, requestAnimationFrame, window */
import { at, drawFigure, KINDS, label, meadow, poseOf, shadow, SIZE } from './common.js';
import { EVOLVED, READY } from './gatherers.js';
import { comeOut, FORTIFIED, flare, GREAT, HINT } from './places.js';
import { attackScene, STORM } from './storm.js';

const W = 1280;
const ROW = 262;
/** Each page has a row per option: the name and an explanation, the large version, and game size. */
const rows = (options, paint) => (g, time) => options.forEach((option, i) => {
  const y = 34 + i * ROW;
  g.fillStyle = i % 2 ? '#3f5a3c' : '#48663f';
  g.beginPath(); g.roundRect(10, y, W - 20, ROW - 12, 16); g.fill();
  g.save(); g.beginPath(); g.roundRect(10, y, W - 20, ROW - 12, 16); g.clip();
  paint(g, option, y, time);
  g.restore();
  label(g, option.name, 28, y + 30, { size: 22, align: 'left' });
});
const small = (g, x, y, w) => { meadow(g, x, y + 44, w, ROW - 76); label(g, 'Game size', x + w / 2, y + 66, { size: 15, color: '#1d2b18' }); };

const enemies = ['melee', 'antiArmor', 'melee'];
const foe = (g, time) => (i) => { g.scale(-1, 1); drawFigure(g, enemies[i], poseOf(enemies[i], 'idle', (time / 2 + i * 0.3) % 1, time)); };

/** Everything chosen, in one picture of about a third of the game's screen, twice as large. */
function together(g, time) {
  g.save();
  g.beginPath(); g.roundRect(10, 10, W - 20, 800, 18); g.clip();
  g.fillStyle = '#6f9c4c'; g.fillRect(0, 0, W, 830);
  g.fillStyle = '#7aa855';
  for (let i = 0; i < 14; i++) { g.beginPath(); g.ellipse((i * 211) % W, 60 + ((i * 167) % 740), 120, 30, 0, 0, 7); g.fill(); }
  g.fillStyle = '#d8c39a'; g.fillRect(0, 262, W, 150);
  g.fillStyle = '#8bb861'; g.beginPath(); g.roundRect(30, 490, 1220, 305, 60); g.fill();
  const z = 1.75;
  // The enemy's stronghold flares and gets a pennant.
  const k = (time % 6) / 6;
  at(g, 1090, 330, SIZE.castle * z, () => flare(g, HINT[0], 'fire', k, time));
  at(g, 330, 232, SIZE.building * z, () => FORTIFIED[2].draw(g, 'ranged', 'earth', time));
  at(g, 660, 232, SIZE.building * z, () => FORTIFIED[2].draw(g, 'melee', 'mixed', time));
  const t = (time % 2.2) / 2.2;
  at(g, 150, 380, SIZE.unit * z, () => attackScene(g, STORM[1], t, time, [[430, 4], [580, -16], [730, 8]], foe(g, time), Math.floor(time / 2.2)));
  // The village.
  const c = (time % 8) / 8;
  at(g, 200, 745, SIZE.building * z, () => (c < 0.6 ? GREAT[1].draw(g, 'mixed', 0.3 + c, time, false) : comeOut(g, GREAT[1], 'mixed', (c - 0.6) / 0.4, time)));
  // Five gatherers at most, so each can be larger than today.
  [['mixed', 'evolved'], ['water', 'evolved'], ['earth', 'ready'], ['fire', 'evolved'], ['air', 'working']].forEach(([kind, state], i) => {
    const x = 520 + i * 155;
    const y = 740 - (i % 2) * 50;
    shadow(g, x, y + 2, 34);
    at(g, x, y, SIZE.gatherer * z * 1.35, () => {
      if (state === 'evolved') EVOLVED[2].draw(g, kind, time + i * 0.3, 'attack');
      else if (state === 'ready') READY[2].draw(g, kind, time);
      else drawFigure(g, 'gatherer', poseOf('gatherer', 'attack', (time + i * 0.37) % 1, time), kind);
    });
  });
  g.restore();
}

export const PAGES = [
  {
    id: 'chosen', title: 'Chosen', options: [READY[2], EVOLVED[2], GREAT[1], FORTIFIED[2], HINT[0], STORM[1]],
    note: 'Everything you chose, together. About 1.75 times as large as in the game. With five gatherers at most, they are also drawn a third larger than today.',
    draw: together,
  },
  {
    id: 'ready', title: 'Ready to evolve', options: READY,
    note: 'Left: trained in Fire. Middle: trained in Fire and Air. At game size, two of your five gatherers are ready.',
    draw: rows(READY, (g, option, y, time) => {
      [['fire', 250], ['mixed', 520]].forEach(([kind, x]) => { shadow(g, x, y + 226, 50); at(g, x, y + 224, 0.98, () => option.draw(g, kind, time)); });
      small(g, 720, y, 530);
      const crowd = [['fire', 0], ['fire', 1], ['water', 0], ['mixed', 1], ['earth', 0]];
      crowd.forEach(([kind, ready], i) => at(g, 790 + i * 98, y + 176, SIZE.gatherer, () => {
        if (ready) option.draw(g, kind, time + i * 0.4);
        else at(g, 0, 0, 1, () => drawFigure(g, 'gatherer', poseOf('gatherer', 'attack', (time + i * 0.37) % 1, time), kind));
      }));
    }),
  },
  {
    id: 'evolved', title: 'Evolved gatherers', options: EVOLVED,
    note: 'From left to right: Fire, Water, Earth, Air, and Fire with Air.',
    draw: rows(EVOLVED, (g, option, y, time) => {
      KINDS.forEach((kind, i) => { const x = 200 + i * 158; shadow(g, x, y + 224, 44); at(g, x, y + 222, 0.76, () => option.draw(g, kind, time)); });
      small(g, 960, y, 290);
      KINDS.forEach((kind, i) => at(g, 994 + i * 57, y + 150, SIZE.gatherer, () => option.draw(g, kind, time)));
      KINDS.forEach((kind, i) => at(g, 994 + i * 57, y + 228, SIZE.gatherer, () => { g.save(); g.filter = 'brightness(0)'; option.draw(g, kind, time); g.restore(); }));
    }),
  },
  {
    id: 'lodge', title: 'The great lodge', options: GREAT,
    note: 'Empty, with someone evolving inside, and the moment they come out. The new gatherer wears option A here.',
    draw: rows(GREAT, (g, option, y, time) => {
      const kind = KINDS[Math.floor(time / 3.4) % 5];
      const t = (time % 3.4) / 3.4;
      at(g, 200, y + 232, 0.6, () => option.draw(g, kind, 0, time, false));
      at(g, 450, y + 232, 0.6, () => option.draw(g, kind, 0.5, time, false));
      at(g, 745, y + 232, 0.6, () => comeOut(g, option, kind, t, time));
      small(g, 940, y, 310);
      at(g, 1010, y + 206, SIZE.building, () => option.draw(g, kind, 0, time, false));
      at(g, 1170, y + 206, SIZE.building, () => comeOut(g, option, kind, t, time));
    }),
  },
  {
    id: 'fortified', title: 'Fortified buildings', options: FORTIFIED,
    note: 'A Ranged lodge with an Earth gatherer, a Melee lodge with a Water gatherer, and both at game size next to an ordinary Ranged lodge.',
    draw: rows(FORTIFIED, (g, option, y, time) => {
      at(g, 290, y + 232, 0.52, () => option.draw(g, 'ranged', 'earth', time));
      at(g, 600, y + 232, 0.52, () => option.draw(g, 'melee', 'water', time));
      small(g, 800, y, 450);
      [['ranged', 'earth'], ['ranged', null], ['melee', 'water']].forEach(([b, kind], i) => at(g, 880 + i * 146, y + 206, SIZE.building, () => {
        if (kind) option.draw(g, b, kind, time); else plain(g, time);
      }));
    }),
  },
  {
    id: 'hint', title: "The enemy's hint", options: HINT,
    note: "The enemy's stronghold flares, then keeps the new mark next to those it already had. The second one shows it a moment later.",
    draw: rows(HINT, (g, option, y, time) => {
      const kind = ['fire', 'air', 'fire'][Math.floor(time / 4) % 3];
      const t = (time % 4) / 4;
      at(g, 330, y + 236, 0.5, () => flare(g, option, kind, t, time));
      at(g, 660, y + 236, 0.5, () => flare(g, option, kind, 0.99, time));
      small(g, 880, y, 370);
      at(g, 1065, y + 212, SIZE.castle, () => flare(g, option, kind, t, time));
    }),
  },
  {
    id: 'storm', title: 'The Stormcaller', options: STORM,
    note: 'Next to a Ranged unit for comparison, attacking three enemies, and at game size.',
    draw: rows(STORM, (g, option, y, time) => {
      const t = (time % 2.2) / 2.2;
      const seed = Math.floor(time / 2.2);
      shadow(g, 120, y + 234, 34); at(g, 120, y + 234, 0.72, () => drawFigure(g, 'ranged', poseOf('ranged', 'idle', (time / 2) % 1, time)));
      at(g, 330, y + 234, 0.72, () => attackScene(g, option, t, time, [[330, 4], [470, -12], [610, 4]], foe(g, time), seed));
      small(g, 860, y, 390);
      at(g, 920, y + 202, SIZE.unit, () => attackScene(g, option, t, time, [[330, 4], [450, -16], [560, 6]], foe(g, time), seed));
    }),
  },
];

let plain = () => undefined;
import('../../src/render/drawings/buildings.ts').then(({ drawLodge }) => { plain = (g, time) => drawLodge(g, 'ranged', time); });

const canvas = document.querySelector('canvas');
const scale = Math.min(2, devicePixelRatio || 1);
canvas.width = W * scale;
canvas.height = 830 * scale;
const g = canvas.getContext('2d');
const nav = document.querySelector('nav');
let page;
function choose(id) {
  page = PAGES.find((p) => p.id === id) ?? PAGES[0];
  for (const button of nav.children) button.setAttribute('aria-pressed', button.dataset.id === page.id);
  document.querySelector('#note').textContent = page.note;
  document.querySelector('#options').replaceChildren(...page.options.map(({ name, text }) => {
    const item = document.createElement('li');
    const strong = document.createElement('strong');
    strong.textContent = `${name}: `;
    item.append(strong, text);
    return item;
  }));
}
for (const { id, title } of PAGES) {
  const button = document.createElement('button');
  button.textContent = title;
  button.dataset.id = id;
  button.onclick = () => { location.hash = id; };
  nav.append(button);
}
addEventListener('hashchange', () => choose(location.hash.slice(1)));
choose(location.hash.slice(1));

export function frame(time) {
  g.setTransform(scale, 0, 0, scale, 0, 0);
  g.clearRect(0, 0, W, 830);
  page.draw(g, time);
}
window.frame = frame;
window.freeze = null;
const start = performance.now();
const loop = (now) => { frame(window.freeze ?? (now - start) / 1000 + 10); requestAnimationFrame(loop); };
requestAnimationFrame(loop);
