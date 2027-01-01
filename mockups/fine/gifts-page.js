/* global document, requestAnimationFrame, location, URLSearchParams */
// Every unit with every gift it can have, and the baskets of the offering, drawn by the code of the game.
import { drawFineBasket } from '../../src/render/drawings/fine/baskets.ts';
import { drawFineUnit, secondsOf } from '../../src/render/drawings/fine/units.ts';

const UNITS = [
  ['melee', ['wellspring', 'stoneSkin', 'twinBlades']],
  ['ranged', ['kindle', 'wellspring', 'stoneSkin']],
  ['armored', ['kindle', 'wellspring', 'twinBlades']],
  ['antiArmor', ['kindle', 'stoneSkin', 'twinBlades']],
];
const ELEMENTS = ['fire', 'water', 'earth', 'air'];
const given = new URLSearchParams(location.search);
let action = given.get('action') ?? 'walk';
const frozen = given.has('at') ? Number(given.get('at')) : null;

const controls = document.getElementById('controls');
for (const name of ['idle', 'walk', 'attack']) {
  const button = document.createElement('button');
  button.textContent = name[0].toUpperCase() + name.slice(1);
  button.className = name === action ? 'on' : '';
  button.onclick = () => { action = name; for (const one of controls.children) one.className = one === button ? 'on' : ''; };
  controls.append(button);
}
const size = (id, w, h) => { const c = document.getElementById(id); c.width = w; c.height = h; return c.getContext('2d'); };
const big = { two: size('two', 1280, 590), three: size('three', 1280, 740) };
const shelf = size('baskets', 1280, 260);

function units(g, level, seconds, high) {
  g.clearRect(0, 0, 1280, 900);
  UNITS.forEach(([type, gifts], i) => [null, ...gifts].forEach((gift, k) => {
    const phase = (seconds / secondsOf(type, action)) % 1;
    const row = i < 2 ? 0 : 1;
    const x = 80 + (i % 2) * 650 + k * 158;
    const draw = (px, py, scale) => { g.save(); g.translate(px, py); g.scale(scale, scale); drawFineUnit(g, type, level, action, phase, gift); g.restore(); };
    draw(x, high * (row + 0.9), level === 3 ? 0.58 : 0.66);
  }));
  // As small as on a phone: 844 pixels wide instead of 1280.
  UNITS.forEach(([type, gifts], i) => [null, ...gifts].forEach((gift, k) => {
    const phase = (seconds / secondsOf(type, action)) % 1;
    g.save(); g.translate(60 + i * 318 + k * 76, high * 2 + 118); g.scale(0.3, 0.3); drawFineUnit(g, type, level, action, phase, gift); g.restore();
  }));
}
function frame(now) {
  const seconds = frozen ?? now / 1000;
  units(big.two, 2, seconds, 215);
  units(big.three, 3, seconds, 290);
  shelf.clearRect(0, 0, 1280, 260);
  ELEMENTS.forEach((element, i) => [0, 0.35, 0.75, 1].forEach((share, k) => {
    const put = (x, y, s) => { shelf.save(); shelf.translate(x, y); shelf.scale(s, s); drawFineBasket(shelf, element, share, seconds); shelf.restore(); };
    put(50 + i * 320 + k * 76, 130, 1.15);
    put(60 + k * 220 + i * 36, 230, 0.6);
  }));
  if (frozen === null) requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
