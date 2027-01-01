/* global document, location, matchMedia, URLSearchParams, requestAnimationFrame, devicePixelRatio, IntersectionObserver, addEventListener */
import { drawFineGatherer } from '../../src/render/drawings/fine/figures.ts';
import { drawFineStronghold } from '../../src/render/drawings/fine/places.ts';
import { secondsOf } from '../../src/render/drawings/fine/units.ts';
import { drawBasket, drawFeetRing, drawSeedOf, seedOf } from './baskets.js';
import { drawGifted, WEARERS } from './gifts.js';
import { at, disc, ELEMENTS, fill, motion, NAMES } from './kit.js';
import { drawGreatTree } from './greatTree.js';
import { drawScene } from './scene.js';
import { drawSymbol } from './symbols.js';
import { drawTree, STAGES, TREES } from './tree.js';
import { drawVillage } from './village.js';
import { drawCall, drawSlot, SLOT, text } from './words.js';

/** For screenshots: `?at=3` shows one moment, and `?calm`, `?phone`, `?tree=b`, `?stage=grown`, `?offering=1` the choices. */
const query = new URLSearchParams(location.search);
const still = query.get('at');
motion.calm = query.has('calm') || matchMedia('(prefers-reduced-motion: reduce)').matches;
const state = { element: query.get('element') ?? 'fire', offering: Number(query.get('offering') ?? 0.5), phone: query.has('phone'), tree: query.get('tree') ?? 'a', stage: query.get('stage') ?? 'fireEarth', details: query.get('details') ?? 'some' };
const $ = (id) => document.getElementById(id);
const views = [];

/** `slow` drawings are only painted 12 times a second. */
function canvas(parent, w, h, paint, { shown = w, slow = false } = {}) {
  const c = document.createElement('canvas');
  const dpr = Math.max(2, devicePixelRatio);
  c.width = w * dpr; c.height = h * dpr;
  c.style.width = `${shown}px`; c.style.aspectRatio = `${w} / ${h}`;
  parent.append(c);
  const view = { c, seen: true, slow, last: 0, draw(time) { const g = c.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, w, h); paint(g, time); } };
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
/** A soft light that comes and goes once in four seconds. Never a flash. */
const pulse = (t, k) => { const p = (t / 4 + k) % 1; return p < 0.3 ? Math.sin((p / 0.3) * Math.PI) : 0; };

// ---------- The village ----------
const shares = { 0: [0, 0, 0, 0], 0.5: [1, 0.35, 0.6, 0.15], 1: [1, 1, 1, 1] };
const POWERS = [{ id: 'twinBirth', element: 'fire', name: 'Twin Birth' }, { id: 'skysWrath', element: 'air', name: 'Sky’s Wrath', status: '42 s', ready: false }, { id: 'earlyWisdom', element: null, name: 'Early Wisdom' }];
const villageBar = $('village-buttons');
buttons(villageBar, [['No details', 'none'], ['Some', 'some'], ['Lively', 'lively'], ['Today’s village', 'today']], 'details');
buttons(villageBar, [['Young tree', 'young'], ['Half grown', 'fireEarth'], ['Fully grown', 'grown']], 'stage');
const phone = el('button', villageBar, 'Phone size');
const village = canvas($('village'), 1280, 720, (g, t) => {
  if (state.details === 'today') drawScene(g, { shares: shares[0.5], powers: POWERS, lit: [0, 0, 0], call: 0, tree: 'none', stage: 'young' }, t);
  else drawVillage(g, { details: state.details, stage: state.stage, shares: shares[0.5], powers: POWERS }, t);
});
const fit = () => { village.style.width = state.phone ? '693px' : '100%'; phone.setAttribute('aria-pressed', String(state.phone)); };
phone.onclick = () => { state.phone = !state.phone; fit(); resize(); };
fit();
const greatTree = el('figure', $('great-tree'));
canvas(greatTree, 1240, 900, (g, t) => {
  [0, 1].forEach((tribe) => [['young', 'young'], ['half grown', tribe ? 'waterAir' : 'fireEarth'], ['fully grown', 'grown']].forEach(([name, stage], i) => {
    const [x, y] = [206 + i * 404, 392 + tribe * 448];
    at(g, x, y, 0.44, () => { drawGreatTree(g, STAGES[stage], tribe, t + i * 0.5 + tribe); });
    text(g, `${tribe ? 'Enemy' : 'Yours'}: ${name}`, x, y + 32, { size: 24 });
  }));
}, { slow: true });

