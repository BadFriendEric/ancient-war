/* global document, location, URLSearchParams, requestAnimationFrame, performance, IntersectionObserver */
// The page for choosing the look of Beast Cloaks 3: one Tide Spear, drawn in four ways, beside the one of today.
import { drawFineUnit, secondsOf } from '../../src/render/drawings/fine/units.ts';
import { BUILDS } from '../../src/render/drawings/drawFigure.ts';
import { Figure, LENGTH, STRIDE } from './rig.js';
import { canvas, oval } from './paint.js';
import { paintFigure } from './stage.js';
import { paintScene } from './scenes.js';
import { painted } from './painted.js';
import { inked } from './inked.js';
import { saga } from './saga.js';
import { reef } from './reef.js';

const query = new URLSearchParams(location.search);
const [W, H, GROUND, X] = [600, 420, 382, 196];
const SHARP = Number(query.get('sharp') ?? 1.6);
const ROAD = 0.36;
const state = { move: query.get('move') ?? 'all', speed: 1, place: query.get('place') ?? 'own' };

/** Today's Tide Spear, with the movements and the pictures per second of the game. */
class Today {
  constructor() { this.time = 0; this.walked = 0; this.action = 'idle'; this.start = 0; }
  play(action) { if (action !== this.action) { this.action = action; this.start = this.time; } }
  go(dt) { this.time += dt; if (this.action === 'walk') this.walked += (dt / LENGTH.walk) * STRIDE * BUILDS.antiArmor.leg; }
  paint(g) {
    const seconds = { idle: secondsOf('antiArmor', 'idle'), walk: LENGTH.walk, attack: LENGTH.attack }[this.action];
    g.save(); drawFineUnit(g, 'antiArmor', 2, this.action, ((this.time - this.start) / seconds) % 1); g.restore();
  }
}

const CARDS = [
  { id: 'today', title: 'Today: Beast Cloaks 2', text: 'The Tide Spear at level 2, for comparison.' },
  { id: 'painted', style: painted, title: '1. Sunpainted', text: 'The same hooded hunter as a painting. Soft light from the setting sun, brush strokes, and scales, fur and rope that are painted one by one. No lines. Closest to what you have.' },
  { id: 'inked', style: inked, title: '2. Moonlit ink', text: 'Tall, lean and almost black. Torn brush strokes, edges that burn blue, a horn like a crescent moon, and one red scarf. The thrust is a single stroke of ink.' },
  { id: 'saga', style: saga, title: '3. Island saga', text: 'An adventure cartoon in bright sun. Clean lines, flat shadows, and a hero with a face who blinks, frowns and shouts. The beast is now a helmet.' },
  { id: 'reef', style: reef, title: '4. Reef spirit', text: 'The tide itself has put on a skull. A body of glowing water with bones inside, a cloak like a jellyfish, and a horn of living coral. Fish swim around it.' },
];
const grid = document.getElementById('grid');
const strip = document.getElementById('strip');
strip.width = 1160 * SHARP; strip.height = 190 * SHARP;
const cards = CARDS.map((card) => {
  const figure = document.createElement('figure');
  const view = canvas(W * SHARP, H * SHARP);
  const caption = document.createElement('figcaption');
  const [name, text] = [document.createElement('b'), document.createElement('span')];
  name.textContent = card.title; text.textContent = card.text;
  caption.append(name, text); figure.append(view, caption); grid.append(figure);
  return { ...card, view, seen: true, g: view.getContext('2d'), own: canvas(W * SHARP, H * SHARP).getContext('2d'), figure: card.style ? new Figure(card.style.build, card.style.chains) : new Today() };
});
const watch = new IntersectionObserver((list) => { for (const { target, isIntersecting } of list) cards.find(({ view }) => view === target).seen = isIntersecting; });
for (const { view } of cards) watch.observe(view);

/** Everything in turn. Each movement gets a whole number of repeats. */
const PLAN = [['idle', LENGTH.idle * 0.6], ['walk', LENGTH.walk * 3], ['attack', LENGTH.attack * 2]];
const WHOLE = PLAN.reduce((sum, [, t]) => sum + t, 0);
let clock = 0;
function moveNow() {
  if (state.move !== 'all') return state.move;
  let t = clock % WHOLE;
  for (const [action, long] of PLAN) { if (t < long) return action; t -= long; }
  return 'idle';
}

function paint(card) {
  const { own, g, figure, style, id } = card;
  own.setTransform(1, 0, 0, 1, 0, 0); own.clearRect(0, 0, W * SHARP, H * SHARP);
  own.setTransform(SHARP, 0, 0, SHARP, X * SHARP, GROUND * SHARP);
  own.lineJoin = own.lineCap = 'round';
  if (style) paintFigure(own, figure, style, SHARP);
  else figure.paint(own);
  g.setTransform(SHARP, 0, 0, SHARP, 0, 0);
  g.lineJoin = g.lineCap = 'round';
  paintScene(g, state.place === 'own' ? id : 'today', W, H, GROUND, figure.walked, SHARP);
  g.fillStyle = 'rgba(8,8,30,0.34)'; g.fill(oval(X + 6, GROUND + 3, 70, 10).path);
  g.drawImage(own.canvas, 0, 0, W, H);
}

const small = strip.getContext('2d');
function paintStrip() {
  small.setTransform(SHARP, 0, 0, SHARP, 0, 0);
  small.imageSmoothingQuality = 'high';
  small.fillStyle = '#84b357'; small.fillRect(0, 0, 1160, 190);
  small.fillStyle = '#c9a56b'; small.fillRect(0, 134, 1160, 40);
  cards.forEach(({ own }, i) => {
    const x = 96 + i * 232;
    small.fillStyle = 'rgba(40,30,30,0.3)'; small.fill(oval(x, 157, 27, 5).path);
    small.drawImage(own.canvas, x - X * ROAD, 156 - GROUND * ROAD, W * ROAD, H * ROAD);
  });
}

function advance(dt) {
  clock += dt;
  const move = moveNow();
  for (const card of cards) { card.figure.play(move); card.figure.go(dt); }
}

for (const [key, choices] of Object.entries({
  move: [['all', 'Everything in turn'], ['idle', 'Stand'], ['walk', 'Walk'], ['attack', 'Attack']],
  speed: [[1, 'Full speed'], [0.25, 'Slow motion'], [0, 'Pause']],
  place: [['own', 'In their own places'], ['today', 'On the same ground']],
})) {
  const box = document.getElementById(key);
  for (const [value, label] of choices) {
    const button = document.createElement('button');
    button.textContent = label;
    button.setAttribute('aria-pressed', String(state[key] === value));
    button.addEventListener('click', () => { state[key] = value; clock = 0; for (const other of box.children) other.setAttribute('aria-pressed', String(other === button)); });
    box.append(button);
  }
}

if (query.has('t')) {
  for (let t = 0; t < Number(query.get('t')); t += 1 / 60) advance(1 / 60);
  cards.forEach(paint); paintStrip();
  document.title = 'done';
} else {
  let last = performance.now();
  const frame = (now) => {
    advance((Math.max(0, Math.min(100, now - last)) / 1000) * state.speed);
    last = now;
    const stripSeen = strip.getBoundingClientRect().top < globalThis.innerHeight && strip.getBoundingClientRect().bottom > 0;
    for (const card of cards) if (card.seen || stripSeen) paint(card);
    if (stripSeen) paintStrip();
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}
