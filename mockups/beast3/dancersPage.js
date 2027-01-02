/* global document, location, URLSearchParams, requestAnimationFrame, performance, IntersectionObserver */
// The second page for Beast Cloaks 3: three Ember Dancers, each in both of the styles that are left.
import { drawFineUnit, secondsOf } from '../../src/render/drawings/fine/units.ts';
import { BUILDS } from '../../src/render/drawings/drawFigure.ts';
import { DANCE, Dancer } from './dancerRig.js';
import { DANCERS, moonKit } from './dancers.js';
import { canvas, oval } from './paint.js';
import { STRIDE } from './rig.js';
import { paintScene } from './scenes.js';
import { paintFigure } from './stage.js';

const query = new URLSearchParams(location.search);
const [W, H, GROUND, X] = [600, 400, 362, 236];
const SHARP = Number(query.get('sharp') ?? 1.6);
const ROAD = 0.36;
const state = { move: query.get('move') ?? 'all', speed: 1, place: query.get('place') ?? 'own', colour: Number(query.get('colour') ?? 0.7) };
moonKit.colour = state.colour;

/** Today's Ember Dancer, with the movements of the game. */
class Today {
  constructor() { this.time = 0; this.walked = 0; this.action = 'idle'; this.start = 0; }
  play(action) { if (action !== this.action) { this.action = action; this.start = this.time; } }
  go(dt) { this.time += dt; if (this.action === 'walk') this.walked += (dt / DANCE.walk) * STRIDE * BUILDS.melee.leg; }
  paint(g) { const seconds = { idle: secondsOf('melee', 'idle'), walk: DANCE.walk, attack: DANCE.attack }[this.action]; g.save(); drawFineUnit(g, 'melee', 1, this.action, ((this.time - this.start) / seconds) % 1); g.restore(); }
}

const SHAPES = [
  ['hound', 'A', 'Ash hound', 'Closest to today. A hide with knotted paws, a tail, a mane with burning ends, and two torches that come down one after the other.'],
  ['cat', 'B', 'Fire cat', 'Spotted pelt, feathers, plaits and a skirt of green leaves. Whirls a staff that burns at both ends, like the fire knife dancers of Samoa.'],
  ['bat', 'C', 'Flying fox', 'The giant bat of the islands. Stays low, then leaps with open wings and cuts with two sickles whose edges still glow.'],
];
const CARDS = [{ id: 'today', place: 'today', title: 'Today: Beast Cloaks 2', text: 'The Ember Dancer at level 1, for comparison.' }, ...SHAPES.flatMap(([shape, letter, name, text]) => [
  { id: `sun-${shape}`, place: 'painted', title: `Sunpainted ${letter}: ${name}`, text },
  { id: `moon-${shape}`, place: 'inked', title: `Moonlit ink ${letter}: ${name}`, text: 'The same model, a little taller and leaner. Blue light from the moon behind it, and orange light from its own fire.' },
])];

const grid = document.getElementById('grid');
const strips = ['#84b357', '#33406a'].map((color, i) => { const view = document.getElementById(`strip${i}`); view.width = 1160 * SHARP; view.height = 130 * SHARP; return { view, color, road: ['#c9a56b', '#56608c'][i], g: view.getContext('2d') }; });
const cards = CARDS.map((card) => {
  const figure = document.createElement('figure');
  const view = canvas(W * SHARP, H * SHARP);
  const caption = document.createElement('figcaption');
  const [name, text] = [document.createElement('b'), document.createElement('span')];
  name.textContent = card.title; text.textContent = card.text;
  caption.append(name, text); figure.append(view, caption); grid.append(figure);
  return { ...card, view, seen: true, g: view.getContext('2d'), own: canvas(W * SHARP, H * SHARP).getContext('2d'), figure: card.id === 'today' ? new Today() : new Dancer(DANCERS[card.id]) };
});
const watch = new IntersectionObserver((list) => { for (const { target, isIntersecting } of list) cards.find(({ view }) => view === target).seen = isIntersecting; });
for (const { view } of cards) watch.observe(view);

/** Everything in turn. Each movement gets a whole number of repeats. */
const PLAN = [['idle', DANCE.idle], ['walk', DANCE.walk * 4], ['attack', DANCE.attack * 3]];
const WHOLE = PLAN.reduce((sum, [, t]) => sum + t, 0);
let clock = 0;
function moveNow() {
  if (state.move !== 'all') return state.move;
  let t = clock % WHOLE;
  for (const [action, long] of PLAN) { if (t < long) return action; t -= long; }
  return 'idle';
}

function paint({ own, g, figure, id, place }) {
  own.setTransform(1, 0, 0, 1, 0, 0); own.clearRect(0, 0, W * SHARP, H * SHARP);
  own.setTransform(SHARP, 0, 0, SHARP, X * SHARP, GROUND * SHARP);
  own.lineJoin = own.lineCap = 'round';
  if (id === 'today') figure.paint(own); else paintFigure(own, figure, DANCERS[id], SHARP);
  g.setTransform(SHARP, 0, 0, SHARP, 0, 0);
  g.lineJoin = g.lineCap = 'round';
  paintScene(g, state.place === 'own' ? place : 'today', W, H, GROUND, figure.walked, SHARP);
  g.fillStyle = 'rgba(8,8,30,0.34)'; g.fill(oval(X + 6, GROUND + 3, 64, 9).path);
  g.drawImage(own.canvas, 0, 0, W, H);
}

function paintStrip({ g, color, road }) {
  g.setTransform(SHARP, 0, 0, SHARP, 0, 0);
  g.imageSmoothingQuality = 'high';
  g.fillStyle = color; g.fillRect(0, 0, 1160, 130);
  g.fillStyle = road; g.fillRect(0, 88, 1160, 30);
  // Today, then the three in the sun, then the three in the moonlight.
  ['today', 'sun-hound', 'sun-cat', 'sun-bat', 'moon-hound', 'moon-cat', 'moon-bat'].forEach((id, i) => {
    const { own } = cards.find((card) => card.id === id);
    const x = 82 + i * 166;
    g.fillStyle = 'rgba(30,20,30,0.3)'; g.fill(oval(x, 106, 25, 4.4).path);
    g.drawImage(own.canvas, x - X * ROAD, 105 - GROUND * ROAD, W * ROAD, H * ROAD);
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
  colour: [[0.35, 'Darker'], [0.7, 'Balanced'], [1, 'More colour']],
})) {
  const box = document.getElementById(key);
  for (const [value, label] of choices) {
    const button = document.createElement('button');
    button.textContent = label;
    button.setAttribute('aria-pressed', String(state[key] === value));
    button.addEventListener('click', () => {
      state[key] = value; moonKit.colour = state.colour;
      if (key === 'move') clock = 0;
      for (const other of box.querySelectorAll('button')) other.setAttribute('aria-pressed', String(other === button));
    });
    box.append(button);
  }
}

if (query.has('t')) {
  for (let t = 0; t < Number(query.get('t')); t += 1 / 60) advance(1 / 60);
  cards.forEach(paint); strips.forEach(paintStrip);
  document.title = 'done';
} else {
  let last = performance.now();
  const frame = (now) => {
    advance((Math.max(0, Math.min(100, now - last)) / 1000) * state.speed);
    last = now;
    const seen = strips.filter(({ view }) => { const { top, bottom } = view.getBoundingClientRect(); return top < globalThis.innerHeight && bottom > 0; });
    for (const card of cards) if (card.seen || seen.length > 0) paint(card);
    seen.forEach(paintStrip);
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}
