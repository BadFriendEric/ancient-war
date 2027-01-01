/* global document, location, matchMedia, URLSearchParams, requestAnimationFrame, devicePixelRatio, IntersectionObserver, addEventListener */
import { drawFineGatherer } from '../../src/render/drawings/fine/figures.ts';
import { drawBasket, drawFeetRing, drawHeadRing, drawSeedOf } from './baskets.js';
import { at, ELEMENTS, motion, NAMES } from './kit.js';
import { drawScene } from './scene.js';
import { drawSymbol } from './symbols.js';

/** For screenshots: `?at=3` shows one moment, `?open` all answers, and `?calm`, `?phone`, `?ring=head` the choices. */
const query = new URLSearchParams(location.search);
const still = query.get('at');
motion.calm = query.has('calm') || matchMedia('(prefers-reduced-motion: reduce)').matches;
const state = { element: query.get('element') ?? 'fire', ring: query.get('ring') ?? 'feet', offering: Number(query.get('offering') ?? 0.5), phone: query.has('phone'), open: query.has('open') };
const $ = (id) => document.getElementById(id);
const views = [];

function canvas(parent, w, h, paint, shown = w) {
  const c = document.createElement('canvas');
  const dpr = Math.max(2, devicePixelRatio);
  c.width = w * dpr; c.height = h * dpr;
  c.style.width = `${shown}px`; c.style.aspectRatio = `${w} / ${h}`;
  parent.append(c);
  const view = { c, seen: true, draw(time) { const g = c.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, w, h); paint(g, time); } };
  new IntersectionObserver(([e]) => { view.seen = e?.isIntersecting ?? false; }).observe(c);
  views.push(view);
  return c;
}
const el = (tag, parent, words = '', name = '') => { const e = document.createElement(tag); e.textContent = words; if (name) e.className = name; parent.append(e); return e; };
function buttons(parent, list, key) {
  const row = el('span', parent, '', 'row');
  for (const [name, value] of list) {
    const b = el('button', row, name);
    b.show = () => { b.setAttribute('aria-pressed', String(state[key] === value)); };
    b.onclick = () => { state[key] = value; for (const one of document.querySelectorAll('button')) one.show?.(); };
    b.show();
  }
}

// ---------- 1. Baskets and ring ----------
const baskets = $('baskets');
for (const [name, share] of [['Empty', 0], ['Half full', 0.5], ['Full', 1]]) {
  const f = el('figure', baskets);
  canvas(f, 300, 130, (g, t) => { ELEMENTS.forEach((e, i) => { at(g, 42 + i * 72, 104, 1, () => { drawBasket(g, e, share, t + i * 0.4); }); }); });
  canvas(f, 300, 52, (g, t) => { ELEMENTS.forEach((e, i) => { at(g, 92 + i * 37, 42, 0.6, () => { drawBasket(g, e, share, t + i * 0.4); }); }); });
  el('figcaption', f, name);
}
const rings = $('rings');
for (const [kind, title] of [['feet', 'A: on the ground'], ['head', 'B: a coin over the head']]) {
  const f = el('figure', rings);
  const show = (s) => (g, t) => {
    [0.2, 0.5, 0.8, 1].forEach((share, i) => {
      const [x, y] = s === 1 ? [62 + i * 124, 226] : [150 + i * 66, 104];
      const k = s === 1 ? 1.75 : 0.86;
      if (kind === 'feet') at(g, x, y, k, () => { drawFeetRing(g, 'fire', share, t, 'back'); });
      at(g, x, y, k * 0.42, () => { drawFineGatherer(g, 'fire', 'idle', motion.calm ? 0 : (t / 2 + i * 0.2) % 1); });
      if (kind === 'feet') at(g, x, y, k, () => { drawFeetRing(g, 'fire', share, t, 'front'); });
      else at(g, x, y - 91 * k, k, () => { drawHeadRing(g, 'fire', share, t); });
      if (share >= 1 && kind === 'feet') at(g, x, y - 92 * k, k, () => { drawSeedOf(g, 'fire', t); });
    });
  };
  canvas(f, 500, 262, show(1)); canvas(f, 500, 124, show(0));
  el('figcaption', f, title);
}

