/* global document */
// Everyone on the page, drawn once per picture and then reused, as the game does it.
import { Brush } from '../../../src/render/drawings/fine/brush.ts';
import { fineArt } from '../../../src/render/drawings/fine/set.ts';
import { calm } from './parts.js';
import { ALL_OTHERS } from './cast.js';
import { FORMS } from './forms.js';
import { RIDERS } from './riders.js';

/** Game pixels per unit of a drawing, as on the road. */
export const SCALE = 0.35 * 1.3;
const SHARP = 1.7;
const COUNT = { idle: 20, walk: 20, attack: 24, fly: 36, land: 16, fall: 32 };
const SECONDS = { 'stone-bearer': 1.5, 'tide-spear': 2, 'wind-slinger': 1.1, 'ember-dancer': 1, champion: 1, beast: 1.4, stormcaller: 2 };
/** Today's units, with how wide their ring is. */
export const TODAY = {
  'ember-dancer': { name: 'Ember Dancer', ring: 1 },
  'stone-bearer': { name: 'Stone Bearer', ring: 1.5 },
  'tide-spear': { name: 'Tide Spear', ring: 1 },
  'wind-slinger': { name: 'Wind Slinger', ring: 1 },
  stormcaller: { name: 'Stormcaller', ring: 1 },
  champion: { name: 'Champion', ring: 1.5 },
  beast: { name: 'Beast', ring: 2.2 },
};
const arts = new Map();
const artOf = (id, tribe) => {
  const folder = (id === 'champion' || id === 'beast') && tribe === 1 ? `${id}-enemy` : id;
  if (!arts.has(folder)) arts.set(folder, fineArt(folder, 1));
  return arts.get(folder);
};
const NEW = [...RIDERS, ...ALL_OTHERS, ...FORMS];
/** One of the new creatures, or undefined for today's units. */
export const riderOf = (id) => NEW.find((one) => one.id === id);
export const ringOf = (id) => TODAY[id]?.ring ?? riderOf(id).ring ?? 1.3;
export const secondsOf = (id, move) => riderOf(id)?.seconds[move] ?? (move === 'attack' ? SECONDS[id] : move === 'walk' ? 0.9 : 2);

/** Paints someone at 0,0 in game pixels at the size of the road. */
function paint(g, id, move, t, tribe) {
  const rider = riderOf(id);
  if (rider) { g.scale(SCALE, SCALE); rider.draw(new Brush(g), move, t, t * rider.seconds[move], tribe); return; }
  const art = artOf(id, tribe);
  const grow = id === 'beast' ? 1.2 : 1;
  g.scale(art.scale * grow, art.scale * grow);
  (art.movements.find(({ name }) => name === move) ?? art.movements[0]).paint(g, t);
}
function roomOf(id, tribe) {
  const rider = riderOf(id);
  if (rider) return rider.room.map((v) => v * SCALE);
  const { extent, scale } = artOf(id, tribe);
  const grow = id === 'beast' ? 1.2 : 1;
  return [extent.left, extent.up, extent.right, extent.down].map((v) => v * scale * grow + 2);
}

const pictures = new Map();
function pictureOf(id, move, t, tribe) {
  const count = COUNT[move] ?? 20;
  const i = Math.min(count - 1, Math.floor(t * count));
  // Only champions, beasts and riders differ between the players.
  const key = `${id} ${move} ${i} ${tribe} ${calm.on}`;
  let made = pictures.get(key);
  if (made === undefined) {
    const [left, up, right, down] = roomOf(id, tribe);
    const canvas = document.createElement('canvas');
    canvas.width = Math.ceil((left + right) * SHARP);
    canvas.height = Math.ceil((up + down) * SHARP);
    const g = canvas.getContext('2d');
    g.scale(SHARP, SHARP);
    g.translate(left, up);
    paint(g, id, move, i / count, tribe);
    made = { canvas, left, up, w: canvas.width / SHARP, h: canvas.height / SHARP };
    pictures.set(key, made);
  }
  return made;
}

/** Yours have a smooth, blue ring and the enemy's a jagged, red one, as in the game. */
export function ring(g, x, y, wide, tribe, faint = 1) {
  const [w, h] = [24 * wide, 9 * wide];
  g.save();
  g.globalAlpha *= faint;
  g.beginPath();
  if (tribe === 0) g.ellipse(x, y, w, h, 0, 0, Math.PI * 2);
  else for (let i = 0; i < 18; i++) { const a = (i * Math.PI) / 9; const r = i % 2 === 0 ? 1.25 : 0.85; g.lineTo(x + Math.cos(a) * w * r, y + Math.sin(a) * h * r); }
  g.closePath();
  g.fillStyle = 'rgba(20, 16, 32, 0.35)';
  g.fill();
  g.lineWidth = 3;
  g.lineJoin = 'round';
  g.strokeStyle = tribe === 0 ? '#6fa9c4' : '#b5483a';
  g.stroke();
  g.restore();
}

let layer = null;
/** `up` is how high it is above its place. `tint` is a colour over the whole figure and how strong it is. */
export function put(g, { id, move, t, tribe, x, y, up = 0, face = tribe === 0 ? 1 : -1, tint = null, alpha = 1 }) {
  const { canvas, left, up: top, w, h } = pictureOf(id, move, Math.min(0.9999, Math.max(0, t)), tribe);
  g.save();
  g.globalAlpha *= alpha;
  g.translate(x, y - up);
  g.scale(face, 1);
  let picture = canvas;
  if (tint) {
    layer ??= document.createElement('canvas');
    layer.width = canvas.width;
    layer.height = canvas.height;
    const l = layer.getContext('2d');
    l.drawImage(canvas, 0, 0);
    l.globalCompositeOperation = 'source-atop';
    l.globalAlpha = tint[1];
    l.fillStyle = tint[0];
    l.fillRect(0, 0, canvas.width, canvas.height);
    picture = layer;
  }
  g.drawImage(picture, -left, -top, w, h);
  g.restore();
}
/** The same, painted afresh: sharp at any size, but slower. */
export function putLarge(g, { id, move, t, tribe, x, y, up = 0, face = tribe === 0 ? 1 : -1 }) {
  g.save();
  g.translate(x, y - up);
  g.scale(face, 1);
  paint(g, id, move, Math.min(0.9999, Math.max(0, t)), tribe);
  g.restore();
}
