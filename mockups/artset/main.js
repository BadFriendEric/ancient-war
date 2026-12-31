/* global document, window, URLSearchParams, location, Image, fetch, requestAnimationFrame, IntersectionObserver, performance, devicePixelRatio */
// The four styles, the whole set beside today's art, and all of it together on the land.
import { paintLand } from '../../src/render/drawings/land.ts';
import { CASTLES, MEADOW, PLACES, PLOTS, RIVER, ROAD, ROAD_WIDTH, roadAngle, roadPosition } from '../../src/render/map.ts';
import { LANE_LENGTH } from '../../src/sim/index.ts';
import { drawCurrent } from './current.js';

const SET = '../art/sets/moonlit-ink/';
const STYLES = [
  ['today', 'Beast Cloaks', 'The game today, drawn by code.'],
  ['moonlit', 'Moonlit ink', 'Chosen for the whole set. Clean anime colour in the light, ink in the shadows, and edges that burn.'],
  ['brush', 'Brush and gold', 'An ink painting: paper colours, one strong colour, dry strokes, lines of uneven width and leaf gold.'],
  ['neon', 'Neon underworld', 'Heavy comic blacks, flat steps of violet, and two lights: one hot and one cold.'],
  ['printed', 'Printed comic', 'The wild card. Few inks, dots for shadows, colours a little beside their lines, and a white border like a sticker.'],
];
const NAMES = { champion: 'Champion', 'champion-enemy': 'Champion of the enemy', castle: 'Castle', 'castle-enemy': 'Castle of the enemy', plot: 'Empty war ground' };
const nameOf = (folder) => NAMES[folder] ?? folder.replace(/-/g, ' ').replace(/^./, (c) => c.toUpperCase());
const query = new URLSearchParams(location.search);
const state = { level: 1, movement: 'all', size: 2, land: 'grass', speed: 1, way: 1 };
for (const key of Object.keys(state)) if (query.has(key)) state[key] = typeof state[key] === 'number' ? +query.get(key) : query.get(key);
// For screenshots: ?at=1.2 stops the time there.
const now = () => (query.has('at') ? +query.get('at') : performance.now() / 1000) * state.speed;
const LANDS = { grass: ['#4b7a5e', '#3f6a5c'], road: ['#b7a097', '#a08a8a'], night: ['#1a1730', '#231e3e'] };
/** Drawn again whenever they can be seen. */
const pictures = [];
const looking = new IntersectionObserver((entries) => entries.forEach(({ target, isIntersecting }) => (target.seen = isIntersecting)), { rootMargin: '200px' });

const picture = (src) => {
  const image = new Image();
  image.src = src;
  return image;
};

// ---------- Where pictures come from ----------
/** One style: a sheet with all pictures of a level. */
const sheets = {};
async function sheet(style, level) {
  const key = `${style}-${level}`;
  sheets[key] ??= fetch(`./artset/styles/${key}.json`).then(async (r) => ({ ...(await r.json()), image: picture(`./artset/styles/${key}.webp`) }));
  sheets[key] = await sheets[key];
}
function drawSheet(g, style, level, movement, phase) {
  const s = sheets[`${style}-${level}`];
  const from = s?.movements?.[movement];
  if (!from || !s.image.complete) return;
  const n = from.from + Math.min(from.count - 1, Math.floor(phase * from.count));
  const [w, h] = s.size;
  const k = s.height / h;
  g.drawImage(s.image, (n % s.columns) * w, Math.floor(n / s.columns) * h, w, h, -s.feet[0] * k, -s.feet[1] * k, w * k, h * k);
}

const set = await (await fetch('./artset/set.json')).json();
const frames = {};
/** The new set, from the same files as the game. */
function drawNew(g, folder, level, movement, phase) {
  const s = set[`${folder}/${level}`];
  const { count } = s.movements[movement];
  const all = (frames[`${folder}/${level}/${movement}`] ??= Array.from({ length: count }, (_, i) => picture(`${SET}${folder}/${level}/${movement}/${String(i + 1).padStart(4, '0')}.webp`)));
  const image = all[Math.min(count - 1, Math.floor(phase * count))];
  if (!image.complete || !image.naturalWidth) return;
  const k = s.height / image.naturalHeight;
  g.drawImage(image, -s.feet[0] * k, -s.feet[1] * k, image.naturalWidth * k, s.height);
}

