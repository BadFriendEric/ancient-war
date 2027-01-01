/* global document, requestAnimationFrame, location, URLSearchParams */
// Every gift on every unit, and what gifts do to whoever fights. Drawn by the code of the game.
// ?at=0.3 holds the time still, ?unit=ram-bearer chooses one, and ?move=walk a movement.
import { GIFT_EFFECTS, STONE_STEPS } from '../../src/render/drawings/fine/giftEffects.ts';
import { fineArt } from '../../src/render/drawings/fine/set.ts';

const given = new URLSearchParams(location.search);
const frozen = given.has('at') ? Number(given.get('at')) : null;
// Until the rules have the new names.
const NAMES = { embers: 'kindle', wellspring: 'wellspring', gust: 'twinBlades', rooted: 'stoneSkin' };
const GIFTS = ['embers', 'wellspring', 'gust', 'rooted'];
const UNITS = [
  ['ember-dancer', 'Ember Dancer', 0], ['wind-slinger', 'Wind Slinger', 2], ['stone-bearer', 'Stone Bearer', 3], ['tide-spear', 'Tide Spear', 1],
  ['ash-hound', 'Ash Hound', 0], ['hawk-rider', 'Hawk Rider', 2], ['ram-bearer', 'Moss Ram', 3], ['spirit-healer', 'Spirit Healer', 1],
  ['beast', 'Beast', 0],
];
let move = given.get('move') ?? 'attack';
let chosen = given.get('unit') ?? 'stone-bearer';

const effects = new Map(GIFT_EFFECTS.map((one) => [one.name, one]));
const SHARP = 2;
const REACH = { left: 170, up: 190, right: 190, down: 50 };
const pictures = new Map();
/** One picture, drawn once and kept. 0,0 is where its feet are. */
function picture(key, paint, { left, up, right, down }) {
  let c = pictures.get(key);
  if (!c) {
    c = document.createElement('canvas');
    c.width = (left + right) * SHARP;
    c.height = (up + down) * SHARP;
    const g = c.getContext('2d');
    g.scale(SHARP, SHARP);
    g.translate(left, up);
    paint(g);
    pictures.set(key, c);
  }
  return c;
}
function unit(folder, gift, action, phase, stone = 0) {
  const level = UNITS.findIndex(([f]) => f === folder) < 4 ? 2 : 1;
  const art = fineArt(folder.replace('+', ''), level, gift && NAMES[gift]);
  const one = art.movements.find(({ name }) => name === action) ?? art.movements[0];
  const i = Math.floor(phase * one.count) % one.count;
  return picture(`${folder} ${gift} ${action} ${i} ${stone}`, (g) => {
    g.save(); g.scale(art.scale, art.scale); one.paint(g, i / one.count); g.restore();
    if (stone === 0) return;
    // Stone, from the feet up.
    const high = -TALL[folder] * STONE_STEPS[stone - 1];
    g.globalCompositeOperation = 'source-atop';
    g.fillStyle = 'rgba(158,156,148,0.66)';
    g.fillRect(-300, high, 600, 400);
  }, REACH);
}
const TALL = { 'ember-dancer': 92, 'wind-slinger': 92, 'stone-bearer': 96, 'tide-spear': 100, 'ash-hound': 62, 'hawk-rider': 110, 'ram-bearer': 88, 'spirit-healer': 96, beast: 130 };
const WIDE = { 'stone-bearer': 1.2, 'ash-hound': 1.25, 'hawk-rider': 1.35, 'ram-bearer': 1.7, beast: 2 };
const SLOW = { 'stone-bearer': 2, 'tide-spear': 2, 'ram-bearer': 2, 'spirit-healer': 2 };

