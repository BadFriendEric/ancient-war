/* global document, location, URL, URLSearchParams, requestAnimationFrame, Image */
// The inked Ember Dancer at night, with the effects of A2, and at the size of the game beside the earlier versions.
import { drawStill, still } from '../anime/people.js';
import { feet, WORLDS } from '../anime/worlds.js';
import { canvas, embers, GROUND, H, light, shadow, W } from '../styles/stage.js';

const SHARP = 1.8;
const fixed = new URLSearchParams(location.search).get('t');
const load = (path) => { const i = new Image(); i.src = new URL(path, import.meta.url).href; return i; };
const night = load('./pictures/inked-night.webp');
const dark = load('./pictures/inked-dark.webp');
const darkFace = load('./pictures/inked-darkface.webp');
const small = load('./pictures/inked-game.webp');
const model = load('../blender/pictures/stance-battle-game.webp');
function world(id, name) { const c = document.getElementById(id); c.width = W * SHARP; c.height = H * SHARP; const land = canvas(W * SHARP, H * SHARP); const l = land.getContext('2d'); l.scale(SHARP, SHARP); WORLDS[name].paint(l); const g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; return { g, land, back: WORLDS[name].back }; }
const [first, second, third, fourth] = [world('night', 'fantasy'), world('game', 'shonen'), world('dark', 'ink'), world('darkface', 'ink')];
const whole = (g, picture, high) => { if (picture.naturalWidth) g.drawImage(picture, 320 - (high * 900) / 1300 / 2 - 4, GROUND + 44 - high * 0.908, (high * 900) / 1300, high); };
const start = ({ g, land, back }, t) => { g.setTransform(SHARP, 0, 0, SHARP, 0, 0); g.drawImage(land, 0, 0, W, H); back(g, { t }); };

function draw(now) {
  const t = fixed === null ? now / 1000 : Number(fixed);
  start(first, t);
  { const { g } = first; g.save(); g.translate(0, 44); feet(g, 320, t, 'fire', 104); shadow(g, 320, 74, 0.45); g.restore();
    light(g, 210, 230, 210, '#ff5414', 0.55 + 0.05 * Math.sin(t * 9)); embers(g, 250, 380, 260, 330, 26, t * 0.8, ['#ffb32c', '#ff5414'], 1);
    whole(g, night, 395);
    embers(g, 330, 390, 330, 300, 9, t * 0.9 + 3, ['#ffd27a', '#ff5414'], 1); }
  start(third, t);
  { const { g } = third; g.save(); g.translate(0, 44); feet(g, 320, t, 'fire', 104); g.restore(); light(g, 200, 250, 220, '#ff5414', 0.6 + 0.06 * Math.sin(t * 9)); embers(g, 240, 380, 280, 340, 30, t * 0.8, ['#ffb32c', '#ff5414'], 1); whole(g, dark, 395); embers(g, 330, 390, 330, 300, 9, t * 0.9 + 3, ['#ffd27a', '#ff5414'], 1); }
  start(fourth, t);
  { const { g } = fourth; g.fillStyle = '#0b0b1499'; g.fillRect(0, 0, W, H); light(g, 130, 260, 300, '#ff5414', 0.7 + 0.05 * Math.sin(t * 9)); embers(g, 160, 400, 330, 400, 26, t * 0.7, ['#ffb32c', '#ff5414'], 1); if (darkFace.naturalWidth) g.drawImage(darkFace, 60, -30, 560, 560); }
  start(second, t);
  { const { g } = second; g.font = '700 24px system-ui'; g.textAlign = 'center'; g.lineJoin = 'round'; g.lineWidth = 5; g.strokeStyle = '#120a1e'; g.fillStyle = '#ffffff';
    for (const [text, x] of [['By code', 120], ['Blender, first try', 320], ['Inked', 520]]) { g.strokeText(text, x, 200); g.fillText(text, x, 200); }
    for (const x of [90, 160, 290, 360, 490, 560]) shadow(g, x, 20, 0.4);
    for (const x of [90, 160]) drawStill(g, still('fire', 'shonen', { t: 0.4, wind: 0.3 }), x, 0, false, 0.48);
    for (const x of [290, 360]) if (model.naturalWidth) g.drawImage(model, x - 59, GROUND + 3 - 118 * 0.962, 118, 118);
    for (const x of [490, 560]) if (small.naturalWidth) g.drawImage(small, x - 45, GROUND + 3 - 130 * 0.908, (130 * 240) / 346, 130); }
  requestAnimationFrame(draw);
}
requestAnimationFrame(draw);
