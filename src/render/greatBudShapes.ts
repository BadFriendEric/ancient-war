import type { GameObjects } from 'phaser';
import { luck } from './budShapes';
import { boltPoints } from './drawings/evolving';
import type { Point } from './map';

// Simple shapes for what the great buds and fruit of the Spirit Tree do. They stand in until there
// is real art, like those in `budShapes.ts`.

type Graphics = GameObjects.Graphics;
const TAU = Math.PI * 2;
const mix = (from: number, to: number, share: number) => from + (to - from) * share;

/** A crimson comet with a long tail, from someone who fell to a lodge. `share` runs from 0 to 1. */
export function drawBlood(g: Graphics, from: Point, to: Point, share: number): void {
  const high = 60 + Math.abs(to.x - from.x) * 0.12;
  for (let i = 10; i >= 0; i--) {
    const t = Math.max(0, share - i * 0.028);
    const x = mix(from.x, to.x, t);
    const y = mix(from.y, to.y, t) - 4 * high * t * (1 - t);
    const size = 13 - i * 1.1;
    g.fillStyle(0x4a0410, 0.5).fillCircle(x, y, size + 4);
    g.fillStyle(i < 2 ? 0xffd0c0 : i < 5 ? 0xff4a3a : 0xc8101e, 1).fillCircle(x, y, size);
  }
}

/** A war drum beside a lodge. `beat` runs from 0, when both sticks hit it, to 1. */
export function drawDrum(g: Graphics, { x, y }: Point, size: number, beat: number): void {
  const at = (dx: number, dy: number): [number, number] => [x + dx * size, y + dy * size];
  const squash = 1 - 0.14 * Math.max(0, 1 - beat * 4);
  const top = -44 * squash;
  const body = (more: number, color: number) => {
    g.fillStyle(color, 1);
    g.fillRect(...at(-24 - more, top), (48 + 2 * more) * size, -top * size);
    g.fillEllipse(...at(0, 0), (48 + 2 * more) * size, (18 + 2 * more) * size);
    g.fillEllipse(...at(0, top), (48 + 2 * more) * size, (18 + 2 * more) * size);
  };
  body(4, 0x2a0d08);
  body(0, 0x9c2f16);
  g.lineStyle(3 * size, 0xffb648, 1);
  for (let i = 0; i < 4; i++) {
    const [left, right] = [-22 + i * 11, -16.5 + i * 11];
    g.lineBetween(...at(left, top + 4), ...at(right, 4));
    g.lineBetween(...at(right, 4), ...at(left + 11, top + 4));
  }
  g.fillStyle(0xffe6b8, 1).fillEllipse(...at(0, top), 44 * size, 15 * size);
  g.fillStyle(0xff8a24, 1).fillEllipse(...at(0, top), 20 * size, 7 * size);
  // Both sticks jump up after the hit, and come down on the next one.
  const lift = Math.sin(Math.min(1, beat) * Math.PI) * 30;
  for (const side of [-1, 1]) {
    const tip = at(side * 9, top - 4 - lift);
    const hand = at(side * 42, top - 30 - lift * 1.3);
    g.lineStyle(9 * size, 0x2a0d08, 1).lineBetween(...hand, ...tip);
    g.lineStyle(5 * size, 0xe0b070, 1).lineBetween(...hand, ...tip);
    g.fillStyle(0x2a0d08, 1).fillCircle(...tip, 8 * size);
    g.fillStyle(0xfff3d0, 1).fillCircle(...tip, 5.5 * size);
  }
}

/** Rings of sound that leave a drum or a lodge. */
export function drawBeat(g: Graphics, { x, y }: Point, reach: number, t: number): void {
  if (t <= 0 || t >= 1) return;
  const wide = reach * (0.35 + 0.65 * t);
  g.lineStyle(12 * (1 - t) + 2, 0xff7a24, 0.9 * (1 - t)).strokeEllipse(x, y, wide * 2, wide * 0.8);
  g.lineStyle(4 * (1 - t) + 1, 0xffe9a8, 1 - t).strokeEllipse(x, y, wide * 1.7, wide * 0.68);
}

/**
 * One standing stone with the face of an ancestor. `up` runs from 0, while it is in the ground, to 1.
 * `bright` is how much its eyes glow.
 */