// ---------- The first three trees ----------
const trees = $('trees');
const SAYS = {
  a: 'A living trunk with an old face. Four leafy or burning crowns. The friendliest of the three, and the most like a tree.',
  b: 'The skull of a giant beast has grown into the ground, and its antlers grow into the four boughs. The closest to your units.',
  c: 'Four roots, one for each element, twist into one trunk. A root lights up with its first bud, so the trunk also tells you what you have.',
};
const COLUMNS = [['Young', STAGES.young], ['Half grown', null], ['Fully grown', STAGES.grown]];
for (const [kind, [title]] of Object.entries(TREES)) {
  el('h3', trees, title);
  el('p', trees, SAYS[kind]);
  const f = el('figure', trees);
  canvas(f, 1240, 900, (g, t) => {
    [0, 1].forEach((tribe) => COLUMNS.forEach(([name, grown], i) => {
      const [x, y] = [[160, 530, 950][i], 386 + tribe * 448];
      const shown = grown ?? STAGES[tribe ? 'waterAir' : 'fireEarth'];
      at(g, x, y, 0.83, () => { drawTree(g, kind, shown, tribe, t + i * 0.5 + tribe); });
      text(g, `${tribe ? 'Enemy' : 'Yours'}: ${name.toLowerCase()}`, x, y + 38, { size: 24 });
    }));
  }, { slow: true });
  canvas(f, 1240, 220, (g, t) => {
    [0, 1].forEach((tribe) => {
      const side = tribe ? 640 : 0;
      at(g, side + 88, 190, 0.4, () => { drawFineStronghold(g, tribe, t); });
      COLUMNS.forEach(([, grown], i) => { at(g, side + [222, 330, 482][i], 196, 0.4, () => { drawTree(g, kind, grown ?? STAGES[tribe ? 'waterAir' : 'fireEarth'], tribe, t + i * 0.5); }); });
    });
  }, { slow: true });
  el('figcaption', f, 'Large, and below that at the size in the game, beside each castle');
}

// ---------- Words with symbols ----------
const row = el('figure', $('words'));
canvas(row, 520, 150, (g, t) => { POWERS.forEach((power, i) => { at(g, 20 + (2 - i) * (SLOT.width + 14), 26, 1, () => { drawSlot(g, power, i === 1 ? 0 : pulse(t, i * 0.25)); }); }); });
el('figcaption', row, 'Your row of powers, at the size in the game');
const call = el('figure', $('words'));
canvas(call, 400, 150, (g, t) => { drawCall(g, POWERS[0], 200, 88, still === null ? (t / 4) % 1 / 0.55 : 0.4); });
el('figcaption', call, 'Where the power works, such as above the lodge');

// ---------- Gifts ----------
const GIFTS = { kindle: ['Kindle', 'Hits keep burning. The weapon burns and drops embers.'], wellspring: ['Wellspring', 'Heals all the time. Water circles the unit.'], stoneSkin: ['Stone Skin', 'Takes less damage. Plates of stone on shoulders, chest and back.'], twinBlades: ['Twin Blades', 'Each attack hits one more. Two blades of wind follow.'] };
for (const [gift, [name, says]] of Object.entries(GIFTS)) {
  const f = el('figure', $('gifts'));
  const show = (k, y, step, x0) => (g, t) => {
    [null, ...WEARERS[gift]].forEach((type, i) => {
      const unit = type ?? WEARERS[gift][0];
      const x = x0 + i * step;
      const seconds = secondsOf(unit, 'idle');
      fill(g, disc(x, y, 50 * k, 18 * k), '#14161c', 0.3);
      at(g, x, y, k, () => { drawGifted(g, unit, 2, 'idle', motion.calm ? 0.2 : (t / seconds) % 1, type && gift, t); });
    });
  };
  canvas(f, 600, 236, show(0.74, 212, 142, 86), { slow: true });
  canvas(f, 600, 138, show(0.455, 124, 92, 162), { slow: true });
  const note = el('figcaption', f);
  el('b', note, `${name}. `);
  note.append(says);
}

