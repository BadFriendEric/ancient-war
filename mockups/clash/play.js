/* global document, location, URLSearchParams, addEventListener, performance, requestAnimationFrame */
// The page of "They meet": the whole first Ascension from start to end, as players would see it.
import { clamp, ease, label } from '../evolving/common.js';
import { drawCards, drawReveal, OFFERED } from './cards.js';
import { drawChampion, LIGHT, STAND } from './champion.js';
import { arrival, drawFirstClash, LENGTHS, roadAfter } from './first.js';

const [W, H] = [1280, 720];
const canvas = document.querySelector('canvas');
const g = canvas.getContext('2d');
const $ = (id) => document.getElementById(id);
const asked = new URLSearchParams(location.hash.slice(1));
const PARTS = [
  ['clash', 'Clash', 0],
  ['choosing', 'Choosing', LENGTHS.clash],
  ['reveal', 'Reveal', LENGTHS.clash + LENGTHS.choosing],
  ['road', 'Road', LENGTHS.clash + LENGTHS.choosing + LENGTHS.reveal],
];
const END = PARTS[3][2] + 1.5;
let t = Number(asked.get('t') ?? 0);
let playing = !asked.has('t');
let speed = 1;
let calm = asked.has('calm');
let compare = asked.has('compare');
let own = null;
const anyPower = () => OFFERED[Math.floor(Math.random() * OFFERED.length)];
/** For whoever doesn't choose in time. */
let fallback = anyPower();
let enemy = anyPower();

function buttons(nav, options, isOn, pick) {
  nav.replaceChildren(
    ...options.map(([value, name]) => {
      const button = document.createElement('button');
      button.textContent = name;
      if (isOn) button.setAttribute('aria-pressed', String(isOn(value)));
      button.onclick = () => {
        pick(value);
        layout();
      };
      return button;
    }),
  );
}
function restart(from = 0) {
  if (from < PARTS[1][2]) {
    own = null;
    fallback = anyPower();
    enemy = anyPower();
  }
  t = from;
  playing = true;
  compare = false;
}
function layout() {
  buttons($('version'), [[false, 'Full effects'], [true, 'Calm effects']], (value) => !compare && value === calm, (value) => {
    calm = value;
    restart();
  });
  const forms = document.createElement('button');
  forms.textContent = 'On the road or awakened';
  forms.setAttribute('aria-pressed', String(compare));
  forms.onclick = () => {
    compare = true;
    layout();
  };
  $('version').append(forms);
  buttons($('parts'), PARTS.map(([, name, at]) => [at, name]), null, restart);
  buttons($('speeds'), [[1, 'Full speed'], [0.5, 'Half'], [0.25, 'Quarter'], [0.1, 'Tenth']], (value) => value === speed, (value) => {
    speed = value;
  });
  $('player').hidden = compare;
}
const step = (frames) => {
  playing = false;
  t = clamp(Math.round(t * 30 + frames) / 30, 0, END);
};
$('play').onclick = () => {
  if (t >= END) restart();
  else playing = !playing;
};
$('back').onclick = () => step(-1);
$('next').onclick = () => step(1);
$('bar').max = END;
$('bar').oninput = () => {
  playing = false;
  t = Number($('bar').value);
};
$('whole').onclick = () => {
  // Not every phone can do this. Turning it sideways works there.
  void canvas.requestFullscreen?.().then(
    () => restart(),
    () => undefined,
  );
};
addEventListener('keydown', (event) => {
  if (event.key === 'ArrowLeft') step(-1);
  else if (event.key === 'ArrowRight') step(1);
  else return;
  event.preventDefault();
});
/** Choose like in the game. You can change your mind until time runs out. */
canvas.onpointerdown = (event) => {
  if (compare) return;
  const box = canvas.getBoundingClientRect();
  // In full screen, the picture has bars on two sides.
  const scale = Math.min(box.width / W, box.height / H);
  const x = (event.clientX - box.left - (box.width - W * scale) / 2) / scale;
  const y = (event.clientY - box.top - (box.height - H * scale) / 2) / scale;
  if (t >= END) restart();
  else if (t >= PARTS[1][2] && t < PARTS[2][2] && y > 472) own = OFFERED[clamp(Math.floor((x - 25) / 410), 0, 2)];
};

/** The permanent look next to the form that only the clash shows. */
function forms(time) {
  for (const [i, [player, power, name]] of [[0, 0, 'On the road'], [0, 1, 'Awakened'], [1, 1, 'Awakened'], [1, 0, 'On the road']].entries()) {
    const x = 160 + i * 320;
    g.save();
    g.beginPath();
    g.rect(i * 320, 0, 320, H);
    g.clip();
    const back = g.createRadialGradient(x, 380, 20, x, 380, 420);
    back.addColorStop(0, LIGHT[player].dark);
    back.addColorStop(1, '#0b0713');
    g.fillStyle = back;
    g.fillRect(i * 320, 0, 320, H);
    g.translate(x, 540);
    g.scale(player ? -1.22 : 1.22, 1.22);
    drawChampion(g, 'beast', player, { ...STAND, power, roar: power * 0.7, flare: 0.3 + power * 0.7 }, time, power * 0.3);
    g.restore();
    label(g, name, x, 700, { size: 26 });
  }
}

let before = performance.now();
const start = before;
function frame(now) {
  const elapsed = clamp((now - before) / 1000, 0, 0.1);
  before = now;
  if (playing && !compare) t += elapsed * speed;
  if (t >= END) {
    t = END;
    playing = false;
  }
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.globalAlpha = 1;
  g.fillStyle = '#0b0713';
  g.fillRect(0, 0, W, H);
  if (compare) forms((now - start) / 1000);
  else {
    const part = PARTS.findLast(([, , from]) => t >= from);
    const [phase, name, from] = part;
    $('time').textContent = `${name}, ${(t - from).toFixed(2)} s`;
    const mine = own ?? fallback;
    if (phase === 'road') {
      g.drawImage(roadAfter(), 0, 0);
      arrival(g, t - from + LENGTHS.reveal - 1.36, calm);
    } else {
      const progress = (t - from) / LENGTHS[phase];
      drawFirstClash(g, { phase, progress, own: phase === 'clash' ? null : mine, enemy: phase === 'reveal' ? enemy : null, calm });
      if (phase === 'clash') drawCards(g, ease((t - 2.45) / 0.5), 1);
      else if (phase === 'choosing') drawCards(g, 1, 1 - progress, own === null ? null : OFFERED.indexOf(own));
      else drawReveal(g, mine, enemy, 1 - ease((t - from - 1.05) / 0.3));
    }
  }
  $('bar').value = t;
  $('play').textContent = t >= END ? 'Replay' : playing ? 'Pause' : 'Play';
  requestAnimationFrame(frame);
}
layout();
// Paint the backgrounds now, so that the first clash doesn't stutter.
for (const [phase, progress] of [['clash', 0.1], ['clash', 0.5], ['reveal', 0.9]]) drawFirstClash(g, { phase, progress, own: OFFERED[0], enemy: OFFERED[1], calm: false });
before = performance.now();
requestAnimationFrame(frame);