export function drawAncestor(
  g: Graphics,
  { x, y }: Point,
  size: number,
  up: number,
  which: number,
  facing: number,
  bright: number,
): void {
  if (up <= 0) return;
  const high = (96 + 18 * luck(which + 5)) * size * up;
  const wide = 23 * size;
  const stone = (more: number, color: number) => {
    const points = [
      { x: x - wide - more, y: y + more / 2 },
      { x: x - wide * 0.94 - more, y: y - high * 0.78 },
      { x: x - wide * 0.5 - more / 2, y: y - high - more },
      { x: x + wide * 0.62 + more / 2, y: y - high * 0.97 - more },
      { x: x + wide * 0.98 + more, y: y - high * 0.72 },
      { x: x + wide + more, y: y + more / 2 },
    ];
    g.fillStyle(color, 1).beginPath();
    points.forEach((point, i) =>
      i === 0 ? g.moveTo(point.x, point.y) : g.lineTo(point.x, point.y),
    );
    g.closePath().fillPath();
  };
  g.fillStyle(0x000000, 0.3).fillEllipse(x, y + 2, wide * 3, wide);
  stone(5, 0x1d1812);
  stone(0, [0x8d8371, 0x7c7564, 0x999078][which % 3] ?? 0x8d8371);
  // Lit from one side, and moss on top.
  g.fillStyle(0xffffff, 0.16).fillRect(x - wide * 0.9, y - high * 0.76, wide * 0.5, high * 0.74);
  g.fillStyle(0x6ea83e, 1).fillEllipse(x, y - high * 0.95, wide * 1.5, 11 * size);
  if (up < 0.6) return;
  const look = facing * 3 * size;
  g.fillStyle(0x1d1812, 1);
  g.fillRect(x - wide * 0.72 + look, y - high * 0.8, wide * 1.44, 7 * size);
  g.fillTriangle(
    x + look,
    y - high * 0.74,
    x - 6 * size + look,
    y - high * 0.48,
    x + 6 * size + look,
    y - high * 0.48,
  );
  g.fillRect(x - wide * 0.5 + look, y - high * 0.38, wide, 7 * size);
  for (const side of [-1, 1]) {
    const eye = x + side * wide * 0.42 + look;
    g.fillStyle(0xd8ff7a, 0.4 * bright).fillCircle(eye, y - high * 0.66, 11 * size);
    g.fillStyle(0xf2ffc0, 0.35 + 0.65 * bright).fillCircle(eye, y - high * 0.66, 5 * size);
  }
}

/** Dust where stones break through the ground. `t` runs from 0 to 1. */
export function drawDust(g: Graphics, { x, y }: Point, reach: number, t: number): void {
  if (t <= 0 || t >= 1) return;
  for (let i = 0; i < 9; i++) {
    const angle = Math.PI * (1 + (i + 0.5) / 9);
    const far = reach * (0.3 + 0.7 * t) * (0.7 + 0.5 * luck(i));
    const at: Point = { x: x + Math.cos(angle) * far, y: y + Math.sin(angle) * far * 0.45 };
    g.fillStyle(0xd9c7a0, 0.6 * (1 - t)).fillCircle(at.x, at.y, 9 + 13 * t);
  }
}

/** A column of water with someone in it. `t` runs from 0 to 1. */
export function drawFountain(g: Graphics, { x, y }: Point, t: number, moves: boolean): void {
  const high = 170 * Math.sin(Math.min(1, t * 1.25) * Math.PI * 0.5) * (1 - t ** 3);
  const wide = 30 * (1 - 0.5 * t);
  g.fillStyle(0x1d6fa8, 0.55 * (1 - t)).fillRect(x - wide, y - high, wide * 2, high);
  g.fillStyle(0x8fd8ff, 0.7 * (1 - t)).fillRect(x - wide * 0.55, y - high, wide * 1.1, high);
  g.fillStyle(0xffffff, 0.8 * (1 - t)).fillEllipse(x, y - high, wide * 2.6, 22);
  g.lineStyle(9 * (1 - t) + 2, 0xbfeaff, 1 - t).strokeEllipse(x, y, 60 + 130 * t, 24 + 50 * t);
  if (!moves) return;
  for (let i = 0; i < 12; i++) {
    const out = (luck(i) - 0.5) * 170 * t;
    const drop = y - high * (0.6 + 0.5 * luck(i + 3)) + 190 * t * t;
    g.fillStyle(0xdff4ff, 1 - t).fillCircle(x + out, Math.min(y, drop), 5);
  }
}

