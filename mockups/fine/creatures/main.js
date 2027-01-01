/* global document, location, URLSearchParams, requestAnimationFrame, devicePixelRatio, IntersectionObserver, addEventListener, matchMedia, performance */
// The page of the new creatures. `?at=3` shows one moment, and `?calm` the calm version, for screenshots.
import { FlashLimiter } from '../../../src/render/effects/FlashLimiter.ts';
import { drawBattle, drawSecond, drawThird, VIEW } from './battle.js';
import { OTHERS } from './cast.js';
import { FORMS } from './forms.js';
import { put, ring, ringOf, riderOf, TODAY } from './figures.js';
import { calm } from './parts.js';
import { RIDERS } from './riders.js';
import { drawScene } from './scenes.js';
import { drawStage } from './stage.js';

const query = new URLSearchParams(location.search);
const fixed = query.get('at');
calm.on = query.has('calm') || matchMedia('(prefers-reduced-motion: reduce)').matches;
const state = { tribe: 0, shape: false, slow: false, paused: false, who: query.get('who') ?? RIDERS[0].id, phone: !query.has('full'), small: !query.has('full'), tiny: !query.has('full') };
/** One for the whole page. */
const limiter = new FlashLimiter();
const scenes = [];
const redraw = () => { for (const scene of scenes) scene.stale = true; };

function button(parent, name, on, press) {
  const b = document.createElement('button');
  b.type = 'button';
  b.textContent = name;
  b.show = () => { b.setAttribute('aria-pressed', String(on())); };
  b.onclick = () => { press(); for (const one of document.querySelectorAll('button')) one.show?.(); redraw(); };
  b.show();
  parent.append(b);
}

/** A canvas that only works while you can see it. `size` gives its width and height on the page. */
function scene(canvas, size, paint) {
  const one = { time: Number(fixed ?? 0), seen: false, stale: true, restart() { one.time = 0; }, memory: {} };
  one.fit = () => {
    const [w, h] = size();
    const dpr = Math.min(2, devicePixelRatio);
    canvas.style.width = `${w}px`;
    canvas.style.height = `${h}px`;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    one.w = w; one.h = h; one.dpr = dpr; one.stale = true;
  };
  one.draw = (now) => {
    const g = canvas.getContext('2d');
    g.setTransform(one.dpr, 0, 0, one.dpr, 0, 0);
    g.clearRect(0, 0, one.w, one.h);
    paint(g, one, now);
    one.stale = false;
  };
  new IntersectionObserver(([entry]) => { one.seen = entry?.isIntersecting ?? false; }).observe(canvas);
  scenes.push(one);
  return one;
}

// ---------- What applies to everything ----------

const nav = document.getElementById('nav');
button(nav, 'Yours', () => state.tribe === 0, () => { state.tribe = 0; });
button(nav, "The enemy's", () => state.tribe === 1, () => { state.tribe = 1; });
button(nav, 'Black shapes', () => state.shape, () => { state.shape = !state.shape; });
button(nav, 'Calm version', () => calm.on, () => { calm.on = !calm.on; });
button(nav, 'Slow motion', () => state.slow, () => { state.slow = !state.slow; });
button(nav, 'Pause', () => state.paused, () => { state.paused = !state.paused; });

// ---------- Each direction, large ----------

const LABELS = { walk: 'Walking', fly: 'Flying over', land: 'Landing', attack: 'Attacking', fall: 'Falling' };
for (const { id, moves = null } of [...FORMS.filter(({ id }) => !id.startsWith('small')), ...OTHERS, ...RIDERS]) {
  const box = document.getElementById(`stage-${id}`);
  const canvas = document.createElement('canvas');
  const row = document.createElement('div');
  row.className = 'row';
  box.append(canvas, row);
  const view = { only: query.get('only') };
  const size = () => { const w = box.clientWidth; return [w, w < 700 ? 340 : 490]; };
  const one = scene(canvas, size, (g, self, now) => { (moves ? drawScene : drawStage)(g, self.w, self.h, { id, tribe: state.tribe, time: self.time, only: view.only, shape: state.shape, limiter, now, memory: self.memory }); });
  button(row, 'The whole story', () => view.only === null, () => { view.only = null; one.restart(); });
  for (const [move, label] of Object.entries(moves ?? LABELS)) button(row, label, () => view.only === move, () => { view.only = move; one.restart(); });
}

// ---------- Next to today's units ----------

