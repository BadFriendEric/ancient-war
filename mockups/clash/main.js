/* global document, location, URLSearchParams, addEventListener, performance, requestAnimationFrame */
// The page: three designs, three stagings and three locks. Throwaway, to choose from.
import { DESIGNS, drawChampion, LIGHT, STAND } from './champion.js';
import { drawFigure } from '../../src/render/drawings/drawFigure.ts';
import { poseOf } from '../../src/render/drawings/poses.ts';
import { drawCards } from './cards.js';
import { drawLock, LOCKS, SCENES, SECONDS } from './stagings.js';
import { at, label } from '../evolving/common.js';

const [W, H] = [1280, 720];
const canvas = document.querySelector('canvas');
const g = canvas.getContext('2d');
const $ = (id) => document.getElementById(id);
const asked = new URLSearchParams(location.hash.slice(1));
const state = { page: 'designs', design: 'mask', scene: 'tear', drawn: false, speed: 1, playing: true, t: 0, ...Object.fromEntries(asked) };
state.drawn = state.drawn === true || state.drawn === 'true';
state.speed = Number(state.speed);
if (asked.has('t')) state.playing = false;
state.t = Number(state.t);

const PAGES = { designs: 'The champion', scenes: 'The 3 seconds', locked: 'Above the choices' };
const LOCK_SECONDS = 7;
const length = () => (state.page === 'scenes' ? SECONDS : LOCK_SECONDS);

function buttons(nav, options, key, onPick = () => undefined) {
  nav.replaceChildren(
    ...Object.entries(options).map(([value, name]) => {
      const button = document.createElement('button');
      button.textContent = name;
      button.setAttribute('aria-pressed', String(String(state[key]) === value));
      button.onclick = () => {
        state[key] = typeof state[key] === 'boolean' ? value === 'true' : typeof state[key] === 'number' ? Number(value) : value;
        onPick();
        layout();
      };
      return button;
    }),
  );
}
const names = (things) => Object.fromEntries(Object.entries(things).map(([id, { name }]) => [id, name]));

function layout() {
  const again = () => {
    state.t = 0;
    state.playing = true;
  };
  buttons($('pages'), PAGES, 'page', again);
  $('designs').hidden = state.page === 'scenes' && !state.drawn;
  buttons($('designs'), names(DESIGNS), 'design');
  $('scenes').hidden = state.page === 'designs';
  buttons($('scenes'), names(state.page === 'locked' ? LOCKS : SCENES), 'scene', again);
  $('looks').hidden = state.page !== 'scenes';
  buttons($('looks'), { false: 'Rough sketch', true: 'With a design' }, 'drawn');
  $('player').hidden = state.page === 'designs';
  buttons($('speeds'), { 1: 'Full speed', 0.5: 'Half', 0.25: 'Quarter', 0.1: 'Tenth' }, 'speed');
  $('bar').max = length();
  $('note').textContent = state.page === 'designs' ? DESIGNS[state.design].note : state.page === 'locked' ? LOCKS[state.scene].note : SCENES[state.scene].note;
}

function step(frames) {
  state.playing = false;
  state.t = Math.min(length(), Math.max(0, Math.round(state.t * 30 + frames) / 30));
}
$('play').onclick = () => {
  if (state.t >= length()) state.t = 0;
  state.playing = !state.playing;
};
$('again').onclick = () => {
  state.t = 0;
  state.playing = true;
};
$('back').onclick = () => step(-1);
$('next').onclick = () => step(1);
$('bar').oninput = () => {
  state.playing = false;
  state.t = Number($('bar').value);
};
addEventListener('keydown', (event) => {
  if (event.key === 'ArrowLeft') step(-1);
  else if (event.key === 'ArrowRight') step(1);
  else return;
  event.preventDefault();
});

/** The same champion on the road, to check that it is recognisable. */
function onTheRoad(x, y, player, scale) {
  at(g, x, y, 1, () => {
    g.scale(player ? -scale : scale, scale);
    drawFigure(g, 'champion', poseOf('champion', 'idle', 0.2, 0.3));
  });
}

function designs(time) {
  // Each half of the picture: calm on the outside, taunting in the large view.
  for (const player of [0, 1]) {
    g.save();
    g.beginPath();
    g.rect(player * 640, 0, 640, H);
    g.clip();
    if (player) {
      g.translate(W, 0);
      g.scale(-1, 1);
    }
    const back = g.createRadialGradient(330, 330, 40, 330, 330, 620);
    back.addColorStop(0, LIGHT[player].dark);
    back.addColorStop(1, '#0b0713');
    g.fillStyle = back;
    g.fillRect(0, 0, 640, H);
    const cycle = (time * 0.4 + player * 0.5) % 1;
    const roar = Math.max(0, Math.sin(cycle * Math.PI * 2)) ** 0.7;
    const pose = { ...STAND, lean: 0.05 + roar * 0.1, head: -0.1 * roar, roar, flare: roar, near: [-58, 30 - roar * 8], staff: -1.75, legs: false };
    const scale = 2.3;
    at(g, 330, 700, 1, () => {
      g.scale(scale, scale);
      drawChampion(g, state.design, player, pose, time);
    });
    g.restore();
  }
  onTheRoad(66, 690, 0, 0.455);
  onTheRoad(W - 66, 690, 1, 0.455);
  label(g, 'On the road', 66, 712, { size: 24 });
  label(g, 'On the road', W - 66, 712, { size: 24 });
}

let before = performance.now();
let clock = asked.has('t') ? state.t : 0;
function frame(now) {
  const elapsed = Math.min(0.1, (now - before) / 1000);
  before = now;
  if (!asked.has('t')) clock += elapsed;
  if (state.playing && state.page !== 'designs') {
    state.t += elapsed * state.speed;
    if (state.t >= length()) {
      state.t = state.page === 'locked' ? 0 : length();
      state.playing = state.page === 'locked';
    }
  }
  $('bar').value = state.t;
  $('play').textContent = state.playing ? 'Pause' : 'Play';
  $('time').textContent = `${state.t.toFixed(2)} s`;
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.globalAlpha = 1;
  g.fillStyle = '#0b0713';
  g.fillRect(0, 0, W, H);
  if (state.page === 'designs') designs(clock);
  else if (state.page === 'scenes') SCENES[state.scene].draw(g, state.t, state.drawn ? state.design : null);
  else {
    drawLock(g, state.scene, state.design, state.t, state.t > 5 ? (state.t - 5) / 2 : 0);
    drawCards(g, 1, 1 - state.t / LOCK_SECONDS, state.t > 3.5 ? 1 : null);
  }
  if (!asked.has('t')) requestAnimationFrame(frame);
  else document.title = 'ready';
}
layout();
requestAnimationFrame(frame);