// ---------- Showing a movement ----------
/** Which movement shows at a time, and how far it is. Without a choice, all of them take turns. */
function moment(movements, wanted, time) {
  const names = Object.keys(movements);
  const once = (name) => (name === 'attack' || name === 'roar' ? 1 : name === 'walk' ? 3 : name === 'work' ? 2 : 1);
  if (movements[wanted]) {
    const { seconds } = movements[wanted];
    if (once(wanted) > 1 || names.length === 1 || wanted === 'idle') return [wanted, (time / seconds) % 1];
    // A short rest after each blow.
    const t = time % (seconds + 0.7);
    return t < seconds ? [wanted, t / seconds] : ['idle', ((t - seconds) / movements.idle.seconds) % 1];
  }
  const steps = names.map((name) => [name, movements[name].seconds * once(name)]);
  let t = time % steps.reduce((sum, [, long]) => sum + long, 0);
  for (const [name, long] of steps) {
    if (t < long) return [name, (t / movements[name].seconds) % 1];
    t -= long;
  }
  return [names[0], 0];
}

function board(parent, title, text, w, h, paint) {
  const figure = document.createElement('figure');
  const canvas = document.createElement('canvas');
  const caption = document.createElement('figcaption');
  caption.innerHTML = `<b>${title}</b>${text ? ` ${text}` : ''}`;
  canvas.style.aspectRatio = `${w} / ${h}`;
  figure.append(canvas, caption);
  parent.append(figure);
  looking.observe(canvas);
  canvas.seen = query.has('at');
  pictures.push(() => {
    if (!canvas.seen) return;
    const sharp = Math.min(2, devicePixelRatio || 1);
    const wide = Math.round(canvas.clientWidth * sharp);
    if (canvas.width !== wide) [canvas.width, canvas.height] = [wide, Math.round((wide * h) / w)];
    const g = canvas.getContext('2d');
    g.setTransform(sharp, 0, 0, sharp, 0, 0);
    g.imageSmoothingQuality = 'high';
    paint(g, canvas.clientWidth, (canvas.clientWidth * h) / w);
  });
  return figure;
}

/** Ground with marks that pass by while somebody walks. */
function floor(g, x, w, h, foot, zoom, moved) {
  const [a, b] = LANDS[state.land];
  g.fillStyle = a;
  g.fillRect(x, 0, w, h);
  g.fillStyle = b;
  g.fillRect(x, foot - 14 * zoom, w, h);
  g.save();
  g.beginPath();
  g.rect(x, 0, w, h);
  g.clip();
  g.fillStyle = a;
  const gap = 46 * zoom;
  for (let i = -1; i < w / gap + 1; i++) {
    const at = x + i * gap + (((-moved * zoom * state.way) % gap) + gap) % gap;
    g.beginPath();
    g.ellipse(at, foot + 5 * zoom, 9 * zoom, 2 * zoom, 0, 0, 7);
    g.fill();
  }
  g.restore();
}

function stand(g, x, foot, zoom, shadow, paint) {
  g.save();
  g.translate(x, foot);
  g.scale(zoom * state.way, zoom);
  if (shadow) {
    g.fillStyle = '#0e0a2055';
    g.beginPath();
    g.ellipse(0, 0, 24, 6.5, 0, 0, 7);
    g.fill();
  }
  paint();
  g.restore();
}

// ---------- Four styles ----------
const styleBox = document.getElementById('styles');
for (const [style, title, text] of STYLES) {
  board(styleBox, title, text, 1, 1, (g, w, h) => {
    const level = state.level;
    if (style !== 'today') sheet(style, level);
    const one = set[`ember-dancer/${level}`];
    const zoom = state.size * 0.75 * (w / 330);
    const [movement, phase] = moment(one.movements, state.movement, now());
    const foot = h * (state.size > 2 ? 0.90 : 0.82) - (level === 3 ? 12 * zoom : 0);
    floor(g, 0, w, h, foot, zoom, movement === 'walk' ? (now() / one.movements.walk.seconds) * one.stride : 0);
    stand(g, w * 0.46, foot, zoom, true, () => (style === 'today' ? drawCurrent(g, 'ember-dancer', level, movement, phase) : drawSheet(g, style, level, movement, phase)));
  });
}

