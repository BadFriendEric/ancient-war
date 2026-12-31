/* global document, location, URLSearchParams, requestAnimationFrame, performance, devicePixelRatio, IntersectionObserver */
// Today's Beast Cloaks beside three possible new versions, large and as large as in the game.
import { drawFigure } from '../../src/render/drawings/drawFigure.ts';
import { drawLevelLodge } from '../../src/render/drawings/levelLodges.ts';
import { drawUnit } from '../../src/render/drawings/levelUnits.ts';
import { poseOf } from '../../src/render/drawings/poses.ts';
import { drawSite } from '../../src/render/drawings/sites.ts';
import { drawDancer2 } from './dancer.js';
import { drawLodge2, drawSite2 } from './places.js';

const VERSIONS = {
  today: ['Today', 'Version 1, as it is in the game now.'],
  crafted: [
    'A: Fine craft',
    'The same hunter, lodge and mountain, made with more care. Layered hides, real bone, sewn seams, light from the fire.',
  ],
  wild: [
    'B: Whole beast',
    'They wear the whole animal: fur, tail, claws, and a face between open jaws. You walk into the lodge through its mouth.',
  ],
  embers: [
    'C: Ember marks',
    'Burnt, dark hides with patterns that glow. It keeps the dark mood you liked in Moonlit Ink, without the outlines.',
  ],
};
const SECONDS = { idle: 2, walk: 1, attack: 1 };
const query = new URLSearchParams(location.search);
const state = {
  move: query.get('move') ?? 'all',
  speed: +(query.get('speed') ?? 1),
  size: 'large',
};
// For screenshots: ?t=0.5 stops the time.
const stopped = query.has('t') ? +query.get('t') : null;

const dancer = (g, version, move, phase) =>
  version === 'today'
    ? drawUnit(g, 'melee', 1, move, phase, phase * SECONDS[move])
    : drawDancer2(g, version, move, phase);
const site = (g, version, time) =>
  version === 'today' ? drawSite(g, 'fire', time) : drawSite2(g, version, time);
const lodge = (g, version, time) =>
  version === 'today' ? drawLevelLodge(g, 'melee', 1, time) : drawLodge2(g, version, time);

/** Which movement shows, and how far it is. */
function moment(time, wanted) {
  if (wanted === 'attack') {
    const t = time % 1.4;
    return t < 0.9 ? ['attack', t / 0.9] : ['idle', ((t - 0.9) / 2) % 1];
  }
  if (wanted !== 'all') return [wanted, (time / SECONDS[wanted]) % 1];
  const t = time % 7.8;
  if (t < 2) return ['idle', t / 2];
  if (t < 5) return ['walk', (t - 2) % 1];
  return (t - 5) % 1.4 < 0.9
    ? ['attack', ((t - 5) % 1.4) / 0.9]
    : ['idle', (((t - 5) % 1.4) - 0.9) / 2];
}

const boards = [];
const looking = new IntersectionObserver(
  (entries) => entries.forEach(({ target, isIntersecting }) => (target.seen = isIntersecting)),
  { rootMargin: '150px' },
);
function board(parent, w, h, paint, caption) {
  const figure = document.createElement('figure');
  const canvas = document.createElement('canvas');
  canvas.style.aspectRatio = `${w} / ${h}`;
  figure.append(canvas);
  if (caption)
    figure.append(Object.assign(document.createElement('figcaption'), { textContent: caption }));
  parent.append(figure);
  canvas.seen = true;
  if (stopped === null) looking.observe(canvas);
  boards.push((time) => {
    if (!canvas.seen) return;
    const wide = Math.round(canvas.clientWidth * Math.min(2, devicePixelRatio || 1));
    if (canvas.width !== wide) [canvas.width, canvas.height] = [wide, Math.round((wide * h) / w)];
    const g = canvas.getContext('2d');
    g.setTransform(wide / w, 0, 0, wide / w, 0, 0);
    paint(g, time);
  });
}
function at(g, x, y, scale, paint) {
  g.save();
  g.translate(x, y);
  g.scale(scale, scale);
  paint();
  g.restore();
}
const [GRASS, ROAD] = ['#86b055', '#cfb184'];
const shadow = (g, x, y, w) => {
  g.fillStyle = '#1a162655';
  g.beginPath();
  g.ellipse(x, y, w, w * 0.26, 0, 0, 7);
  g.fill();
};
const cover = (g, color, w, h) => {
  g.fillStyle = color;
  g.fillRect(0, 0, w, h);
};

