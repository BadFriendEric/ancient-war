// Shared by all pages of this throwaway mockup.
import { blob, disc, mix, Pen, poly, tube } from '../../src/render/drawings/draw.ts';
import { BONE, BUILDS, drawFigure, GOLD, HOLLOW, PALETTES, ROCK, WOOD } from '../../src/render/drawings/drawFigure.ts';
import { poseOf } from '../../src/render/drawings/poses.ts';
import { PICTURES } from '../../src/render/drawings/sparks.ts';

export { blob, BONE, disc, drawFigure, GOLD, HOLLOW, mix, PALETTES, Pen, poly, poseOf, ROCK, tube, WOOD };
export const TAU = Math.PI * 2;
export const lit = { glow: true };
export const bright = { bright: true };
export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const ease = (t) => 1 - (1 - clamp(t)) ** 3;
export const KINDS = ['fire', 'water', 'earth', 'air', 'mixed'];
export const KIND_NAMES = { fire: 'Fire', water: 'Water', earth: 'Earth', air: 'Air', mixed: 'Fire + Air' };
export const elementsOf = (kind) => (kind === 'mixed' ? ['fire', 'air'] : [kind]);
export const glowOf = (kind, i = 0) => { const e = elementsOf(kind); return PALETTES[e[i % e.length]].glow; };
/** The size of a gatherer, a building and a unit in the game. */
export const SIZE = { gatherer: 0.31, building: 0.37, castle: 0.39, unit: 0.35 * 1.3 };

export function at(g, x, y, scale, paint, turn = 0, alpha = 1) {
  g.save();
  g.translate(x, y);
  g.rotate(turn);
  g.scale(scale, scale);
  g.globalAlpha *= alpha;
  paint();
  g.restore();
}

const pictures = new Map(PICTURES.map((p) => [p.name, p]));
export function pic(g, name, x, y, scale = 1, turn = 0, alpha = 1, flat = 1) {
  g.save();
  g.translate(x, y);
  g.scale(1, flat);
  g.rotate(turn);
  g.scale(scale, scale);
  g.globalAlpha *= clamp(alpha);
  pictures.get(name).paint(g);
  g.restore();
}

/** An element coming out of the ground. `t` from 0 to 1. */
export function bloom(g, element, x, y, scale, t) {
  if (t < 0 || t >= 1) return;
  if (element === 'earth') pic(g, `rock${Math.round(x + 999) % 3}`, x, y, scale * Math.min(1, t * 7, (1 - t) * 4));
  else pic(g, `${element}-bloom${Math.floor(t * 6)}`, x, y, scale, 0, (1 - t) * 4);
}

/** Pieces that fly out and fall. The same every time, so that it can be drawn at any moment. */
export function burst(g, kind, x, y, count, reach, t) {
  if (t < 0 || t >= 1) return;
  for (let i = 0; i < count; i++) {
    const e = elementsOf(kind)[i % elementsOf(kind).length];
    const a = i * 2.4;
    const far = reach * (0.45 + ((i * 37) % 55) / 100) * ease(t);
    pic(g, `${e}-${i % 3 ? 'shard' : 'streak'}`, x + Math.cos(a) * far, y + Math.sin(a) * far * 0.8 + t * t * reach * 0.5, 1.7 * (1 - t * 0.7), a, (1 - t) * 2.5);
  }
}

/** Motes that rise slowly. */
export function motes(g, kind, x, y, width, height, count, time, size = 1) {
  const pen = new Pen(g);
  for (let i = 0; i < count; i++) {
    const t = (time * 0.4 + i / count) % 1;
    const glow = glowOf(kind, i);
    const px = x + Math.sin(i * 2.4 + t * 3) * width;
    pen.fill(disc(px, y - t * height, 7 * size * Math.sin(t * Math.PI)), glow[2], lit);
    pen.fill(disc(px, y - t * height, 3.6 * size * Math.sin(t * Math.PI)), glow[0], lit);
  }
}

export function shadow(g, x, y, w) {
  g.fillStyle = '#1a162655';
  g.fill(disc(x, y, w, w * 0.22));
}

const NO_FRAME = () => undefined;
/** A gatherer with something behind it, on its head and in front of it. */
export function gatherer(g, element, time, { action = 'idle', back = NO_FRAME, behindHead = NO_FRAME, onHead = NO_FRAME, front = NO_FRAME, angry = false } = {}) {
  const pose = { ...poseOf('gatherer', action, (time / (action === 'idle' ? 2 : 1)) % 1, time), angry };
  const b = BUILDS.gatherer;
  const hip = [pose.x * b.leg * 0.9, -b.leg * pose.crouch - b.foot * 0.35];
  const [dx, dy] = [b.shoulders * 0.05, -b.torso * 0.95];
  const headAt = [hip[0] + dx * Math.cos(pose.lean) - dy * Math.sin(pose.lean), hip[1] + dx * Math.sin(pose.lean) + dy * Math.cos(pose.lean)];
  const pen = new Pen(g);
  const head = (paint) => at(g, headAt[0] * b.scale, headAt[1] * b.scale, 1.45 * b.scale, () => paint(pen, time), pose.lean * 0.45 + pose.head);
  back(pen, time);
  head(behindHead);
  drawFigure(g, 'gatherer', pose, element);
  head(onHead);
  front(pen, time);
}

/** A patch of the real game, so that sizes and colours can be judged. */
export function meadow(g, x, y, w, h) {
  g.save();
  g.beginPath();
  g.roundRect(x, y, w, h, 14);
  g.fillStyle = '#8fb95c';
  g.fill();
  g.clip();
  g.fillStyle = '#86b055';
  for (let i = 0; i < 9; i++) g.fill(disc(x + ((i * 97) % w), y + ((i * 61) % h), 34, 10));
  g.restore();
}

export function label(g, text, x, y, { size = 20, color = '#f5ecdd', align = 'center', weight = 600 } = {}) {
  g.font = `${weight} ${size}px system-ui, sans-serif`;
  g.fillStyle = color;
  g.textAlign = align;
  g.fillText(text, x, y);
}

/** Lightning from one point to another. The same seed gives the same shape. */
export function bolt(g, from, to, width, seed, alpha = 1, colors = ['#fff2cf', '#ffc04a', '#ff6a1f']) {
  const points = [from];
  const steps = Math.max(4, Math.round(Math.hypot(to[0] - from[0], to[1] - from[1]) / 26));
  const [nx, ny] = [-(to[1] - from[1]), to[0] - from[0]];
  const long = Math.hypot(nx, ny) || 1;
  for (let i = 1; i < steps; i++) {
    const k = i / steps;
    const off = (i % 2 ? 1 : -1) * (7 + ((seed * 31 + i * 17) % 13));
    points.push([from[0] + (to[0] - from[0]) * k + (nx / long) * off, from[1] + (to[1] - from[1]) * k + (ny / long) * off]);
  }
  points.push(to);
  g.save();
  g.globalAlpha *= clamp(alpha);
  g.lineJoin = 'miter';
  g.lineCap = 'round';
  for (const [size, color] of [[1, colors[2]], [0.6, colors[1]], [0.26, colors[0]]]) {
    g.lineWidth = width * size;
    g.strokeStyle = color;
    g.beginPath();
    points.forEach(([px, py], i) => (i ? g.lineTo(px, py) : g.moveTo(px, py)));
    g.stroke();
  }
  g.restore();
}