const put = (g, c, x, y, scale, flip = false) => { g.save(); g.translate(x, y); g.scale(flip ? -scale : scale, scale); g.drawImage(c, -REACH.left, -REACH.up, c.width / SHARP, c.height / SHARP); g.restore(); };
function effect(g, name, x, y, scale, seconds, tall = scale) {
  const one = effects.get(name);
  const [left, up, right, down] = one.reach;
  const i = Math.floor((((seconds % 1) + 1) % 1) * one.count);
  const c = picture(`${name} ${i}`, (to) => { one.paint(to, i / one.count); }, { left, up, right, down });
  g.drawImage(c, x - left * scale, y - up * tall, (left + right) * scale, (up + down) * tall);
}
/** Someone on the road, with everything that happens to them, from the back to the front. */
function soldier(g, { folder, gift = null, action = move, x, y, seconds, scale = 1, flip = false, embers = 0, stone = 0, gust = false, wisps = [], mud = false, offset = 0 }) {
  const wide = (WIDE[folder] ?? 1) * scale;
  const time = seconds + offset;
  const phase = (time * (gust && action === 'attack' ? 2 : 1)) / (action === 'attack' ? (SLOW[folder] ?? 1) : action === 'idle' ? 2 : 1);
  g.lineWidth = 3 * scale; g.strokeStyle = flip ? '#d8503c' : '#4aa3dc'; g.fillStyle = 'rgba(24,20,34,0.35)';
  g.beginPath(); g.ellipse(x, y, 24 * wide, 9 * wide, 0, 0, 7); g.fill(); g.stroke();
  if (mud) effect(g, 'mud', x, y, wide, time);
  if (embers === 5) effect(g, 'embersBack', x, y, wide, time, Math.min(wide, 1.2 * scale));
  if (gust) effect(g, 'gustBack', x, y, wide, time * 2);
  const back = wisps.map((_, i) => time / 2 + i / wisps.length);
  const circle = (front) => wisps.forEach((element, i) => { const a = (back[i] % 1) * Math.PI * 2; if (Math.sin(a) > 0 === front) effect(g, `wisp-${element}`, x + Math.cos(a) * 34 * wide, y - 62 * scale + Math.sin(a) * 10 * wide, scale * 1.1, time); });
  circle(false);
  put(g, unit(folder, gift, action, ((phase % 1) + 1) % 1, stone), x, y, scale, flip);
  if (stone > 0) effect(g, `stone${stone}`, x, y, wide, time);
  if (gust) effect(g, 'gustFront', x, y, wide, time * 2);
  circle(true);
  if (embers > 0) effect(g, `embers${embers}`, x, y, wide, time, Math.min(wide, 1.2 * scale));
}

const label = (g, text, x, y, size = 17) => { g.font = `600 ${size}px system-ui`; g.textAlign = 'center'; g.fillStyle = '#2a1c22'; g.fillText(text, x, y); };
const get = (id) => document.getElementById(id).getContext('2d');
const [states, crowd, phone, worn, totems] = ['states', 'crowd', 'phone', 'worn', 'totems'].map(get);

const STATES = [
  [['Nothing', {}], ['1 ember', { embers: 1 }], ['2', { embers: 2 }], ['3', { embers: 3 }], ['4', { embers: 4 }], ['5 embers', { embers: 5 }]],
  [['Rooted, 1 second', { stone: 1 }], ['3 seconds', { stone: 2 }], ['6 seconds', { stone: 3 }], ['Gust', { gust: true }], ['Slowed', { mud: true, action: 'walk' }], ['All at once', { embers: 3, stone: 2, gust: true }]],
  [['A second gift: Fire', { wisps: ['fire', 'fire'] }], ['Water', { wisps: ['water', 'water'] }], ['Earth', { wisps: ['earth', 'earth'] }], ['Air', { wisps: ['air', 'air'] }], ['Borrowed: Water', { wisps: ['water'] }], ['Gust and 5 embers', { gust: true, embers: 5 }]],
];
function drawStates(seconds) {
  const g = states;
  g.clearRect(0, 0, 1280, 560);
  STATES.forEach((row, r) => row.forEach(([text, what], i) => {
    const [x, y] = [90 + i * 212, 150 + r * 185];
    soldier(g, { folder: chosen, x, y, seconds, ...what });
    soldier(g, { folder: chosen, x: x + 92, y, seconds, scale: 0.66, ...what });
    label(g, text, x + 30, y + 30);
  }));
}

