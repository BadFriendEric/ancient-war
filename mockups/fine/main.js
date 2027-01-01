/* global document, location, URLSearchParams, requestAnimationFrame, devicePixelRatio, IntersectionObserver, addEventListener */
// Shows versions 1 and 2 of Beast Cloaks side by side, with the functions that the game uses.
import { FOLDERS } from '../../src/render/artSets.ts';
import { fineArt } from '../../src/render/drawings/fine/set.ts';
import { paintFineLand } from '../../src/render/drawings/fine/land.ts';
import { paintLand } from '../../src/render/drawings/land.ts';
import { drawNeighbour, drawNeighbourLink, drawReachEnd, drawReachMark, drawTabIcon } from '../../src/render/drawings/marks.ts';
import { watery } from '../../src/render/drawings/watery.ts';
import { landShape } from '../../src/render/Terrain.ts';
import { drawCurrent } from '../artset/current.js';

const SECONDS = { idle: 2, walk: 0.9, attack: 1.4, work: 1.6, roar: 0.9, hatch: 3, wake: 2, awake: 3, trade: 2.4, throw: 1.6, beat: 1.4, heal: 1.4, copy: 2 };
const REST = { wake: 0.8, hatch: 0.8, copy: 0.6, throw: 0.5, beat: 0.5, heal: 0.3, trade: 0.4 };
const GROUPS = [
  ['New buildings', (f) => /^(watchfire|healing|war-drums|wind-market|beast(-|$)|mirror|sleeping|sky)/.test(f)],
  ['Units', (f) => ['ember-dancer', 'wind-slinger', 'stone-bearer', 'tide-spear', 'stormcaller', 'champion', 'champion-enemy'].includes(f)],
  ['Gatherers', (f) => f.endsWith('-gatherer')],
  ['Lodges', (f) => /lodge$/.test(f)],
  ['Places', (f) => /(-site|castle|castle-enemy|plot|altar)$/.test(f)],
];
/** `?at=3` shows one moment, for screenshots. */
const at = new URLSearchParams(location.search).get('at');
const state = { size: 'large', shape: false, act: true };
const nav = document.getElementById('nav');
const cells = [];
const button = (name, on, press) => {
  const b = document.createElement('button');
  b.textContent = name;
  const show = () => b.setAttribute('aria-pressed', String(on()));
  b.onclick = () => { press(); for (const one of nav.children) one.show(); layout(); };
  b.show = show;
  show();
  nav.append(b);
};
const layout = () => { document.body.style.setProperty('--wide', state.size === 'large' ? '300px' : '200px'); for (const cell of cells) { cell.fit(); if (at !== null) cell.draw(Number(at)); } };
button('Large', () => state.size === 'large', () => { state.size = 'large'; });
button('Game size', () => state.size === 'game', () => { state.size = 'game'; });
button('Black shapes', () => state.shape, () => { state.shape = !state.shape; });
button('All movements', () => state.act, () => { state.act = !state.act; });

const title = (name) => name.replaceAll('-', ' ').replace(/^./, (c) => c.toUpperCase());

/** One picture. `views` are paints of a movement, next to each other. */
function add(grid, name, movements, art, views, note = '') {
  const figure = document.createElement('figure');
  const canvas = document.createElement('canvas');
  const caption = document.createElement('figcaption');
  caption.innerHTML = `${name} <small></small>`;
  const small = caption.querySelector('small');
  figure.append(canvas, caption);
  grid.append(figure);
  const { left, up, right, down } = art.extent;
  const [w, h] = [(left + right) * art.scale, (up + down) * art.scale];
  const cell = {
    seen: false,
    fit() {
      const wide = Math.max(160, figure.clientWidth);
      cell.scale = state.size === 'large' ? Math.min(wide / views.length / (w + 8), 300 / (h + 8)) : 1;
      cell.w = wide;
      cell.h = Math.ceil((h + 12) * cell.scale);
      const dpr = Math.min(2, devicePixelRatio);
      canvas.width = wide * dpr;
      canvas.height = cell.h * dpr;
      cell.dpr = dpr;
    },
    draw(time) {
      const list = state.act ? movements : movements.slice(0, 1);
      const total = list.reduce((sum, m) => sum + long(m), 0);
      let t = time % total;
      let now = list[0];
      for (const m of list) { if (t < long(m)) { now = m; break; } t -= long(m); }
      const one = SECONDS[now] ?? 2;
      const phase = t >= one && REST[now] ? 0.999 : (t / one) % 1;
      small.textContent = `${now}${note}`;
      const g = canvas.getContext('2d');
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.clearRect(0, 0, canvas.width, canvas.height);
      views.forEach((paint, i) => {
        g.save();
        const column = cell.w / views.length;
        g.scale(cell.dpr, cell.dpr);
        g.beginPath();
        g.rect(i * column, 0, column, cell.h);
        g.clip();
        g.translate(column * (i + 0.5) + ((left - right) * art.scale * cell.scale) / 2, (up * art.scale + 4) * cell.scale);
        g.scale(cell.scale, cell.scale);
        paint(g, now, phase);
        g.restore();
      });
      if (state.shape) { g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'source-atop'; g.fillStyle = '#0c0a14'; g.fillRect(0, 0, canvas.width, canvas.height); g.restore(); }
    },
  };
  const long = (m) => (SECONDS[m] ?? 2) * (REST[m] ? 1 : m === 'idle' ? 1 : 2) + (REST[m] ?? 0);
  new IntersectionObserver(([entry]) => { cell.seen = entry?.isIntersecting ?? false; }).observe(figure);
  cells.push(cell);
}

