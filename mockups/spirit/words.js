// Powers with words: the three places at the lower right, and the name when one works.
import { at, disc, EDGE, fill, motion, PAINT } from './kit.js';
import { drawSymbol, kindOf } from './symbols.js';

const FONT = 'system-ui, sans-serif';
export function text(g, words, x, y, { size = 24, color = '#fff8e8', align = 'center', weight = 600, edge = 5, most } = {}) {
  g.font = `${weight} ${size}px ${FONT}`;
  g.textAlign = align; g.textBaseline = 'middle'; g.lineJoin = 'round';
  if (edge > 0) { g.lineWidth = edge; g.strokeStyle = EDGE; g.strokeText(words, x, y, most); }
  g.fillStyle = color; g.fillText(words, x, y, most);
}

/** The three places for powers, as large as today's buttons for Commands. Nobody has more than three powers. */
export const SLOT = { width: 148, height: 98 };
export const SLOTS = [[1122, 614], [966, 614], [810, 614]];
/** A Command is a button. Any other power only stands there, and can be tapped for an explanation. */
export function drawSlot(g, { id, element, name, status, ready }, lit = 0) {
  const { width, height } = SLOT;
  const command = kindOf(id) === 'command';
  if (command) {
    g.beginPath(); g.roundRect(0, 0, width, height, 14);
    g.fillStyle = ready ? '#3c5f3a' : '#2c2738'; g.fill();
    g.lineWidth = 4; g.strokeStyle = PAINT[element].main; g.stroke();
  }
  const x = command ? 38 : width / 2;
  at(g, x, 36, 0.62 * (1 + (motion.calm ? 0 : lit * 0.1)), () => { drawSymbol(g, id, element, lit); });
  if (command) text(g, status, 72, 37, { size: 24, align: 'left', color: ready ? '#fff8e8' : '#cfc8da', edge: 0, most: 70 });
  text(g, name, width / 2, 82, { size: 24, edge: command ? 0 : 5, most: width - 8, color: lit > 0.3 ? '#ffe08a' : '#fff8e8' });
}

/** The name rises where the power worked. `p` runs from 0 to 1. Calm: it only appears and goes. */
export function drawCall(g, { id, element, name }, x, y, p) {
  if (p <= 0 || p >= 1) return;
  g.save();
  g.globalAlpha = Math.min(1, p / 0.12, (1 - p) / 0.25);
  const up = motion.calm ? 12 : 26 * (1 - (1 - p) ** 2);
  const words = `${name}!`;
  g.font = `750 27px ${FONT}`;
  const half = g.measureText(words).width / 2;
  fill(g, disc(x, y - up, half + 50, 26), '#14161c', 0.28);
  at(g, x - half - 10, y - up, 0.36, () => { drawSymbol(g, id, element); });
  text(g, words, x + 14, y - up, { size: 27, weight: 750, color: '#ffe08a', edge: 6 });
  g.restore();
}
