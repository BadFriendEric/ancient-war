/* global document, location, URLSearchParams, performance, requestAnimationFrame */
// Options for the powers of docs/experiments/POWERS.md. The address can hold the choices: #page=commands&style=spirit&element=air&t=2.1
import { drawFirstClash } from '../clash/first.js';
import { APART, CHOOSE, demoSpots, drawCommand, shareAt, TARGETS } from './commands.js';
import { drawCard, drawPanel, offer, STYLES } from './cards.js';
import { DEVOTIONS, ELEMENTS, NAMES, WILDS } from './data.js';
import { drawDevotions, LOOKS } from './devotion.js';
import { drawBars } from './field.js';
import { drawSymbols, SYMBOLS } from './symbol.js';

const canvas = document.querySelector('canvas');
const g = canvas.getContext('2d');
const asked = new URLSearchParams(location.hash.slice(1));
const named = (map) => Object.entries(map).map(([id, { name }]) => [id, name]);
const PAGES = {
  cards: { name: 'Cards', styles: STYLES, rows: { layout: [['below', 'Below the champions'], ['above', 'Above the champions'], ['all', 'All 13 cards, large']], element: ELEMENTS.map((e) => [e, NAMES[e]]), form: named(DEVOTIONS), wild: named(WILDS) } },
  commands: { name: 'Commands', styles: TARGETS, rows: { element: ELEMENTS.map((e) => [e, NAMES[e]]), count: [['3', '3 spots'], ['5', '5 spots'], ['7', '7 spots']], tap: [['demo', 'Show me'], ['self', 'I tap the road']] } },
  devotions: { name: 'Units with a Devotion', styles: LOOKS, rows: { element: ELEMENTS.map((e) => [e, NAMES[e]]), devotions: [['1', '1 Devotion'], ['2', '2'], ['3', '3']] } },
  symbol: { name: 'Your element', styles: SYMBOLS, rows: {} },
};
const FIXED = { effects: [['full', 'Full'], ['calm', 'Calm']], size: [['full', 'Desktop size'], ['phone', 'Phone size']] };
const state = { page: 'cards', layout: 'below', element: 'fire', form: 'twinBirth', wild: 'sixthSoul', count: '3', tap: 'demo', devotions: '1', effects: 'full', size: 'full', ...Object.fromEntries(asked) };
const styles = {};
const styleOf = () => styles[state.page] ?? asked.get('style') ?? Object.keys(PAGES[state.page].styles)[0];
const known = () => (PAGES[state.page].styles[styleOf()] ? styleOf() : Object.keys(PAGES[state.page].styles)[0]);
let start = performance.now();
let spots = [];
let chosen = asked.has('chosen') ? Number(asked.get('chosen')) : null;

function row(options, current, pick) {
  const nav = document.createElement('nav');
  for (const [id, name] of options) {
    const button = document.createElement('button');
    button.textContent = name;
    button.setAttribute('aria-pressed', String(id === current));
    button.onclick = () => { pick(id); start = performance.now(); spots = []; build(); };
    nav.append(button);
  }
  return nav;
}
function build() {
  const page = PAGES[state.page];
  document.querySelector('#pages').replaceWith(Object.assign(row(Object.entries(PAGES).map(([id, { name }]) => [id, name]), state.page, (id) => { state.page = id; chosen = null; }), { id: 'pages' }));
  document.querySelector('#choices').replaceChildren(
    row(named(page.styles), known(), (id) => { styles[state.page] = id; }),
    ...Object.entries({ ...page.rows, ...FIXED }).map(([key, options]) => row(options, state[key], (id) => { state[key] = id; })),
  );
  document.querySelector('#note').textContent = page.styles[known()].note + (state.page === 'cards' && state.layout !== 'all' ? ' Tap a card to choose it.' : '') + (state.page === 'commands' && state.tap === 'self' ? ' Tap anywhere near the road. Whatever you do not use lands by itself after 10 seconds.' : '');
  canvas.className = state.size === 'phone' ? 'phone' : '';
}

function cards(time, calm) {
  const style = known();
  if (state.layout === 'all') {
    canvas.height = 1430;
    g.fillStyle = '#1b1424';
    g.fillRect(0, 0, 1280, 1430);
    const all = [
      ...Object.keys(DEVOTIONS).map((form) => offer(state.element, form, 'reforge')[0]),
      ...ELEMENTS.map((e) => offer(e, 'twinBirth', 'reforge')[1]),
      ...Object.keys(WILDS).map((wild) => offer('fire', 'twinBirth', wild)[2]),
    ];
    all.forEach((card, i) => {
      g.save();
      g.translate(35 + (i % 3) * 410, 30 + Math.floor(i / 3) * 282);
      drawCard(g, style, card, 0, 0, calm ? 0.6 : time);
      g.restore();
    });
    return;
  }
  const above = state.layout === 'above';
  g.save();
  if (above) g.translate(0, 306);
  drawFirstClash(g, { phase: 'choosing', progress: (time % 7) / 7, own: null, enemy: null, calm });
  g.restore();
  drawBars(g, calm);
  drawPanel(g, style, offer(state.element, state.form, state.wild), above ? 66 : 412, calm ? 0.6 : time, 1 - (time % 7) / 7, chosen);
}

canvas.onpointerdown = ({ offsetX, offsetY }) => {
  const k = 1280 / canvas.clientWidth;
  const [x, y] = [offsetX * k, offsetY * k];
  if (state.page === 'cards' && state.layout !== 'all') {
    const top = state.layout === 'above' ? 66 : 412;
    if (y > top + 50 && y < top + 308) chosen = Math.min(2, Math.max(0, Math.floor((x - 30) / 410)));
  } else if (state.page === 'commands' && state.tap === 'self') {
    const now = (performance.now() - start) / 1000;
    const share = shareAt(x, y);
    if (share !== null && now < CHOOSE && spots.length < Number(state.count)) spots.push({ share, t: Math.max(now, (spots.at(-1)?.t ?? -1) + APART) });
  }
};
function draw(now) {
  const time = asked.has('t') ? Number(asked.get('t')) : (now - start) / 1000;
  const calm = state.effects === 'calm';
  canvas.height = 720;
  if (state.page === 'cards') cards(time, calm);
  else if (state.page === 'commands') {
    const count = Number(state.count);
    const demo = state.tap === 'demo';
    const long = demo ? (state.element === 'water' ? 11 : 8) : CHOOSE + 5;
    if (!demo && time > long) { start = now; spots = []; }
    drawCommand(g, known(), state.element, demo ? demoSpots(count) : spots, count, demo ? time % long : time, calm);
  } else if (state.page === 'devotions') drawDevotions(g, known(), state.element, Number(state.devotions), calm ? time * 0.4 : time, calm);
  else drawSymbols(g, known(), time, calm);
  requestAnimationFrame(draw);
}
if (asked.has('bare')) document.body.className = 'bare';
build();
requestAnimationFrame(draw);