// ---------- Rings ----------
const rings = el('figure', $('rings'));
const RINGS = [['Learning', { fire: 0.3 }], ['Moved to Water', { fire: 0.3, water: 0.16 }], ['Fire seed', { fire: 0.6, water: 0.4 }], ['Water seed', { fire: 0.2, water: 0.55, earth: 0.25 }], ['Storm seed', { fire: 0.48, air: 0.52 }]];
const ringRow = (k, y, step, x0, words) => (g, t) => {
  RINGS.forEach(([name, parts], i) => {
    const x = x0 + i * step;
    const e = Object.keys(parts).at(-1);
    const seed = seedOf(parts);
    at(g, x, y, k, () => { drawFeetRing(g, parts, t, 'back'); });
    at(g, x, y, k * 0.42, () => { drawFineGatherer(g, e, 'idle', motion.calm ? 0 : (t / 2 + i * 0.2) % 1); });
    at(g, x, y, k, () => { drawFeetRing(g, parts, t, 'front'); });
    if (seed) at(g, x, y - 92 * k, k, () => { drawSeedOf(g, seed, t); });
    if (words) text(g, name, x, y + 46, { size: 21 });
  });
};
canvas(rings, 900, 290, ringRow(1.9, 222, 178, 94, true));
canvas(rings, 900, 110, ringRow(0.8, 92, 84, 282, false));

// ---------- Chosen and first round ----------
const baskets = $('baskets');
for (const [name, share] of [['Empty', 0], ['Half full', 0.5], ['Full', 1]]) {
  const f = el('figure', baskets);
  canvas(f, 300, 130, (g, t) => { ELEMENTS.forEach((e, i) => { at(g, 42 + i * 72, 104, 1, () => { drawBasket(g, e, share, t + i * 0.4); }); }); });
  canvas(f, 300, 52, (g, t) => { ELEMENTS.forEach((e, i) => { at(g, 92 + i * 37, 42, 0.6, () => { drawBasket(g, e, share, t + i * 0.4); }); }); });
  el('figcaption', f, name);
}
const SYMBOLS = {
  Devotions: [['twinBirth', 'Twin Birth'], ['unbowed', 'Unbowed'], ['trueNature', 'True Nature']],
  Commands: [['eruption', 'Eruption'], ['sacredSprings', 'Sacred Springs'], ['stampede', 'Stampede'], ['skysWrath', 'Sky’s Wrath']],
  'Wild cards': [['earlyWisdom', 'Early Wisdom'], ['sixthSoul', 'Sixth Soul'], ['reforge', 'Reforge']],
};
for (const [group, list] of Object.entries(SYMBOLS)) {
  const head = el('h3', $('symbols'), group);
  if (group === 'Devotions') buttons(head, ELEMENTS.map((e) => [NAMES[e], e]), 'element');
  const box = el('div', $('symbols'), '', 'figures');
  for (const [id, name] of list) {
    const f = el('figure', box);
    canvas(f, 150, 120, (g) => { at(g, 75, 60, 1.05, () => { drawSymbol(g, id, state.element); }); });
    el('figcaption', f, name);
  }
}

// ---------- In the game ----------
const bar = $('scene-buttons');
buttons(bar, [...Object.entries(TREES).map(([kind, [title]]) => [`Tree ${title}`, kind]), ['Great lodge, as now', 'none']], 'tree');
buttons(bar, [['Young', 'young'], ['Half grown', 'fireEarth'], ['Fully grown', 'grown']], 'stage');
buttons(bar, [['Baskets empty', 0], ['Half full', 0.5], ['All full', 1]], 'offering');
const size = el('button', bar, 'Phone size');
size.onclick = () => { state.phone = !state.phone; fit(); resize(); };
const scene = canvas($('scene'), 1280, 720, (g, t) => {
  drawScene(g, { shares: shares[state.offering], powers: POWERS, lit: [pulse(t, 0), 0, 0], call: still === null ? ((t / 4) % 1) / 0.55 : 0.4, tree: state.tree, stage: state.stage }, t);
});
const resize = () => { scene.style.width = state.phone ? '693px' : '100%'; size.setAttribute('aria-pressed', String(state.phone)); };
resize();

const calm = $('calm');
calm.setAttribute('aria-pressed', String(motion.calm));
calm.onclick = () => { motion.calm = !motion.calm; calm.setAttribute('aria-pressed', String(motion.calm)); };

if (still === null) {
  let last = 0;
  const frame = (ms) => {
    if (ms - last > 40) {
      last = ms;
      for (const v of views) if (v.seen && ms - v.last > (v.slow ? 80 : 0)) { v.last = ms; v.draw(ms / 1000); }
    }
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
} else {
  const draw = () => { for (const v of views) v.draw(Number(still)); };
  draw();
  addEventListener('click', draw);
}