/** Two armies. Nobody says who has what: can you see it? */
const KINDS = ['stone-bearer', 'ember-dancer', 'tide-spear', 'wind-slinger', 'ash-hound', 'stone-bearer', 'ram-bearer', 'wind-slinger', 'ember-dancer', 'hawk-rider', 'tide-spear', 'spirit-healer'];
const ARMY = [0, 1].flatMap((side) => KINDS.map((folder, i) => ({
  folder, side, i, offset: i * 0.37 + side * 0.2,
  gift: [null, 'gust', 'rooted', 'embers', 'rooted', 'wellspring'][(i + side) % 6],
  embers: side === 1 ? [3, 5, 0, 0, 1, 4, 0, 0, 2, 0, 0, 0][i] : [1, 0, 0, 2, 0, 0, 5, 0, 0, 0, 0, 0][i],
  stone: side === 0 ? [3, 0, 2, 0, 0, 1, 0, 0, 0, 0, 3, 0][i] : [0, 0, 1, 0, 0, 3, 0, 0, 0, 0, 0, 0][i],
  gust: (side === 0 ? [1, 4, 8] : [7, 8, 9]).includes(i),
})));
function drawCrowd(g, seconds, scale) {
  g.clearRect(0, 0, 1280, 300);
  g.save(); g.scale(scale, scale);
  const placed = ARMY.map((one) => { const back = 46 + Math.floor(one.i / 2) * 82 + (one.i % 2) * 30; return { ...one, x: 640 + (one.side ? back : -back), y: 150 + ((one.i * 29) % 3) * 30 + one.side * 6, flip: one.side === 1 }; });
  for (const one of placed.sort((a, b) => a.y - b.y)) soldier(g, { ...one, seconds, action: one.i > 7 ? 'walk' : 'attack' });
  g.restore();
}

function drawWorn(seconds) {
  const g = worn;
  g.clearRect(0, 0, 1280, 1560);
  UNITS.forEach(([folder, name, own], r) => {
    const y = 155 + r * 170;
    label(g, name, 62, y - 30, 15);
    const beast = folder === 'beast';
    [null, ...GIFTS].forEach((gift, i) => {
      if (gift !== null && GIFTS[own] === gift) return;
      const [x, scale] = [215 + i * 230, beast ? 0.85 : 1];
      soldier(g, { folder, gift, x, y, seconds, scale });
      soldier(g, { folder, gift, x: x + 112, y, seconds, scale: scale * 0.66 });
    });
  });
}
const HUTS = ['watchfire', 'healing-pool', 'war-drums', 'beast-nest', 'mirror-pool', 'sleeping-giant', 'sky-sling', 'thunderhead'];
function drawTotems(seconds) {
  const g = totems;
  g.clearRect(0, 0, 1280, 200);
  HUTS.forEach((folder, i) => {
    const art = fineArt(folder, 1);
    const one = art.movements[0];
    const k = Math.floor(((seconds / 2) % 1) * one.count);
    const c = picture(`${folder} ${k}`, (to) => { to.scale(art.scale, art.scale); one.paint(to, k / one.count); }, REACH);
    const x = 80 + i * 156;
    put(g, c, x, 170, 1);
    effect(g, `totem-${['water', 'fire', 'air', 'earth'][i % 4]}`, x + 48, 178, 1, seconds);
  });
}

const choices = (id, list, now, pick) => {
  const row = document.getElementById(id);
  for (const [value, text] of list) {
    const button = document.createElement('button');
    button.textContent = text;
    button.className = value === now ? 'on' : '';
    button.onclick = () => { pick(value); for (const one of row.children) one.className = one === button ? 'on' : ''; };
    row.append(button);
  }
};
choices('moves', [['idle', 'Stand'], ['walk', 'Walk'], ['attack', 'Attack'], ['cheer', 'Cheer']], move, (value) => { move = value; });
choices('units', UNITS, chosen, (value) => { chosen = value; });

function frame(now) {
  const seconds = frozen ?? now / 1000;
  drawStates(seconds);
  drawCrowd(crowd, seconds, 1);
  drawCrowd(phone, seconds, 844 / 1280);
  drawWorn(seconds);
  drawTotems(seconds);
  if (frozen === null) requestAnimationFrame(frame);
  else document.title = 'READY';
}
requestAnimationFrame(frame);