// ---------- The whole set ----------
const setBox = document.getElementById('set');
for (const key of Object.keys(set)) {
  const [folder, level] = key.split('/');
  const one = set[key];
  const more = Object.keys(set).some((other) => other !== key && other.startsWith(`${folder}/`));
  const walks = Boolean(one.stride);
  board(setBox, nameOf(folder) + (more ? `, level ${level}` : ''), '', 2, 1.12, (g, w, h) => {
    // Buildings have to fit from side to side. Units may reach out of the picture with their weapons.
    const room = walks ? Infinity : (w * 0.49) / ((one.size[0] * one.height) / one.size[1]);
    const zoom = Math.min(state.size, (h * 0.90) / Math.max(150, one.height), room);
    const foot = h * 0.95 - (one.height - (one.feet[1] * one.height) / one.size[1]) * zoom;
    const [movement, phase] = moment(one.movements, state.movement, now());
    [0, 1].forEach((side) => {
      const x = (side * w) / 2;
      g.save();
      g.beginPath();
      g.rect(x, 0, w / 2, h);
      g.clip();
      floor(g, x, w / 2, h, foot, zoom, movement === 'walk' ? (now() / one.movements.walk.seconds) * one.stride : 0);
      const middle = x + w * (walks ? 0.23 : 0.25);
      stand(g, middle, foot, zoom, walks, () => (side ? drawNew : drawCurrent)(g, folder, +level, movement, phase));
      g.restore();
    });
    g.fillStyle = '#0d0b14';
    g.fillRect(w / 2 - 1.5, 0, 3, h);
  });
}

// ---------- On the land ----------
const LODGES = [['ember-dancer-lodge', 1], ['wind-slinger-lodge', 2], ['stone-bearer-lodge', 3], ['tide-spear-lodge', 1], ['tide-spear-lodge', 3], ['ember-dancer-lodge', 3], ['stormcaller-lodge', 1], ['plot', 1]];
const PLACED = [
  ['castle', 1, CASTLES[0]],
  ['castle-enemy', 1, CASTLES[1]],
  ['champion-lodge', 1, PLACES.champion],
  ['great-lodge', 1, PLACES.lodge],
  ...['fire', 'water', 'earth', 'air'].map((e) => [`${e}-site`, 1, PLACES[e]]),
  ...LODGES.map(([folder, level], i) => [folder, level, PLOTS[i]]),
];
const ARMY = [['ember-dancer', 1], ['stone-bearer', 1], ['wind-slinger', 1], ['tide-spear', 1], ['ember-dancer', 2], ['stone-bearer', 2], ['champion', 1], ['tide-spear', 3], ['wind-slinger', 3], ['stormcaller', 1]];
const scene = document.getElementById('scene');
looking.observe(scene);
let oldScene = query.has('old');
const newLand = picture(`${SET}land.webp`);
const oldLand = document.createElement('canvas');
[oldLand.width, oldLand.height] = [1280, 720];

/** Trees as the game plants them today. */
function forest() {
  let seed = 7;
  const random = () => (seed = (seed * 16_807) % 2_147_483_647) / 2_147_483_647;
  const paths = [...ROAD, ...RIVER].filter((_, i) => i % 5 === 0);
  const buildings = [...Object.values(PLACES), ...PLOTS, ...CASTLES];
  const trees = [];
  for (let i = 0; i < 420 && trees.length < 90; i++) {
    const [x, y] = [random() * 1280, 100 + random() * 610];
    if ((x > MEADOW.x + MEADOW.width + 20 || y < MEADOW.y) && paths.every((p) => Math.hypot(p.x - x, p.y - y + 14) > 70) && buildings.every((p) => Math.abs(p.x - x) > 78 || Math.abs(p.y - y) > 92) && trees.every((p) => Math.hypot(p.x - x, p.y - y) > 26)) trees.push({ x, y });
  }
  return trees.sort((a, b) => a.y - b.y);
}
const nearest = (points, at) => points.reduce((best, p) => (Math.hypot(p.x - at.x, p.y - at.y) < Math.hypot(best.x - at.x, best.y - at.y) ? p : best));
paintLand(oldLand.getContext('2d'), {
  width: 1280,
  height: 720,
  road: [CASTLES[0], ...ROAD.filter((_, i) => i % 4 === 0), CASTLES[1]],
  roadWidth: ROAD_WIDTH,
  river: RIVER,
  bridge: { at: roadPosition(0, LANE_LENGTH / 2), angle: roadAngle(0.5) },
  paths: PLOTS.map((plot) => [plot, nearest(ROAD, plot)]),
  trees: forest(),
  meadow: MEADOW,
});

