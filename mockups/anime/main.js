/* global document, location, URLSearchParams, performance, requestAnimationFrame, IntersectionObserver */
// Four anime styles for the same warriors. ?t=1.4 stops the time; ?view=faces&pair=water&calm&only=0 choose what is shown.
import { canvas, clamp, GROUND, H, HIT, light, LOOP, moment, part, poly, shadow, TARGET, W } from '../styles/stage.js';
import { drawStill, LIGHT, LOOKS, mix, paintPerson, PEOPLE, still } from './people.js';
import { feet, over, under, WORLDS } from './worlds.js';

const SHARP = 1.6;
const asked = new URLSearchParams(location.search);
const view = { view: asked.get('view') ?? 'fight', pair: asked.get('pair') ?? 'fire', calm: asked.has('calm'), speed: 1 };
const PAIRS = { fire: ['fire', 'earth'], water: ['water', 'air'] };
const ORDER = ['fire', 'earth', 'air', 'water'];
const list = document.querySelector('main');
const panels = Object.entries(WORLDS).map(([style, world]) => {
  const figure = document.createElement('figure');
  const picture = canvas(W * SHARP, H * SHARP);
  const [text, title, note] = ['figcaption', 'button', 'p'].map((tag) => document.createElement(tag));
  title.textContent = world.name; title.title = 'Enlarge or shrink'; note.textContent = world.note;
  title.onclick = picture.onclick = () => { if (figure.classList.toggle('large')) figure.scrollIntoView({ block: 'start' }); };
  text.append(title, note); figure.append(picture, text); list.append(figure);
  const land = canvas(W * SHARP, H * SHARP); const l = land.getContext('2d'); l.scale(SHARP, SHARP); world.paint(l);
  const panel = { style, world, g: picture.getContext('2d'), land, seen: true };
  new IntersectionObserver(([entry]) => { panel.seen = entry.isIntersecting; }).observe(picture);
  return panel;
});
if (asked.has('only')) { document.body.classList.add('only'); [...list.children].forEach((figure, i) => { figure.hidden = String(i) !== asked.get('only'); }); }

function person(g, key, style, x, y, options, { flip = false, turn = 0, scale = 1 } = {}) { g.save(); g.translate(x, GROUND + y); g.rotate(turn); g.scale(flip ? -scale : scale, scale); const at = paintPerson(g, key, style, options); g.restore(); return at; }

function faces(g, style, t) {
  const wide = W / 4;
  ORDER.forEach((key, i) => {
    const colors = LIGHT[PEOPLE[key].element]; const lean = 14;
    g.save();
    const frame = poly([[i * wide + (i ? lean : -20), -10], [(i + 1) * wide + (i < 3 ? lean : 20), -10], [(i + 1) * wide - (i < 3 ? lean : -20), H + 10], [i * wide - (i ? lean : 20), H + 10]]);
    g.clip(frame);
    const back = g.createLinearGradient(0, 0, 0, H); const night = style === 'ink' ? '#0b0b14' : '#140a34'; back.addColorStop(0, night); back.addColorStop(1, mix(colors[3], night, 0.25)); g.fillStyle = back; g.fillRect(0, 0, W, H);
    const x = (i + 0.5) * wide; light(g, x, 210, 210, colors[2], 0.55);
    const zoom = { shonen: 2.5, fantasy: 2.65, chibi: 1.42, ink: 2.65 }[style];
    // Measured with an empty picture first, so that every face is in the middle.
    const { headAt } = paintPerson(probe, key, style, { t: 0 });
    g.translate(x - 4 * zoom * LOOKS[style].head, 178); g.scale(zoom, zoom); g.translate(-headAt[0], -headAt[1]); paintPerson(g, key, style, { t, wind: 0.12 });
    g.restore();
    g.strokeStyle = colors[1]; g.lineWidth = 2.5; if (i) { g.beginPath(); g.moveTo(i * wide + lean, -10); g.lineTo(i * wide - lean, H + 10); g.stroke(); }
  });
}
const probe = canvas(1, 1).getContext('2d');

