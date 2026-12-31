/* global document, location, URL, URLSearchParams, requestAnimationFrame, Image */
// The Ember Dancer in the style of current anime games, in colour and in dark ink, with the effects of A2.
import { drawStill, still } from '../anime/people.js';
import { feet, WORLDS } from '../anime/worlds.js';
import { canvas, embers, GROUND, H, light, shadow, W } from '../styles/stage.js';

const SHARP = 1.8;
const FIRE = ['#ffb32c', '#ff5414'];
const fixed = new URLSearchParams(location.search).get('t');
const load = (path) => { const i = new Image(); i.src = new URL(path, import.meta.url).href; return i; };
const [body, face, dark, darkFace, small] = ['body', 'face', 'dark', 'darkface', 'game'].map((n) => load(`./pictures/anime-${n}.webp`));
const before = load('../inked/pictures/inked-face.webp');
const model = load('../blender/pictures/stance-battle-game.webp');
const show = (g, picture, ...box) => { if (picture.naturalWidth) g.drawImage(picture, ...box); };

function stage(id, name, paint) {
  const c = document.getElementById(id);
  [c.width, c.height] = [W * SHARP, H * SHARP];
  const land = canvas(c.width, c.height);
  const l = land.getContext('2d');
  l.scale(SHARP, SHARP);
  WORLDS[name].paint(l);
  const g = c.getContext('2d');
  g.imageSmoothingQuality = 'high';
  return (t) => { g.setTransform(SHARP, 0, 0, SHARP, 0, 0); g.drawImage(land, 0, 0, W, H); WORLDS[name].back(g, { t }); paint(g, t); };
}
const close = (picture, veil) => (g, t) => {
  g.fillStyle = veil;
  g.fillRect(0, 0, W, H);
  light(g, 150, 270, 300, '#ff5414', 0.6 + 0.05 * Math.sin(t * 5));
  embers(g, 170, 400, 340, 400, 26, t * 0.7, FIRE, 1);
  show(g, picture, 70, -40, 520, 520);
  embers(g, 380, 420, 500, 380, 9, t * 0.8 + 3, ['#ffd27a', '#ff5414'], 1);
};
const whole = (picture) => (g, t) => {
  g.save(); g.translate(0, 44); feet(g, 320, t, 'fire', 104); shadow(g, 320, 70, 0.45); g.restore();
  light(g, 230, 240, 220, '#ff5414', 0.5 + 0.05 * Math.sin(t * 5));
  embers(g, 250, 380, 280, 330, 26, t * 0.8, FIRE, 1);
  show(g, picture, 320 - 157, GROUND + 44 - 454 * 0.918, 314, 454);
  embers(g, 330, 390, 330, 300, 9, t * 0.9 + 3, ['#ffd27a', '#ff5414'], 1);
};
const label = (g, text, x, y) => { g.font = '700 24px system-ui'; g.textAlign = 'center'; g.lineJoin = 'round'; g.lineWidth = 5; g.strokeStyle = '#120a1e'; g.fillStyle = '#ffffff'; g.strokeText(text, x, y); g.fillText(text, x, y); };
const inGame = (g) => {
  for (const x of [90, 160, 290, 360, 490, 560]) shadow(g, x, 20, 0.4);
  for (const x of [90, 160]) drawStill(g, still('fire', 'shonen', { t: 0.4, wind: 0.3 }), x, 0, false, 0.48);
  for (const x of [290, 360]) show(g, model, x - 59, GROUND + 3 - 118 * 0.962, 118, 118);
  for (const x of [490, 560]) show(g, small, x - 47, GROUND + 3 - 136 * 0.918, (136 * 240) / 346, 136);
  for (const [text, x] of [['By code', 120], ['Blender, first try', 320], ['New', 520]]) label(g, text, x, 200);
};
const change = (g) => {
  g.fillStyle = '#1a1030b0'; g.fillRect(0, 0, W, H);
  show(g, before, 180, 0, 700, 940, 0, 12, 316, 424);
  show(g, face, 180, 60, 700, 940, 322, 12, 316, 424);
  label(g, 'Before', 70, 382); label(g, 'Now', 580, 382);
};

const stages = [stage('darkface', 'ink', close(darkFace, '#0b0b1499')), stage('face', 'fantasy', close(face, '#1a103055')), stage('dark', 'ink', whole(dark)), stage('body', 'fantasy', whole(body)), stage('game', 'shonen', inGame), stage('change', 'shonen', change)];
function draw(now) {
  for (const paint of stages) paint(fixed === null ? now / 1000 : Number(fixed));
  requestAnimationFrame(draw);
}
requestAnimationFrame(draw);