for (const [version, [title, text]] of Object.entries(VERSIONS)) {
  const section = document.createElement('section');
  section.innerHTML = `<h2>${title}</h2><p>${text}</p>`;
  const row = document.createElement('div');
  row.className = 'row';
  section.append(row);
  document.getElementById('versions').append(section);
  board(
    row,
    400,
    400,
    (g, time) => {
      cover(g, GRASS, 400, 400);
      g.fillStyle = ROAD;
      g.fillRect(0, 316, 400, 84);
      const [move, phase] = moment(time, state.move);
      shadow(g, 170, 352, 58);
      at(g, 170, 352, 1.4, () => dancer(g, version, move, phase));
    },
    'Ember Dancer, level 1',
  );
  board(
    row,
    400,
    400,
    (g, time) => {
      cover(g, GRASS, 400, 400);
      at(g, 200, 320, 1.42, () => site(g, version, time));
    },
    'Fire site',
  );
  board(
    row,
    400,
    400,
    (g, time) => {
      cover(g, GRASS, 400, 400);
      at(g, 200, 330, 1.14, () => lodge(g, version, time));
    },
    'Lodge of the Ember Dancer, level 1',
  );
}

// ---------- As large as in the game ----------
const small = document.getElementById('small');
for (const [version, [title]] of Object.entries(VERSIONS)) {
  let shapes = null;
  board(
    small,
    640,
    300,
    (g, time) => {
      cover(g, GRASS, 640, 300);
      g.fillStyle = ROAD;
      g.fillRect(0, 212, 640, 88);
      at(g, 90, 118, 0.52, () => site(g, version, time));
      [
        [-57, 4],
        [57, 4],
        [-31, 21],
      ].forEach(([dx, dy], k) =>
        at(g, 90 + dx, 118 + dy, 0.36, () => {
          if (dx > 0) g.scale(-1, 1);
          const phase = (time / 2 + k * 0.37) % 1;
          drawFigure(g, 'gatherer', poseOf('gatherer', 'attack', phase, phase * 2), 'fire');
        }),
      );
      at(g, 268, 126, 0.35, () => lodge(g, version, time));
      // A few on the road, and two that fight.
      [
        [40, 262, 0],
        [102, 278, 0.3],
        [160, 258, 0.6],
      ].forEach(([x, y, late]) => {
        shadow(g, x, y, 21);
        at(g, x, y, 0.455, () => dancer(g, version, 'walk', (time + late) % 1));
      });
      shadow(g, 262, 270, 21);
      at(g, 262, 270, 0.455, () => dancer(g, version, ...moment(time, 'attack')));
      shadow(g, 362, 270, 21);
      at(g, 362, 270, 0.455, () => {
        g.scale(-1, 1);
        dancer(g, version, ...moment(time + 0.7, 'attack'));
      });
      // Black shapes.
      g.fillStyle = '#e6dfd2';
      g.fillRect(420, 0, 220, 300);
      if (shapes === null) {
        // Only once, because reading pixels is slow.
        shapes = document.createElement('canvas');
        [shapes.width, shapes.height] = [660, 900];
        const s = shapes.getContext('2d');
        s.scale(3, 3);
        black(s, 46, 122, 0.4, () => dancer(ink, version, 'idle', 0.2));
        black(s, 142, 122, 0.4, () => dancer(ink, version, 'attack', 0.47));
        black(s, 54, 264, 0.38, () => site(ink, version, 0.4));
        black(s, 162, 264, 0.32, () => lodge(ink, version, 0.4));
      }
      g.drawImage(shapes, 420, 0, 220, 300);
      black(g, 582, 264, 0.32, () => lodge(ink, version, 0.4));
    },
    title,
  );
}
const inkCanvas = document.createElement('canvas');
const ink = inkCanvas.getContext('2d', { willReadFrequently: true });
function black(g, x, y, scale, paint) {
  const [w, h, k] = [190, 130, 3];
  [inkCanvas.width, inkCanvas.height] = [w * k, h * k];
  ink.setTransform(k * scale, 0, 0, k * scale, (w / 2) * k, (h - 14) * k);
  paint();
  const data = ink.getImageData(0, 0, w * k, h * k);
  // Without the light in the air.
  for (let i = 0; i < data.data.length; i += 4) {
    data.data[i + 3] = Math.max(0, Math.min(255, (data.data[i + 3] - 170) * 4));
    data.data[i] = data.data[i + 1] = data.data[i + 2] = 20;
  }
  ink.putImageData(data, 0, 0);
  g.drawImage(inkCanvas, x - w / 2, y - h + 14, w, h);
}

function buttons(id, key, options) {
  options.forEach(([value, text]) => {
    const button = Object.assign(document.createElement('button'), { textContent: text });
    button.show = () => button.setAttribute('aria-pressed', String(state[key] === value));
    button.onclick = () => {
      state[key] = value;
      document.querySelectorAll('button').forEach((one) => one.show());
    };
    button.show();
    document.getElementById(id).append(button);
  });
}
buttons('moves', 'move', [
  ['all', 'All movements'],
  ['idle', 'Standing'],
  ['walk', 'Walking'],
  ['attack', 'Attack'],
]);
buttons('speeds', 'speed', [
  [1, 'Game speed'],
  [0.3, 'Slow'],
]);

let [clock, last] = [0, performance.now()];
function tick(now) {
  // The first frame may have started before this script.
  clock += (Math.max(0, now - last) / 1000) * state.speed;
  last = now;
  boards.forEach((paint) => paint(stopped ?? clock));
  if (stopped === null) requestAnimationFrame(tick);
}
requestAnimationFrame(tick);