// ---------- 2. Symbols ----------
/** What it does, in at most eight words. */
const POWERS = {
  Devotions: [['twinBirth', 'Twin Birth', 'Lodges sometimes send out two at once'], ['unbowed', 'Unbowed', 'No more double damage, and more health'], ['trueNature', 'True Nature', 'All of them get their element’s gift']],
  Commands: [['eruption', 'Eruption', 'Burst three spots with fire'], ['sacredSprings', 'Sacred Springs', 'Heal your units at three spots'], ['stampede', 'Stampede', 'Hit three spots and push back'], ['skysWrath', 'Sky’s Wrath', 'Lightning strikes at three spots']],
  'Wild cards': [['earlyWisdom', 'Early Wisdom', 'Gatherers learn twice as fast'], ['sixthSoul', 'Sixth Soul', 'Room for a sixth gatherer, and it’s free'], ['reforge', 'Reforge', 'Turn three lodges into other types']],
  Gifts: [['kindle', 'Kindle (Fire)', 'Hits keep burning'], ['wellspring', 'Wellspring (Water)', 'Heals all the time'], ['stoneSkin', 'Stone Skin (Earth)', 'Takes less damage'], ['twinBlades', 'Twin Blades (Air)', 'Each attack hits one more']],
};
const cards = [];
for (const [group, list] of Object.entries(POWERS)) {
  const box = $('symbols');
  const head = el('h3', box, group);
  if (group === 'Devotions') buttons(head, ELEMENTS.map((e) => [NAMES[e], e]), 'element');
  const grid = el('div', box, '', 'grid');
  for (const [id, name, effect] of list) {
    const card = el('button', grid, '', 'card');
    const small = group === 'Gifts' ? 27 : 72;
    canvas(card, 132, 132, (g, t) => { at(g, 66, 66, 1.28, () => { drawSymbol(g, id, state.element, 0, t); }); });
    const side = el('span', card, '', 'sizes');
    canvas(side, 76, 76, (g, t) => { at(g, 38, 38, small / 100, () => { drawSymbol(g, id, state.element, 0, t); }); });
    canvas(side, 76, 76, (g, t) => { at(g, 38, 38, small / 100, () => { drawSymbol(g, id, state.element, 0, t); }); }, 41);
    const answer = el('span', card, '', 'answer');
    const fillIn = () => { const open = state.open || card.open; answer.replaceChildren(); el('b', answer, open ? name : '?'); el('span', answer, open ? effect : 'Guess, then tap'); };
    card.onclick = () => { card.open = !card.open; fillIn(); };
    cards.push(fillIn);
    fillIn();
  }
}
$('answers').onclick = () => { state.open = !state.open; $('answers').setAttribute('aria-pressed', String(state.open)); for (const one of cards) one(); };

// ---------- In the game ----------
const bar = $('scene-buttons');
buttons(bar, [['Baskets empty', 0], ['Half full', 0.5], ['All full', 1]], 'offering');
buttons(bar, [['Ring A', 'feet'], ['Ring B', 'head']], 'ring');
const size = el('button', bar, 'Phone size');
size.onclick = () => { state.phone = !state.phone; resize(); };
const shares = { 0: [0, 0, 0, 0], 0.5: [1, 0.35, 0.6, 0.15], 1: [1, 1, 1, 1] };
/** A soft light that comes and goes once in four seconds. Never a flash. */
const pulse = (t, k) => { const p = (t / 4 + k) % 1; return p < 0.3 ? Math.sin((p / 0.3) * Math.PI) : 0; };
const scene = canvas($('scene'), 1280, 720, (g, t) => {
  drawScene(g, { shares: shares[state.offering], ring: state.ring, powers: [['twinBirth', 'fire'], ['skysWrath', 'air'], ['earlyWisdom', null]], lit: [pulse(t, 0), 0, pulse(t, 0.5)] }, t);
});
const resize = () => { scene.style.width = state.phone ? '693px' : '100%'; size.setAttribute('aria-pressed', String(state.phone)); };
resize();

const calm = $('calm');
calm.setAttribute('aria-pressed', String(motion.calm));
calm.onclick = () => { motion.calm = !motion.calm; calm.setAttribute('aria-pressed', String(motion.calm)); };

if (still === null) {
  let last = 0;
  const frame = (ms) => { if (ms - last > 40) { last = ms; for (const v of views) if (v.seen) v.draw(ms / 1000); } requestAnimationFrame(frame); };
  requestAnimationFrame(frame);
} else {
  const draw = () => { for (const v of views) v.draw(Number(still)); };
  draw();
  addEventListener('click', draw);
}