function drawScene() {
  if (!scene.seen && !query.has('at')) return;
  const g = scene.getContext('2d');
  g.setTransform(1.5, 0, 0, 1.5, 0, 0);
  g.imageSmoothingQuality = 'high';
  if (oldScene) g.drawImage(oldLand, 0, 0, 1280, 720);
  else if (newLand.complete) g.drawImage(newLand, 0, 0, 1280, 720);
  const paint = oldScene ? drawCurrent : drawNew;
  const time = now();
  const all = PLACED.map(([folder, level, p]) => ({ folder, level, x: p.x, y: p.y, movement: 'idle', way: 1, phase: (time / 2) % 1 }));
  // Both armies walk to the bridge, fight there, and start again.
  const L = ROAD[ROAD.length - 1].x - ROAD[0].x;
  const round = time % 26;
  ARMY.forEach(([folder, level], i) => {
    for (const player of [0, 1]) {
      const { movements, stride } = set[`${folder}/${level}`];
      const goal = 0.455 - Math.floor(i / 2) * 0.052;
      // Those behind start later, so they arrive one after another.
      const share = Math.min(goal, 0.02 + (62 * round) / L - Math.floor(i / 2) * 0.052);
      if (share < 0.03) continue;
      const walking = share < goal;
      const at = roadPosition(player, share * LANE_LENGTH, (i % 2 ? 17 : -17) + (player ? 5 : 0));
      const key = folder === 'champion' && player ? 'champion-enemy' : folder;
      const t = time + i * 0.37 + player * 0.6;
      const long = movements.attack.seconds + 0.25;
      const phase = walking ? ((share * L) / stride) % 1 : Math.min(0.999, (t % long) / movements.attack.seconds);
      all.push({ folder: key, level, x: at.x, y: at.y, movement: walking ? 'walk' : 'attack', way: player ? -1 : 1, phase, ring: player });
    }
  });
  ['fire', 'water', 'earth', 'air'].forEach((e, i) => {
    for (const side of [-1, 1]) all.push({ folder: `${e}-gatherer`, level: 1, x: PLACES[e].x + side * 48, y: PLACES[e].y + 22, movement: 'work', way: -side, phase: ((time + i * 0.4 + side * 0.3) / 1.6 + 1) % 1, ring: 0 });
  });
  all.sort((a, b) => a.y - b.y);
  for (const one of all) {
    g.save();
    g.translate(one.x, one.y);
    if (one.ring !== undefined) {
      g.fillStyle = one.ring ? '#e8404855' : '#4aa3ff55';
      g.strokeStyle = one.ring ? '#ff6a5c' : '#7cc4ff';
      g.lineWidth = 2;
      g.beginPath();
      g.ellipse(0, 0, one.folder.endsWith('gatherer') ? 14 : 22, one.folder.endsWith('gatherer') ? 5 : 7.5, 0, 0, 7);
      g.fill();
      g.stroke();
    }
    g.scale(one.way, 1);
    paint(g, one.folder, one.level, one.movement, one.phase);
    g.restore();
  }
}
pictures.push(drawScene);

// ---------- Buttons ----------
const controls = document.getElementById('controls');
function choice(label, key, options) {
  const box = document.createElement('div');
  const name = document.createElement('span');
  name.textContent = label;
  box.append(name);
  for (const [value, text] of options) {
    const button = document.createElement('button');
    button.textContent = text;
    const show = () => button.setAttribute('aria-pressed', String(state[key] === value));
    button.addEventListener('click', () => {
      state[key] = value;
      window.dispatchEvent(new window.Event('chosen'));
    });
    window.addEventListener('chosen', show);
    show();
    box.append(button);
  }
  controls.append(box);
}
choice('Level of the fighter', 'level', [[1, '1'], [2, '2'], [3, '3']]);
choice('Movement', 'movement', [['all', 'All'], ['idle', 'Stand'], ['walk', 'Walk'], ['attack', 'Attack']]);
choice('Size', 'size', [[1, 'Game'], [2, 'Double'], [3, 'Triple']]);
choice('Ground', 'land', [['grass', 'Grass'], ['road', 'Road'], ['night', 'Night']]);
choice('Speed', 'speed', [[1, 'Full'], [0.25, 'Slow']]);
choice('Facing', 'way', [[1, 'Right'], [-1, 'Left']]);
const swap = document.createElement('button');
swap.textContent = oldScene ? 'Show the new art' : "Show today's art";
swap.addEventListener('click', () => {
  oldScene = !oldScene;
  swap.textContent = oldScene ? 'Show the new art' : "Show today's art";
});
scene.before(swap);
swap.style.marginBottom = '10px';

const start = performance.now();
(function loop() {
  for (const paint of pictures) paint();
  // A still picture only needs time until everything has loaded.
  if (!query.has('at') || performance.now() - start < 8000) requestAnimationFrame(loop);
})();
