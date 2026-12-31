/* global document, location, URLSearchParams, performance, requestAnimationFrame, IntersectionObserver */
// Five looks for the same moment. ?t=1.4 stops the time, ?size=game and ?calm=1 choose a view.
import { carvings } from './carved.js';
import { effects, fighters } from './ink.js';
import { moonlit, spirits } from './spirit.js';
import { BLAST, canvas, clamp, GROUND, H, HIT, LOOP, moment, shadow, W } from './stage.js';

const STYLES = [moonlit, spirits, fighters, effects, carvings];
const SHARP = 1.6;
const asked = new URLSearchParams(location.search);
const view = { size: asked.get('size') ?? 'large', calm: asked.has('calm'), speed: 1 };
const list = document.querySelector('main');
const panels = STYLES.map((style) => {
  const figure = document.createElement('figure');
  const picture = canvas(W * SHARP, H * SHARP);
  const text = document.createElement('figcaption');
  const title = document.createElement('button');
  title.textContent = style.name;
  title.title = 'Enlarge or shrink';
  title.onclick = picture.onclick = () => { const large = figure.classList.toggle('large'); if (large) figure.scrollIntoView({ block: 'start' }); };
  const note = document.createElement('p');
  note.textContent = style.note;
  text.append(title, note);
  figure.append(picture, text);
  list.append(figure);
  const land = canvas(W * SHARP, H * SHARP);
  const l = land.getContext('2d');
  l.scale(SHARP, SHARP);
  style.paint(l);
  const panel = { style, g: picture.getContext('2d'), land, seen: true };
  new IntersectionObserver(([entry]) => { panel.seen = entry.isIntersecting; }).observe(picture);
  return panel;
});
if (asked.has('only')) { document.body.classList.add('only'); [...list.children].forEach((figure, i) => { figure.hidden = String(i) !== asked.get('only'); }); }

/** More of each kind behind the first pair, to see how well a crowd reads. */
const CROWD = [['melee', 54, -8], ['melee', -52, 6], ['melee', -164, -4], ['armored', 604, -8], ['armored', 730, 6], ['armored', 852, -4]];

function draw({ style, g, land }, clock) {
  // Anime stops for a moment when something lands.
  const stop = view.calm ? 0 : (style.stop ?? 0);
  let t = clock;
  for (const at of [HIT + 0.012, BLAST + 0.012]) if (t > at) t = Math.max(at, t - stop);
  const s = moment(clamp(t, 0, LOOP - 0.001), view.calm);
  const zoom = view.size === 'game' ? 0.5 : 1;
  g.setTransform(SHARP, 0, 0, SHARP, 0, 0);
  g.fillStyle = '#000'; g.fillRect(0, 0, W, H);
  g.save();
  g.translate(s.shakeX * zoom, s.shakeY * zoom);
  g.drawImage(land, -10, -8, W + 20, H + 16);
  style.back(g, s);
  g.translate(320, GROUND); g.scale(zoom, zoom); g.translate(-320, -GROUND);
  style.under(g, s);
  const units = [
    { type: 'melee', main: true, action: s.hero.action, phase: s.hero.phase, x: s.hero.x, y: s.hero.y },
    { type: 'armored', main: true, action: 'idle', phase: s.foe.phase, x: s.foe.x, y: s.foe.y, turn: s.foe.turn, flip: true },
  ];
  if (view.size === 'game') units.unshift(...CROWD.map(([type, x, y], i) => ({ type, x, y, late: i * 0.13, action: 'idle', phase: (s.t / 2 + i * 0.29) % 1, flip: type === 'armored' })));
  units.sort((a, b) => (a.main ? 1 : 0) - (b.main ? 1 : 0) || a.y - b.y);
  for (const unit of units) { shadow(g, unit.x, unit.type === 'armored' ? 52 : 40, 0.4); style.actor(g, unit, s); }
  style.over(g, s);
  g.restore();
}

const switches = { size: [['large', 'Large'], ['game', 'Size in the game']], speed: [[1, 'Normal speed'], [0.3, 'Slow motion'], [0, 'Pause']], calm: [[false, 'Full effects'], [true, 'Calm']] };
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
  time = (time + Math.min(0.1, (now - last) / 1000) * view.speed) % (LOOP + 0.3);
  last = now;
  const clock = asked.has('t') ? Number(asked.get('t')) : time;
  for (const panel of panels) if (panel.seen) draw(panel, clock);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