const paintOf = (art, movements = art.movements) => (g, name, phase) => {
  // The great lodge has its own pictures for each element, so this shows it with fire.
  const names = [name, name === 'awake' ? 'fire2-' : `fire-${name}`];
  const movement = movements.find((one) => names.includes(one.name)) ?? movements[0];
  g.save();
  g.scale(art.scale, art.scale);
  movement.paint(g, phase);
  g.restore();
};

const all = document.getElementById('all');
const section = (name) => {
  const head = document.createElement('h2');
  head.textContent = name;
  const grid = document.createElement('div');
  grid.className = 'grid';
  all.append(head, grid);
  return grid;
};
for (const [name, fits] of GROUPS) {
  const grid = section(name);
  const isNew = name === 'New buildings';
  for (const [folder, { levels, movements }] of Object.entries(FOLDERS)) {
    if (!fits(folder) || (isNew ? false : GROUPS[0][1](folder))) continue;
    for (const level of levels) {
      const art = fineArt(folder, level);
      const now = (g, movement, phase) => drawCurrent(g, folder, level, movement, phase);
      add(grid, title(folder) + (levels.length > 1 ? `, level ${level}` : ''), movements, art, isNew ? [paintOf(art)] : [now, paintOf(art)]);
    }
  }
}
const copies = section('Copies from a Mirror Pool');
for (const folder of ['ember-dancer', 'wind-slinger', 'stone-bearer', 'tide-spear']) {
  for (const level of [1, 3]) {
    const art = fineArt(folder, level);
    add(copies, `${title(folder)}, level ${level}`, ['idle', 'walk', 'attack'], art, [paintOf(art), paintOf(art, watery(art.movements, art.extent))]);
  }
}

const marks = section('Marks and symbols, the same in every style');
const around = (x, y) => ({ scale: 1, extent: { left: x, up: y, right: x, down: y } });
const SHADES = [null, 'fire', 'water', 'earth', 'air'];
for (const [name, x, y, paint] of [
  ['Where yours reach', 12, 12, (g, one) => drawReachMark(g, 0, one)],
  ['Where theirs reach', 12, 12, (g, one) => drawReachMark(g, 1, one)],
  ['The end of yours', 13, 56, (g, one) => drawReachEnd(g, 0, one)],
  ['The end of theirs', 13, 56, (g, one) => drawReachEnd(g, 1, one)],
  ['A neighbour', 74, 74, drawNeighbour],
  ['The way to a neighbour', 14, 16, drawNeighbourLink],
]) add(marks, name, ['idle'], around(x, y), SHADES.map((one) => (g) => paint(g, one)));
add(marks, 'The tabs', ['idle'], around(32, 32), ['units', 'defence', 'village'].map((tab) => (g) => drawTabIcon(g, tab)));

const lands = section('The land');
lands.style.gridTemplateColumns = '1fr';
for (const [name, paint] of [['Version 1', paintLand], ['Version 2', paintFineLand]]) {
  const figure = document.createElement('figure');
  const canvas = Object.assign(document.createElement('canvas'), { width: 1920, height: 1080 });
  const caption = document.createElement('figcaption');
  caption.textContent = name;
  const g = canvas.getContext('2d');
  g.scale(1.5, 1.5);
  paint(g, landShape());
  figure.append(canvas, caption);
  lands.append(figure);
}

addEventListener('resize', layout);
layout();
if (at === null) {
  let last = -1;
  const frame = (ms) => {
    // As many pictures as the game shows, which is enough.
    if (ms - last > 32) { last = ms; for (const cell of cells) if (cell.seen) cell.draw(ms / 1000); }
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}