/** Lightning of Air, from the sky down to someone. `t` runs from 0 to 1. */
export function drawThunder(g: Graphics, to: Point, seed: number, t: number, calm: boolean): void {
  const from: [number, number] = [to.x + (luck(seed) - 0.5) * 120, Math.max(70, to.y - 330)];
  const alpha = (1 - t) * (calm ? 0.6 : 1);
  const points = boltPoints(from, [to.x, to.y - 20], seed);
  const layers = [
    [16, 0x1f7f9a],
    [9, 0x9ff3ff],
    [4, 0xffffff],
  ] as const;
  for (const [width, color] of calm ? layers.slice(0, 2) : layers) {
    g.lineStyle(width, color, alpha).beginPath();
    points.forEach(([x, y], i) => (i === 0 ? g.moveTo(x, y) : g.lineTo(x, y)));
    g.strokePath();
  }
  g.lineStyle(9 * (1 - t) + 1, 0x9ff3ff, alpha);
  g.strokeEllipse(to.x, to.y, 50 + 90 * t, 20 + 36 * t);
  for (let i = 0; i < 6 && !calm; i++) {
    const angle = (i / 6) * TAU + seed;
    const [near, far] = [20 + 50 * t, 34 + 66 * t];
    g.lineStyle(4, 0xffffff, alpha);
    g.lineBetween(
      to.x + Math.cos(angle) * near,
      to.y - 20 + Math.sin(angle) * near * 0.7,
      to.x + Math.cos(angle) * far,
      to.y - 20 + Math.sin(angle) * far * 0.7,
    );
  }
}

/** Rings of wind that leave a spot again after it came down. `t` runs from 0 to 1. */
export function drawEcho(g: Graphics, { x, y }: Point, t: number): void {
  for (let i = 0; i < 3; i++) {
    const own = t * 1.5 - i * 0.22;
    if (own <= 0 || own >= 1) continue;
    const wide = 60 + 190 * own;
    g.lineStyle(13 * (1 - own) + 2, 0x2f8f8a, 0.8 * (1 - own)).strokeEllipse(
      x,
      y,
      wide,
      wide * 0.42,
    );
    g.lineStyle(6 * (1 - own) + 1, 0xe6fff8, 1 - own).strokeEllipse(x, y, wide, wide * 0.42);
  }
}

/** The flood over a part of the road, in front of everyone's legs. `line` runs along its middle. */
export function drawFlood(
  g: Graphics,
  line: readonly Point[],
  time: number,
  strength: number,
): void {
  const stroke = (width: number, color: number, alpha: number, down: number, swell: number) => {
    g.lineStyle(width, color, alpha * strength).beginPath();
    line.forEach(({ x, y }, i) => {
      const at = y + down + Math.sin(x / 38 + time * 3 + down) * swell;
      if (i === 0) g.moveTo(x, at);
      else g.lineTo(x, at);
    });
    g.strokePath();
  };
  stroke(82, 0x1d6fa8, 0.42, 8, 3);
  stroke(58, 0x3f9fe0, 0.3, 10, 5);
  for (const [down, width, alpha] of [
    [-30, 7, 0.95],
    [-4, 4, 0.7],
    [24, 5, 0.8],
  ] as const)
    stroke(width, 0xe6f8ff, alpha, down, 6);
}

/** A bubble around someone who can't fall now. */
export function drawBubble(g: Graphics, { x, y }: Point, time: number): void {
  const wide = 62 + Math.sin(time * 5) * 3;
  g.fillStyle(0x8fd8ff, 0.28).fillEllipse(x, y - 30, wide, 86);
  g.lineStyle(5, 0xdff4ff, 0.95).strokeEllipse(x, y - 30, wide, 86);
  g.fillStyle(0xffffff, 0.9).fillEllipse(x - 14, y - 52, 10, 18);
}