const ORDERS = {
  riders: ['ember-dancer', 'stone-bearer', 'tide-spear', 'wind-slinger', 'stormcaller', ...RIDERS.map(({ id }) => id), 'champion', 'beast'],
  others: ['ember-dancer', 'stone-bearer', 'tide-spear', 'wind-slinger', 'hound', 'healer', 'ram', 'hawk', 'champion', 'beast'],
  golems: ['champion', 'golem1', 'golem2', 'golem3', 'small0', 'small1', 'small2', 'beast'],
  birds: ['champion', 'bird1', 'bird2', 'bird3', 'hawk', 'wind-slinger', 'beast'],
  drafts: ['healer1', 'healer', 'ram1', 'ram'],
};
/** Hounds come as a pack of three. */
const PACK = [[-34, -9], [30, -3], [-6, 9]];
const ROOM = { golem1: 150, golem2: 160, golem3: 250, bird1: 160, bird2: 170, bird3: 330, hound: 158, healer: 112, ram: 206, healer1: 190, ram1: 290, beast: 282, champion: 128, hawk: 140, cloak: 130, carried: 118, 'stone-bearer': 112, stormcaller: 116 };
const widthOf = (order) => order.reduce((sum, id) => sum + (ROOM[id] ?? 100), 12);
const TALL = { golems: 272, birds: 336 };
const tallOf = (order) => TALL[order] ?? 262;
/** Where their feet are. */
const feetOf = (order) => tallOf(order) - 52;
function lineup(g, which, time, tribe, shape, names) {
  const order = ORDERS[which];
  const [TALL_, FEET] = [tallOf(which), feetOf(which)];
  const WIDE = widthOf(order);
  g.fillStyle = shape ? '#cfc8ba' : '#82b057';
  g.fillRect(0, 0, WIDE, TALL_);
  if (!shape) { g.fillStyle = '#e0bf88'; g.fillRect(0, FEET - 26, WIDE, 46); }
  let x = 6;
  order.forEach((id, i) => {
    const room = ROOM[id] ?? 100;
    const at = x + room / 2 + (id === 'beast' ? (tribe === 0 ? 26 : -26) : 0);
    x += room;
    for (const [n, [dx, dy]] of (id === 'hound' ? PACK : [[id === 'ram' ? (tribe === 0 ? -14 : 14) : 0, 0]]).entries()) {
      ring(g, at + dx, FEET + dy, ringOf(id), tribe);
      put(g, { id, move: 'idle', t: (time / 2 + i * 0.13 + n * 0.3) % 1, tribe, x: at + dx, y: FEET + dy, tint: shape ? ['#17131f', 1] : null });
    }
    if (!names) return;
    g.fillStyle = '#17131f';
    g.font = `${riderOf(id) ? 700 : 500} 15px system-ui, sans-serif`;
    g.textAlign = 'center';
    g.fillText(TODAY[id]?.name ?? riderOf(id).name.replace(/The /, ''), x - room / 2, FEET + 41);
  });
}
for (const canvas of document.querySelectorAll('canvas[data-lineup]')) {
  const { lineup: tribe, shape, scale = '1', order = 'riders' } = canvas.dataset;
  const k = Number(scale);
  scene(canvas, () => [widthOf(ORDERS[order]) * k, tallOf(order) * k], (g, self) => { g.scale(k, k); lineup(g, order, self.time, Number(tribe), shape !== undefined || state.shape, k === 1); });
}

// ---------- The battle ----------

const battle = document.getElementById('battle');
const choice = document.getElementById('battle-row');
const fight = scene(battle, () => { const w = state.phone ? 640 : Math.min(VIEW.w, battle.parentElement.clientWidth); return [w, (w * VIEW.h) / VIEW.w]; }, (g, self, now) => {
  const k = self.w / VIEW.w;
  g.scale(k, k);
  drawBattle(g, { id: state.who, time: self.time, limiter, now, memory: self.memory, shape: state.shape });
});
for (const { id, name } of RIDERS) button(choice, name, () => state.who === id, () => { state.who = id; fight.restart(); });
button(choice, 'As small as on a phone', () => state.phone, () => { state.phone = true; fight.fit(); });
button(choice, 'At full size', () => !state.phone, () => { state.phone = false; fight.fit(); });

const second = document.getElementById('second');
const all = scene(second, () => { const w = state.small ? 640 : Math.min(VIEW.w, second.parentElement.clientWidth); return [w, (w * VIEW.h) / VIEW.w]; }, (g, self, now) => { const k = self.w / VIEW.w; g.scale(k, k); drawSecond(g, { time: self.time, limiter, now, memory: self.memory, shape: state.shape }); });
const sizes = document.getElementById('second-row');
button(sizes, 'As small as on a phone', () => state.small, () => { state.small = true; all.fit(); });
button(sizes, 'At full size', () => !state.small, () => { state.small = false; all.fit(); });

const third = document.getElementById('third');
const forms = scene(third, () => { const w = state.tiny ? 640 : Math.min(VIEW.w, third.parentElement.clientWidth); return [w, (w * VIEW.h) / VIEW.w]; }, (g, self, now) => { const k = self.w / VIEW.w; g.scale(k, k); drawThird(g, { time: self.time, limiter, now, memory: self.memory, shape: state.shape }); });
const formSizes = document.getElementById('third-row');
button(formSizes, 'As small as on a phone', () => state.tiny, () => { state.tiny = true; forms.fit(); });
button(formSizes, 'At full size', () => !state.tiny, () => { state.tiny = false; forms.fit(); });

// ---------- Time ----------

const fit = () => { for (const one of scenes) one.fit(); };
addEventListener('resize', fit);
fit();
let last = performance.now();
const frame = (now) => {
  const passed = Math.min(0.1, (now - last) / 1000) * (state.paused || fixed !== null ? 0 : state.slow ? 0.3 : 1);
  last = now;
  for (const one of scenes) {
    if (!one.seen || (passed === 0 && !one.stale)) continue;
    one.time += passed;
    one.draw(now);
  }
  requestAnimationFrame(frame);
};
requestAnimationFrame(frame);
