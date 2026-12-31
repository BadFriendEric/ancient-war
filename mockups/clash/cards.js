// The three choices, laid out exactly as in `AscensionChoice.ts`.
import { addPowerIcon, KIND_NAMES, POWER_INFO, powerEffect } from '../../src/render/powerInfo.ts';
import { DEFAULT_RULES } from '../../src/sim/index.ts';

const OFFER = { active: 'heavyStrike', passive: 'warleader', wildCard: 'harvest' };
export const OFFERED = Object.values(OFFER);
const hex = (color) => `#${color.toString(16).padStart(6, '0')}`;
const icon = (power) => addPowerIcon({ add: { polygon: (_x, _y, points, color) => ({ points, color: hex(color) }) } }, power);

/** `rise` from 0 to 1: how far they have come up. `left`: how much time is left, from 1 to 0. */
export function drawCards(g, rise, left, chosen = null) {
  if (rise <= 0) return;
  g.save();
  g.translate(0, (1 - rise) * 320);
  g.fillStyle = '#14161c';
  g.fillRect(0, 412, 1280, 320);
  g.textAlign = 'center';
  g.textBaseline = 'top';
  const text = (value, x, y, size, color = '#e8e3d8') => {
    g.font = `${size}px system-ui, sans-serif`;
    g.fillStyle = color;
    g.fillText(value, x, y);
  };
  text('Your champion arrives. Choose one:', 640, 417, 34);
  g.fillStyle = '#f0c04a';
  g.fillRect(640 - 605 * left, 459, 1210 * left, 8);
  Object.entries(OFFER).forEach(([kind, power], i) => {
    const x = 640 + (i - 1) * 410;
    const info = POWER_INFO[power];
    g.globalAlpha = chosen === null || chosen === i ? 1 : 0.35;
    g.fillStyle = '#37415a';
    g.fillRect(x - 191, 476, 382, 236);
    g.strokeStyle = hex(info.color);
    g.lineWidth = chosen === i ? 8 : 4;
    g.strokeRect(x - 191, 476, 382, 236);
    const { points, color } = icon(power);
    g.save();
    g.translate(x - 182, 482);
    g.scale(0.75, 0.75);
    g.fillStyle = color;
    g.beginPath();
    for (let k = 0; k < points.length; k += 2) g.lineTo(points[k], points[k + 1]);
    g.fill();
    g.restore();
    text(KIND_NAMES[kind], x, 480, 24, '#b8bfcc');
    text(info.name, x, 506, 34);
    text(powerEffect(power, { growth: 0, passives: [] }, DEFAULT_RULES), x, 552, 26, '#f0c04a');
    text(info.summary, x, 588, 24);
    text(`+ ${info.pro}`, x, 632, 24, '#8fe39a');
    text(`\u2212 ${info.con}`, x, 666, 24, '#ff9c8a');
  });
  g.restore();
  g.textBaseline = 'alphabetic';
}

/** Both choices, each below the champion it belongs to. */
export function drawReveal(g, own, enemy, rise) {
  if (rise <= 0) return;
  g.save();
  g.translate(0, (1 - rise) * 320);
  g.fillStyle = '#14161c';
  g.fillRect(0, 412, 1280, 320);
  g.textAlign = 'center';
  g.textBaseline = 'top';
  const text = (value, x, y, size, color = '#e8e3d8') => {
    g.font = `${size}px system-ui, sans-serif`;
    g.fillStyle = color;
    g.fillText(value, x, y);
  };
  text('Both have chosen', 640, 417, 34);
  [own, enemy].forEach((power, player) => {
    const x = 640 + (player ? 300 : -300);
    const info = POWER_INFO[power];
    g.fillStyle = '#37415a';
    g.fillRect(x - 191, 476, 382, 200);
    g.lineWidth = 8;
    g.strokeStyle = player ? '#b5483a' : '#6fa9c4';
    g.strokeRect(x - 191, 476, 382, 200);
    const { points, color } = icon(power);
    g.save();
    g.translate(x - 176, 492);
    g.scale(0.75, 0.75);
    g.fillStyle = color;
    g.beginPath();
    for (let k = 0; k < points.length; k += 2) g.lineTo(points[k], points[k + 1]);
    g.fill();
    g.restore();
    text(player ? 'Enemy' : 'You', x, 490, 24, '#b8bfcc');
    text(info.name, x, 520, 34);
    text(powerEffect(power, { growth: 0, passives: [] }, DEFAULT_RULES), x, 570, 26, '#f0c04a');
    text(info.summary, x, 612, 24);
  });
  g.restore();
  g.textBaseline = 'alphabetic';
}