function draw({ style, world, g, land }, clock) {
  const s = moment(clamp(clock, 0, LOOP - 0.001), view.calm);
  const fight = view.view === 'fight' || view.view === 'game';
  const zoom = view.view === 'game' ? 0.5 : 1;
  g.setTransform(SHARP, 0, 0, SHARP, 0, 0);
  if (view.view === 'faces') { faces(g, style, s.t); return; }
  g.save();
  if (fight) g.translate(s.shakeX * zoom, s.shakeY * zoom);
  g.drawImage(land, -10, -8, W + 20, H + 16);
  world.back(g, s);
  if (!fight) {
    ORDER.forEach((key, i) => { const x = 84 + i * 158; feet(g, x, s.t, key, 40); shadow(g, x, 40, 0.4); person(g, key, style, x, 0, { t: s.t, wind: 0.15 }); });
    g.restore(); return;
  }
  g.translate(320, GROUND); g.scale(zoom, zoom); g.translate(-320, -GROUND);
  const [hero, foe] = PAIRS[view.pair];
  under(g, s, hero, style);
  if (view.view === 'game') for (const [i, x, y] of [[0, -170, -8], [1, -62, -2], [2, 50, -8], [3, 600, -8], [4, 712, -2], [5, 824, -8]]) {
    const key = [hero, foe, hero, foe, hero, foe][i]; const flip = i > 2;
    const phase = Math.floor(((s.t / 1.3 + i * 0.29) % 1) * 14) / 14; shadow(g, x, 38, 0.4); drawStill(g, still(key, style, { t: phase * 4.06 }), x, y, flip);
  }
  feet(g, s.hero.x, s.t, hero, 42); feet(g, s.foe.x, s.t, foe, 42);
  shadow(g, s.hero.x, 42, 0.4); shadow(g, s.foe.x, 46, 0.4);
  // Trails of light behind the dash.
  if (s.t > 1.05 && s.hit < 0.25 && !s.calm) for (let i = 4; i > 0; i--) { g.save(); g.globalCompositeOperation = 'lighter'; g.globalAlpha = 0.38 * (1 - i / 5) * (1 - part(s.hit, 0, 0.25)); drawStill(g, still(hero, style, { role: 'hero', t: s.t < HIT ? 1.24 : 1.4, wind: 0.8 }, LIGHT[hero][2]), s.hero.x - i * 28 * part(s.t, 1.05, 1.3), s.hero.y, false); g.restore(); }
  const shown = s.blast > 0 ? 0.85 * part(s.blast, 0, 0.1) * (1 - part(s.blast, 0.8, 1.5)) : 0;
  const rush = part(s.t, 1.02, 1.3) * (1 - part(s.hit, 0.1, 0.6));
  person(g, foe, style, s.foe.x, s.foe.y, { role: 'foe', t: s.t, wind: s.calm ? 0.15 : 0.15 + 0.6 * shown }, { flip: true, turn: s.foe.turn * 0.55 });
  if (s.heat > 0.3) light(g, TARGET, GROUND - 90 + s.foe.y, 90, LIGHT[hero][2], 0.16 * s.heat);
  person(g, hero, style, s.hero.x, s.hero.y, { role: 'hero', t: s.t, wind: s.calm ? 0.2 : Math.min(1, 0.15 + rush * 0.8 + shown * 0.6) });
  over(g, s, hero, style);
  g.restore();
}

const switches = { view: [['fight', 'Fight'], ['people', 'Characters'], ['faces', 'Faces'], ['game', 'Size in the game']], pair: [['fire', 'Fire and Earth'], ['water', 'Water and Air']], speed: [[1, 'Normal speed'], [0.3, 'Slow motion'], [0, 'Pause']], calm: [[false, 'Full effects'], [true, 'Calm']] };
const nav = document.querySelector('nav');
function build() {
  nav.replaceChildren(...Object.entries(switches).map(([key, options]) => {
    const group = document.createElement('span');
    group.append(...options.map(([value, name]) => { const b = document.createElement('button'); b.textContent = name; b.setAttribute('aria-pressed', String(view[key] === value)); b.onclick = () => { view[key] = value; build(); }; return b; }));
    return group;
  }));
}
build();
let [time, last] = [0, performance.now()];
function frame(now) {
  time = (time + Math.min(0.1, (now - last) / 1000) * view.speed) % (LOOP + 0.3); last = now;
  const clock = asked.has('t') ? Number(asked.get('t')) : time;
  for (const panel of panels) if (panel.seen) draw(panel, clock);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
