/* global document, location, URL, URLSearchParams, requestAnimationFrame, Image */
// The Ember Dancer, rendered in Blender in five looks. ?view=face&t=1&only=0 choose what is shown.
import { drawStill, still } from '../anime/people.js';
import { feet, WORLDS } from '../anime/worlds.js';
import { canvas, embers, GROUND, H, light, shadow, W } from '../styles/stage.js';

const SHARP = 1.6;
const LOOKS = [
  ['battle', 'A: Battle anime', 'Flat colours, hard shadows and bold ink. Style 1 from the last round.', 'shonen'],
  ['ink', 'B: Dark ink', 'Black shadows, little colour, burning edges and glowing eyes. Style 4 from the last round.', 'ink'],
  ['game', 'C: Modern anime game', 'Soft shadows, thin coloured lines and gentle light, like today\u2019s big 3D anime games.', 'fantasy'],
  ['retro', 'D: Nineties cel', 'Muted colours and film grain, like a hand-painted series from the nineties.', 'shonen'],
  ['paint', 'E: Painted', 'No lines at all. Rough strokes of colour, like concept art.', 'fantasy'],
];
const asked = new URLSearchParams(location.search);
const view = { view: asked.get('view') ?? 'stance' };
const images = new Map();
function picture(name) { if (!images.has(name)) { const i = new Image(); i.src = new URL(`./pictures/${name}.webp`, import.meta.url).href; images.set(name, i); } return images.get(name); }

const list = document.querySelector('main');
const panels = LOOKS.map(([look, name, about, world]) => {
  const figure = document.createElement('figure'); const c = canvas(W * SHARP, H * SHARP);
  const [text, title, note] = ['figcaption', 'button', 'p'].map((tag) => document.createElement(tag));
  title.textContent = name; title.title = 'Enlarge or shrink'; note.textContent = about;
  title.onclick = c.onclick = () => { if (figure.classList.toggle('large')) figure.scrollIntoView({ block: 'start' }); };
  text.append(title, note); figure.append(c, text); list.append(figure);
  const land = canvas(W * SHARP, H * SHARP); const l = land.getContext('2d'); l.scale(SHARP, SHARP); WORLDS[world].paint(l);
  return { look, world, figure, g: c.getContext('2d'), land };
});
if (asked.has('only')) { document.body.classList.add('only'); panels.forEach(({ figure }, i) => { figure.hidden = String(i) !== asked.get('only'); }); }
const grain = canvas(W, H);
{ const g = grain.getContext('2d'); const d = g.createImageData(W, H); for (let i = 0; i < d.data.length; i += 4) { d.data[i] = d.data[i + 1] = d.data[i + 2] = Math.random() * 255; d.data[i + 3] = 26; } g.putImageData(d, 0, 0); }

/** A pose with its feet on the ground at x. `high` is the height of the whole picture. */
function pose(g, name, x, y, high) { const i = picture(name); if (!i.naturalWidth) return; const wide = (high * i.naturalWidth) / i.naturalHeight; g.drawImage(i, x - wide / 2, y - high * (name.startsWith('strike') ? 0.912 : 0.962), wide, high); }
function flame(g, x, y, r, t) { light(g, x, y, r * 2.6, '#ff5414', 0.7 + 0.08 * Math.sin(t * 13)); light(g, x, y - r * 0.3, r * 1.2, '#ffb32c', 0.9); embers(g, x, y, r * 1.6, r * 3.4, 9, t * 1.4, ['#ffb32c', '#ff5414'], 0.9); light(g, x, y, r * 0.55, '#fff3c4', 1); }

function draw({ look, world, g, land }, t) {
  g.setTransform(SHARP, 0, 0, SHARP, 0, 0); g.imageSmoothingQuality = 'high';
  g.drawImage(land, 0, 0, W, H);
  WORLDS[world].back(g, { t });
  if (view.view === 'face') {
    g.fillStyle = look === 'ink' ? '#0b0b14aa' : '#1a0a3a77'; g.fillRect(0, 0, W, H); light(g, 330, 220, 330, '#ff5414', 0.45);
    const i = picture(`stance-${look}-face`); if (i.naturalWidth) g.drawImage(i, 0, -128, 640, 640);
  } else if (view.view === 'game') {
    // Three drawn by code, as in the last round, and three from Blender.
    g.font = '700 24px system-ui'; g.textAlign = 'center'; g.fillStyle = '#ffffff'; g.strokeStyle = '#120a1e'; g.lineWidth = 5; g.lineJoin = 'round';
    for (const [text, x] of [['Drawn by code', 160], ['Blender', 480]]) { g.strokeText(text, x, 196); g.fillText(text, x, 196); }
    for (const [x, y] of [[70, -6], [150, 4], [232, -2]]) { shadow(g, x, 20, 0.4); drawStill(g, still('fire', world, { t: 0.4, wind: 0.3 }), x, y, false, 0.48); }
    for (const [k, x, y] of [['stance', 398, -6], ['stance', 476, 4], ['strike', 566, -2]]) { shadow(g, x, 20, 0.4); pose(g, `${k}-${look}-game`, x, GROUND + y + 3, k === 'strike' ? 128 : 118); }
  } else if (view.view === 'turn') {
    const i = picture(`stance-${look}-turn`); const k = Math.floor(t * 9) % 24; feet(g, 320, t, 'fire', 84); shadow(g, 320, 60, 0.4);
    if (i.naturalWidth) g.drawImage(i, (k % 6) * 440, Math.floor(k / 6) * 440, 440, 440, 320 - 170, GROUND + 34 - 340 * 0.962, 340, 340);
  } else {
    const strike = view.view === 'strike'; const x = 320; const y = GROUND + 34;
    light(g, x, y - 150, 230, '#ff5414', 0.3); g.save(); g.translate(0, 34); feet(g, x, t, 'fire', strike ? 128 : 96); g.restore();
    g.save(); g.translate(0, 32); shadow(g, x, strike ? 110 : 72, 0.4); g.restore();
    if (!strike) light(g, 432, 98, 70, '#ff5414', 0.5);
    pose(g, `${view.view}-${look}-body`, x, y, strike ? 356 : 340);
    if (!strike) flame(g, 426, 98, 19, t);
  }
  if (look === 'retro') { g.globalCompositeOperation = 'overlay'; g.drawImage(grain, 0, 0); g.globalCompositeOperation = 'source-over'; }
}

const VIEWS = [['stance', 'Stance'], ['strike', 'Strike'], ['face', 'Face'], ['turn', 'All around (A and B)'], ['game', 'Size in the game']];
const nav = document.querySelector('nav');
function build() {
  const group = document.createElement('span');
  group.append(...VIEWS.map(([value, name]) => { const b = document.createElement('button'); b.textContent = name; b.setAttribute('aria-pressed', String(view.view === value)); b.onclick = () => { view.view = value; build(); }; return b; }));
  nav.replaceChildren(group);
  if (!asked.has('only')) panels.forEach(({ figure, look }) => { figure.hidden = view.view === 'turn' && !['battle', 'ink'].includes(look); });
}
build();
function frame(now) { const t = asked.has('t') ? Number(asked.get('t')) : now / 1000; for (const p of panels) if (!p.figure.hidden) draw(p, t); requestAnimationFrame(frame); }
requestAnimationFrame(frame);
