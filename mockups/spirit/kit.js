// What the drawings on this page share. Coordinates are in units around 0,0, with a dark edge like the symbols in the game.
import { blob, css, disc, line, mix, poly, tube } from '../../src/render/drawings/draw.ts';
import { PALETTES } from '../../src/render/drawings/drawFigure.ts';
import { drawIcon } from '../../src/render/drawings/icons.ts';

export { blob, css, disc, drawIcon, line, mix, poly, tube };
export const TAU = Math.PI * 2;
export const EDGE = '#14161c';
export const BONE = '#fbf0d8';
export const ELEMENTS = ['fire', 'water', 'earth', 'air'];
export const NAMES = { fire: 'Fire', water: 'Water', earth: 'Earth', air: 'Air' };
/** From light to dark. */
export const PAINT = {
  fire: { light: '#ffd27a', main: '#ff6a24', mid: '#d63a1e', deep: '#5a1518', glow: PALETTES.fire.glow },
  water: { light: '#c6f1ff', main: '#3f9df0', mid: '#2467b6', deep: '#14306a', glow: PALETTES.water.glow },
  earth: { light: '#e2f79a', main: '#8dbb42', mid: '#5f8636', deep: '#2b4029', glow: PALETTES.earth.glow },
  air: { light: '#ffffff', main: '#c9f2e7', mid: '#7cc2bd', deep: '#245a60', glow: PALETTES.air.glow },
  gold: { light: '#fff3c4', main: '#f0c04a', mid: '#c98a24', deep: '#5c3a10' },
  wild: { light: '#f0d9ff', main: '#a877f2', mid: '#7443c4', deep: '#2f1a55' },
};
export const both = (paint) => { paint(-1); paint(1); };

/** `calm` stops whatever moves without a reason. */
export const motion = { calm: false };
export const wave = (time, k = 0) => (motion.calm ? 0 : Math.sin(time * Math.PI + k));

export function at(g, x, y, scale, paint, turn = 0) {
  g.save();
  g.translate(x, y);
  g.rotate(turn);
  if (Array.isArray(scale)) g.scale(...scale);
  else g.scale(scale, scale);
  paint();
  g.restore();
}
export function fill(g, path, color, alpha = 1) {
  g.fillStyle = css(color, alpha);
  g.fill(path);
}
/** A dark edge, then the shape. */
export function cut(g, path, color, edge = 5) {
  g.lineJoin = g.lineCap = 'round';
  g.lineWidth = edge;
  g.strokeStyle = EDGE;
  g.stroke(path);
  fill(g, path, color);
}
/** The same with details that can't leave the shape. */
export function inside(g, path, paint) {
  g.save();
  g.clip(path);
  paint();
  g.restore();
}
export function stroke(g, points, color, width, alpha = 1) {
  g.lineJoin = g.lineCap = 'round';
  g.lineWidth = width;
  g.strokeStyle = css(color, alpha);
  g.stroke(line(points));
}
export function glow(g, x, y, r, color, alpha) {
  const made = g.createRadialGradient(x, y, 0, x, y, r);
  made.addColorStop(0, css(color, alpha));
  made.addColorStop(0.5, css(color, alpha * 0.4));
  made.addColorStop(1, css(color, 0));
  g.fillStyle = made;
  g.fillRect(x - r, y - r, r * 2, r * 2);
}
